import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { CartModule } from './cart/cart.module';
import { CatalogModule } from './catalog/catalog.module';
import { CheckoutModule } from './checkout/checkout.module';
import { CmsModule } from './cms/cms.module';
import { GiftCardsModule } from './giftcards/giftcards.module';
import { JobsModule } from './jobs/jobs.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { MailModule } from './mail/mail.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { PrismaModule } from './prisma/prisma.module';
import { PromoModule } from './promo/promo.module';
import { RedisModule } from './redis/redis.module';
import { TombolaModule } from './tombola/tombola.module';
import { UploadsModule } from './uploads/uploads.module';
import { UsersModule } from './users/users.module';
import { WishlistModule } from './wishlist/wishlist.module';

@Controller('health')
class HealthController {
    @Get()
    check() {
        return { status: 'ok', service: 'supermade-api', timestamp: new Date().toISOString() };
    }
}

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        LoggerModule.forRoot({
            pinoHttp: {
                level: process.env.NODE_ENV === 'production' ? 'info' : 'silent',
            },
        }),
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
        PrismaModule,
        RedisModule,
        MailModule,
        AuthModule,
        UsersModule,
        CatalogModule,
        PromoModule,
        CartModule,
        WishlistModule,
        PaymentsModule,
        OrdersModule,
        CheckoutModule,
        GiftCardsModule,
        LoyaltyModule,
        TombolaModule,
        CmsModule,
        UploadsModule,
        JobsModule,
        AdminModule,
    ],
    controllers: [HealthController],
    providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
