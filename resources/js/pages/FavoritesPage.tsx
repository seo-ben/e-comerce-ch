import { Link } from '@inertiajs/react';
import { ProductCard } from '@/components/store/ProductCard';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';

export default function FavoritesPage() {
    const { favorites, user } = useStore();

    return (
        <StoreLayout title="Mes Favoris">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                    FAVORIS
                </h1>
                <p className="mt-2 text-lg font-serif text-[var(--sm-muted-fg)]">
                    Vos pièces Supermade enregistrées.
                </p>

                {!user ? (
                    <div className="mt-8 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-10 text-center">
                        <p className="text-lg font-serif">Connectez-vous pour enregistrer et retrouver vos favoris.</p>
                        <Link
                            href="/compte"
                            className="mt-4 inline-block rounded-lg bg-[#E58A00] px-6 py-2.5 font-sans text-sm font-semibold text-white hover:bg-[#cc7a00]"
                        >
                            Se connecter
                        </Link>
                    </div>
                ) : favorites.length > 0 ? (
                    <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
                        {favorites.map((product) => (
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
