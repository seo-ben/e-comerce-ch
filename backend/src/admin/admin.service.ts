import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, Prisma, ReturnStatus } from '@prisma/client';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { MailService } from '@/mail/mail.service';
import { StripeService } from '@/payments/stripe.service';
import { PrismaService } from '@/prisma/prisma.service';
import { RedisService } from '@/redis/redis.service';

@Injectable()
export class AdminService {
    constructor(
        private prisma: PrismaService,
        private redis: RedisService,
        private stripeService: StripeService,
        private mailService: MailService,
    ) {}

    async logAudit(actorId: string, action: string, entity: string, entityId: string, diff?: unknown) {
        return this.prisma.auditLog.create({
            data: { actorId, action, entity, entityId, diff: diff as Prisma.InputJsonValue },
        });
    }

    async getDashboardStats() {
        const [orders, lowStockVariants, topProducts] = await Promise.all([
            this.prisma.order.findMany({ where: { status: { in: [OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED] } } }),
            this.prisma.productVariant.findMany({ where: { stock: { lte: 5 } }, include: { product: true }, take: 20 }),
            this.prisma.product.findMany({ orderBy: { soldCount: 'desc' }, take: 5 }),
        ]);
        const revenue = orders.reduce((sum, o) => sum + o.total, 0);
        const orderCount = orders.length;
        const averageBasket = orderCount > 0 ? Math.round(revenue / orderCount) : 0;

        return { revenueCents: revenue, orderCount, averageBasketCents: averageBasket, lowStockVariants, topProducts };
    }

    async createProduct(
        actorId: string,
        data: {
            sku: string;
            slug: string;
            nameFr: string;
            nameEn?: string;
            descriptionFr?: string;
            categoryId: string;
            gender?: 'MEN' | 'WOMEN' | 'UNISEX';
            basePrice: number;
            discountPercent?: number;
            material?: string;
            imageUrl?: string;
            initialStock?: number;
            isNew?: boolean;
            isBestSeller?: boolean;
            isOnSale?: boolean;
        },
    ) {
        const discount = data.discountPercent ?? 0;
        const compareAtPrice = discount > 0 ? Math.round(data.basePrice / (1 - discount / 100)) : null;
        const stock = data.initialStock ?? 12;

        const created = await this.prisma.product.create({
            data: {
                sku: data.sku.toUpperCase(),
                slug: data.slug.toLowerCase(),
                name: { fr: data.nameFr, en: data.nameEn || data.nameFr },
                description: { fr: data.descriptionFr || '', en: data.descriptionFr || '' },
                categoryId: data.categoryId,
                gender: data.gender || 'UNISEX',
                basePrice: data.basePrice,
                compareAtPrice,
                discountPercent: discount,
                material: data.material || 'Coton 100 %',
                length: 'Standard',
                isNew: Boolean(data.isNew),
                isBestSeller: Boolean(data.isBestSeller),
                isOnSale: discount > 0 || Boolean(data.isOnSale),
                ...(data.imageUrl
                    ? {
                          images: {
                              create: { url: data.imageUrl, alt: data.nameFr, position: 0, isPrimary: true },
                          },
                      }
                    : {}),
                variants: {
                    create: [
                        {
                            sku: `${data.sku.toUpperCase()}-M`,
                            colorName: 'Noir',
                            colorHex: '#111111',
                            size: 'M',
                            stock,
                        },
                        {
                            sku: `${data.sku.toUpperCase()}-L`,
                            colorName: 'Noir',
                            colorHex: '#111111',
                            size: 'L',
                            stock,
                        },
                    ],
                },
            },
            include: { category: true, images: true, variants: true },
        });
        await this.redis.delByPrefix('catalog:');
        await this.logAudit(actorId, 'CREATE', 'Product', created.id, { sku: created.sku });
        return created;
    }

