import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { calculateOrderPricing } from '@/common/pricing.util';
import { PrismaService } from '@/prisma/prisma.service';
import { PromoService } from '@/promo/promo.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Injectable()
export class CartService {
    constructor(
        private prisma: PrismaService,
        private promoService: PromoService,
    ) {}

    async getOrCreateCart(userId?: string | null, sessionId?: string | null) {
        if (userId) {
            let cart = await this.prisma.cart.findFirst({
                where: { userId },
                include: this.cartInclude(),
            });
            if (!cart && sessionId) {
                const guestCart = await this.prisma.cart.findUnique({
                    where: { sessionId },
                    include: this.cartInclude(),
                });
                if (guestCart) {
                    cart = await this.prisma.cart.update({
                        where: { id: guestCart.id },
                        data: { userId, sessionId: null },
                        include: this.cartInclude(),
                    });
                }
            }
            if (!cart) {
                cart = await this.prisma.cart.create({
                    data: { userId },
                    include: this.cartInclude(),
                });
            }
            return cart;
        }

        const sid = sessionId || `guest_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        let cart = await this.prisma.cart.findUnique({
            where: { sessionId: sid },
            include: this.cartInclude(),
        });
        if (!cart) {
            cart = await this.prisma.cart.create({
                data: { sessionId: sid },
                include: this.cartInclude(),
            });
        }
        return cart;
    }

    async addItem(userId: string | null, sessionId: string | null, dto: AddCartItemDto) {
        const variant = await this.prisma.productVariant.findUnique({
            where: { id: dto.variantId },
            include: { product: true },
        });
        if (!variant || !variant.isActive || !variant.product.isActive) {
            throw new NotFoundException({ code: 'VARIANT_NOT_FOUND', message: 'Variante introuvable.' });
        }

        const cart = await this.getOrCreateCart(userId, sessionId);
        const existingItem = cart.items.find((i) => i.variantId === dto.variantId);
        const targetQty = (existingItem?.quantity ?? 0) + dto.quantity;

        const available = variant.stock - variant.reservedStock;
        if (targetQty > available) {
            throw new BadRequestException({
                code: 'INSUFFICIENT_STOCK',
                message: `Stock insuffisant (${available} article(s) disponible(s)).`,
            });
        }

        const unitPrice = variant.priceOverride ?? variant.product.basePrice;

        if (existingItem) {
            await this.prisma.cartItem.update({
                where: { id: existingItem.id },
                data: { quantity: targetQty, unitPriceSnapshot: unitPrice },
            });
        } else {
            await this.prisma.cartItem.create({
                data: {
                    cartId: cart.id,
                    variantId: dto.variantId,
                    quantity: dto.quantity,
                    unitPriceSnapshot: unitPrice,
                },
            });
        }

        return this.getSummary(userId, cart.sessionId ?? sessionId);
    }

    async updateItem(userId: string | null, sessionId: string | null, itemId: string, dto: UpdateCartItemDto) {
        const cart = await this.getOrCreateCart(userId, sessionId);
        const item = cart.items.find((i) => i.id === itemId);
        if (!item) throw new NotFoundException({ code: 'CART_ITEM_NOT_FOUND', message: 'Article introuvable dans le panier.' });

        if (dto.quantity <= 0) {
            await this.prisma.cartItem.delete({ where: { id: item.id } });
            return this.getSummary(userId, cart.sessionId ?? sessionId);
        }

        const available = item.variant.stock - item.variant.reservedStock;
        if (dto.quantity > available) {
            throw new BadRequestException({
                code: 'INSUFFICIENT_STOCK',
                message: `Stock insuffisant (${available} article(s) disponible(s)).`,
            });
        }

        await this.prisma.cartItem.update({
            where: { id: item.id },
            data: { quantity: dto.quantity },
        });
        return this.getSummary(userId, cart.sessionId ?? sessionId);
    }

    async removeItem(userId: string | null, sessionId: string | null, itemId: string) {
        const cart = await this.getOrCreateCart(userId, sessionId);
        await this.prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
        return this.getSummary(userId, cart.sessionId ?? sessionId);
    }

    async clearCart(userId: string | null, sessionId: string | null) {
        const cart = await this.getOrCreateCart(userId, sessionId);
        await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
        await this.prisma.cart.update({
            where: { id: cart.id },
            data: { promoCodeId: null, giftCardId: null },
        });
        return this.getSummary(userId, cart.sessionId ?? sessionId);
    }

    async applyPromo(userId: string | null, sessionId: string | null, code: string) {
        const cart = await this.getOrCreateCart(userId, sessionId);
        const summary = await this.getSummary(userId, cart.sessionId ?? sessionId);
        const categoryIds = cart.items.map((i) => i.variant.product.categoryId);
        const isFirstOrder = userId
            ? !(await this.prisma.user.findUnique({ where: { id: userId }, select: { isFirstOrderDone: true } }))
                  ?.isFirstOrderDone
            : true;

        const promo = await this.promoService.validatePromoCode({
            code,
            userId,
            subtotalCents: summary.pricing.subtotal,
            categoryIds,
            isFirstOrder,
        });

        await this.prisma.cart.update({
            where: { id: cart.id },
            data: { promoCodeId: promo.id },
        });
        return this.getSummary(userId, cart.sessionId ?? sessionId);
    }

    async removePromo(userId: string | null, sessionId: string | null) {
        const cart = await this.getOrCreateCart(userId, sessionId);
        await this.prisma.cart.update({ where: { id: cart.id }, data: { promoCodeId: null } });
        return this.getSummary(userId, cart.sessionId ?? sessionId);
    }

    async applyGiftCard(userId: string | null, sessionId: string | null, code: string) {
        const cart = await this.getOrCreateCart(userId, sessionId);
        const gc = await this.prisma.giftCard.findUnique({ where: { code: code.trim().toUpperCase() } });
        if (!gc || gc.balance <= 0 || (gc.expiresAt && gc.expiresAt < new Date())) {
            throw new BadRequestException({ code: 'GIFTCARD_INVALID', message: 'Carte cadeau invalide ou épuisée.' });
        }
        await this.prisma.cart.update({ where: { id: cart.id }, data: { giftCardId: gc.id } });
        return this.getSummary(userId, cart.sessionId ?? sessionId);
    }

    async getSummary(userId: string | null, sessionId: string | null) {
        const cart = await this.getOrCreateCart(userId, sessionId);
        const isFirstOrder = userId
            ? !(await this.prisma.user.findUnique({ where: { id: userId }, select: { isFirstOrderDone: true } }))
                  ?.isFirstOrderDone
            : true;

        const shipping = await this.prisma.shippingMethod.findFirst({ where: { isActive: true } });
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

        return {
            cartId: cart.id,
            sessionId: cart.sessionId,
            items: cart.items,
            promoCode: cart.promoCode ? { code: cart.promoCode.code, type: cart.promoCode.type, value: cart.promoCode.value } : null,
            giftCard: cart.giftCard ? { code: cart.giftCard.code, balance: cart.giftCard.balance } : null,
            pricing,
        };
    }

    private cartInclude() {
        return {
            promoCode: true,
            giftCard: true,
            items: {
                include: {
                    variant: {
                        include: {
                            product: {
                                include: { images: { where: { isPrimary: true }, take: 1 } },
                            },
                        },
                    },
                },
            },
        };
    }
}
