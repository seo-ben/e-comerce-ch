import { Link } from '@inertiajs/react';
import { ProductCard } from '@/components/store/ProductCard';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import productsData from '@/data/products.json';
import type { Product } from '@/types/store';

const allProducts = productsData as Product[];

export default function FavoritesPage() {
    const { favorites } = useStore();
    const favoredProducts = allProducts.filter((p) => favorites.includes(p.id));

    return (
        <StoreLayout title="Mes Favoris">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                    FAVORIS
                </h1>
                <p className="mt-2 text-lg font-serif text-[var(--sm-muted-fg)]">
                    Vos pièces Supermade enregistrées.
                </p>

                {favoredProducts.length > 0 ? (
                    <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                        {favoredProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="mt-8 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-10 text-center">
                        <p className="text-lg font-serif">Vous n&apos;avez pas encore de favoris.</p>
                        <Link
                            href="/vetements"
                            className="mt-4 inline-block rounded-lg bg-[#E58A00] px-6 py-2.5 font-sans text-sm font-semibold text-white hover:bg-[#cc7a00]"
                        >
                            Découvrir la collection
                        </Link>
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
