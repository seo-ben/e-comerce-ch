import { BadRequestException, Injectable } from '@nestjs/common';
import { PromoCode } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class PromoService {
    constructor(private prisma: PrismaService) {}

    async validatePromoCode(params: {
        code: string;
        userId?: string | null;
        subtotalCents: number;
        categoryIds: string[];
        isFirstOrder: boolean;
    }): Promise<PromoCode> {
        const promo = await this.prisma.promoCode.findUnique({
            where: { code: params.code.trim().toUpperCase() },
        });

        if (!promo || !promo.isActive) {
            throw new BadRequestException({ code: 'PROMO_INVALID', message: 'Code promo invalide ou inactif.' });
        }

        const now = new Date();
        if (promo.startsAt && promo.startsAt > now) {
            throw new BadRequestException({ code: 'PROMO_NOT_STARTED', message: 'Ce code promo n’est pas encore actif.' });
        }
        if (promo.endsAt && promo.endsAt < now) {
            throw new BadRequestException({ code: 'PROMO_EXPIRED', message: 'Ce code promo a expiré.' });
        }
        if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
            throw new BadRequestException({ code: 'PROMO_MAX_USES', message: 'Ce code promo a atteint sa limite.' });
        }
        if (promo.firstOrderOnly && !params.isFirstOrder) {
            throw new BadRequestException({
                code: 'PROMO_FIRST_ORDER_ONLY',
                message: 'Ce code est réservé à la première commande.',
            });
        }
        if (params.subtotalCents < promo.minOrderAmount) {
            throw new BadRequestException({
                code: 'PROMO_MIN_ORDER',
                message: `Montant minimum requis : ${(promo.minOrderAmount / 100).toFixed(2)} €.`,
            });
        }
        const categoryFilter = Array.isArray(promo.appliesToCategoryIds)
            ? (promo.appliesToCategoryIds as string[])
            : [];
        if (categoryFilter.length > 0) {
            const matches = params.categoryIds.some((id) => categoryFilter.includes(id));
            if (!matches) {
                throw new BadRequestException({
                    code: 'PROMO_CATEGORY_MISMATCH',
                    message: 'Ce code ne s’applique pas aux articles de votre panier.',
                });
            }
        }
        if (promo.maxUsesPerUser !== null && params.userId) {
            const userUses = await this.prisma.promoRedemption.count({
                where: { promoCodeId: promo.id, userId: params.userId },
            });
            if (userUses >= promo.maxUsesPerUser) {
                throw new BadRequestException({
                    code: 'PROMO_USER_LIMIT',
                    message: 'Vous avez déjà utilisé ce code promo.',
                });
            }
        }

        return promo;
    }
}
