import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { PrismaService } from '@/prisma/prisma.service';

@ApiTags('Tombola')
@Controller('tombola')
export class TombolaController {
    constructor(private prisma: PrismaService) {}

    @Get('current')
    getCurrentCampaign() {
        return this.prisma.tombolaCampaign.findFirst({
            where: { isActive: true },
            orderBy: { startsAt: 'desc' },
        });
    }

    @Get('my-entries')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    getMyEntries(@CurrentUser() user: AuthUserPayload) {
        return this.prisma.tombolaEntry.findMany({
            where: { userId: user.sub },
            include: { campaign: true },
            orderBy: { createdAt: 'desc' },
        });
    }
}
