import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { Carousel, CarouselSlide } from '@/components/store/Carousel';
import { Marquee } from '@/components/store/Marquee';
import { ProductCard } from '@/components/store/ProductCard';
import { PromoRibbon } from '@/components/store/PromoRibbon';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import productsData from '@/data/products.json';
import type { Product } from '@/types/store';

const HERO_SLIDES: CarouselSlide[] = [
    {
        src: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80',
        alt: 'Silhouette streetwear Supermade — ensemble urbain minimaliste',
    },
    {
        src: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=80',
        alt: 'Hoodie oversize Supermade — collection automne-hiver',
    },
    {
        src: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80',
        alt: 'Look éditorial Supermade — coupe contemporaine',
    },
];

const ACCESSORY_SHOWCASE = [
    {
        title: 'Casquettes',
        href: '/accessoires?type=Casquettes',
        image: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80',
        alt: 'Casquette streetwear Supermade',
    },
    {
        title: 'Sacs à dos',
        href: '/accessoires?type=Sacs%20%C3%A0%20dos',
        image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
        alt: 'Sac à dos architectural Supermade',
    },
    {
        title: 'Sacoches & Sacs',
        href: '/accessoires?type=Sacoches',
        image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80',
        alt: 'Sacoche urbaine Supermade',
    },
];

const products = productsData as Product[];

export default function HomePage() {
    const { t } = useStore();

    const newArrivals = products.filter((p) => p.isNew || p.category === 'nouveau').slice(0, 6);
    const bestSellers = products.filter((p) => p.isBestSeller || p.category === 'meilleures-ventes').slice(0, 6);
    const sales = products.filter((p) => p.discountPercent > 0 || p.category === 'soldes').slice(0, 6);

    return (
        <StoreLayout
            title="Accueil — Streetwear Éditorial"
            description="Découvrez Supermade : streetwear éditorial, hoodies oversize, pantalons cargo et accessoires urbains."
        >
            {/* HERO */}
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-6 space-y-6">
                        <h1 className="text-4xl sm:text-5xl font-serif font-bold tracking-tight text-[var(--sm-fg)]">
                            {t('hero.title')}
                        </h1>
                        <p className="max-w-lg text-base sm:text-lg leading-relaxed text-[var(--sm-fg)]/85 font-serif">
                            {t('hero.subtitle')}
                        </p>
                        <div className="pt-2 flex justify-start sm:justify-end lg:pr-8">
                            <Link href="/nouveau" className="inline-block transition-transform hover:scale-[1.02]">
                                <PromoRibbon />
                            </Link>
                        </div>
                    </div>

                    <div className="lg:col-span-6">
                        <Carousel slides={HERO_SLIDES} />
                    </div>
                </div>
            </section>

            {/* BANDEAU NOIR DÉFILANT */}
            <Marquee />

            {/* NOUVEL ARRIVAGE */}
            <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                <div className="mb-6 flex items-baseline justify-between">
                    <h2 className="text-xl sm:text-2xl font-serif italic uppercase tracking-wide text-[var(--sm-fg)]">
                        {t('section.newArrivals')}
                    </h2>
                    <Link
                        href="/nouveau"
                        className="inline-flex items-center gap-1.5 text-sm font-serif text-[var(--sm-muted-fg)] hover:text-[#E58A00] transition-colors"
                    >
                        <span>{t('action.seeAll')}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                    {newArrivals.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </section>

            {/* MEILLEUR VENTE */}
            <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 border-t border-[var(--sm-border)]">
                <div className="mb-6 flex items-baseline justify-between">
                    <h2 className="text-xl sm:text-2xl font-serif italic uppercase tracking-wide text-[var(--sm-fg)]">
                        {t('section.bestSellers')}
                    </h2>
                    <Link
                        href="/meilleures-ventes"
                        className="inline-flex items-center gap-1.5 text-sm font-serif text-[var(--sm-muted-fg)] hover:text-[#E58A00] transition-colors"
                    >
                        <span>{t('action.seeAll')}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                    {bestSellers.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </section>

            {/* SOLDE */}
            <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 border-t border-[var(--sm-border)]">
                <div className="mb-6 flex items-baseline justify-between">
                    <h2 className="text-xl sm:text-2xl font-serif italic uppercase tracking-wide text-[var(--sm-fg)]">
                        {t('section.sales')}
                    </h2>
                    <Link
                        href="/soldes"
                        className="inline-flex items-center gap-1.5 text-sm font-serif text-[var(--sm-muted-fg)] hover:text-[#E58A00] transition-colors"
                    >
                        <span>{t('action.seeAll')}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                    {sales.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </section>

            {/* SECTION ACCESSOIRES SUR FOND NOIR */}
            <section className="w-full bg-black py-16 text-white">
                <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <h2 className="text-3xl sm:text-4xl font-serif italic text-white">
                        {t('section.accessories')}
                    </h2>
                    <p className="mt-3 max-w-2xl text-sm sm:text-base text-neutral-300 font-serif leading-relaxed">
                        {t('section.accessoriesDesc')}
                    </p>

                    <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
                        {ACCESSORY_SHOWCASE.map((item) => (
                            <Link
                                key={item.title}
                                href={item.href}
                                className="group relative aspect-square overflow-hidden bg-neutral-900"
                            >
                                <img
                                    src={item.image}
                                    alt={item.alt}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                                <span className="absolute bottom-4 left-4 text-lg font-serif text-white">
                                    {item.title}
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
        </StoreLayout>
    );
}
