import { Link, router } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronUp,
    Grid,
    Heart,
    Info,
    Layers,
    RotateCcw,
    Ruler,
    Shirt,
    ShoppingCart,
    Truck,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { SizeGuideModal } from '@/components/store/SizeGuideModal';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { apiFetch, mapApiProductToUi } from '@/lib/api';
import {
    CutType,
    PatternType,
    Product,
    ProductColor,
    STORE_CONFIG,
    formatPrice,
    getDiscountedPrice,
} from '@/types/store';

interface ProductPageProps {
    slug: string;
}

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const ALL_CUTS: CutType[] = ['Normal', 'Oversize', 'Lin'];
const ALL_PATTERNS: PatternType[] = ['Uni', 'Rayé', 'Imprimé'];

export default function ProductPage({ slug }: ProductPageProps) {
    const { addToCart, toggleFavorite, isFavorite, activePromo, applyPromoCode, removePromoCode, language, t } =
        useStore();

    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeImageIdx, setActiveImageIdx] = useState(0);
    const [selectedColor, setSelectedColor] = useState<ProductColor>({ name: 'Noir', hex: '#111111' });
    const [selectedSize, setSelectedSize] = useState<string>('M');
    const [selectedCut, setSelectedCut] = useState<CutType>('Normal');
    const [selectedPattern, setSelectedPattern] = useState<PatternType>('Uni');
    const [quantity, setQuantity] = useState(1);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
    const [promoInput, setPromoInput] = useState('');
    const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        apiFetch<any>(`/products/${encodeURIComponent(slug)}`)
            .then((res) => {
                if (!active) return;
                const mapped = mapApiProductToUi(res, language);
                setProduct(mapped);
                setSelectedColor(mapped.colors[0] ?? { name: 'Noir', hex: '#111111' });
                setSelectedSize(mapped.sizes.includes('M') ? 'M' : mapped.sizes[0] ?? 'M');
                setSelectedCut(mapped.cuts[0] ?? 'Normal');
                setSelectedPattern(mapped.patterns[0] ?? 'Uni');
            })
            .catch(() => {
                if (active) setProduct(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [slug, language]);

    const activeVariant = useMemo(() => {
        if (!product) return null;
        return (
            product.variants.find(
                (v) =>
                    (v.size === selectedSize || (selectedSize === 'Unique' && v.size === 'UNIQUE')) &&
                    v.colorName === selectedColor.name,
            ) ??
            product.variants.find((v) => v.size === selectedSize || (selectedSize === 'Unique' && v.size === 'UNIQUE')) ??
            product.variants[0] ??
            null
        );
    }, [product, selectedSize, selectedColor.name]);

    if (loading) {
        return (
            <StoreLayout title="Chargement…">
                <div className="mx-auto max-w-6xl px-4 py-20 text-center font-sans text-sm text-[var(--sm-muted-fg)]">
                    Chargement de la fiche produit…
                </div>
            </StoreLayout>
        );
    }

    if (!product) {
        return (
            <StoreLayout title="Produit introuvable">
                <div className="mx-auto max-w-6xl px-4 py-20 text-center font-sans">
                    <h1 className="text-2xl font-serif font-bold">Produit introuvable</h1>
                    <Link
                        href="/vetements"
                        className="mt-4 inline-block rounded-lg bg-[#E58A00] px-5 py-2 text-sm font-semibold text-white"
                    >
                        Retour au catalogue
                    </Link>
                </div>
            </StoreLayout>
        );
    }

    const favored = isFavorite(product.id);
    const variantStock = activeVariant ? Math.max(0, activeVariant.stock - activeVariant.reservedStock) : product.stock;

    const unitPrice = product.price;
    const discountPercent = product.discountPercent;
    const discountedUnit = getDiscountedPrice(unitPrice, discountPercent);
    const unitDiscountAmount = Math.round((unitPrice - discountedUnit) * 100) / 100;
    const subtotalAfterProductDiscount = Math.round(discountedUnit * quantity * 100) / 100;

    let promoDiscountAmount = 0;
    if (activePromo) {
        if (activePromo.type === 'PERCENT') {
            promoDiscountAmount = Math.round(subtotalAfterProductDiscount * (activePromo.value / 100) * 100) / 100;
        } else if (activePromo.type === 'FIXED') {
            promoDiscountAmount = Math.min(subtotalAfterProductDiscount, activePromo.value / 100);
        }
    }

    const totalPrice = Math.max(0, Math.round((subtotalAfterProductDiscount - promoDiscountAmount) * 100) / 100);
    const shippingFee = totalPrice >= STORE_CONFIG.freeShippingThreshold ? 0 : STORE_CONFIG.shippingCost;

    const handlePromoSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const res = await applyPromoCode(promoInput);
        setPromoFeedback(res);
    };

    const handleAddToCart = async () => {
        await addToCart(product, {
            variantId: activeVariant?.id,
            quantity,
        });
    };

    const handleBuyNow = async () => {
        await handleAddToCart();
        router.visit('/panier');
    };

    return (
        <StoreLayout title={`${product.name} (${product.ref})`} description={product.description}>
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 font-sans">
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                    {/* LEFT COLUMN */}
                    <div className="lg:col-span-6 space-y-6">
                        <div className="relative overflow-hidden rounded-xl bg-[var(--sm-surface)] aspect-[4/4.4]">
                            <img
                                src={product.images[activeImageIdx] ?? product.images[0]}
                                alt={`${product.name} — vue ${activeImageIdx + 1}`}
                                className="h-full w-full object-cover"
                            />
                            {discountPercent > 0 && (
                                <span className="absolute right-3 top-3 rounded bg-[#E58A00] px-2.5 py-1 text-xs font-bold text-white shadow">
                                    -{discountPercent} %
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-3 overflow-x-auto pb-1">
                            {product.images.map((img, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setActiveImageIdx(idx)}
                                    aria-label={`Afficher la miniature ${idx + 1}`}
                                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-[var(--sm-surface)] transition cursor-pointer ${
                                        idx === activeImageIdx
                                            ? 'border-[var(--sm-fg)]'
                                            : 'border-transparent opacity-70 hover:opacity-100'
                                    }`}
                                >
                                    <img src={img} alt="" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>

                        <div className="space-y-2 pt-2">
                            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--sm-fg)]">{product.name}</h1>
                            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--sm-muted-fg)]">
                                <span>Réf. : {product.ref}</span>
                                <span className="inline-flex items-center gap-1.5 font-medium text-[#0B6B0B]">
                                    <span className="h-2 w-2 rounded-full bg-[#0B6B0B]" aria-hidden="true" />
                                    {t('product.inStock')} ({variantStock} {t('product.availableItems')})
                                </span>
                            </div>

                            <div className="flex items-baseline gap-2.5 pt-1">
                                <span className="text-xl font-bold text-[#E58A00]">{formatPrice(discountedUnit)}</span>
                                {discountPercent > 0 && (
                                    <span className="text-sm text-[var(--sm-muted-fg)] line-through">
                                        {formatPrice(unitPrice)}
                                    </span>
                                )}
                            </div>

                            <p className="pt-1 text-sm text-[var(--sm-muted-fg)] leading-relaxed">
                                {product.description}
                            </p>
                        </div>

                        <ul className="space-y-2.5 pt-2 text-xs sm:text-sm">
                            <li className="flex items-center gap-2.5">
                                <Shirt className="h-4 w-4 text-[var(--sm-fg)]" aria-hidden="true" />
                                <span>
                                    <strong className="text-[var(--sm-fg)]">Matière :</strong>{' '}
                                    <span className="text-[var(--sm-muted-fg)]">{product.material}</span>
                                </span>
                            </li>
                            <li className="flex items-center gap-2.5">
                                <Layers className="h-4 w-4 text-[var(--sm-fg)]" aria-hidden="true" />
                                <span>
                                    <strong className="text-[var(--sm-fg)]">Coupe :</strong>{' '}
                                    <span className="text-[var(--sm-muted-fg)]">{selectedCut}</span>
                                </span>
                            </li>
                            <li className="flex items-center gap-2.5">
                                <Grid className="h-4 w-4 text-[var(--sm-fg)]" aria-hidden="true" />
                                <span>
                                    <strong className="text-[var(--sm-fg)]">Motif :</strong>{' '}
                                    <span className="text-[var(--sm-muted-fg)]">{selectedPattern}</span>
                                </span>
                            </li>
                            <li className="flex items-center gap-2.5">
                                <Ruler className="h-4 w-4 text-[var(--sm-fg)]" aria-hidden="true" />
                                <span>
                                    <strong className="text-[var(--sm-fg)]">Longueur :</strong>{' '}
                                    <span className="text-[var(--sm-muted-fg)]">{product.length}</span>
                                </span>
                            </li>
                        </ul>

                        <div className="border-t border-[var(--sm-border)] pt-3">
                            <button
                                type="button"
                                onClick={() => setDetailsOpen((v) => !v)}
                                aria-expanded={detailsOpen}
                                className="inline-flex items-center gap-2 text-sm font-medium text-[#E58A00] hover:underline cursor-pointer"
                            >
                                <span>Voir plus de détails</span>
                                {detailsOpen ? (
                                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                                )}
                            </button>
                            {detailsOpen && (
                                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[var(--sm-muted-fg)]">
                                    {product.details.map((d, i) => (
                                        <li key={i}>{d}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="lg:col-span-6 space-y-6">
                        <div>
                            <span className="block text-sm font-semibold text-[var(--sm-fg)]">
                                Couleurs :{' '}
                                <span className="font-normal text-[var(--sm-muted-fg)]">{selectedColor.name}</span>
                            </span>
                            <div className="mt-2.5 flex items-center gap-3">
                                {product.colors.map((c) => {
                                    const active = c.name === selectedColor.name;
                                    return (
                                        <button
                                            key={c.name}
                                            type="button"
                                            onClick={() => setSelectedColor(c)}
                                            aria-label={`Couleur ${c.name}`}
                                            aria-pressed={active}
                                            className={`h-7 w-7 rounded-full border transition cursor-pointer ${
                                                active
                                                    ? 'ring-2 ring-[var(--sm-fg)] ring-offset-2 ring-offset-[var(--sm-bg)]'
                                                    : 'border-neutral-300 dark:border-neutral-600'
                                            }`}
                                            style={{ backgroundColor: c.hex }}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-[var(--sm-fg)]">Taille</span>
                                <button
                                    type="button"
                                    onClick={() => setSizeGuideOpen(true)}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B6B0B] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                                >
                                    <Ruler className="h-3.5 w-3.5 text-[#0B6B0B]" aria-hidden="true" />
                                    <span>{t('product.sizeGuide')}</span>
                                </button>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {(product.sizes.includes('Unique') ? ['Unique'] : ALL_SIZES).map((sz) => {
                                    const available = product.sizes.includes(sz);
                                    const active = selectedSize === sz;
                                    return (
                                        <button
                                            key={sz}
                                            type="button"
                                            disabled={!available}
                                            onClick={() => setSelectedSize(sz)}
                                            aria-pressed={active}
                                            className={`min-w-11 rounded-md border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                                                active
                                                    ? 'border-[#E58A00] text-[#E58A00] bg-[#E58A00]/10'
                                                    : available
                                                      ? 'border-[var(--sm-border)] text-[var(--sm-fg)] hover:border-[var(--sm-fg)]'
                                                      : 'border-[var(--sm-border)] text-[var(--sm-muted-fg)] opacity-40 line-through cursor-not-allowed'
                                            }`}
                                        >
                                            {sz}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-sm font-semibold text-[var(--sm-fg)]">Coupe</span>
                                <span
                                    title="Normal : coupe standard · Oversize : volume ample streetwear · Lin : tombé fluide léger"
                                    className="text-[var(--sm-muted-fg)] cursor-help"
                                >
                                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {ALL_CUTS.map((cut) => (
                                    <button
                                        key={cut}
                                        type="button"
                                        onClick={() => setSelectedCut(cut)}
                                        aria-pressed={selectedCut === cut}
                                        className={`rounded-md border px-4 py-1 text-xs font-medium transition cursor-pointer ${
                                            selectedCut === cut
                                                ? 'border-[#E58A00] text-[#E58A00] bg-[#E58A00]/10'
                                                : 'border-[var(--sm-border)] text-[var(--sm-muted-fg)] hover:border-[var(--sm-fg)]'
                                        }`}
                                    >
                                        {cut}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <span className="block text-sm font-semibold text-[var(--sm-fg)]">Motif</span>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {ALL_PATTERNS.map((pat) => (
                                    <button
                                        key={pat}
                                        type="button"
                                        onClick={() => setSelectedPattern(pat)}
                                        aria-pressed={selectedPattern === pat}
                                        className={`rounded-md border px-4 py-1 text-xs font-medium transition cursor-pointer ${
                                            selectedPattern === pat
                                                ? 'border-[#E58A00] text-[#E58A00] bg-[#E58A00]/10'
                                                : 'border-[var(--sm-border)] text-[var(--sm-muted-fg)] hover:border-[var(--sm-fg)]'
                                        }`}
                                    >
                                        {pat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="product-qty" className="block text-sm font-semibold text-[var(--sm-fg)]">
                                Quantité
                            </label>
                            <div className="mt-2 inline-flex items-center rounded-md border border-[var(--sm-fg)]/40">
                                <button
                                    type="button"
                                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                    aria-label="Diminuer la quantité"
                                    className="px-3 py-1 text-sm font-semibold hover:bg-[var(--sm-surface)] cursor-pointer"
                                >
                                    −
                                </button>
                                <input
                                    id="product-qty"
                                    type="number"
                                    min={1}
                                    max={Math.max(1, variantStock)}
                                    value={quantity}
                                    onChange={(e) =>
                                        setQuantity(
                                            Math.min(Math.max(1, variantStock), Math.max(1, Number(e.target.value) || 1)),
                                        )
                                    }
                                    className="w-12 bg-transparent py-1 text-center text-sm font-medium focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setQuantity((q) => Math.min(Math.max(1, variantStock), q + 1))}
                                    aria-label="Augmenter la quantité"
                                    className="px-3 py-1 text-sm font-semibold hover:bg-[var(--sm-surface)] cursor-pointer"
                                >
                                    +
                                </button>
                            </div>
                        </div>

                        <div className="rounded-xl bg-[var(--sm-beige)] p-4">
                            <p className="text-xs font-semibold text-[#E58A00]">{t('product.promoQuestion')}</p>
                            <form onSubmit={handlePromoSubmit} className="mt-2 flex gap-2">
                                <input
                                    type="text"
                                    value={promoInput}
                                    onChange={(e) => setPromoInput(e.target.value)}
                                    placeholder="Code promo (ex: PROMO10)"
                                    aria-label="Code promo"
                                    className="flex-1 rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs text-black placeholder:text-neutral-400 focus:border-[#E58A00] focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="rounded-md bg-black px-5 py-2 text-xs font-semibold text-white hover:bg-neutral-800 cursor-pointer"
                                >
                                    {t('action.apply')}
                                </button>
                            </form>
                            {promoFeedback && (
                                <p className={`mt-2 text-xs font-medium ${promoFeedback.ok ? 'text-[#0B6B0B]' : 'text-red-600'}`}>
                                    {promoFeedback.message}
                                </p>
                            )}
                            {activePromo && (
                                <div className="mt-2 flex items-center justify-between text-xs text-[#0B6B0B]">
                                    <span>
                                        Code actif : <strong>{activePromo.code}</strong>
                                    </span>
                                    <button type="button" onClick={removePromoCode} className="underline cursor-pointer">
                                        Retirer
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="space-y-2.5 border-t border-[var(--sm-border)] pt-4 text-sm">
                            <h2 className="text-base font-semibold text-[var(--sm-fg)]">{t('product.summary')}</h2>
                            <div className="flex justify-between text-[var(--sm-muted-fg)]">
                                <span>{t('product.unitPrice')}</span>
                                <span>{formatPrice(unitPrice)}</span>
                            </div>
                            {discountPercent > 0 && (
                                <div className="flex justify-between text-[var(--sm-muted-fg)]">
                                    <span>
                                        {t('product.discount')} (-{discountPercent} %)
                                    </span>
                                    <span className="font-medium text-[#0B6B0B]">
                                        - {formatPrice(unitDiscountAmount * quantity)}
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between font-semibold text-[var(--sm-fg)]">
                                <span>
                                    {t('product.subtotal')} ({quantity} article{quantity > 1 ? 's' : ''})
                                </span>
                                <span>{formatPrice(subtotalAfterProductDiscount)}</span>
                            </div>
                            {activePromo && promoDiscountAmount > 0 && (
                                <div className="flex justify-between text-[var(--sm-muted-fg)]">
                                    <span>
                                        {t('product.promoCode')} ({activePromo.code})
                                    </span>
                                    <span className="font-medium text-[#0B6B0B]">- {formatPrice(promoDiscountAmount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-t border-[var(--sm-border)] pt-2.5 text-base font-bold text-[var(--sm-fg)]">
                                <span>{t('product.totalPrice')}</span>
                                <span>{formatPrice(totalPrice)}</span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--sm-surface)] px-4 py-3 text-xs text-[var(--sm-fg)]">
                            <span className="inline-flex items-center gap-2">
                                <Truck className="h-4 w-4" aria-hidden="true" />
                                Livraison estimée : {STORE_CONFIG.estimatedDelivery}
                            </span>
                            <span className="font-medium">
                                Frais de livraison :{' '}
                                {shippingFee === 0 ? <span className="text-[#0B6B0B]">Offerts</span> : formatPrice(shippingFee)}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#E58A00]">
                            <Link href="/retours" className="inline-flex items-center gap-1.5 hover:underline">
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('product.returns')}</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => toggleFavorite(product.id)}
                                className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                            >
                                <Heart className={`h-3.5 w-3.5 ${favored ? 'fill-[#E58A00]' : ''}`} aria-hidden="true" />
                                <span>{favored ? t('product.inFavorites') : t('product.addToFavorites')}</span>
                            </button>
                        </div>

                        <div className="space-y-3 pt-1">
                            <button
                                type="button"
                                onClick={handleAddToCart}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E58A00] py-3 text-sm font-semibold text-white transition hover:bg-[#cc7a00] cursor-pointer"
                            >
                                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                                <span>{t('action.addToCart')}</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleBuyNow}
                                className="flex w-full items-center justify-center rounded-lg bg-black py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 cursor-pointer"
                            >
                                {t('action.buyNow')}
                            </button>

                            <Link
                                href="/vetements"
                                className="flex w-full items-center justify-center rounded-lg border border-[var(--sm-fg)] py-3 text-sm font-semibold text-[var(--sm-fg)] transition hover:bg-[var(--sm-surface)]"
                            >
                                {t('action.continueShopping')}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
        </StoreLayout>
    );
}
