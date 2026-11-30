import { Body, Controller, Get, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import * as crypto from 'crypto';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { MailService } from '@/mail/mail.service';
import { PrismaService } from '@/prisma/prisma.service';

@ApiTags('GiftCards')
@Controller()
export class GiftCardsController {
    constructor(
        private prisma: PrismaService,
        private mailService: MailService,
    ) {}

    @Post('gift-cards/purchase')
    @UseGuards(OptionalJwtAuthGuard)
    @ApiBearerAuth()
    async purchase(
        @CurrentUser() user: AuthUserPayload | null,
        @Body() body: { amountCents: number; recipientEmail: string; message?: string },
    ) {
        const code = `SM-GIFT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const gc = await this.prisma.giftCard.create({
            data: {
                code,
                initialAmount: body.amountCents,
                balance: body.amountCents,
                purchasedByUserId: user?.sub ?? null,
                recipientEmail: body.recipientEmail.toLowerCase(),
                message: body.message,
                expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
            },
        });
        await this.mailService.sendTemplate(gc.recipientEmail, 'gift-card', {
            code: gc.code,
            amount: (gc.initialAmount / 100).toFixed(2),
            message: gc.message || '',
        });
        return gc;
    }

    @Get('gift-cards/:code/balance')
    async getBalance(@Param('code') code: string) {
        const gc = await this.prisma.giftCard.findUnique({ where: { code: code.toUpperCase() } });
        if (!gc) throw new NotFoundException({ code: 'GIFTCARD_NOT_FOUND', message: 'Carte cadeau introuvable.' });
        return { code: gc.code, balance: gc.balance, expiresAt: gc.expiresAt };
    }

    @Get('me/gift-cards')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    myGiftCards(@CurrentUser() user: AuthUserPayload) {
        return this.prisma.giftCard.findMany({
            where: { OR: [{ purchasedByUserId: user.sub }, { recipientEmail: user.email }] },
            orderBy: { createdAt: 'desc' },
        });
    }
}
