import { PromoType } from '@prisma/client';

export interface PricedLineInput {
    basePriceCents: number;
    priceOverrideCents?: number | null;
    discountPercent: number;
    quantity: number;
}

export interface PromoInput {
    type: PromoType;
    value: number; // percent (0-100) or fixed cents
    minOrderAmount: number;
}

export interface PricingSummary {
    subtotalBeforeProductDiscount: number;
    productDiscountTotal: number;
    subtotal: number;
    promoDiscount: number;
    firstOrderDiscount: number;
    giftCardDiscount: number;
    shippingCost: number;
    total: number;
}

/**
 * Pure integer-cent pricing engine (single source of truth).
 * Order of calculation:
 * 1. Variant price -> Product discount (%) -> Line total -> Subtotal
 * 2. Promo code (PERCENT | FIXED | FREE_SHIPPING)
 * 3. First-order discount (15% by default, optionally non-stackable with promo)
 * 4. Gift card balance deduction
 * 5. Shipping cost (0 if freeThreshold met or FREE_SHIPPING promo)
 * 6. Grand total
 */
export function calculateOrderPricing(params: {
    lines: PricedLineInput[];
    promo?: PromoInput | null;
    isFirstOrder: boolean;
    firstOrderPercent?: number;
    firstOrderStackableWithPromo?: boolean;
    giftCardBalanceCents?: number;
    shippingPriceCents: number;
    freeShippingThresholdCents: number;
}): PricingSummary {
    const firstOrderPercent = params.firstOrderPercent ?? 15;
    const stackable = params.firstOrderStackableWithPromo ?? false;

    let subtotalBeforeProductDiscount = 0;
    let productDiscountTotal = 0;
    let subtotal = 0;

    for (const line of params.lines) {
        const unitRaw = line.priceOverrideCents ?? line.basePriceCents;
        const unitDiscount =
            line.discountPercent > 0 ? Math.round((unitRaw * line.discountPercent) / 100) : 0;
        const unitFinal = Math.max(0, unitRaw - unitDiscount);

        subtotalBeforeProductDiscount += unitRaw * line.quantity;
        productDiscountTotal += unitDiscount * line.quantity;
        subtotal += unitFinal * line.quantity;
    }

    let promoDiscount = 0;
    let freeShippingByPromo = false;

    if (params.promo && subtotal >= params.promo.minOrderAmount) {
        if (params.promo.type === PromoType.PERCENT) {
            promoDiscount = Math.round((subtotal * params.promo.value) / 100);
        } else if (params.promo.type === PromoType.FIXED) {
            promoDiscount = Math.min(subtotal, params.promo.value);
        } else if (params.promo.type === PromoType.FREE_SHIPPING) {
            freeShippingByPromo = true;
        }
    }

    const afterPromo = Math.max(0, subtotal - promoDiscount);

    let firstOrderDiscount = 0;
    const canApplyFirstOrder = params.isFirstOrder && (stackable || !params.promo || promoDiscount === 0);
    if (canApplyFirstOrder && afterPromo > 0) {
        firstOrderDiscount = Math.round((afterPromo * firstOrderPercent) / 100);
    }

    const afterDiscounts = Math.max(0, afterPromo - firstOrderDiscount);

    const freeByThreshold = afterDiscounts >= params.freeShippingThresholdCents;
    const shippingCost =
        afterDiscounts === 0 || freeByThreshold || freeShippingByPromo ? 0 : params.shippingPriceCents;

    const beforeGiftCard = afterDiscounts + shippingCost;
    const giftCardDiscount = params.giftCardBalanceCents
        ? Math.min(beforeGiftCard, params.giftCardBalanceCents)
        : 0;

    const total = Math.max(0, beforeGiftCard - giftCardDiscount);

    return {
        subtotalBeforeProductDiscount,
        productDiscountTotal,
        subtotal,
        promoDiscount,
        firstOrderDiscount,
        giftCardDiscount,
        shippingCost,
        total,
    };
}
