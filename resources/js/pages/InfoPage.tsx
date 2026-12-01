import { Link } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';
import { StoreLayout } from '@/components/store/StoreLayout';
import { ApiError, apiFetch } from '@/lib/api';
import { STORE_CONFIG, formatCents } from '@/types/store';

export type InfoPageSlug =
    | 'suivi-commande'
    | 'contact'
    | 'faq'
    | 'livraison'
    | 'retours'
    | 'confidentialite'
    | 'conditions'
    | 'club-membres'
    | 'carte-cadeau'
    | 'tombola';

interface InfoPageProps {
    pageKey: InfoPageSlug;
}

const INFO_CONTENT: Record<
    InfoPageSlug,
    { title: string; subtitle: string; body: string[]; highlights?: string[] }
> = {
    'suivi-commande': {
        title: 'SUIVI DE COMMANDE',
        subtitle: 'Suivez l’acheminement de votre colis Supermade en temps réel.',
        body: [
            'Saisissez votre numéro de commande et votre e-mail pour consulter l’état réel de votre commande.',
        ],
        highlights: [
            `Délai d’expédition moyen : ${STORE_CONFIG.estimatedDelivery}`,
            'Notification automatique par e-mail à chaque étape',
        ],
    },
    contact: {
        title: 'NOUS CONTACTER',
        subtitle: 'Notre équipe studio répond sous 24 h ouvrées.',
        body: ['Envoyez-nous un message directement via ce formulaire.'],
    },
    faq: {
        title: 'QUESTIONS FRÉQUENTES',
        subtitle: 'Tout savoir sur nos coupes, matières et commandes.',
        body: [
            'Comment taillent les pièces Oversize ? Prenez votre taille habituelle pour le volume pensé par le studio, ou une taille en dessous pour un porté plus ajusté.',
            'La remise de 15 % sur la première commande s’applique automatiquement dans votre panier.',
        ],
    },
    livraison: {
        title: 'POLITIQUE D’EXPÉDITION',
        subtitle: `Livraison estimée : ${STORE_CONFIG.estimatedDelivery}.`,
        body: [
            `Les frais de livraison standard sont de ${STORE_CONFIG.shippingCost.toFixed(2).replace('.', ',')} € et offerts dès ${STORE_CONFIG.freeShippingThreshold} € d’achat.`,
            'Toutes les commandes passées avant 14 h sont expédiées le jour même avec suivi.',
        ],
    },
    retours: {
        title: 'RETOURS & REMBOURSEMENTS',
        subtitle: `Retours et échanges gratuits sous ${STORE_CONFIG.returnDays} jours.`,
        body: [
            'Les pièces doivent être retournées non portées, avec leur étiquette d’origine. Le remboursement est effectué sous 5 jours ouvrés après réception.',
        ],
    },
    confidentialite: {
        title: 'POLITIQUE DE CONFIDENTIALITÉ',
        subtitle: 'Respect total de vos données personnelles.',
        body: [
            'Vos données sont utilisées exclusivement pour le traitement de vos commandes et ne sont jamais revendues à des tiers.',
        ],
    },
    conditions: {
        title: 'CONDITIONS D’UTILISATION',
        subtitle: 'Conditions générales de vente Supermade.',
        body: [
            'Les prix affichés incluent la TVA en euros (€). Les remises et codes promotionnels sont soumis à disponibilité des stocks.',
        ],
    },
    'club-membres': {
        title: 'CLUB DES MEMBRES',
        subtitle: 'Accès anticipé aux drops et avantages exclusifs.',
        body: [
            'Cumulez 1 point par euro dépensé et accédez aux paliers Standard, Silver et Gold.',
        ],
    },
    'carte-cadeau': {
        title: 'CARTE CADEAU',
        subtitle: 'Offrez la liberté de choisir son propre style.',
        body: [
            'Disponibles de 25 € à 250 €, les cartes cadeaux digitales Supermade sont valables 12 mois sur toute la boutique.',
        ],
    },
    tombola: {
        title: 'TOMBOLA STREETWEAR',
        subtitle: 'Tentez de remporter des pièces exclusives chaque mois.',
        body: [
            'Chaque commande validée génère automatiquement un ticket de participation pour la campagne active.',
        ],
    },
};

