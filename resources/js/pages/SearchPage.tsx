import { useEffect, useState } from 'react';
import { ProductCard } from '@/components/store/ProductCard';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { apiFetch, mapApiProductToUi } from '@/lib/api';
import type { Product } from '@/types/store';

export default function SearchPage() {
    const { language } = useStore();
    const initialQuery =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('q') ?? '' : '';
    const [query, setQuery] = useState(initialQuery);
    const [results, setResults] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let active = true;
        setLoading(true);
        const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}&limit=24` : '?limit=24';
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        apiFetch<any>(`/products${qs}`)
            .then((res) => {
                if (active) setResults((res.items || []).map((p: unknown) => mapApiProductToUi(p, language)));
            })
            .catch(() => {
                if (active) setResults([]);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [query, language]);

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
                    {loading ? 'Recherche…' : `${results.length} résultat${results.length > 1 ? 's' : ''}`}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
                    {results.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </StoreLayout>
    );
}
