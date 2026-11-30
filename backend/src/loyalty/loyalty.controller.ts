import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { PrismaService } from '@/prisma/prisma.service';

@ApiTags('Loyalty (Club)')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@Controller('me/loyalty')
export class LoyaltyController {
    constructor(private prisma: PrismaService) {}

    @Get()
    async getLoyalty(@CurrentUser() user: AuthUserPayload) {
        const [u, transactions] = await Promise.all([
            this.prisma.user.findUnique({
                where: { id: user.sub },
                select: { loyaltyPoints: true, memberTier: true },
            }),
            this.prisma.loyaltyTransaction.findMany({
                where: { userId: user.sub },
                orderBy: { createdAt: 'desc' },
            }),
        ]);
        return {
            points: u?.loyaltyPoints ?? 0,
            tier: u?.memberTier ?? 'STANDARD',
            transactions,
        };
    }
}