export default function InfoPage({ pageKey }: InfoPageProps) {
    const content = INFO_CONTENT[pageKey] ?? INFO_CONTENT.faq;

    const [orderRef, setOrderRef] = useState('');
    const [trackEmail, setTrackEmail] = useState('');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [trackResult, setTrackResult] = useState<any | null>(null);
    const [trackError, setTrackError] = useState<string | null>(null);

    const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
    const [contactSent, setContactSent] = useState(false);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [tombola, setTombola] = useState<any | null>(null);

    useEffect(() => {
        if (pageKey === 'tombola') {
            apiFetch('/tombola/current').then(setTombola).catch(() => {});
        }
    }, [pageKey]);

    const handleTrack = async (e: FormEvent) => {
        e.preventDefault();
        setTrackError(null);
        setTrackResult(null);
        try {
            const res = await apiFetch(
                `/orders/track?number=${encodeURIComponent(orderRef.trim())}&email=${encodeURIComponent(trackEmail.trim())}`,
            );
            setTrackResult(res);
        } catch (err) {
            setTrackError(err instanceof ApiError ? err.message : 'Commande introuvable.');
        }
    };

    const handleContact = async (e: FormEvent) => {
        e.preventDefault();
        await apiFetch('/contact', { method: 'POST', body: JSON.stringify(contactForm) });
        setContactSent(true);
    };

    return (
        <StoreLayout title={content.title}>
            <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                    {content.title}
                </h1>
                <p className="mt-2 text-lg sm:text-xl font-serif text-[var(--sm-muted-fg)]">{content.subtitle}</p>

                <div className="mt-8 space-y-4 font-sans text-sm sm:text-base leading-relaxed text-[var(--sm-fg)]/90">
                    {content.body.map((p, i) => (
                        <p key={i}>{p}</p>
                    ))}
                    {content.highlights && (
                        <ul className="list-disc pl-5 space-y-1 text-[var(--sm-muted-fg)]">
                            {content.highlights.map((h, i) => (
                                <li key={i}>{h}</li>
                            ))}
                        </ul>
                    )}
                </div>

                {pageKey === 'suivi-commande' && (
                    <div className="mt-6 space-y-4 font-sans">
                        <form onSubmit={handleTrack} className="grid max-w-xl grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                                type="text"
                                required
                                value={orderRef}
                                onChange={(e) => setOrderRef(e.target.value)}
                                placeholder="N° commande (SM-...)"
                                className="rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                            />
                            <input
                                type="email"
                                required
                                value={trackEmail}
                                onChange={(e) => setTrackEmail(e.target.value)}
                                placeholder="E-mail"
                                className="rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-[#E58A00] px-5 py-2 text-sm font-semibold text-white hover:bg-[#cc7a00] cursor-pointer"
                            >
                                Suivre
                            </button>
                        </form>
                        {trackError && <p className="text-sm text-red-600">{trackError}</p>}
                        {trackResult && (
                            <div className="rounded-xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 text-sm">
                                <p>
                                    Commande <strong>{trackResult.number}</strong> · Statut :{' '}
                                    <strong className="text-[#0B6B0B]">{trackResult.status}</strong> · Total :{' '}
                                    <strong>{formatCents(trackResult.total)}</strong>
                                </p>
                                {trackResult.trackingNumber && (
                                    <p className="mt-1 text-xs text-[var(--sm-muted-fg)]">
                                        Suivi transporteur ({trackResult.carrier}) : {trackResult.trackingNumber}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {pageKey === 'contact' && (
                    <div className="mt-6 max-w-xl font-sans">
                        {contactSent ? (
                            <p className="rounded-xl bg-[var(--sm-surface)] p-4 text-sm text-[#0B6B0B] font-medium">
                                Message envoyé avec succès. Notre équipe vous répondra rapidement.
                            </p>
                        ) : (
                            <form onSubmit={handleContact} className="space-y-3">
                                <input
                                    type="text"
                                    required
                                    value={contactForm.name}
                                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                                    placeholder="Nom *"
                                    className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                                />
                                <input
                                    type="email"
                                    required
                                    value={contactForm.email}
                                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                                    placeholder="E-mail *"
                                    className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                                />
                                <input
                                    type="text"
                                    required
                                    value={contactForm.subject}
                                    onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                                    placeholder="Objet *"
                                    className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                                />
                                <textarea
                                    required
                                    rows={4}
                                    value={contactForm.message}
                                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                                    placeholder="Votre message *"
                                    className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                                />
                                <button
                                    type="submit"
                                    className="rounded-lg bg-[#E58A00] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#cc7a00] cursor-pointer"
                                >
                                    Envoyer
                                </button>
                            </form>
                        )}
                    </div>
                )}

                {pageKey === 'tombola' && tombola && (
                    <div className="mt-6 rounded-xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 font-sans text-sm">
                        <p className="font-bold text-base">{tombola.name}</p>
                        <p className="mt-1 text-[var(--sm-muted-fg)]">
                            Lots : {Array.isArray(tombola.prizes) ? tombola.prizes.join(' · ') : ''}
                        </p>
                    </div>
                )}

                <div className="mt-10">
                    <Link
                        href="/vetements"
                        className="inline-block rounded-lg border border-[var(--sm-fg)] px-5 py-2.5 font-sans text-sm font-semibold hover:bg-[var(--sm-surface)]"
                    >
                        Retour à la boutique
                    </Link>
                </div>
            </div>
        </StoreLayout>
    );
}
