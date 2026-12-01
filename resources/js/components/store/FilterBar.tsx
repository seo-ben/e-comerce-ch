import { useStore } from '@/contexts/StoreContext';
import { PromoRibbon } from './PromoRibbon';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

interface FilterBarProps {
    budget: number;
    onBudgetChange: (val: number) => void;
    gender: string;
    onGenderChange: (val: string) => void;
    productType: string;
    onProductTypeChange: (val: string) => void;
    availableTypes: string[];
    sort: SortOption;
    onSortChange: (val: SortOption) => void;
}

export function FilterBar({
    budget,
    onBudgetChange,
    gender,
    onGenderChange,
    productType,
    onProductTypeChange,
    availableTypes,
    sort,
    onSortChange,
}: FilterBarProps) {
    const { t } = useStore();

    return (
        <section
            aria-label="Filtres du catalogue"
            className="flex flex-wrap items-center justify-between gap-4 py-6 border-b border-[var(--sm-border)]"
        >
            {/* Left: Green Promo Ribbon */}
            <PromoRibbon className="shrink-0" />

            {/* Right: Budget, Genre, Type, Sort */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-5 font-serif">
                {/* Budget slider + numeric input */}
                <div className="flex items-center gap-2 text-sm text-[var(--sm-muted-fg)]">
                    <label htmlFor="budget-input" className="whitespace-nowrap">
                        {t('filter.budget')}
                    </label>
                    <input
                        id="budget-range"
                        type="range"
                        min={20}
                        max={300}
                        step={5}
                        value={budget}
                        onChange={(e) => onBudgetChange(Number(e.target.value))}
                        aria-label="Curseur budget maximum"
                        className="w-24 accent-[#0B6B0B] cursor-pointer"
                    />
                    <div className="flex items-center border-b border-[var(--sm-border)] pb-0.5">
                        <input
                            id="budget-input"
                            type="number"
                            min={20}
                            max={500}
                            value={budget}
                            onChange={(e) => onBudgetChange(Math.max(20, Number(e.target.value) || 250))}
                            className="w-12 bg-transparent text-right text-sm text-[var(--sm-fg)] focus:outline-none font-sans"
                        />
                        <span className="ml-0.5 text-sm text-[var(--sm-fg)]">€</span>
                    </div>
                </div>

                {/* Gender dropdown */}
                <div>
                    <label htmlFor="gender-select" className="sr-only">
                        {t('filter.gender')}
                    </label>
                    <select
                        id="gender-select"
                        value={gender}
                        onChange={(e) => onGenderChange(e.target.value)}
                        className="rounded-xl border border-[var(--sm-fg)]/40 bg-[var(--sm-bg)] px-4 py-2 text-sm text-[var(--sm-fg)] focus:border-[#E58A00] focus:outline-none cursor-pointer"
                    >
                        <option value="Tous">{t('filter.genderAll')}</option>
                        <option value="Masculin">{t('filter.men')}</option>
                        <option value="Féminin">{t('filter.women')}</option>
                        <option value="Unisexe">{t('filter.unisex')}</option>
                    </select>
                </div>

                {/* Dynamic Product Type dropdown */}
                <div>
                    <label htmlFor="type-select" className="sr-only">
                        {t('filter.type')}
                    </label>
                    <select
                        id="type-select"
                        value={productType}
                        onChange={(e) => onProductTypeChange(e.target.value)}
                        className="rounded-xl border border-[var(--sm-fg)]/40 bg-[var(--sm-bg)] px-4 py-2 text-sm text-[var(--sm-fg)] focus:border-[#E58A00] focus:outline-none cursor-pointer"
                    >
                        <option value="Tous">{t('filter.typeAll')}</option>
                        {availableTypes.map((type) => (
                            <option key={type} value={type}>
                                {type}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Sort dropdown */}
                <div>
                    <label htmlFor="sort-select" className="sr-only">
                        Trier par
                    </label>
                    <select
                        id="sort-select"
                        value={sort}
                        onChange={(e) => onSortChange(e.target.value as SortOption)}
                        className="rounded-xl border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm text-[var(--sm-muted-fg)] focus:border-[#E58A00] focus:outline-none cursor-pointer"
                    >
                        <option value="featured">{t('filter.sortFeatured')}</option>
                        <option value="price-asc">{t('filter.sortPriceAsc')}</option>
                        <option value="price-desc">{t('filter.sortPriceDesc')}</option>
                        <option value="discount">{t('filter.sortDiscount')}</option>
                    </select>
                </div>
            </div>
        </section>
    );
}
