import { useMemo, useState } from 'react';
import { ProductCard } from '@/components/store/ProductCard';
import { StoreLayout } from '@/components/store/StoreLayout';
import productsData from '@/data/products.json';
import type { Product } from '@/types/store';

const allProducts = productsData as Product[];

export default function SearchPage() {
    const initialQuery =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('q') ?? '' : '';
    const [query, setQuery] = useState(initialQuery);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return allProducts;
        return allProducts.filter(
            (p) =>
                p.name.toLowerCase().includes(q) ||
                p.ref.toLowerCase().includes(q) ||
                p.type.toLowerCase().includes(q) ||
                (p.subType && p.subType.toLowerCase().includes(q)) ||
                p.description.toLowerCase().includes(q),
        );
    }, [query]);

    return (
        <StoreLayout title="Recherche">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight">RECHERCHE</h1>
                <div className="mt-4 max-w-xl font-sans">
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Rechercher un article, une catégorie, une référence…"
                        aria-label="Rechercher dans le catalogue"
                        className="w-full rounded-xl border border-[var(--sm-border)] bg-[var(--sm-bg)] px-4 py-2.5 text-sm focus:border-[#E58A00] focus:outline-none"
                    />
                </div>

                <p className="mt-4 font-sans text-xs text-[var(--sm-muted-fg)]">
                    {results.length} résultat{results.length > 1 ? 's' : ''}
                </p>

                <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                    {results.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </StoreLayout>
    );
}
