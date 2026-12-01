import { BadRequestException, Injectable } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { calculateOrderPricing } from '@/common/pricing.util';
import { MailService } from '@/mail/mail.service';
import { StripeService } from '@/payments/stripe.service';
import { PrismaService } from '@/prisma/prisma.service';
import { PromoService } from '@/promo/promo.service';
import { BuyNowDto, CheckoutDto } from './dto/checkout.dto';

@Injectable()
export class CheckoutService {
    constructor(
        private prisma: PrismaService,
        private stripeService: StripeService,
        private promoService: PromoService,
        private mailService: MailService,
    ) {}

    async checkout(userId: string | null, sessionId: string | null, dto: CheckoutDto) {
        const cart = await this.prisma.cart.findFirst({
            where: userId ? { userId } : { sessionId: sessionId || '__none__' },
            include: {
                promoCode: true,
                giftCard: true,
                items: {
                    include: {
                        variant: { include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } } },
                    },
                },
            },
        });

        if (!cart || cart.items.length === 0) {
            throw new BadRequestException({ code: 'EMPTY_CART', message: 'Votre panier est vide.' });
        }

        const isFirstOrder = userId
            ? !(await this.prisma.user.findUnique({ where: { id: userId }, select: { isFirstOrderDone: true } }))
                  ?.isFirstOrderDone
            : true;

        const shipping = dto.shippingMethodId
            ? await this.prisma.shippingMethod.findUnique({ where: { id: dto.shippingMethodId } })
            : await this.prisma.shippingMethod.findFirst({ where: { isActive: true } });

        const shippingPrice = shipping?.price ?? Number(process.env.DEFAULT_SHIPPING_COST_CENTS || 490);
        const freeThreshold = shipping?.freeThreshold ?? Number(process.env.FREE_SHIPPING_THRESHOLD_CENTS || 12000);

        const pricing = calculateOrderPricing({
            lines: cart.items.map((item) => ({
                basePriceCents: item.variant.product.basePrice,
                priceOverrideCents: item.variant.priceOverride,
                discountPercent: item.variant.product.discountPercent,
                quantity: item.quantity,
            })),
            promo: cart.promoCode
                ? {
                      type: cart.promoCode.type,
                      value: cart.promoCode.value,
                      minOrderAmount: cart.promoCode.minOrderAmount,
                  }
                : null,
            isFirstOrder,
            firstOrderPercent: Number(process.env.FIRST_ORDER_DISCOUNT_PERCENT || 15),
            firstOrderStackableWithPromo: process.env.FIRST_ORDER_STACKABLE_WITH_PROMO === 'true',
            giftCardBalanceCents: cart.giftCard?.balance ?? 0,
            shippingPriceCents: shippingPrice,
            freeShippingThresholdCents: freeThreshold,
        });

        const orderNumber = `SM-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
        const ttlMinutes = Number(process.env.STOCK_RESERVATION_TTL_MINUTES || 15);
        const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);

        const order = await this.prisma.$transaction(async (tx) => {
            // Atomic stock reservation check
            for (const item of cart.items) {
                const updated = await tx.productVariant.updateMany({
                    where: {
                        id: item.variantId,
                        stock: { gte: item.quantity },
                    },
                    data: {
                        reservedStock: { increment: item.quantity },
                    },
                });
                if (updated.count === 0) {
                    throw new BadRequestException({
                        code: 'INSUFFICIENT_STOCK',
                        message: `Stock insuffisant pour ${item.variant.sku}.`,
                    });
                }
                await tx.stockReservation.create({
                    data: { variantId: item.variantId, cartId: cart.id, quantity: item.quantity, expiresAt },
                });
            }

            const paymentIntent = await this.stripeService.createPaymentIntent({
                amountCents: pricing.total,
                currency: 'EUR',
                orderNumber,
                email: dto.email,
            });

            const created = await tx.order.create({
                data: {
                    number: orderNumber,
                    userId,
                    email: dto.email.toLowerCase(),
                    status: OrderStatus.PENDING,
                    subtotal: pricing.subtotal,
                    discountTotal: pricing.productDiscountTotal,
                    promoDiscount: pricing.promoDiscount,
                    firstOrderDiscount: pricing.firstOrderDiscount,
                    giftCardDiscount: pricing.giftCardDiscount,
                    shippingCost: pricing.shippingCost,
                    total: pricing.total,
                    shippingAddress: dto.shippingAddress as unknown as Prisma.InputJsonValue,
                    billingAddress: (dto.billingAddress ?? dto.shippingAddress) as unknown as Prisma.InputJsonValue,
                    shippingMethodId: shipping?.id,
                    paymentIntentId: paymentIntent.id,
                    items: {
                        create: cart.items.map((item) => {
                            const raw = item.variant.priceOverride ?? item.variant.product.basePrice;
                            const unit = raw - Math.round((raw * item.variant.product.discountPercent) / 100);
                            const nameObj = item.variant.product.name as Record<string, string>;
                            return {
                                productId: item.variant.productId,
                                variantId: item.variantId,
                                nameSnapshot: nameObj?.fr || item.variant.product.slug,
                                imageSnapshot: item.variant.product.images[0]?.url || '',
                                color: item.variant.colorName,
                                size: item.variant.size,
                                unitPrice: unit,
                                quantity: item.quantity,
                                lineTotal: unit * item.quantity,
                            };
                        }),
                    },
                    statusHistory: {
                        create: { status: OrderStatus.PENDING, note: 'Commande initialisée' },
                    },
                },
                include: { items: true },
            });

            // Empty the user/guest cart once the order is placed
            await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
            await tx.cart.update({
                where: { id: cart.id },
                data: { promoCodeId: null, giftCardId: null },
            });

            return { order: created, clientSecret: paymentIntent.clientSecret };
        });

        return order;
    }

    async buyNow(userId: string | null, dto: BuyNowDto) {
        const variant = await this.prisma.productVariant.findUnique({
            where: { id: dto.variantId },
            include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } },
        });
        if (!variant || variant.stock - variant.reservedStock < dto.quantity) {
            throw new BadRequestException({ code: 'INSUFFICIENT_STOCK', message: 'Stock insuffisant.' });
        }

        const isFirstOrder = userId
            ? !(await this.prisma.user.findUnique({ where: { id: userId }, select: { isFirstOrderDone: true } }))
                  ?.isFirstOrderDone
            : true;

        let promo = null as Awaited<ReturnType<PromoService['validatePromoCode']>> | null;
        if (dto.promoCode) {
            const raw = variant.priceOverride ?? variant.product.basePrice;
            const unit = raw - Math.round((raw * variant.product.discountPercent) / 100);
            promo = await this.promoService.validatePromoCode({
                code: dto.promoCode,
                userId,
                subtotalCents: unit * dto.quantity,
                categoryIds: [variant.product.categoryId],
                isFirstOrder,
            });
        }

        const shipping = await this.prisma.shippingMethod.findFirst({ where: { isActive: true } });
        const pricing = calculateOrderPricing({
            lines: [
                {
                    basePriceCents: variant.product.basePrice,
                    priceOverrideCents: variant.priceOverride,
                    discountPercent: variant.product.discountPercent,
                    quantity: dto.quantity,
                },
            ],
            promo: promo ? { type: promo.type, value: promo.value, minOrderAmount: promo.minOrderAmount } : null,
            isFirstOrder,
            shippingPriceCents: shipping?.price ?? 490,
            freeShippingThresholdCents: shipping?.freeThreshold ?? 12000,
        });

        const orderNumber = `SM-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
        const paymentIntent = await this.stripeService.createPaymentIntent({
            amountCents: pricing.total,
            currency: 'EUR',
            orderNumber,
            email: dto.email,
        });

        const raw = variant.priceOverride ?? variant.product.basePrice;
        const unit = raw - Math.round((raw * variant.product.discountPercent) / 100);
        const nameObj = variant.product.name as Record<string, string>;

        const order = await this.prisma.order.create({
            data: {
                number: orderNumber,
                userId,
                email: dto.email.toLowerCase(),
                status: OrderStatus.PENDING,
                subtotal: pricing.subtotal,
                discountTotal: pricing.productDiscountTotal,
                promoDiscount: pricing.promoDiscount,
                firstOrderDiscount: pricing.firstOrderDiscount,
                shippingCost: pricing.shippingCost,
                total: pricing.total,
                shippingAddress: dto.shippingAddress as unknown as Prisma.InputJsonValue,
                billingAddress: (dto.billingAddress ?? dto.shippingAddress) as unknown as Prisma.InputJsonValue,
                shippingMethodId: shipping?.id,
                paymentIntentId: paymentIntent.id,
                items: {
                    create: {
                        productId: variant.productId,
                        variantId: variant.id,
                        nameSnapshot: nameObj?.fr || variant.product.slug,
                        imageSnapshot: variant.product.images[0]?.url || '',
                        color: variant.colorName,
                        size: variant.size,
                        unitPrice: unit,
                        quantity: dto.quantity,
                        lineTotal: unit * dto.quantity,
                    },
                },
                statusHistory: { create: { status: OrderStatus.PENDING, note: 'Achat immédiat' } },
            },
            include: { items: true },
        });

        return { order, clientSecret: paymentIntent.clientSecret };
    }

    async handleStripeWebhook(rawBody: Buffer, signature: string) {
        const event = this.stripeService.constructWebhookEvent(rawBody, signature);

        if (event.type === 'payment_intent.succeeded') {
            const pi = event.data.object as { id: string };
            const order = await this.prisma.order.findUnique({
                where: { paymentIntentId: pi.id },
                include: { items: true },
            });
            if (!order || order.status === OrderStatus.PAID) {
                return { received: true, idempotent: true };
            }

            await this.prisma.$transaction(async (tx) => {
                await tx.order.update({
                    where: { id: order.id },
                    data: {
                        status: OrderStatus.PAID,
                        paidAt: new Date(),
                        statusHistory: { create: { status: OrderStatus.PAID, note: 'Paiement confirmé par Stripe' } },
                    },
                });

                for (const item of order.items) {
                    if (item.variantId) {
                        await tx.productVariant.update({
                            where: { id: item.variantId },
                            data: {
                                stock: { decrement: item.quantity },
                                reservedStock: { decrement: item.quantity },
                            },
                        });
                    }
                    await tx.product.update({
                        where: { id: item.productId },
                        data: { soldCount: { increment: item.quantity } },
                    });
                }

                if (order.userId) {
                    const points = Math.floor(order.total / 100);
                    await tx.user.update({
                        where: { id: order.userId },
                        data: {
                            isFirstOrderDone: true,
                            loyaltyPoints: { increment: points },
                        },
                    });
                    if (points > 0) {
                        await tx.loyaltyTransaction.create({
                            data: {
                                userId: order.userId,
                                points,
                                reason: `Commande ${order.number}`,
                                orderId: order.id,
                            },
                        });
                    }
                }

                const activeTombola = await tx.tombolaCampaign.findFirst({ where: { isActive: true } });
                if (activeTombola) {
                    await tx.tombolaEntry.create({
                        data: {
                            campaignId: activeTombola.id,
                            userId: order.userId,
                            orderId: order.id,
                            ticketNumber: `TMB-${order.number}`,
                        },
                    });
                }
            });

            await this.mailService.sendTemplate(order.email, 'order-confirmation', {
                orderNumber: order.number,
                total: (order.total / 100).toFixed(2),
            });
        }

        return { received: true };
    }
}
