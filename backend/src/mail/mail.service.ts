import { Injectable, Logger } from '@nestjs/common';
import * as Handlebars from 'handlebars';
import * as nodemailer from 'nodemailer';

export type EmailTemplateKey =
    | 'welcome'
    | 'reset-password'
    | 'order-confirmation'
    | 'order-shipped'
    | 'order-delivered'
    | 'return-refunded'
    | 'gift-card'
    | 'abandoned-cart'
    | 'newsletter-double-optin'
    | 'contact-reply';

const TEMPLATES: Record<EmailTemplateKey, { fr: { subject: string; body: string }; en: { subject: string; body: string } }> = {
    welcome: {
        fr: {
            subject: 'Bienvenue chez Supermade — Vérifiez votre e-mail',
            body: '<h1>Bienvenue {{firstName}} !</h1><p>Cliquez ici pour vérifier votre compte : <a href="{{verifyUrl}}">{{verifyUrl}}</a></p>',
        },
        en: {
            subject: 'Welcome to Supermade — Verify your email',
            body: '<h1>Welcome {{firstName}}!</h1><p>Verify your account here: <a href="{{verifyUrl}}">{{verifyUrl}}</a></p>',
        },
    },
    'reset-password': {
        fr: {
            subject: 'Réinitialisation de votre mot de passe Supermade',
            body: '<p>Votre jeton de réinitialisation : <strong>{{token}}</strong></p>',
        },
        en: {
            subject: 'Reset your Supermade password',
            body: '<p>Your reset token: <strong>{{token}}</strong></p>',
        },
    },
    'order-confirmation': {
        fr: {
            subject: 'Confirmation de commande {{orderNumber}}',
            body: '<h1>Merci pour votre commande {{orderNumber}}</h1><p>Total : {{total}} EUR.</p>',
        },
        en: {
            subject: 'Order confirmation {{orderNumber}}',
            body: '<h1>Thank you for your order {{orderNumber}}</h1><p>Total: {{total}} EUR.</p>',
        },
    },
    'order-shipped': {
        fr: {
            subject: 'Votre commande {{orderNumber}} est en route',
            body: '<p>Suivi : {{trackingNumber}} ({{carrier}})</p>',
        },
        en: {
            subject: 'Your order {{orderNumber}} has shipped',
            body: '<p>Tracking: {{trackingNumber}} ({{carrier}})</p>',
        },
    },
    'order-delivered': {
        fr: {
            subject: 'Commande {{orderNumber}} livrée',
            body: '<p>Votre colis est arrivé. Vous disposez de 14 jours pour tout retour ou échange.</p>',
        },
        en: {
            subject: 'Order {{orderNumber}} delivered',
            body: '<p>Your package has arrived. You have 14 days for returns or exchanges.</p>',
        },
    },
    'return-refunded': {
        fr: {
            subject: 'Remboursement effectué pour {{orderNumber}}',
            body: '<p>Votre retour a été validé et remboursé.</p>',
        },
        en: {
            subject: 'Refund processed for {{orderNumber}}',
            body: '<p>Your return has been approved and refunded.</p>',
        },
    },
    'gift-card': {
        fr: {
            subject: 'Vous avez reçu une carte cadeau Supermade !',
            body: '<p>Code : <strong>{{code}}</strong> — Montant : {{amount}} EUR</p><p>{{message}}</p>',
        },
        en: {
            subject: 'You received a Supermade gift card!',
            body: '<p>Code: <strong>{{code}}</strong> — Amount: {{amount}} EUR</p><p>{{message}}</p>',
        },
    },
    'abandoned-cart': {
        fr: {
            subject: 'Votre panier Supermade vous attend',
            body: '<p>Finalisez votre commande avec -15 % sur votre première commande.</p>',
        },
        en: {
            subject: 'Your Supermade cart is waiting',
            body: '<p>Complete your order with 15% off your first order.</p>',
        },
    },
    'newsletter-double-optin': {
        fr: {
            subject: 'Confirmez votre inscription à la newsletter Supermade',
            body: '<p>Merci pour votre inscription aux drops Supermade.</p>',
        },
        en: {
            subject: 'Confirm your Supermade newsletter subscription',
            body: '<p>Thank you for subscribing to Supermade drops.</p>',
        },
    },
    'contact-reply': {
        fr: {
            subject: 'Réponse à votre message — Supermade Studio',
            body: '<p>Bonjour {{name}}, nous avons bien reçu votre demande.</p>',
        },
        en: {
            subject: 'Reply to your inquiry — Supermade Studio',
            body: '<p>Hi {{name}}, we received your message.</p>',
        },
    },
};

@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);
    private transporter: nodemailer.Transporter | null = null;

    constructor() {
        if (process.env.NODE_ENV !== 'test' && process.env.MAIL_HOST) {
            this.transporter = nodemailer.createTransport({
                host: process.env.MAIL_HOST,
                port: Number(process.env.MAIL_PORT || 1025),
                auth: process.env.MAIL_USER
                    ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
                    : undefined,
            });
        }
    }

    async sendTemplate(
        to: string,
        template: EmailTemplateKey,
        context: Record<string, unknown>,
        locale: 'FR' | 'EN' = 'FR',
    ): Promise<void> {
        const lang = locale === 'EN' ? 'en' : 'fr';
        const tpl = TEMPLATES[template][lang];
        const subject = Handlebars.compile(tpl.subject)(context);
        const html = Handlebars.compile(tpl.body)(context);

        if (!this.transporter) {
            this.logger.debug(`[Mail Mock] To=${to} Subject="${subject}"`);
            return;
        }

        await this.transporter
            .sendMail({
                from: process.env.MAIL_FROM || 'Supermade <studio@supermade.store>',
                to,
                subject,
                html,
            })
            .catch((err) => {
                this.logger.warn(`Failed sending email to ${to}: ${err.message}`);
            });
    }
}
