import { Link } from '@inertiajs/react';
import { Heart } from 'lucide-react';
import { useStore } from '@/contexts/StoreContext';
import { Product, formatPrice, getDiscountedPrice } from '@/types/store';

interface ProductCardProps {
    product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
    const { addToCart, toggleFavorite, isFavorite, t } = useStore();
    const favored = isFavorite(product.id);
    const hasDiscount = product.discountPercent > 0;
    const finalPrice = getDiscountedPrice(product.price, product.discountPercent);

    return (
        <article className="group flex flex-col">
            {/* Image container */}
            <div className="relative aspect-[3/3.6] w-full overflow-hidden bg-[var(--sm-surface)]">
                <Link href={`/produit/${product.slug}`} className="block h-full w-full">
                    <img
                        src={product.images[0]}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                </Link>

                {/* Top right: discount badge + favorite heart */}
                <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                    {hasDiscount && (
                        <span className="rounded bg-[#E58A00] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white shadow-sm">
                            -{product.discountPercent} %
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => toggleFavorite(product.id)}
                        aria-label={favored ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`}
                        aria-pressed={favored}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-black shadow-sm backdrop-blur-sm transition hover:bg-white cursor-pointer"
                    >
                        <Heart
                            className={`h-4 w-4 ${favored ? 'fill-[#E58A00] text-[#E58A00]' : 'text-black'}`}
                            aria-hidden="true"
                        />
                    </button>
                </div>

                {/* Bottom overlay: Ajouter • XX € */}
                <div className="absolute inset-x-0 bottom-2 sm:bottom-3 flex justify-center px-2 sm:px-3">
                    <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="rounded border border-neutral-200 bg-white/95 px-2.5 py-1 sm:px-4 sm:py-1.5 font-sans text-[11px] sm:text-xs font-medium text-black shadow-sm backdrop-blur-sm transition hover:bg-[#E58A00] hover:border-[#E58A00] hover:text-white cursor-pointer"
                    >
                        {t('action.add')} • {formatPrice(finalPrice)}
                    </button>
                </div>
            </div>

            {/* Product info */}
            <div className="mt-2 sm:mt-2.5 flex items-baseline justify-between gap-1.5 sm:gap-2">
                <Link
                    href={`/produit/${product.slug}`}
                    className="text-xs sm:text-base font-serif text-[var(--sm-fg)] hover:text-[#E58A00] transition-colors truncate"
                >
                    {product.name}
                </Link>
                <div className="flex items-baseline gap-1 sm:gap-1.5 shrink-0 font-serif">
                    {hasDiscount && (
                        <span className="text-[10px] sm:text-xs text-[var(--sm-muted-fg)] line-through">
                            {formatPrice(product.price)}
                        </span>
                    )}
                    <span className="text-xs sm:text-base font-bold text-[var(--sm-fg)]">
                        {formatPrice(finalPrice)}
                    </span>
                </div>
            </div>

            {/* Color dots + count */}
            <div className="mt-1 flex items-center gap-2">
                <div className="flex items-center gap-1" aria-label={`${product.colors.length} couleurs disponibles`}>
                    {product.colors.slice(0, 3).map((color) => (
                        <span
                            key={color.name}
                            title={color.name}
                            className="inline-block h-2.5 w-2.5 rounded-full border border-neutral-300 dark:border-neutral-600"
                            style={{ backgroundColor: color.hex }}
                        />
                    ))}
                </div>
                <span className="text-[11px] text-[var(--sm-muted-fg)] font-serif">
                    {product.colors.length} {t('product.colors')}
                </span>
            </div>

            {/* Available sizes */}
            <p className="mt-0.5 text-[10px] tracking-wide text-[var(--sm-muted-fg)] font-sans">
                {product.sizes.join(' · ')}
            </p>
        </article>
    );
}
