import { Link } from '@inertiajs/react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { STORE_CONFIG, formatPrice, getDiscountedPrice } from '@/types/store';

export default function CartPage() {
    const {
        cart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        isFirstOrder,
        setIsFirstOrder,
        activePromo,
        applyPromoCode,
        removePromoCode,
    } = useStore();

    const [promoInput, setPromoInput] = useState('');
    const [promoMessage, setPromoMessage] = useState<string | null>(null);
    const [orderPlaced, setOrderPlaced] = useState(false);

    const subtotal = cart.reduce((sum, item) => {
        const unit = getDiscountedPrice(item.unitPrice, item.discountPercent);
        return sum + unit * item.quantity;
    }, 0);

    const firstOrderDiscount = isFirstOrder
        ? Math.round(subtotal * (STORE_CONFIG.firstOrderDiscountPercent / 100) * 100) / 100
        : 0;

    const afterFirstOrder = Math.max(0, subtotal - firstOrderDiscount);

    let promoDiscount = 0;
    if (activePromo) {
        promoDiscount =
            activePromo.type === 'percent'
                ? Math.round(afterFirstOrder * (activePromo.value / 100) * 100) / 100
                : Math.min(afterFirstOrder, activePromo.value);
    }

    const totalBeforeShipping = Math.max(0, Math.round((afterFirstOrder - promoDiscount) * 100) / 100);
    const shipping =
        cart.length === 0 || totalBeforeShipping >= STORE_CONFIG.freeShippingThreshold ? 0 : STORE_CONFIG.shippingCost;
    const grandTotal = Math.round((totalBeforeShipping + shipping) * 100) / 100;

    const handlePromo = (e: FormEvent) => {
        e.preventDefault();
        const res = applyPromoCode(promoInput);
        setPromoMessage(res.message);
    };

    const handleCheckout = () => {
        setOrderPlaced(true);
        setIsFirstOrder(false);
        clearCart();
    };

    return (
        <StoreLayout title="Mon Panier">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 font-sans">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                    PANIER
                </h1>

                {orderPlaced ? (
                    <div className="mt-8 rounded-2xl border border-[#0B6B0B]/30 bg-[var(--sm-surface)] p-8 text-center">
                        <CheckCircle2 className="mx-auto h-12 w-12 text-[#0B6B0B]" aria-hidden="true" />
                        <h2 className="mt-4 text-2xl font-serif font-bold">Merci pour votre commande !</h2>
                        <p className="mt-2 text-sm text-[var(--sm-muted-fg)]">
                            Votre commande Supermade a été enregistrée. Livraison estimée :{' '}
                            <strong>{STORE_CONFIG.estimatedDelivery}</strong>.
                        </p>
                        <Link
                            href="/nouveau"
                            className="mt-6 inline-block rounded-lg bg-[#E58A00] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#cc7a00]"
                        >
                            Découvrir les nouveautés
                        </Link>
                    </div>
                ) : cart.length === 0 ? (
                    <div className="mt-8 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-10 text-center">
                        <p className="text-lg font-serif text-[var(--sm-fg)]">Votre panier est actuellement vide.</p>
                        <Link
                            href="/vetements"
                            className="mt-5 inline-block rounded-lg bg-[#E58A00] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#cc7a00]"
                        >
                            Explorer la boutique
                        </Link>
                    </div>
                ) : (
                    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                        {/* Items */}
                        <div className="lg:col-span-8 space-y-4">
                            {cart.map((item, idx) => {
                                const unit = getDiscountedPrice(item.unitPrice, item.discountPercent);
                                return (
                                    <div
                                        key={`${item.productId}-${item.color.name}-${item.size}-${item.cut}-${item.pattern}`}
                                        className="flex gap-4 rounded-xl border border-[var(--sm-border)] bg-[var(--sm-bg)] p-4"
                                    >
                                        <Link
                                            href={`/produit/${item.slug}`}
                                            className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--sm-surface)]"
                                        >
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="h-full w-full object-cover"
                                            />
                                        </Link>
                                        <div className="flex flex-1 flex-col justify-between">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <Link
                                                        href={`/produit/${item.slug}`}
                                                        className="font-serif text-base font-bold hover:text-[#E58A00]"
                                                    >
                                                        {item.name}
                                                    </Link>
                                                    <p className="text-xs text-[var(--sm-muted-fg)]">
                                                        {item.color.name} · Taille {item.size} · {item.cut} · {item.pattern}
                                                    </p>
                                                </div>
                                                <span className="font-bold text-sm">
                                                    {formatPrice(unit * item.quantity)}
                                                </span>
                                            </div>

                                            <div className="mt-3 flex items-center justify-between">
                                                <div className="inline-flex items-center rounded border border-[var(--sm-border)]">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateCartQuantity(idx, item.quantity - 1)}
                                                        aria-label="Diminuer la quantité"
                                                        className="px-2.5 py-1 text-xs hover:bg-[var(--sm-surface)] cursor-pointer"
                                                    >
                                                        −
                                                    </button>
                                                    <span className="px-3 text-xs font-medium">{item.quantity}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateCartQuantity(idx, item.quantity + 1)}
                                                        aria-label="Augmenter la quantité"
                                                        className="px-2.5 py-1 text-xs hover:bg-[var(--sm-surface)] cursor-pointer"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFromCart(idx)}
                                                    aria-label={`Supprimer ${item.name}`}
                                                    className="inline-flex items-center gap-1 text-xs text-[var(--sm-muted-fg)] hover:text-red-600 cursor-pointer"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Retirer</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Summary */}
                        <aside className="lg:col-span-4 space-y-5 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 h-fit">
                            <h2 className="text-lg font-serif font-bold">Récapitulatif</h2>

                            <form onSubmit={handlePromo} className="flex gap-2">
                                <input
                                    type="text"
                                    value={promoInput}
                                    onChange={(e) => setPromoInput(e.target.value)}
                                    placeholder="Code promo (SUPER10)"
                                    aria-label="Code promo"
                                    className="flex-1 rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="rounded-md bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 cursor-pointer"
                                >
                                    Appliquer
                                </button>
                            </form>
                            {promoMessage && <p className="text-xs text-[var(--sm-muted-fg)]">{promoMessage}</p>}

                            <div className="space-y-2 border-t border-[var(--sm-border)] pt-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-[var(--sm-muted-fg)]">Sous-total</span>
                                    <span>{formatPrice(subtotal)}</span>
                                </div>

                                {isFirstOrder && (
                                    <div className="flex justify-between text-[#0B6B0B]">
                                        <span>1ère commande (-15 %)</span>
                                        <span>- {formatPrice(firstOrderDiscount)}</span>
                                    </div>
                                )}

                                {activePromo && promoDiscount > 0 && (
                                    <div className="flex justify-between text-[#0B6B0B]">
                                        <span>
                                            Code {activePromo.code}{' '}
                                            <button
                                                type="button"
                                                onClick={removePromoCode}
                                                className="underline text-xs ml-1 cursor-pointer"
                                            >
                                                (x)
                                            </button>
                                        </span>
                                        <span>- {formatPrice(promoDiscount)}</span>
                                    </div>
                                )}

                                <div className="flex justify-between">
                                    <span className="text-[var(--sm-muted-fg)]">Livraison</span>
                                    <span>
                                        {shipping === 0 ? (
                                            <span className="text-[#0B6B0B]">Offerte</span>
                                        ) : (
                                            formatPrice(shipping)
                                        )}
                                    </span>
                                </div>

                                <div className="flex justify-between border-t border-[var(--sm-border)] pt-3 text-base font-bold">
                                    <span>Total</span>
                                    <span>{formatPrice(grandTotal)}</span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleCheckout}
                                className="w-full rounded-lg bg-[#E58A00] py-3 text-sm font-semibold text-white hover:bg-[#cc7a00] cursor-pointer"
                            >
                                Valider la commande
                            </button>
                        </aside>
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
