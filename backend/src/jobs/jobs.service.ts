import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class JobsService {
    private readonly logger = new Logger(JobsService.name);

    constructor(private prisma: PrismaService) {}

    /**
     * Releases expired stock reservations (15 min TTL) atomically.
     */
    async releaseExpiredStockReservations(): Promise<number> {
        const now = new Date();
        const expired = await this.prisma.stockReservation.findMany({
            where: { expiresAt: { lt: now } },
        });

        for (const res of expired) {
            await this.prisma.$transaction(async (tx) => {
                await tx.productVariant.update({
                    where: { id: res.variantId },
                    data: { reservedStock: { decrement: res.quantity } },
                });
                await tx.stockReservation.delete({ where: { id: res.id } });
            });
        }

        if (expired.length > 0) {
            this.logger.log(`Released ${expired.length} expired stock reservations.`);
        }
        return expired.length;
    }

    /**
     * Cleans up expired password reset tokens.
     */
    async cleanupExpiredTokens(): Promise<number> {
        const res = await this.prisma.user.updateMany({
            where: { resetTokenExp: { lt: new Date() } },
            data: { resetToken: null, resetTokenExp: null },
        });
        return res.count;
    }
}
