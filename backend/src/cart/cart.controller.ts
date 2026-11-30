import { Body, Controller, Delete, Get, Param, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CartService } from './cart.service';
import { AddCartItemDto, ApplyGiftCardDto, ApplyPromoDto, UpdateCartItemDto } from './dto/cart.dto';

@ApiTags('Cart')
@UseGuards(OptionalJwtAuthGuard)
@ApiBearerAuth()
@Controller('cart')
export class CartController {
    constructor(private readonly cartService: CartService) {}

    @Get()
    @ApiOperation({ summary: 'Récupérer le panier (invité ou connecté)' })
    async getCart(@CurrentUser() user: AuthUserPayload | null, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const result = await this.cartService.getSummary(user?.sub ?? null, req.cookies?.cart_sid ?? null);
        this.ensureSessionCookie(res, user, result.sessionId);
        return result;
    }

    @Get('summary')
    @ApiOperation({ summary: 'Récapitulatif calculé côté serveur (source unique de vérité)' })
    async getSummary(@CurrentUser() user: AuthUserPayload | null, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const result = await this.cartService.getSummary(user?.sub ?? null, req.cookies?.cart_sid ?? null);
        this.ensureSessionCookie(res, user, result.sessionId);
        return result;
    }

    @Post('items')
    async addItem(
        @CurrentUser() user: AuthUserPayload | null,
        @Req() req: Request,
        @Res({ passthrough: true }) res: Response,
        @Body() dto: AddCartItemDto,
    ) {
        const result = await this.cartService.addItem(user?.sub ?? null, req.cookies?.cart_sid ?? null, dto);
        this.ensureSessionCookie(res, user, result.sessionId);
        return result;
    }

    @Patch('items/:id')
    async updateItem(
        @CurrentUser() user: AuthUserPayload | null,
        @Req() req: Request,
        @Param('id') id: string,
        @Body() dto: UpdateCartItemDto,
    ) {
        return this.cartService.updateItem(user?.sub ?? null, req.cookies?.cart_sid ?? null, id, dto);
    }

    @Delete('items/:id')
    async removeItem(@CurrentUser() user: AuthUserPayload | null, @Req() req: Request, @Param('id') id: string) {
        return this.cartService.removeItem(user?.sub ?? null, req.cookies?.cart_sid ?? null, id);
    }

    @Delete()
    async clearCart(@CurrentUser() user: AuthUserPayload | null, @Req() req: Request) {
        return this.cartService.clearCart(user?.sub ?? null, req.cookies?.cart_sid ?? null);
    }

    @Post('promo')
    async applyPromo(@CurrentUser() user: AuthUserPayload | null, @Req() req: Request, @Body() dto: ApplyPromoDto) {
        return this.cartService.applyPromo(user?.sub ?? null, req.cookies?.cart_sid ?? null, dto.code);
    }

    @Delete('promo')
    async removePromo(@CurrentUser() user: AuthUserPayload | null, @Req() req: Request) {
        return this.cartService.removePromo(user?.sub ?? null, req.cookies?.cart_sid ?? null);
    }

    @Post('gift-card')
    async applyGiftCard(@CurrentUser() user: AuthUserPayload | null, @Req() req: Request, @Body() dto: ApplyGiftCardDto) {
        return this.cartService.applyGiftCard(user?.sub ?? null, req.cookies?.cart_sid ?? null, dto.code);
    }

    private ensureSessionCookie(res: Response, user: AuthUserPayload | null, sessionId: string | null) {
        if (!user && sessionId) {
            res.cookie('cart_sid', sessionId, {
                httpOnly: true,
                sameSite: 'lax',
                maxAge: 30 * 24 * 3600 * 1000,
            });
        }
    }
}
