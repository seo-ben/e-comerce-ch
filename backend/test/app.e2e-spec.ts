import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { OrderStatus, PromoType, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import * as cookieParser from 'cookie-parser';
import * as request from 'supertest';
import { AppModule } from '@/app.module';
import { AllExceptionsFilter } from '@/common/filters/http-exception.filter';
import { PrismaService } from '@/prisma/prisma.service';

describe('Supermade API E2E (register -> cart -> promo -> checkout -> webhook -> paid)', () => {
    let app: INestApplication;
    const state = {
        users: [] as Array<Record<string, unknown>>,
        carts: [] as Array<Record<string, unknown>>,
        cartItems: [] as Array<Record<string, unknown>>,
        orders: [] as Array<Record<string, unknown>>,
        variants: [
            {
                id: 'var-1',
                productId: 'prod-1',
                sku: 'HO-001-M',
                colorName: 'Noir',
                colorHex: '#111111',
                size: 'M',
                priceOverride: null,
                stock: 12,
                reservedStock: 0,
                isActive: true,
                product: {
                    id: 'prod-1',
                    sku: 'HO-001',
                    slug: 'haut-femme',
                    name: { fr: 'Haut Femme', en: 'Women Top' },
                    categoryId: 'cat-1',
                    basePrice: 9000,
                    discountPercent: 15,
                    isActive: true,
                    images: [{ url: 'https://example.com/ho-001.jpg', isPrimary: true }],
                },
            },
        ],
        promoCodes: [
            {
                id: 'promo-1',
                code: 'PROMO10',
                type: PromoType.PERCENT,
                value: 10,
                minOrderAmount: 0,
                maxUses: 100,
                maxUsesPerUser: 5,
                usedCount: 0,
                startsAt: null,
                endsAt: null,
                firstOrderOnly: false,
                isActive: true,
                appliesToCategoryIds: [],
            },
        ],
    };

    const mockPrisma = {
        $connect: jest.fn(),
        $disconnect: jest.fn(),
        $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma)),
        user: {
            findUnique: jest.fn(async ({ where }: { where: { email?: string; id?: string } }) =>
                state.users.find((u) => (where.email ? u.email === where.email : u.id === where.id)) ?? null,
            ),
            create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
                const u = {
                    id: `usr-${state.users.length + 1}`,
                    role: UserRole.CUSTOMER,
                    locale: 'FR',
                    isFirstOrderDone: false,
                    loyaltyPoints: 0,
                    isActive: true,
                    deletedAt: null,
                    failedLoginCount: 0,
                    lockedUntil: null,
                    ...data,
                };
                state.users.push(u);
                return u;
            }),
            update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
                const u = state.users.find((x) => x.id === where.id);
                if (u) Object.assign(u, data);
                return u;
            }),
        },
        productVariant: {
            findUnique: jest.fn(async ({ where }: { where: { id: string } }) =>
                state.variants.find((v) => v.id === where.id) ?? null,
            ),
            updateMany: jest.fn(async ({ where }: { where: { id: string; stock: { gte: number } } }) => {
                const v = state.variants.find((x) => x.id === where.id && x.stock >= where.stock.gte);
                if (!v) return { count: 0 };
                v.reservedStock += 1;
                return { count: 1 };
            }),
            update: jest.fn(async ({ where }: { where: { id: string } }) => state.variants.find((x) => x.id === where.id)),
        },
        product: { update: jest.fn(async () => ({})) },
        stockReservation: { create: jest.fn(async () => ({})) },
        shippingMethod: {
            findFirst: jest.fn(async () => ({ id: 'ship-1', name: 'Standard', price: 490, freeThreshold: 12000 })),
            findUnique: jest.fn(async () => ({ id: 'ship-1', name: 'Standard', price: 490, freeThreshold: 12000 })),
        },
        promoCode: {
            findUnique: jest.fn(async ({ where }: { where: { code: string } }) =>
                state.promoCodes.find((p) => p.code === where.code) ?? null,
            ),
        },
        promoRedemption: { count: jest.fn(async () => 0) },
        cart: {
            findFirst: jest.fn(async ({ where }: { where: { userId?: string } }) => {
                const c = state.carts.find((x) => x.userId === where.userId);
                if (!c) return null;
                return {
                    ...c,
                    promoCode: state.promoCodes.find((p) => p.id === c.promoCodeId) ?? null,
                    giftCard: null,
                    items: state.cartItems
                        .filter((i) => i.cartId === c.id)
                        .map((i) => ({ ...i, variant: state.variants.find((v) => v.id === i.variantId) })),
                };
            }),
            create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
                const c = { id: `cart-${state.carts.length + 1}`, promoCodeId: null, giftCardId: null, ...data };
                state.carts.push(c);
                return { ...c, promoCode: null, giftCard: null, items: [] };
            }),
            update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
                const c = state.carts.find((x) => x.id === where.id);
                if (c) Object.assign(c, data);
                return c;
            }),
        },
        cartItem: {
            create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
                const item = { id: `ci-${state.cartItems.length + 1}`, ...data };
                state.cartItems.push(item);
                return item;
            }),
            update: jest.fn(async () => ({})),
        },
        order: {
            create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
                const o = { id: `ord-${state.orders.length + 1}`, ...data, items: [] };
                state.orders.push(o);
                return o;
            }),
            findUnique: jest.fn(async ({ where }: { where: { paymentIntentId?: string; number?: string } }) =>
                state.orders.find((o) =>
                    where.paymentIntentId ? o.paymentIntentId === where.paymentIntentId : o.number === where.number,
                ) ?? null,
            ),
            update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
                const o = state.orders.find((x) => x.id === where.id);
                if (o) Object.assign(o, data);
                return o;
            }),
        },
        loyaltyTransaction: { create: jest.fn(async () => ({})) },
        tombolaCampaign: { findFirst: jest.fn(async () => null) },
    };

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
            .overrideProvider(PrismaService)
            .useValue(mockPrisma)
            .compile();

        app = moduleRef.createNestApplication({ rawBody: true });
        app.use(cookieParser());
        app.setGlobalPrefix('api/v1', { exclude: ['health'] });
        app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
        app.useGlobalFilters(new AllExceptionsFilter());
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it('completes full purchase flow: register -> add cart -> promo -> checkout -> stripe webhook', async () => {
        // 1. Register
        const regRes = await request(app.getHttpServer())
            .post('/api/v1/auth/register')
            .send({
                email: 'e2e@supermade.store',
                password: 'Password2026!',
                firstName: 'E2E',
                lastName: 'Tester',
            })
            .expect(201);

        const token = regRes.body.accessToken as string;
        expect(token).toBeDefined();

        // 2. Add item to cart
        await request(app.getHttpServer())
            .post('/api/v1/cart/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ variantId: 'var-1', quantity: 1 })
            .expect(201);

        // 3. Apply promo code
        const promoRes = await request(app.getHttpServer())
            .post('/api/v1/cart/promo')
            .set('Authorization', `Bearer ${token}`)
            .send({ code: 'PROMO10' })
            .expect(201);

        expect(promoRes.body.pricing.promoDiscount).toBe(765);

        // 4. Checkout
        const checkoutRes = await request(app.getHttpServer())
            .post('/api/v1/checkout')
            .set('Authorization', `Bearer ${token}`)
            .send({
                email: 'e2e@supermade.store',
                shippingAddress: {
                    fullName: 'E2E Tester',
                    line1: '10 Rue de Rivoli',
                    city: 'Paris',
                    postalCode: '75001',
                    country: 'FR',
                    phone: '+33600000000',
                },
            })
            .expect(201);

        const paymentIntentId = checkoutRes.body.order.paymentIntentId as string;
        expect(checkoutRes.body.order.status).toBe(OrderStatus.PENDING);

        // 5. Stripe Webhook -> PAID
        await request(app.getHttpServer())
            .post('/api/v1/webhooks/stripe')
            .send({ type: 'payment_intent.succeeded', data: { object: { id: paymentIntentId } } })
            .expect(201);

        const updatedOrder = state.orders.find((o) => o.paymentIntentId === paymentIntentId);
        expect(updatedOrder?.status).toBe(OrderStatus.PAID);
        expect(argon2).toBeDefined();
    });
});
