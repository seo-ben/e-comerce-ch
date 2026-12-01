import { Link } from '@inertiajs/react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { ApiError, apiFetch } from '@/lib/api';
import { STORE_CONFIG, formatCents, formatPrice, getDiscountedPrice } from '@/types/store';

export default function CartPage() {
    const {
        user,
        cart,
        cartPricing,
        updateCartQuantity,
        removeFromCart,
        refreshCart,
        activePromo,
        applyPromoCode,
        removePromoCode,
    } = useStore();

    const [promoInput, setPromoInput] = useState('');
    const [promoMessage, setPromoMessage] = useState<string | null>(null);

    const [email, setEmail] = useState(user?.email ?? '');
    const [fullName, setFullName] = useState(user ? `${user.firstName} ${user.lastName}` : '');
    const [line1, setLine1] = useState('');
    const [city, setCity] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [country, setCountry] = useState('FR');
    const [phone, setPhone] = useState(user?.phone ?? '');

    const [submitting, setSubmitting] = useState(false);
    const [checkoutError, setCheckoutError] = useState<string | null>(null);
    const [createdOrder, setCreatedOrder] = useState<{ number: string; total: number; status: string } | null>(null);

    useEffect(() => {
        if (user) {
            if (!email) setEmail(user.email);
            if (!fullName) setFullName(`${user.firstName} ${user.lastName}`);
            if (!phone && user.phone) setPhone(user.phone);
        }
    }, [user, email, fullName, phone]);

    const handlePromo = async (e: FormEvent) => {
        e.preventDefault();
        const res = await applyPromoCode(promoInput);
        setPromoMessage(res.message);
    };

    const handleCheckout = async (e: FormEvent) => {
        e.preventDefault();
        setCheckoutError(null);
        setSubmitting(true);

        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const res = await apiFetch<any>('/checkout', {
                method: 'POST',
                body: JSON.stringify({
                    email,
                    shippingAddress: { fullName, line1, city, postalCode, country, phone },
                }),
            });
            setCreatedOrder({
                number: res.order.number,
                total: res.order.total,
                status: res.order.status,
            });
            await refreshCart();
        } catch (err) {
            setCheckoutError(err instanceof ApiError ? err.message : 'Erreur lors de la validation de la commande.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <StoreLayout title="Mon Panier">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 font-sans">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                    PANIER
                </h1>

                {createdOrder ? (
                    <div className="mt-8 rounded-2xl border border-[#0B6B0B]/30 bg-[var(--sm-surface)] p-8 text-center">
                        <CheckCircle2 className="mx-auto h-12 w-12 text-[#0B6B0B]" aria-hidden="true" />
                        <h2 className="mt-4 text-2xl font-serif font-bold">
                            Commande {createdOrder.number} enregistrée !
                        </h2>
                        <p className="mt-2 text-sm text-[var(--sm-muted-fg)]">
                            Statut : <strong>{createdOrder.status}</strong> · Total :{' '}
                            <strong>{formatCents(createdOrder.total)}</strong> · Livraison estimée :{' '}
                            <strong>{STORE_CONFIG.estimatedDelivery}</strong>.
                        </p>
                        <div className="mt-6 flex flex-wrap justify-center gap-3">
                            <Link
                                href={`/suivi-commande`}
                                className="rounded-lg bg-black px-6 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
                            >
                                Suivre ma commande
                            </Link>
                            <Link
                                href="/nouveau"
                                className="rounded-lg bg-[#E58A00] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#cc7a00]"
                            >
                                Découvrir les nouveautés
                            </Link>
                        </div>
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
                        <div className="lg:col-span-7 space-y-4">
                            {cart.map((item) => {
                                const unit = getDiscountedPrice(item.unitPrice, item.discountPercent);
                                return (
                                    <div
                                        key={item.id}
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
                                                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                                        aria-label="Diminuer la quantité"
                                                        className="px-2.5 py-1 text-xs hover:bg-[var(--sm-surface)] cursor-pointer"
                                                    >
                                                        −
                                                    </button>
                                                    <span className="px-3 text-xs font-medium">{item.quantity}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                                        aria-label="Augmenter la quantité"
                                                        className="px-2.5 py-1 text-xs hover:bg-[var(--sm-surface)] cursor-pointer"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFromCart(item.id)}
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

                        {/* Summary & Real Checkout Form */}
                        <aside className="lg:col-span-5 space-y-5 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 h-fit">
                            <h2 className="text-lg font-serif font-bold">Récapitulatif</h2>

                            <form onSubmit={handlePromo} className="flex gap-2">
                                <input
                                    type="text"
                                    value={promoInput}
                                    onChange={(e) => setPromoInput(e.target.value)}
                                    placeholder="Code promo (PROMO10, BIENVENUE15)"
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

                            {cartPricing && (
                                <div className="space-y-2 border-t border-[var(--sm-border)] pt-4 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-[var(--sm-muted-fg)]">Sous-total</span>
                                        <span>{formatCents(cartPricing.subtotal)}</span>
                                    </div>

                                    {cartPricing.firstOrderDiscount > 0 && (
                                        <div className="flex justify-between text-[#0B6B0B]">
                                            <span>1ère commande (-15 %)</span>
                                            <span>- {formatCents(cartPricing.firstOrderDiscount)}</span>
                                        </div>
                                    )}

                                    {activePromo && cartPricing.promoDiscount > 0 && (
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
                                            <span>- {formatCents(cartPricing.promoDiscount)}</span>
                                        </div>
                                    )}

                                    <div className="flex justify-between">
                                        <span className="text-[var(--sm-muted-fg)]">Livraison</span>
                                        <span>
                                            {cartPricing.shippingCost === 0 ? (
                                                <span className="text-[#0B6B0B]">Offerte</span>
                                            ) : (
                                                formatCents(cartPricing.shippingCost)
                                            )}
                                        </span>
                                    </div>

                                    <div className="flex justify-between border-t border-[var(--sm-border)] pt-3 text-base font-bold">
                                        <span>Total</span>
                                        <span>{formatCents(cartPricing.total)}</span>
                                    </div>
                                </div>
                            )}

                            {/* Checkout Shipping Form */}
                            <form onSubmit={handleCheckout} className="space-y-3 border-t border-[var(--sm-border)] pt-4">
                                <h3 className="text-sm font-semibold">Adresse de livraison</h3>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="E-mail de confirmation *"
                                    className="w-full rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs"
                                />
                                <input
                                    type="text"
                                    required
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="Nom complet *"
                                    className="w-full rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs"
                                />
                                <input
                                    type="text"
                                    required
                                    value={line1}
                                    onChange={(e) => setLine1(e.target.value)}
                                    placeholder="Adresse *"
                                    className="w-full rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="text"
                                        required
                                        value={postalCode}
                                        onChange={(e) => setPostalCode(e.target.value)}
                                        placeholder="Code postal *"
                                        className="rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs"
                                    />
                                    <input
                                        type="text"
                                        required
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        placeholder="Ville *"
                                        className="rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="text"
                                        required
                                        value={country}
                                        onChange={(e) => setCountry(e.target.value)}
                                        placeholder="Pays (FR) *"
                                        className="rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs"
                                    />
                                    <input
                                        type="tel"
                                        required
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="Téléphone *"
                                        className="rounded-md border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs"
                                    />
                                </div>

                                {checkoutError && <p className="text-xs text-red-600 font-medium">{checkoutError}</p>}

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full rounded-lg bg-[#E58A00] py-3 text-sm font-semibold text-white hover:bg-[#cc7a00] disabled:opacity-50 cursor-pointer"
                                >
                                    {submitting ? 'Validation en cours…' : 'Passer la commande'}
                                </button>
                            </form>
                        </aside>
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
