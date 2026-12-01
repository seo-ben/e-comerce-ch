import { Link } from '@inertiajs/react';
import {
    Download,
    History,
    LayoutDashboard,
    Package,
    Plus,
    ShoppingBag,
    Tag,
    Trash2,
    Trophy,
    Users,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AdminProductModal } from '@/components/store/AdminProductModal';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { API_BASE_URL, ApiError, apiFetch, getAccessToken } from '@/lib/api';
import { formatCents } from '@/types/store';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'promos' | 'customers' | 'audit';

export default function AdminPage() {
    const { user, showToast } = useStore();
    const [tab, setTab] = useState<AdminTab>('dashboard');
    const [loading, setLoading] = useState(true);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [stats, setStats] = useState<any | null>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [products, setProducts] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [categories, setCategories] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [orders, setOrders] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [promos, setPromos] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [tombolas, setTombolas] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [customers, setCustomers] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [auditLogs, setAuditLogs] = useState<any[]>([]);

    // New product modal
    const [showNewProduct, setShowNewProduct] = useState(false);

    // New promo form
    const [newPromo, setNewPromo] = useState({
        code: '',
        type: 'PERCENT',
        value: '10',
        firstOrderOnly: false,
    });

    const isAdmin = user && (user.role === 'ADMIN' || user.role === 'MANAGER');

    const loadAll = useCallback(async () => {
        if (!isAdmin) {
            setLoading(false);
            return;
        }
        try {
            const [s, p, catTree, o, pr, tb, cu, au] = await Promise.all([
                apiFetch('/admin/dashboard'),
                apiFetch<unknown[]>('/admin/products'),
                apiFetch<unknown[]>('/categories'),
                apiFetch<unknown[]>('/admin/orders'),
                apiFetch<unknown[]>('/admin/promo-codes'),
                apiFetch<unknown[]>('/admin/tombola'),
                apiFetch<unknown[]>('/admin/customers'),
                apiFetch<unknown[]>('/admin/audit-logs'),
            ]);
            setStats(s);
            setProducts(p);

            const flatCats: Array<{ id: string; name: string }> = [];
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const flatten = (nodes: any[]) => {
                for (const n of nodes) {
                    const nm = (n.name && typeof n.name === 'object' ? n.name.fr : n.slug) || n.slug;
                    flatCats.push({ id: n.id, name: nm });
                    if (Array.isArray(n.children)) flatten(n.children);
                }
            };
            flatten(catTree);
            setCategories(flatCats);

            setOrders(o);
            setPromos(pr);
            setTombolas(tb);
            setCustomers(cu);
            setAuditLogs(au);
        } catch (err) {
            showToast(err instanceof ApiError ? err.message : 'Erreur de chargement admin.');
        } finally {
            setLoading(false);
        }
    }, [isAdmin, showToast]);

    useEffect(() => {
        void loadAll();
    }, [loadAll]);

    // Authenticated CSV download (sends Bearer token!)
    const downloadCsv = async (entity: 'orders' | 'products' | 'customers') => {
        const token = getAccessToken();
        const res = await fetch(`${API_BASE_URL}/admin/export/${entity}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            credentials: 'include',
        });
        if (!res.ok) {
            showToast('Erreur lors de l’export CSV.');
            return;
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `supermade-${entity}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    const handleDeleteProduct = async (id: string) => {
        await apiFetch(`/admin/products/${id}`, { method: 'DELETE' });
        showToast('Produit supprimé.');
        await loadAll();
    };

    const handleAdjustStock = async (variantId: string, delta: number) => {
        await apiFetch(`/admin/variants/${variantId}/stock`, {
            method: 'PATCH',
            body: JSON.stringify({ delta }),
        });
        showToast(`Stock ajusté (${delta > 0 ? '+' : ''}${delta}).`);
        await loadAll();
    };

    const handleUpdateOrderStatus = async (orderId: string, status: string) => {
        const trackingNumber =
            status === 'SHIPPED' ? window.prompt('Numéro de suivi (optionnel) :') || undefined : undefined;
        await apiFetch(`/admin/orders/${orderId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, trackingNumber, carrier: trackingNumber ? 'Colissimo' : undefined }),
        });
        showToast(`Statut mis à jour : ${status}`);
        await loadAll();
    };

    const handleRefundOrder = async (orderId: string) => {
        await apiFetch(`/admin/orders/${orderId}/refund`, { method: 'POST' });
        showToast('Commande remboursée.');
        await loadAll();
    };

    const handleCreatePromo = async (e: FormEvent) => {
        e.preventDefault();
        try {
            await apiFetch('/admin/promo-codes', {
                method: 'POST',
                body: JSON.stringify({
                    code: newPromo.code.toUpperCase(),
                    type: newPromo.type,
                    value: Number(newPromo.value),
                    firstOrderOnly: newPromo.firstOrderOnly,
                }),
            });
            showToast(`Code promo ${newPromo.code.toUpperCase()} créé.`);
            setNewPromo({ code: '', type: 'PERCENT', value: '10', firstOrderOnly: false });
            await loadAll();
        } catch (err) {
            showToast(err instanceof ApiError ? err.message : 'Erreur création code promo.');
        }
    };

    const handleTogglePromo = async (id: string, isActive: boolean) => {
        await apiFetch(`/admin/promo-codes/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ isActive: !isActive }),
        });
        await loadAll();
    };

    const handleDeletePromo = async (id: string) => {
        await apiFetch(`/admin/promo-codes/${id}`, { method: 'DELETE' });
        await loadAll();
    };

    const handleDrawTombola = async (id: string) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = await apiFetch<any>(`/admin/tombola/${id}/draw`, { method: 'POST' });
        showToast(
            res.winners?.length > 0 ? `Gagnant tiré au sort : ${res.winners.join(', ')}` : 'Aucune participation.',
        );
        await loadAll();
    };

    const handleToggleCustomer = async (id: string, isActive: boolean) => {
        await apiFetch(`/admin/customers/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ isActive: !isActive }),
        });
        await loadAll();
    };

    const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
        { id: 'dashboard', label: 'Vue d’ensemble', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'products', label: `Produits (${products.length})`, icon: <Package className="h-4 w-4" /> },
        { id: 'orders', label: `Commandes (${orders.length})`, icon: <ShoppingBag className="h-4 w-4" /> },
        { id: 'promos', label: 'Promos & Tombola', icon: <Tag className="h-4 w-4" /> },
        { id: 'customers', label: `Clients (${customers.length})`, icon: <Users className="h-4 w-4" /> },
        { id: 'audit', label: 'Audit', icon: <History className="h-4 w-4" /> },
    ];

    return (
        <StoreLayout title="Administration Supermade">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 font-sans">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight">
                        ADMINISTRATION
                    </h1>
                    {isAdmin && (
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => downloadCsv('orders')}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sm-border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--sm-surface)] cursor-pointer"
                            >
                                <Download className="h-3.5 w-3.5" />
                                <span>CSV Commandes</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => downloadCsv('products')}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sm-border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--sm-surface)] cursor-pointer"
                            >
                                <Download className="h-3.5 w-3.5" />
                                <span>CSV Produits</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => downloadCsv('customers')}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sm-border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--sm-surface)] cursor-pointer"
                            >
                                <Download className="h-3.5 w-3.5" />
                                <span>CSV Clients</span>
                            </button>
                        </div>
                    )}
                </div>

                {!isAdmin ? (
                    <div className="mt-8 rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-8 text-center">
                        <p className="text-base">
                            Accès réservé aux administrateurs. Connectez-vous avec un compte ADMIN sur{' '}
                            <Link href="/compte" className="text-[#E58A00] underline">
                                /compte
                            </Link>
                            .
                        </p>
                    </div>
                ) : loading ? (
                    <p className="mt-8 text-sm text-[var(--sm-muted-fg)]">Chargement du back-office…</p>
                ) : (
                    <div className="mt-6 space-y-6">
                        {/* Tabs */}
                        <div className="flex flex-wrap gap-2 border-b border-[var(--sm-border)] pb-3">
                            {tabs.map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setTab(t.id)}
                                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                                        tab === t.id
                                            ? 'bg-black text-white dark:bg-white dark:text-black'
                                            : 'bg-[var(--sm-surface)] text-[var(--sm-muted-fg)] hover:text-[var(--sm-fg)]'
                                    }`}
                                >
                                    {t.icon}
                                    <span>{t.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* TAB: DASHBOARD */}
                        {tab === 'dashboard' && stats && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <div className="rounded-xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5">
                                        <p className="text-xs text-[var(--sm-muted-fg)]">Chiffre d&apos;affaires</p>
                                        <p className="mt-1 text-2xl font-bold">{formatCents(stats.revenueCents || 0)}</p>
                                    </div>
                                    <div className="rounded-xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5">
                                        <p className="text-xs text-[var(--sm-muted-fg)]">Commandes payées</p>
                                        <p className="mt-1 text-2xl font-bold">{stats.orderCount || 0}</p>
                                    </div>
                                    <div className="rounded-xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5">
                                        <p className="text-xs text-[var(--sm-muted-fg)]">Panier moyen</p>
                                        <p className="mt-1 text-2xl font-bold">
                                            {formatCents(stats.averageBasketCents || 0)}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                    <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5">
                                        <h2 className="font-serif text-lg font-bold mb-3">Top 5 Produits vendus</h2>
                                        <ul className="divide-y divide-[var(--sm-border)] text-sm">
                                            {(stats.topProducts || []).map((p: { id: string; sku: string; name: { fr?: string }; soldCount: number }) => (
                                                <li key={p.id} className="flex justify-between py-2">
                                                    <span>
                                                        {p.name?.fr || p.sku} <span className="text-xs text-[var(--sm-muted-fg)]">({p.sku})</span>
                                                    </span>
                                                    <strong>{p.soldCount} ventes</strong>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5">
                                        <h2 className="font-serif text-lg font-bold mb-3">Alertes stock bas (≤ 5)</h2>
                                        {(stats.lowStockVariants || []).length === 0 ? (
                                            <p className="text-sm text-[#0B6B0B]">Tous les stocks sont confortables.</p>
                                        ) : (
                                            <ul className="divide-y divide-[var(--sm-border)] text-sm">
                                                {(stats.lowStockVariants || []).map((v: { id: string; sku: string; stock: number }) => (
                                                    <li key={v.id} className="flex justify-between py-2">
                                                        <span>{v.sku}</span>
                                                        <strong className="text-red-600">{v.stock} restants</strong>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB: PRODUCTS */}
                        {tab === 'products' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h2 className="font-serif text-xl font-bold">Gestion du catalogue</h2>
                                    <button
                                        type="button"
                                        onClick={() => setShowNewProduct((v) => !v)}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E58A00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cc7a00] cursor-pointer"
                                    >
                                        <Plus className="h-4 w-4" />
                                        <span>Nouveau produit</span>
                                    </button>
                                </div>

                                <AdminProductModal
                                    open={showNewProduct}
                                    categories={categories}
                                    onClose={() => setShowNewProduct(false)}
                                    onCreated={loadAll}
                                    onToast={showToast}
                                />

                                <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-[var(--sm-border)] text-[var(--sm-muted-fg)]">
                                                <th className="py-2 pr-3">Produit</th>
                                                <th className="py-2 pr-3">SKU</th>
                                                <th className="py-2 pr-3">Prix</th>
                                                <th className="py-2 pr-3">Stock total</th>
                                                <th className="py-2">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[var(--sm-border)]">
                                            {products.map((p) => {
                                                const totalStock = (p.variants || []).reduce(
                                                    (s: number, v: { stock: number }) => s + v.stock,
                                                    0,
                                                );
                                                const firstVar = p.variants?.[0];
                                                return (
                                                    <tr key={p.id}>
                                                        <td className="py-2.5 pr-3 flex items-center gap-2.5">
                                                            {p.images?.[0]?.url && (
                                                                <img
                                                                    src={p.images[0].url}
                                                                    alt=""
                                                                    className="h-9 w-9 rounded object-cover"
                                                                />
                                                            )}
                                                            <span className="font-semibold">
                                                                {p.name?.fr || p.slug}
                                                            </span>
                                                        </td>
                                                        <td className="py-2.5 pr-3">{p.sku}</td>
                                                        <td className="py-2.5 pr-3">
                                                            {formatCents(p.basePrice)}
                                                            {p.discountPercent > 0 && (
                                                                <span className="ml-1 text-[#E58A00]">
                                                                    (-{p.discountPercent}%)
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-2.5 pr-3">
                                                            <span>{totalStock}</span>
                                                            {firstVar && (
                                                                <span className="ml-2 inline-flex gap-1">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleAdjustStock(firstVar.id, 5)}
                                                                        className="rounded border px-1.5 py-0.5 hover:bg-[var(--sm-bg)] cursor-pointer"
                                                                    >
                                                                        +5
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleAdjustStock(firstVar.id, -1)}
                                                                        className="rounded border px-1.5 py-0.5 hover:bg-[var(--sm-bg)] cursor-pointer"
                                                                    >
                                                                        -1
                                                                    </button>
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-2.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteProduct(p.id)}
                                                                aria-label="Supprimer"
                                                                className="text-red-600 hover:underline cursor-pointer"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* TAB: ORDERS */}
                        {tab === 'orders' && (
                            <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 overflow-x-auto">
                                <h2 className="font-serif text-xl font-bold mb-4">Toutes les commandes</h2>
                                {orders.length === 0 ? (
                                    <p className="text-sm text-[var(--sm-muted-fg)]">
                                        Aucune commande enregistrée pour le moment.
                                    </p>
                                ) : (
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-[var(--sm-border)] text-[var(--sm-muted-fg)]">
                                                <th className="py-2 pr-4">Numéro</th>
                                                <th className="py-2 pr-4">Client</th>
                                                <th className="py-2 pr-4">Total</th>
                                                <th className="py-2 pr-4">Statut</th>
                                                <th className="py-2">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[var(--sm-border)]">
                                            {orders.map((o) => (
                                                <tr key={o.id}>
                                                    <td className="py-2.5 pr-4 font-semibold">{o.number}</td>
                                                    <td className="py-2.5 pr-4">{o.email}</td>
                                                    <td className="py-2.5 pr-4">{formatCents(o.total)}</td>
                                                    <td className="py-2.5 pr-4">{o.status}</td>
                                                    <td className="py-2.5 flex items-center gap-2">
                                                        <select
                                                            value={o.status}
                                                            onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                                            className="rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1"
                                                        >
                                                            <option value="PENDING">PENDING</option>
                                                            <option value="PAID">PAID</option>
                                                            <option value="PROCESSING">PROCESSING</option>
                                                            <option value="SHIPPED">SHIPPED</option>
                                                            <option value="DELIVERED">DELIVERED</option>
                                                            <option value="CANCELLED">CANCELLED</option>
                                                        </select>
                                                        {o.status !== 'REFUNDED' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRefundOrder(o.id)}
                                                                className="text-red-600 hover:underline cursor-pointer"
                                                            >
                                                                Rembourser
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}

                        {/* TAB: PROMOS & TOMBOLA */}
                        {tab === 'promos' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 space-y-4">
                                    <h2 className="font-serif text-xl font-bold">Codes Promo</h2>
                                    <form onSubmit={handleCreatePromo} className="flex flex-wrap gap-2">
                                        <input
                                            type="text"
                                            required
                                            placeholder="Code (ex: DROP20)"
                                            value={newPromo.code}
                                            onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value })}
                                            className="rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-1.5 text-xs"
                                        />
                                        <select
                                            value={newPromo.type}
                                            onChange={(e) => setNewPromo({ ...newPromo, type: e.target.value })}
                                            className="rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1.5 text-xs"
                                        >
                                            <option value="PERCENT">% Remise</option>
                                            <option value="FIXED">Fixe (centimes)</option>
                                            <option value="FREE_SHIPPING">Livraison offerte</option>
                                        </select>
                                        <input
                                            type="number"
                                            value={newPromo.value}
                                            onChange={(e) => setNewPromo({ ...newPromo, value: e.target.value })}
                                            className="w-20 rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1.5 text-xs"
                                        />
                                        <button
                                            type="submit"
                                            className="rounded bg-[#E58A00] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                                        >
                                            Créer
                                        </button>
                                    </form>
                                    <ul className="divide-y divide-[var(--sm-border)] text-xs">
                                        {promos.map((pr) => (
                                            <li key={pr.id} className="flex items-center justify-between py-2.5">
                                                <div>
                                                    <strong>{pr.code}</strong> · {pr.type} ({pr.value})
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTogglePromo(pr.id, pr.isActive)}
                                                        className={`font-semibold cursor-pointer ${
                                                            pr.isActive ? 'text-[#0B6B0B]' : 'text-[var(--sm-muted-fg)]'
                                                        }`}
                                                    >
                                                        {pr.isActive ? 'Actif' : 'Inactif'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeletePromo(pr.id)}
                                                        className="text-red-600 cursor-pointer"
                                                    >
                                                        Supprimer
                                                    </button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 space-y-4">
                                    <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                                        <Trophy className="h-5 w-5 text-[#E58A00]" />
                                        <span>Campagnes Tombola</span>
                                    </h2>
                                    {tombolas.map((tb) => (
                                        <div key={tb.id} className="rounded-xl border border-[var(--sm-border)] bg-[var(--sm-bg)] p-4 text-xs space-y-2">
                                            <p className="font-bold text-sm">{tb.name}</p>
                                            <p className="text-[var(--sm-muted-fg)]">
                                                Participations : <strong>{tb._count?.entries ?? 0}</strong>
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => handleDrawTombola(tb.id)}
                                                className="rounded bg-black px-4 py-1.5 text-white font-semibold cursor-pointer"
                                            >
                                                Tirer un gagnant au sort
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* TAB: CUSTOMERS */}
                        {tab === 'customers' && (
                            <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 overflow-x-auto">
                                <h2 className="font-serif text-xl font-bold mb-4">Clients inscrits</h2>
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-[var(--sm-border)] text-[var(--sm-muted-fg)]">
                                            <th className="py-2 pr-4">Nom</th>
                                            <th className="py-2 pr-4">E-mail</th>
                                            <th className="py-2 pr-4">Rôle</th>
                                            <th className="py-2 pr-4">Points</th>
                                            <th className="py-2">Statut</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--sm-border)]">
                                        {customers.map((c) => (
                                            <tr key={c.id}>
                                                <td className="py-2.5 pr-4 font-semibold">
                                                    {c.firstName} {c.lastName}
                                                </td>
                                                <td className="py-2.5 pr-4">{c.email}</td>
                                                <td className="py-2.5 pr-4">{c.role}</td>
                                                <td className="py-2.5 pr-4">{c.loyaltyPoints} pts</td>
                                                <td className="py-2.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleCustomer(c.id, c.isActive)}
                                                        className={`font-semibold cursor-pointer ${
                                                            c.isActive ? 'text-[#0B6B0B]' : 'text-red-600'
                                                        }`}
                                                    >
                                                        {c.isActive ? 'Actif' : 'Désactivé'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* TAB: AUDIT */}
                        {tab === 'audit' && (
                            <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 overflow-x-auto">
                                <h2 className="font-serif text-xl font-bold mb-4">Journal d&apos;audit</h2>
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-[var(--sm-border)] text-[var(--sm-muted-fg)]">
                                            <th className="py-2 pr-4">Date</th>
                                            <th className="py-2 pr-4">Action</th>
                                            <th className="py-2 pr-4">Entité</th>
                                            <th className="py-2">ID</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--sm-border)]">
                                        {auditLogs.map((log) => (
                                            <tr key={log.id}>
                                                <td className="py-2 pr-4">
                                                    {new Date(log.createdAt).toLocaleString('fr-FR')}
                                                </td>
                                                <td className="py-2 pr-4 font-semibold">{log.action}</td>
                                                <td className="py-2 pr-4">{log.entity}</td>
                                                <td className="py-2">{log.entityId}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
