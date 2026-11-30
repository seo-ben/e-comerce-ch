import { Link } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { StoreLayout } from '@/components/store/StoreLayout';
import { STORE_CONFIG } from '@/types/store';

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
            'Saisissez votre numéro de commande (ex : SM-2026-4812) pour consulter l’état de préparation et d’expédition.',
        ],
        highlights: [
            `Délai d’expédition moyen : ${STORE_CONFIG.estimatedDelivery}`,
            'Notification automatique par e-mail à chaque étape',
        ],
    },
    contact: {
        title: 'NOUS CONTACTER',
        subtitle: 'Notre équipe studio répond sous 24 h ouvrées.',
        body: [
            'Pour toute question sur une taille, une coupe ou une commande, écrivez-nous à studio@supermade.store ou via WhatsApp.',
        ],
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
            'Rejoignez le Club Supermade pour bénéficier de -15 % sur votre première commande, d’un accès 24 h avant chaque capsule et de la livraison prioritaire.',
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
            'Chaque commande validée génère automatiquement un ticket de participation pour notre tirage mensuel (capsules limitées et bons d’achat de 150 €).',
        ],
    },
};

export default function InfoPage({ pageKey }: InfoPageProps) {
    const content = INFO_CONTENT[pageKey] ?? INFO_CONTENT.faq;
    const [orderRef, setOrderRef] = useState('');
    const [trackingStatus, setTrackingStatus] = useState<string | null>(null);

    const handleTrack = (e: FormEvent) => {
        e.preventDefault();
        if (!orderRef.trim()) return;
        setTrackingStatus(`Commande ${orderRef.trim().toUpperCase()} : En cours d'acheminement — livraison prévue sous 2 à 4 jours ouvrés.`);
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
                    <form onSubmit={handleTrack} className="mt-6 flex max-w-md gap-2 font-sans">
                        <input
                            type="text"
                            value={orderRef}
                            onChange={(e) => setOrderRef(e.target.value)}
                            placeholder="Numéro de commande (ex : SM-2026-4812)"
                            aria-label="Numéro de commande"
                            className="flex-1 rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-4 py-2 text-sm focus:border-[#E58A00] focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="rounded-lg bg-[#E58A00] px-5 py-2 text-sm font-semibold text-white hover:bg-[#cc7a00] cursor-pointer"
                        >
                            Suivre
                        </button>
                    </form>
                )}

                {trackingStatus && (
                    <p className="mt-4 rounded-xl bg-[var(--sm-surface)] p-4 font-sans text-sm text-[#0B6B0B] font-medium">
                        {trackingStatus}
                    </p>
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
