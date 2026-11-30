import { Body, Controller, Get, Param, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@Controller()
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) {}

    @Get('shipping-methods')
    getShippingMethods() {
        return this.ordersService.getShippingMethods();
    }

    @Get('orders/track')
    trackPublic(@Query('number') number: string, @Query('email') email: string) {
        return this.ordersService.trackPublic(number, email);
    }

    @Get('orders')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    list(@CurrentUser() user: AuthUserPayload) {
        return this.ordersService.listUserOrders(user.sub);
    }

    @Get('orders/:number')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    getOne(@Param('number') number: string, @CurrentUser() user: AuthUserPayload) {
        return this.ordersService.getOrderByNumber(number, user.sub);
    }

    @Post('orders/:number/cancel')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    cancel(@Param('number') number: string, @CurrentUser() user: AuthUserPayload) {
        return this.ordersService.cancelOrder(number, user.sub);
    }

    @Post('orders/:number/return')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    requestReturn(
        @Param('number') number: string,
        @CurrentUser() user: AuthUserPayload,
        @Body() body: { orderItemId: string; reason: string },
    ) {
        return this.ordersService.requestReturn(number, user.sub, body.orderItemId, body.reason);
    }

    @Get('returns')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    listReturns(@CurrentUser() user: AuthUserPayload) {
        return this.ordersService.listUserReturns(user.sub);
    }

    @Get('orders/:number/invoice')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    async invoice(@Param('number') number: string, @CurrentUser() user: AuthUserPayload, @Res() res: Response) {
        const pdf = await this.ordersService.generateInvoicePdf(number, user.sub);
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="facture-${number}.pdf"`,
        });
        res.send(pdf);
    }
}
