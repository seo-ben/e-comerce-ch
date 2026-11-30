import { PromoType } from '@prisma/client';
import { calculateOrderPricing } from './pricing.util';

describe('calculateOrderPricing (integer cents, single source of truth)', () => {
    it('applies product discount, first-order 15%, and shipping under threshold', () => {
        // Haut Femme HO-001: 90€ (9000 cents), -15% -> 7650 cents
        // First order -15%: 7650 * 0.15 = 1148 cents -> 6502 cents (< 12000 threshold -> +490 shipping)
        const result = calculateOrderPricing({
            lines: [{ basePriceCents: 9000, discountPercent: 15, quantity: 1 }],
            isFirstOrder: true,
            shippingPriceCents: 490,
            freeShippingThresholdCents: 12000,
        });

        expect(result.subtotalBeforeProductDiscount).toBe(9000);
        expect(result.productDiscountTotal).toBe(1350);
        expect(result.subtotal).toBe(7650);
        expect(result.firstOrderDiscount).toBe(1148);
        expect(result.shippingCost).toBe(490);
        expect(result.total).toBe(6992);
    });

    it('grants free shipping above threshold and respects non-stackable promo rule', () => {
        const result = calculateOrderPricing({
            lines: [{ basePriceCents: 15000, discountPercent: 0, quantity: 1 }],
            promo: { type: PromoType.PERCENT, value: 10, minOrderAmount: 5000 },
            isFirstOrder: true,
            firstOrderStackableWithPromo: false,
            shippingPriceCents: 490,
            freeShippingThresholdCents: 12000,
        });

        expect(result.promoDiscount).toBe(1500);
        expect(result.firstOrderDiscount).toBe(0);
        expect(result.shippingCost).toBe(0);
        expect(result.total).toBe(13500);
    });

    it('applies FREE_SHIPPING promo and gift card balance', () => {
        const result = calculateOrderPricing({
            lines: [{ basePriceCents: 6000, discountPercent: 0, quantity: 1 }],
            promo: { type: PromoType.FREE_SHIPPING, value: 0, minOrderAmount: 0 },
            isFirstOrder: false,
            giftCardBalanceCents: 2000,
            shippingPriceCents: 490,
            freeShippingThresholdCents: 12000,
        });

        expect(result.shippingCost).toBe(0);
        expect(result.giftCardDiscount).toBe(2000);
        expect(result.total).toBe(4000);
    });
});
