import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class WishlistService {
    constructor(private prisma: PrismaService) {}

    async getWishlist(userId: string) {
        return this.prisma.wishlistItem.findMany({
            where: { userId },
            include: {
                product: {
                    include: { images: { where: { isPrimary: true }, take: 1 }, variants: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async add(userId: string, productId: string) {
        await this.prisma.wishlistItem.upsert({
            where: { userId_productId: { userId, productId } },
            update: {},
            create: { userId, productId },
        });
        return this.getWishlist(userId);
    }

    async remove(userId: string, productId: string) {
        await this.prisma.wishlistItem.deleteMany({
            where: { userId, productId },
        });
        return this.getWishlist(userId);
    }

    async mergeGuestWishlist(userId: string, productIds: string[]) {
        for (const productId of productIds) {
            await this.prisma.wishlistItem.upsert({
                where: { userId_productId: { userId, productId } },
                update: {},
                create: { userId, productId },
            });
        }
        return this.getWishlist(userId);
    }
}
