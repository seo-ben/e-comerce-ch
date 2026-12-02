import { Body, Controller, Get, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MailService } from '@/mail/mail.service';
import { PrismaService } from '@/prisma/prisma.service';
import { RedisService } from '@/redis/redis.service';

@ApiTags('CMS & Public Config')
@Controller()
export class CmsController {
    constructor(
        private prisma: PrismaService,
        private redis: RedisService,
        private mailService: MailService,
    ) {}

    @Get('pages/:slug')
    async getPage(@Param('slug') slug: string, @Query('locale') locale = 'FR') {
        const page = await this.prisma.page.findUnique({
            where: { slug_locale: { slug, locale: locale.toUpperCase() } },
        });
        if (!page) throw new NotFoundException({ code: 'PAGE_NOT_FOUND', message: 'Page introuvable.' });
        return page;
    }

    @Get('faq')
    getFaq() {
        return this.prisma.faqItem.findMany({ orderBy: { position: 'asc' } });
    }

    @Get('marquee')
    getMarquee() {
        return this.prisma.marqueeItem.findMany({
            where: { isActive: true },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
        });
    }

    @Post('contact')
    async submitContact(@Body() body: { name: string; email: string; subject: string; message: string }) {
        const msg = await this.prisma.contactMessage.create({ data: body });
        await this.mailService.sendTemplate(body.email, 'contact-reply', { name: body.name });
        return msg;
    }

    @Post('newsletter/subscribe')
    async subscribeNewsletter(@Body('email') email: string) {
        const sub = await this.prisma.newsletterSubscriber.upsert({
            where: { email: email.toLowerCase() },
            update: { consentAt: new Date() },
            create: { email: email.toLowerCase() },
        });
        await this.mailService.sendTemplate(sub.email, 'newsletter-double-optin', {});
        return { subscribed: true, email: sub.email };
    }

    @Get('config/public')
    async getPublicConfig() {
        const cached = await this.redis.get('config:public');
        if (cached) return cached;
        const cfg = {
            currency: 'EUR',
            defaultLocale: 'FR',
            supportedLocales: ['FR', 'EN'],
            firstOrderDiscountPercent: Number(process.env.FIRST_ORDER_DISCOUNT_PERCENT || 15),
            shippingCostCents: Number(process.env.DEFAULT_SHIPPING_COST_CENTS || 490),
            freeShippingThresholdCents: Number(process.env.FREE_SHIPPING_THRESHOLD_CENTS || 12000),
            returnWindowDays: Number(process.env.RETURN_WINDOW_DAYS || 14),
        };
        await this.redis.set('config:public', cfg, 600);
        return cfg;
    }
}
