import { useEffect, useMemo, useState } from 'react';
import { FilterBar, SortOption } from '@/components/store/FilterBar';
import { Pagination } from '@/components/store/Pagination';
import { ProductCard } from '@/components/store/ProductCard';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { apiFetch, mapApiProductToUi } from '@/lib/api';
import { CatalogCategory, Product } from '@/types/store';

interface CatalogPageProps {
    category: CatalogCategory;
}

const GENDER_TO_API: Record<string, string> = {
    Masculin: 'MEN',
    Féminin: 'WOMEN',
    Unisexe: 'UNISEX',
};

const SORT_TO_API: Record<SortOption, string> = {
    featured: 'newest',
    'price-asc': 'price_asc',
    'price-desc': 'price_desc',
    discount: 'popular',
};

export default function CatalogPage({ category }: CatalogPageProps) {
    const { language, t } = useStore();
    const title = t(`catalog.${category}.title`);
    const slogan = t(`catalog.${category}.slogan`);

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

    const [items, setItems] = useState<Product[]>([]);
    const [total, setTotal] = useState<number>(0);
    const [totalPages, setTotalPages] = useState<number>(1);
    const [loading, setLoading] = useState<boolean>(true);
    const [categoryOptions, setCategoryOptions] = useState<Array<{ slug: string; name: string }>>([]);

    useEffect(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        apiFetch<any[]>('/categories')
            .then((tree) => {
                const opts: Array<{ slug: string; name: string }> = [];
                for (const root of tree) {
                    const isAcc = root.slug === 'accessoires';
                    if (category === 'accessoires' && !isAcc) continue;
                    if (category === 'vetements' && isAcc) continue;
                    for (const child of root.children || []) {
                        const nameObj = (child.name || {}) as Record<string, string>;
                        opts.push({ slug: child.slug, name: nameObj.fr || child.slug });
                    }
                }
                setCategoryOptions(opts);
            })
            .catch(() => {});
    }, [category]);

    useEffect(() => {
        let active = true;
        setLoading(true);

        const qs = new URLSearchParams();
        qs.set('page', String(page));
        qs.set('limit', String(perPage));
        qs.set('maxPrice', String(budget * 100));
        qs.set('sort', SORT_TO_API[sort]);

        if (category === 'nouveau') qs.set('isNew', 'true');
        if (category === 'meilleures-ventes') qs.set('isBestSeller', 'true');
        if (category === 'soldes') qs.set('isOnSale', 'true');

        if (gender !== 'Tous' && GENDER_TO_API[gender]) {
            qs.set('gender', GENDER_TO_API[gender]);
        }

        if (subType) {
            qs.set('categorySlug', subType.toLowerCase().replace(/\s+/g, '-'));
        } else if (productType !== 'Tous') {
            const matched = categoryOptions.find(
                (c) => c.name.toLowerCase() === productType.toLowerCase() || c.slug === productType.toLowerCase(),
            );
            qs.set('categorySlug', matched ? matched.slug : productType.toLowerCase().replace(/\s+/g, '-'));
        } else if (category === 'accessoires') {
            qs.set('categorySlug', 'accessoires');
        } else if (category === 'vetements') {
            qs.set('categorySlug', 'vetements');
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        apiFetch<any>(`/products?${qs.toString()}`)
            .then((res) => {
                if (!active) return;
                setItems((res.items || []).map((p: unknown) => mapApiProductToUi(p, language)));
                setTotal(Number(res.total || 0));
                setTotalPages(Number(res.totalPages || 1));
            })
            .catch(() => {
                if (active) setItems([]);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [category, page, perPage, budget, gender, productType, subType, sort, language, categoryOptions]);

    const availableTypes = useMemo(() => categoryOptions.map((c) => c.name), [categoryOptions]);

    const handleResetFilters = () => {
        setBudget(250);
        setGender('Tous');
        setProductType('Tous');
        setSubType('');
        setSort('featured');
        setPage(1);
    };

    return (
        <StoreLayout title={title} description={`${title} — ${slogan}`}>
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <header className="mb-4">
                    <h1 className="text-4xl sm:text-5xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                        {title}
                    </h1>
                    <p className="mt-2 text-xl sm:text-2xl font-serif text-[var(--sm-muted-fg)]">{slogan}</p>
                    {subType && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--sm-border)] px-3 py-1 font-sans text-xs">
                            <span>
                                Sous-catégorie : <strong>{subType}</strong>
                            </span>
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

                <div className="mt-4 flex items-center justify-between font-sans text-xs text-[var(--sm-muted-fg)]">
                    <span>
                        {total} {total > 1 ? t('catalog.foundPlural') : t('catalog.foundSingular')}
                    </span>
                    {(budget !== 250 || gender !== 'Tous' || productType !== 'Tous' || subType !== '') && (
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="text-[#E58A00] hover:underline cursor-pointer"
                        >
                            {t('catalog.resetFilters')}
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="py-16 text-center font-sans text-sm text-[var(--sm-muted-fg)]">
                        {t('catalog.loading')}
                    </div>
                ) : items.length > 0 ? (
                    <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
                        {items.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="my-16 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-10 text-center">
                        <p className="text-lg font-serif text-[var(--sm-fg)]">
                            {t('catalog.empty')}
                        </p>
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="mt-4 rounded-lg bg-[#E58A00] px-5 py-2 font-sans text-sm font-semibold text-white hover:bg-[#cc7a00] cursor-pointer"
                        >
                            {t('catalog.seeAllCatalog')}
                        </button>
                    </div>
                )}

                <Pagination
                    currentPage={page}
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
