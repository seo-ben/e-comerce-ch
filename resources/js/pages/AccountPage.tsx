import { Link } from '@inertiajs/react';
import { Download, Eye, LogOut, Package, Shield, Sparkles, User } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { API_BASE_URL, ApiError, apiFetch, getAccessToken } from '@/lib/api';
import { formatCents } from '@/types/store';

interface OrderSummary {
    id: string;
    number: string;
    status: string;
    total: number;
    createdAt: string;
}

export default function AccountPage() {
    const { user, authLoading, login, register, logout, favoritesCount, cartCount, showToast } = useStore();

    const [mode, setMode] = useState<'login' | 'register'>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [phone, setPhone] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const [orders, setOrders] = useState<OrderSummary[]>([]);

    const fetchInvoiceBlob = async (orderNumber: string, download: boolean) => {
        const token = getAccessToken();
        const res = await fetch(`${API_BASE_URL}/orders/${orderNumber}/invoice`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            credentials: 'include',
        });
        if (!res.ok) {
            showToast('Impossible de récupérer la facture.');
            return;
        }
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        if (download) {
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = `facture-${orderNumber}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        } else {
            window.open(blobUrl, '_blank', 'noopener,noreferrer');
        }
    };

    useEffect(() => {
        if (!user) {
            setOrders([]);
            return;
        }
        apiFetch<OrderSummary[]>('/orders')
            .then(setOrders)
            .catch(() => setOrders([]));
    }, [user]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setSubmitting(true);
        try {
            if (mode === 'login') {
                await login(email, password);
            } else {
                await register({ email, password, firstName, lastName, phone: phone || undefined });
            }
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Erreur d’authentification.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <StoreLayout title="Mon Compte">
            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 font-sans">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight">MON COMPTE</h1>

                {authLoading ? (
                    <p className="mt-8 text-sm text-[var(--sm-muted-fg)]">Chargement…</p>
                ) : !user ? (
                    <div className="mt-8 mx-auto max-w-md rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6">
                        <div className="flex gap-2 border-b border-[var(--sm-border)] pb-3 mb-5">
                            <button
                                type="button"
                                onClick={() => {
                                    setMode('login');
                                    setError(null);
                                }}
                                className={`flex-1 rounded-lg py-2 text-sm font-semibold cursor-pointer ${
                                    mode === 'login'
                                        ? 'bg-black text-white dark:bg-white dark:text-black'
                                        : 'text-[var(--sm-muted-fg)]'
                                }`}
                            >
                                Connexion
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setMode('register');
                                    setError(null);
                                }}
                                className={`flex-1 rounded-lg py-2 text-sm font-semibold cursor-pointer ${
                                    mode === 'register'
                                        ? 'bg-black text-white dark:bg-white dark:text-black'
                                        : 'text-[var(--sm-muted-fg)]'
                                }`}
                            >
                                Inscription
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3">
                            {mode === 'register' && (
                                <>
                                    <div className="grid grid-cols-2 gap-2">
                                        <input
                                            type="text"
                                            required
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                            placeholder="Prénom *"
                                            className="rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                                        />
                                        <input
                                            type="text"
                                            required
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            placeholder="Nom *"
                                            className="rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="Téléphone"
                                        className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                                    />
                                </>
                            )}
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Adresse e-mail *"
                                className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                            />
                            <input
                                type="password"
                                required
                                minLength={8}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Mot de passe *"
                                className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-sm"
                            />

                            {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full rounded-lg bg-[#E58A00] py-2.5 text-sm font-semibold text-white hover:bg-[#cc7a00] disabled:opacity-50 cursor-pointer"
                            >
                                {submitting
                                    ? 'Patientez…'
                                    : mode === 'login'
                                      ? 'Se connecter'
                                      : 'Créer mon compte'}
                            </button>
                        </form>
                    </div>
                ) : (
                    <div className="mt-8 space-y-8">
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6">
                            <div className="flex items-center gap-3">
                                <User className="h-6 w-6 text-[#E58A00]" aria-hidden="true" />
                                <div>
                                    <h2 className="font-serif text-xl font-bold">
                                        {user.firstName} {user.lastName}
                                    </h2>
                                    <p className="text-xs text-[var(--sm-muted-fg)]">
                                        {user.email} · Rôle : <strong>{user.role}</strong>
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                {(user.role === 'ADMIN' || user.role === 'MANAGER') && (
                                    <Link
                                        href="/admin"
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E58A00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cc7a00]"
                                    >
                                        <Shield className="h-4 w-4" aria-hidden="true" />
                                        <span>Administration</span>
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={logout}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sm-fg)] px-4 py-2 text-xs font-semibold hover:bg-[var(--sm-bg)] cursor-pointer"
                                >
                                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Déconnexion</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                            <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 space-y-2">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="h-5 w-5 text-[#E58A00]" aria-hidden="true" />
                                    <h3 className="font-serif text-lg font-bold">Club & Avantages</h3>
                                </div>
                                <p className="text-sm text-[var(--sm-muted-fg)]">
                                    Palier : <strong>{user.memberTier}</strong> · Points :{' '}
                                    <strong>{user.loyaltyPoints} pts</strong>
                                </p>
                                <p className="text-xs text-[#0B6B0B]">
                                    {!user.isFirstOrderDone
                                        ? 'Éligible à -15 % sur votre première commande'
                                        : 'Avantage première commande déjà utilisé'}
                                </p>
                            </div>

                            <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 space-y-2">
                                <div className="flex items-center gap-2">
                                    <Package className="h-5 w-5 text-[#E58A00]" aria-hidden="true" />
                                    <h3 className="font-serif text-lg font-bold">Panier & Favoris</h3>
                                </div>
                                <p className="text-sm text-[var(--sm-muted-fg)]">
                                    Panier : <strong>{cartCount}</strong> · Favoris : <strong>{favoritesCount}</strong>
                                </p>
                                <div className="flex gap-4 pt-1">
                                    <Link href="/panier" className="text-xs font-semibold text-[#E58A00] hover:underline">
                                        Voir le panier
                                    </Link>
                                    <Link href="/favoris" className="text-xs font-semibold text-[#E58A00] hover:underline">
                                        Voir les favoris
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Real Order History */}
                        <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6">
                            <h3 className="font-serif text-xl font-bold mb-4">Mes commandes</h3>
                            {orders.length === 0 ? (
                                <p className="text-sm text-[var(--sm-muted-fg)]">Aucune commande passée pour le moment.</p>
                            ) : (
                                <div className="divide-y divide-[var(--sm-border)]">
                                    {orders.map((ord) => (
                                        <div key={ord.id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm">
                                            <div>
                                                <p className="font-semibold">{ord.number}</p>
                                                <p className="text-xs text-[var(--sm-muted-fg)]">
                                                    {new Date(ord.createdAt).toLocaleDateString('fr-FR')} · Statut :{' '}
                                                    <strong>{ord.status}</strong>
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="font-bold">{formatCents(ord.total)}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => void fetchInvoiceBlob(ord.number, false)}
                                                    className="inline-flex items-center gap-1 rounded-md border border-[var(--sm-border)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--sm-bg)] cursor-pointer"
                                                >
                                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Voir</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => void fetchInvoiceBlob(ord.number, true)}
                                                    className="inline-flex items-center gap-1 rounded-md border border-[#E58A00] px-2.5 py-1 text-xs font-semibold text-[#E58A00] hover:bg-[#E58A00] hover:text-white transition cursor-pointer"
                                                >
                                                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Télécharger PDF</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
