import { Body, Controller, Headers, Post, RawBodyRequest, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CheckoutService } from './checkout.service';
import { BuyNowDto, CheckoutDto } from './dto/checkout.dto';

@ApiTags('Checkout & Webhooks')
@Controller()
export class CheckoutController {
    constructor(private readonly checkoutService: CheckoutService) {}

    @Post('checkout')
    @UseGuards(OptionalJwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Créer une commande PENDING + PaymentIntent Stripe' })
    checkout(
        @CurrentUser() user: AuthUserPayload | null,
        @Req() req: Request,
        @Body() dto: CheckoutDto,
    ) {
        return this.checkoutService.checkout(user?.sub ?? null, req.cookies?.cart_sid ?? null, dto);
    }

    @Post('orders/buy-now')
    @UseGuards(OptionalJwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Achat immédiat d’une variante' })
    buyNow(@CurrentUser() user: AuthUserPayload | null, @Body() dto: BuyNowDto) {
        return this.checkoutService.buyNow(user?.sub ?? null, dto);
    }

    @Post('webhooks/stripe')
    @ApiOperation({ summary: 'Webhook Stripe (signature vérifiée, idempotent)' })
    stripeWebhook(
        @Req() req: RawBodyRequest<Request>,
        @Headers('stripe-signature') signature = '',
    ) {
        const raw = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
        return this.checkoutService.handleStripeWebhook(raw, signature);
    }
}
