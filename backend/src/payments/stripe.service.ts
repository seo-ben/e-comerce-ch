import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
    private stripe: Stripe | null = null;

    constructor() {
        const key = process.env.STRIPE_SECRET_KEY;
        if (key && !key.includes('replace_me')) {
            this.stripe = new Stripe(key);
        }
    }

    async createPaymentIntent(params: {
        amountCents: number;
        currency: string;
        orderNumber: string;
        email: string;
    }) {
        if (!this.stripe) {
            return {
                id: `pi_mock_${Date.now()}`,
                clientSecret: `pi_mock_secret_${Date.now()}`,
            };
        }
        const intent = await this.stripe.paymentIntents.create({
            amount: params.amountCents,
            currency: params.currency.toLowerCase(),
            receipt_email: params.email,
            metadata: { orderNumber: params.orderNumber },
        });
        return { id: intent.id, clientSecret: intent.client_secret };
    }

    constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
        const secret = process.env.STRIPE_WEBHOOK_SECRET || '';
        if (!this.stripe || !secret || secret.includes('replace_me')) {
            return JSON.parse(rawBody.toString('utf8')) as Stripe.Event;
        }
        return this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    }

    async refundPaymentIntent(paymentIntentId: string, amountCents?: number) {
        if (!this.stripe || paymentIntentId.startsWith('pi_mock_')) {
            return { id: `re_mock_${Date.now()}`, status: 'succeeded' };
        }
        return this.stripe.refunds.create({
            payment_intent: paymentIntentId,
            ...(amountCents ? { amount: amountCents } : {}),
        });
    }
}
