import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import * as PDFDocument from 'pdfkit';
import { MailService } from '@/mail/mail.service';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class OrdersService {
    constructor(
        private prisma: PrismaService,
        private mailService: MailService,
    ) {}

    async listUserOrders(userId: string) {
        return this.prisma.order.findMany({
            where: { userId },
            include: { items: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
            orderBy: { createdAt: 'desc' },
        });
    }

    async getOrderByNumber(number: string, userId?: string) {
        const order = await this.prisma.order.findUnique({
            where: { number },
            include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } }, returnRequests: true },
        });
        if (!order || (userId && order.userId !== userId)) {
            throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: 'Commande introuvable.' });
        }
        return order;
    }

    async trackPublic(number: string, email: string) {
        const order = await this.prisma.order.findFirst({
            where: { number, email: email.toLowerCase() },
            include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
        });
        if (!order) {
            throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: 'Aucune commande trouvée.' });
        }
        return {
            number: order.number,
            status: order.status,
            trackingNumber: order.trackingNumber,
            carrier: order.carrier,
            statusHistory: order.statusHistory,
            items: order.items,
            total: order.total,
            currency: order.currency,
        };
    }

    async cancelOrder(number: string, userId: string) {
        const order = await this.getOrderByNumber(number, userId);
        if (![OrderStatus.PENDING, OrderStatus.PAID].includes(order.status as never)) {
            throw new BadRequestException({
                code: 'CANNOT_CANCEL',
                message: 'La commande ne peut plus être annulée.',
            });
        }
        return this.prisma.order.update({
            where: { id: order.id },
            data: {
                status: OrderStatus.CANCELLED,
                statusHistory: { create: { status: OrderStatus.CANCELLED, note: 'Annulée par le client' } },
            },
        });
    }

    async requestReturn(number: string, userId: string, orderItemId: string, reason: string) {
        const order = await this.getOrderByNumber(number, userId);
        const returnDays = Number(process.env.RETURN_WINDOW_DAYS || 14);
        const cutoff = new Date(order.createdAt.getTime() + returnDays * 24 * 3600 * 1000);
        if (new Date() > cutoff) {
            throw new BadRequestException({
                code: 'RETURN_WINDOW_EXPIRED',
                message: `La fenêtre de retour de ${returnDays} jours est dépassée.`,
            });
        }

        const req = await this.prisma.returnRequest.create({
            data: { orderId: order.id, orderItemId, reason },
        });

        await this.prisma.order.update({
            where: { id: order.id },
            data: {
                status: OrderStatus.RETURN_REQUESTED,
                statusHistory: { create: { status: OrderStatus.RETURN_REQUESTED, note: reason } },
            },
        });

        return req;
    }

    async listUserReturns(userId: string) {
        return this.prisma.returnRequest.findMany({
            where: { order: { userId } },
            include: { order: true, orderItem: true },
            orderBy: { createdAt: 'desc' },
        });
    }

    async generateInvoicePdf(number: string, userId?: string): Promise<Buffer> {
        const order = await this.getOrderByNumber(number, userId);
        return new Promise((resolve) => {
            const doc = new PDFDocument({ margin: 50 });
            const chunks: Buffer[] = [];
            doc.on('data', (c: Buffer) => chunks.push(c));
            doc.on('end', () => resolve(Buffer.concat(chunks)));

            doc.fontSize(20).text('SUPERMADE — FACTURE', { align: 'left' });
            doc.moveDown(0.5);
            doc.fontSize(11).text(`Commande : ${order.number}`);
            doc.text(`Client : ${order.email}`);
            doc.text(`Statut : ${order.status}`);
            doc.moveDown();

            for (const item of order.items) {
                doc.text(
                    `${item.nameSnapshot} (${item.color}, ${item.size}) x${item.quantity} — ${(item.lineTotal / 100).toFixed(2)} €`,
                );
            }

            doc.moveDown();
            doc.text(`Sous-total : ${(order.subtotal / 100).toFixed(2)} €`);
            if (order.promoDiscount > 0) doc.text(`Code promo : -${(order.promoDiscount / 100).toFixed(2)} €`);
            if (order.firstOrderDiscount > 0)
                doc.text(`Remise 1ère commande : -${(order.firstOrderDiscount / 100).toFixed(2)} €`);
            doc.text(`Livraison : ${(order.shippingCost / 100).toFixed(2)} €`);
            doc.fontSize(13).text(`Total TTC : ${(order.total / 100).toFixed(2)} €`);
            doc.end();
        });
    }

    async getShippingMethods() {
        return this.prisma.shippingMethod.findMany({ where: { isActive: true } });
    }
}
