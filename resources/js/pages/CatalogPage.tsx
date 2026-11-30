import { useMemo, useState } from 'react';
import { FilterBar, SortOption } from '@/components/store/FilterBar';
import { Pagination } from '@/components/store/Pagination';
import { ProductCard } from '@/components/store/ProductCard';
import { StoreLayout } from '@/components/store/StoreLayout';
import productsData from '@/data/products.json';
import { CatalogCategory, Product, getDiscountedPrice } from '@/types/store';

interface CatalogPageProps {
    category: CatalogCategory;
}

const CATALOG_META: Record<CatalogCategory, { title: string; slogan: string }> = {
    nouveau: {
        title: 'NOUVEL ARRIVAGE',
        slogan: 'Arrivées ce mois.',
    },
    'meilleures-ventes': {
        title: 'MEILLEURES VENTES',
        slogan: 'Trouve ton style, affirme ton identité.',
    },
    vetements: {
        title: 'VÊTEMENTS',
        slogan: 'Trouve ton style, affirme ton identité.',
    },
    soldes: {
        title: 'SOLDES',
        slogan: 'Les bons styles, à prix réduits.',
    },
    accessoires: {
        title: 'ACCESSOIRES',
        slogan: 'La touche finale à ton look.',
    },
};

const allProducts = productsData as Product[];

export default function CatalogPage({ category }: CatalogPageProps) {
    const meta = CATALOG_META[category] ?? CATALOG_META.vetements;

    const initialParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const initialType = initialParams?.get('type') ?? 'Tous';
    const initialSubType = initialParams?.get('subType') ?? '';

    const [budget, setBudget] = useState<number>(250);
    const [gender, setGender] = useState<string>('Tous');
    const [productType, setProductType] = useState<string>(initialType);
    const [subType, setSubType] = useState<string>(initialSubType);
    const [sort, setSort] = useState<SortOption>('featured');
    const [page, setPage] = useState<number>(1);
    const [perPage, setPerPage] = useState<number>(12);

    // Base products belonging to this catalog page
    const baseProducts = useMemo(() => {
        return allProducts.filter((p) => {
            if (category === 'nouveau') return p.category === 'nouveau' || p.isNew;
            if (category === 'meilleures-ventes') return p.category === 'meilleures-ventes' || p.isBestSeller;
            if (category === 'soldes') return p.category === 'soldes' || p.discountPercent > 0;
            if (category === 'accessoires') return p.category === 'accessoires';
            // 'vetements' shows all apparel (non-accessories)
            return p.category !== 'accessoires';
        });
    }, [category]);

    // Dynamic available types depending on page & selected gender
    const availableTypes = useMemo(() => {
        const scoped = baseProducts.filter((p) => gender === 'Tous' || p.gender === gender || p.gender === 'Unisexe');
        return Array.from(new Set(scoped.map((p) => p.type))).sort();
    }, [baseProducts, gender]);

    // Filtered + sorted products
    const filteredProducts = useMemo(() => {
        const list = baseProducts.filter((p) => {
            const finalPrice = getDiscountedPrice(p.price, p.discountPercent);
            if (finalPrice > budget) return false;
            if (gender !== 'Tous' && p.gender !== gender && p.gender !== 'Unisexe') return false;
            if (productType !== 'Tous' && p.type !== productType) return false;
            if (subType && p.subType !== subType) return false;
            return true;
        });

        const sorted = [...list];
        if (sort === 'price-asc') {
            sorted.sort(
                (a, b) =>
                    getDiscountedPrice(a.price, a.discountPercent) - getDiscountedPrice(b.price, b.discountPercent),
            );
        } else if (sort === 'price-desc') {
            sorted.sort(
                (a, b) =>
                    getDiscountedPrice(b.price, b.discountPercent) - getDiscountedPrice(a.price, a.discountPercent),
            );
        } else if (sort === 'discount') {
            sorted.sort((a, b) => b.discountPercent - a.discountPercent);
        }
        return sorted;
    }, [baseProducts, budget, gender, productType, subType, sort]);

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / perPage));
    const safePage = Math.min(page, totalPages);
    const paginatedProducts = filteredProducts.slice((safePage - 1) * perPage, safePage * perPage);

    const handleResetFilters = () => {
        setBudget(250);
        setGender('Tous');
        setProductType('Tous');
        setSubType('');
        setSort('featured');
        setPage(1);
    };

    return (
        <StoreLayout title={meta.title} description={`${meta.title} — ${meta.slogan}`}>
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                {/* Page Header */}
                <header className="mb-4">
                    <h1 className="text-4xl sm:text-5xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                        {meta.title}
                    </h1>
                    <p className="mt-2 text-xl sm:text-2xl font-serif text-[var(--sm-muted-fg)]">{meta.slogan}</p>
                    {subType && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--sm-border)] px-3 py-1 font-sans text-xs">
                            <span>Sous-catégorie : <strong>{subType}</strong></span>
                            <button
                                type="button"
                                onClick={() => setSubType('')}
                                className="text-[#E58A00] hover:underline cursor-pointer"
                            >
                                Effacer
                            </button>
                        </div>
                    )}
                </header>

                {/* Filter Bar */}
                <FilterBar
                    budget={budget}
                    onBudgetChange={(v) => {
                        setBudget(v);
                        setPage(1);
                    }}
                    gender={gender}
                    onGenderChange={(v) => {
                        setGender(v);
                        setProductType('Tous');
                        setPage(1);
                    }}
                    productType={productType}
                    onProductTypeChange={(v) => {
                        setProductType(v);
                        setSubType('');
                        setPage(1);
                    }}
                    availableTypes={availableTypes}
                    sort={sort}
                    onSortChange={setSort}
                />

                {/* Results count */}
                <div className="mt-4 flex items-center justify-between font-sans text-xs text-[var(--sm-muted-fg)]">
                    <span>
                        {filteredProducts.length} article{filteredProducts.length > 1 ? 's' : ''} trouvé
                        {filteredProducts.length > 1 ? 's' : ''}
                    </span>
                    {(budget !== 250 || gender !== 'Tous' || productType !== 'Tous' || subType !== '') && (
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="text-[#E58A00] hover:underline cursor-pointer"
                        >
                            Réinitialiser les filtres
                        </button>
                    )}
                </div>

                {/* Product Grid: 3 columns, 12 per page */}
                {paginatedProducts.length > 0 ? (
                    <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                        {paginatedProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="my-16 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-10 text-center">
                        <p className="text-lg font-serif text-[var(--sm-fg)]">
                            Aucun article ne correspond à ces critères.
                        </p>
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="mt-4 rounded-lg bg-[#E58A00] px-5 py-2 font-sans text-sm font-semibold text-white hover:bg-[#cc7a00] cursor-pointer"
                        >
                            Voir tout le catalogue
                        </button>
                    </div>
                )}

                {/* Pagination */}
                <Pagination
                    currentPage={safePage}
                    totalPages={totalPages}
                    perPage={perPage}
                    onPageChange={(p) => {
                        setPage(p);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onPerPageChange={(n) => {
                        setPerPage(n);
                        setPage(1);
                    }}
                />
            </div>
        </StoreLayout>
    );
}