    async updateProduct(actorId: string, id: string, data: Prisma.ProductUpdateInput) {
        const updated = await this.prisma.product.update({ where: { id }, data });
        await this.redis.delByPrefix('catalog:');
        await this.logAudit(actorId, 'UPDATE', 'Product', id, data);
        return updated;
    }

    async deleteProduct(actorId: string, id: string) {
        await this.prisma.product.delete({ where: { id } });
        await this.redis.delByPrefix('catalog:');
        await this.logAudit(actorId, 'DELETE', 'Product', id);
        return { deleted: true };
    }

    async adjustStock(actorId: string, variantId: string, delta: number) {
        const variant = await this.prisma.productVariant.update({
            where: { id: variantId },
            data: { stock: { increment: delta } },
        });
        await this.logAudit(actorId, 'STOCK_ADJUST', 'ProductVariant', variantId, { delta, newStock: variant.stock });
        return variant;
    }

    async updateOrderStatus(actorId: string, orderId: string, status: OrderStatus, trackingNumber?: string, carrier?: string) {
        const order = await this.prisma.order.update({
            where: { id: orderId },
            data: {
                status,
                ...(trackingNumber ? { trackingNumber } : {}),
                ...(carrier ? { carrier } : {}),
                statusHistory: { create: { status, note: `Mis à jour par admin (${status})` } },
            },
        });
        if (status === OrderStatus.SHIPPED) {
            await this.mailService.sendTemplate(order.email, 'order-shipped', {
                orderNumber: order.number,
                trackingNumber: trackingNumber || 'N/A',
                carrier: carrier || 'Colissimo',
            });
        }
        await this.logAudit(actorId, 'ORDER_STATUS', 'Order', orderId, { status, trackingNumber });
        return order;
    }

    async refundOrder(actorId: string, orderId: string) {
        const order = await this.prisma.order.findUnique({ where: { id: orderId } });
        if (!order || !order.paymentIntentId) {
            throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: 'Commande ou paiement introuvable.' });
        }
        await this.stripeService.refundPaymentIntent(order.paymentIntentId, order.total);
        const updated = await this.prisma.order.update({
            where: { id: orderId },
            data: {
                status: OrderStatus.REFUNDED,
                statusHistory: { create: { status: OrderStatus.REFUNDED, note: 'Remboursement Stripe effectué' } },
            },
        });
        await this.logAudit(actorId, 'REFUND', 'Order', orderId);
        return updated;
    }

    async handleReturn(actorId: string, returnId: string, status: ReturnStatus) {
        const req = await this.prisma.returnRequest.update({
            where: { id: returnId },
            data: { status },
            include: { order: true },
        });
        if (status === ReturnStatus.REFUNDED) {
            await this.mailService.sendTemplate(req.order.email, 'return-refunded', { orderNumber: req.order.number });
        }
        await this.logAudit(actorId, 'RETURN_UPDATE', 'ReturnRequest', returnId, { status });
        return req;
    }

    async drawTombola(actorId: string, campaignId: string) {
        const campaign = await this.prisma.tombolaCampaign.findUnique({ where: { id: campaignId } });
        const entries = await this.prisma.tombolaEntry.findMany({ where: { campaignId } });
        if (entries.length === 0) return { winners: [] };
        const winner = entries[Math.floor(Math.random() * entries.length)];
        await this.prisma.tombolaEntry.update({ where: { id: winner.id }, data: { isWinner: true } });
        const existing = Array.isArray(campaign?.winningTickets) ? (campaign.winningTickets as string[]) : [];
        await this.prisma.tombolaCampaign.update({
            where: { id: campaignId },
            data: { winningTickets: [...existing, winner.ticketNumber] },
        });
        await this.logAudit(actorId, 'TOMBOLA_DRAW', 'TombolaCampaign', campaignId, { ticket: winner.ticketNumber });
        return { winners: [winner.ticketNumber] };
    }

    async exportCsv(entity: 'orders' | 'products' | 'customers'): Promise<string> {
        if (entity === 'orders') {
            const rows = await this.prisma.order.findMany({ take: 1000 });
            return stringify(rows, { header: true });
        }
        if (entity === 'products') {
            const rows = await this.prisma.product.findMany({ take: 1000 });
            return stringify(rows, { header: true });
        }
        const rows = await this.prisma.user.findMany({
            select: { id: true, email: true, firstName: true, lastName: true, role: true, loyaltyPoints: true, createdAt: true },
            take: 1000,
        });
        return stringify(rows, { header: true });
    }

    async importProductsCsv(actorId: string, csvContent: string) {
        const records = parse(csvContent, { columns: true, skip_empty_lines: true }) as Array<Record<string, string>>;
        const defaultCat = await this.prisma.category.findFirst();
        let imported = 0;

        for (const row of records) {
            if (!row.sku || !row.slug) continue;
            await this.prisma.product.upsert({
                where: { sku: row.sku },
                update: { basePrice: Number(row.basePrice || 5000) },
                create: {
                    sku: row.sku,
                    slug: row.slug,
                    name: { fr: row.name || row.slug, en: row.name || row.slug },
                    description: { fr: row.description || '', en: row.description || '' },
                    categoryId: row.categoryId || defaultCat?.id || '',
                    basePrice: Number(row.basePrice || 5000),
                    material: row.material || 'Coton 100%',
                    length: row.length || 'Standard',
                },
            });
            imported++;
        }
        await this.redis.delByPrefix('catalog:');
        await this.logAudit(actorId, 'CSV_IMPORT', 'Product', 'bulk', { imported });
        return { imported };
    }

    async getAuditLogs() {
        return this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    }

    async listMarqueeItems() {
        return this.prisma.marqueeItem.findMany({ orderBy: [{ position: 'asc' }, { id: 'asc' }] });
    }

    async createMarqueeItem(
        actorId: string,
        data: { label: string; url: string; color?: string; position?: number; isActive?: boolean },
    ) {
        const created = await this.prisma.marqueeItem.create({
            data: {
                label: data.label.trim(),
                url: data.url.trim() || '/',
                color: data.color === 'orange' ? 'orange' : 'white',
                position: Number.isFinite(data.position) ? Number(data.position) : 0,
                isActive: data.isActive ?? true,
            },
        });
        await this.redis.delByPrefix('catalog:');
        await this.logAudit(actorId, 'CREATE', 'MarqueeItem', created.id, { label: created.label });
        return created;
    }

    async updateMarqueeItem(
        actorId: string,
        id: string,
        data: { label?: string; url?: string; color?: string; position?: number; isActive?: boolean },
    ) {
        const existing = await this.prisma.marqueeItem.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException({ code: 'MARQUEE_NOT_FOUND', message: 'Élément du bandeau introuvable.' });

        const updated = await this.prisma.marqueeItem.update({
            where: { id },
            data: {
                ...(data.label !== undefined ? { label: data.label.trim() } : {}),
                ...(data.url !== undefined ? { url: data.url.trim() || '/' } : {}),
                ...(data.color !== undefined ? { color: data.color === 'orange' ? 'orange' : 'white' } : {}),
                ...(data.position !== undefined ? { position: Number(data.position) } : {}),
                ...(data.isActive !== undefined ? { isActive: Boolean(data.isActive) } : {}),
            },
        });
        await this.redis.delByPrefix('catalog:');
        await this.logAudit(actorId, 'UPDATE', 'MarqueeItem', id, data);
        return updated;
    }

    async deleteMarqueeItem(actorId: string, id: string) {
        const existing = await this.prisma.marqueeItem.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException({ code: 'MARQUEE_NOT_FOUND', message: 'Élément du bandeau introuvable.' });

        await this.prisma.marqueeItem.delete({ where: { id } });
        await this.redis.delByPrefix('catalog:');
        await this.logAudit(actorId, 'DELETE', 'MarqueeItem', id, { label: existing.label });
        return { deleted: true, id };
    }
}
