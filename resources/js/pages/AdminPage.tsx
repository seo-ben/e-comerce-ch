import { Link } from '@inertiajs/react';
import {
    Download,
    History,
    LayoutDashboard,
    Megaphone,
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
import { Marquee, MarqueeItemData } from '@/components/store/Marquee';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { API_BASE_URL, ApiError, apiFetch, getAccessToken } from '@/lib/api';
import { formatCents } from '@/types/store';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'promos' | 'marquee' | 'customers' | 'audit';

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
    const [marqueeItems, setMarqueeItems] = useState<MarqueeItemData[]>([]);

    // New product modal
    const [showNewProduct, setShowNewProduct] = useState(false);

    // New promo form
    const [newPromo, setNewPromo] = useState({
        code: '',
        type: 'PERCENT',
        value: '10',
        firstOrderOnly: false,
    });

    // New marquee item form
    const [newMarquee, setNewMarquee] = useState({
        label: '',
        url: '/soldes',
        color: 'white',
        position: '0',
        isActive: true,
    });

    const isAdmin = user && (user.role === 'ADMIN' || user.role === 'MANAGER');

    const loadAll = useCallback(async () => {
        if (!isAdmin) {
            setLoading(false);
            return;
        }
        try {
            const [s, p, catTree, o, pr, tb, cu, au, mq] = await Promise.all([
                apiFetch('/admin/dashboard'),
                apiFetch<unknown[]>('/admin/products'),
                apiFetch<unknown[]>('/categories'),
                apiFetch<unknown[]>('/admin/orders'),
                apiFetch<unknown[]>('/admin/promo-codes'),
                apiFetch<unknown[]>('/admin/tombola'),
                apiFetch<unknown[]>('/admin/customers'),
                apiFetch<unknown[]>('/admin/audit-logs'),
                apiFetch<MarqueeItemData[]>('/admin/marquee'),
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
            setMarqueeItems(mq);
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

    const handleCreateMarquee = async (e: FormEvent) => {
        e.preventDefault();
        try {
            await apiFetch('/admin/marquee', {
                method: 'POST',
                body: JSON.stringify({
                    label: newMarquee.label,
                    url: newMarquee.url,
                    color: newMarquee.color,
                    position: Number(newMarquee.position) || 0,
                    isActive: newMarquee.isActive,
                }),
            });
            showToast(`Élément « ${newMarquee.label} » ajouté au bandeau.`);
            setNewMarquee({
                label: '',
                url: '/soldes',
                color: 'white',
                position: String(marqueeItems.length + 1),
                isActive: true,
            });
            await loadAll();
        } catch (err) {
            showToast(err instanceof ApiError ? err.message : 'Erreur création bandeau.');
        }
    };

    const handleToggleMarquee = async (id: string, isActive: boolean) => {
        await apiFetch(`/admin/marquee/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ isActive: !isActive }),
        });
        showToast(!isActive ? 'Élément activé sur le bandeau.' : 'Élément masqué du bandeau.');
        await loadAll();
    };

    const handleUpdateMarquee = async (item: MarqueeItemData) => {
        if (!item.id) return;
        await apiFetch(`/admin/marquee/${item.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
                label: item.label,
                url: item.url,
                color: item.color,
                position: Number(item.position) || 0,
            }),
        });
        showToast('Élément du bandeau mis à jour.');
        await loadAll();
    };

    const handleDeleteMarquee = async (id: string) => {
        await apiFetch(`/admin/marquee/${id}`, { method: 'DELETE' });
        showToast('Élément supprimé du bandeau.');
        await loadAll();
    };

    const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
        { id: 'dashboard', label: 'Vue d’ensemble', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'products', label: `Produits (${products.length})`, icon: <Package className="h-4 w-4" /> },
        { id: 'orders', label: `Commandes (${orders.length})`, icon: <ShoppingBag className="h-4 w-4" /> },
        { id: 'promos', label: 'Promos & Tombola', icon: <Tag className="h-4 w-4" /> },
        { id: 'marquee', label: `Bandeau (${marqueeItems.filter((m) => m.isActive !== false).length})`, icon: <Megaphone className="h-4 w-4" /> },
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

                        {/* TAB: MARQUEE / BANDEAU DÉFILANT */}
                        {tab === 'marquee' && (
                            <div className="space-y-6">
                                <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <h2 className="font-serif text-xl font-bold">Aperçu en direct du bandeau</h2>
                                            <p className="text-xs text-[var(--sm-muted-fg)]">
                                                Seuls les éléments marqués « Actif » apparaissent sur la page d&apos;accueil.
                                            </p>
                                        </div>
                                    </div>
                                    <div className="overflow-hidden rounded-lg border border-[var(--sm-border)]">
                                        {marqueeItems.some((m) => m.isActive !== false) ? (
                                            <Marquee items={marqueeItems} />
                                        ) : (
                                            <div className="bg-black py-3 text-center text-xs text-neutral-400">
                                                Aucun élément actif — le bandeau est actuellement masqué sur le site.
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 space-y-4">
                                    <h3 className="font-serif text-lg font-bold">Ajouter un élément au bandeau</h3>
                                    <div className="flex flex-wrap gap-2 text-xs">
                                        <span className="text-[var(--sm-muted-fg)] self-center">Modèles rapides :</span>
                                        {[
                                            { label: 'Promo 10%', url: '/soldes', color: 'white' },
                                            { label: 'Code promo', url: '/soldes?promo=SUPER10', color: 'orange' },
                                            { label: 'Tombola', url: '/tombola', color: 'white' },
                                            { label: 'Livraison', url: '/livraison', color: 'orange' },
                                            { label: 'Nouveautés', url: '/nouveau', color: 'white' },
                                        ].map((preset) => (
                                            <button
                                                key={preset.label}
                                                type="button"
                                                onClick={() =>
                                                    setNewMarquee((prev) => ({
                                                        ...prev,
                                                        label: preset.label,
                                                        url: preset.url,
                                                        color: preset.color,
                                                    }))
                                                }
                                                className="rounded-full border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-1 hover:border-[#E58A00] cursor-pointer"
                                            >
                                                + {preset.label}
                                            </button>
                                        ))}
                                    </div>

                                    <form onSubmit={handleCreateMarquee} className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                                        <div className="sm:col-span-3">
                                            <label className="block text-[11px] font-semibold text-[var(--sm-muted-fg)] mb-1">
                                                Texte affiché
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="Ex: Livraison offerte"
                                                value={newMarquee.label}
                                                onChange={(e) => setNewMarquee({ ...newMarquee, label: e.target.value })}
                                                className="w-full rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div className="sm:col-span-4">
                                            <label className="block text-[11px] font-semibold text-[var(--sm-muted-fg)] mb-1">
                                                Lien (URL interne ou externe)
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="/soldes"
                                                value={newMarquee.url}
                                                onChange={(e) => setNewMarquee({ ...newMarquee, url: e.target.value })}
                                                className="w-full rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="block text-[11px] font-semibold text-[var(--sm-muted-fg)] mb-1">
                                                Couleur
                                            </label>
                                            <select
                                                value={newMarquee.color}
                                                onChange={(e) => setNewMarquee({ ...newMarquee, color: e.target.value })}
                                                className="w-full rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1.5 text-xs"
                                            >
                                                <option value="white">Blanc</option>
                                                <option value="orange">Orange (#E58A00)</option>
                                            </select>
                                        </div>
                                        <div className="sm:col-span-1">
                                            <label className="block text-[11px] font-semibold text-[var(--sm-muted-fg)] mb-1">
                                                Ordre
                                            </label>
                                            <input
                                                type="number"
                                                value={newMarquee.position}
                                                onChange={(e) => setNewMarquee({ ...newMarquee, position: e.target.value })}
                                                className="w-full rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div className="sm:col-span-2 flex items-center gap-2">
                                            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={newMarquee.isActive}
                                                    onChange={(e) => setNewMarquee({ ...newMarquee, isActive: e.target.checked })}
                                                />
                                                <span>Actif</span>
                                            </label>
                                            <button
                                                type="submit"
                                                className="ml-auto inline-flex items-center gap-1 rounded bg-[#E58A00] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                                            >
                                                <Plus className="h-3.5 w-3.5" />
                                                <span>Ajouter</span>
                                            </button>
                                        </div>
                                    </form>
                                </div>

                                <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 overflow-x-auto">
                                    <h3 className="font-serif text-lg font-bold mb-3">Éléments du bandeau ({marqueeItems.length})</h3>
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-[var(--sm-border)] text-[var(--sm-muted-fg)]">
                                                <th className="py-2 pr-3">Ordre</th>
                                                <th className="py-2 pr-3">Texte</th>
                                                <th className="py-2 pr-3">Lien</th>
                                                <th className="py-2 pr-3">Couleur</th>
                                                <th className="py-2 pr-3">Statut</th>
                                                <th className="py-2">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[var(--sm-border)]">
                                            {marqueeItems.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="py-2.5 pr-3">
                                                        <input
                                                            type="number"
                                                            value={item.position ?? 0}
                                                            onChange={(e) => {
                                                                const val = Number(e.target.value);
                                                                setMarqueeItems((prev) =>
                                                                    prev.map((m) => (m.id === item.id ? { ...m, position: val } : m)),
                                                                );
                                                            }}
                                                            className="w-16 rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <input
                                                            type="text"
                                                            value={item.label}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setMarqueeItems((prev) =>
                                                                    prev.map((m) => (m.id === item.id ? { ...m, label: val } : m)),
                                                                );
                                                            }}
                                                            className="w-44 rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1 font-medium"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <input
                                                            type="text"
                                                            value={item.url}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setMarqueeItems((prev) =>
                                                                    prev.map((m) => (m.id === item.id ? { ...m, url: val } : m)),
                                                                );
                                                            }}
                                                            className="w-52 rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <select
                                                            value={item.color || 'white'}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setMarqueeItems((prev) =>
                                                                    prev.map((m) => (m.id === item.id ? { ...m, color: val } : m)),
                                                                );
                                                            }}
                                                            className="rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1"
                                                        >
                                                            <option value="white">Blanc</option>
                                                            <option value="orange">Orange</option>
                                                        </select>
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => item.id && handleToggleMarquee(item.id, item.isActive !== false)}
                                                            className={`rounded-full px-3 py-1 font-semibold cursor-pointer ${
                                                                item.isActive !== false
                                                                    ? 'bg-emerald-600/15 text-[#0B6B0B]'
                                                                    : 'bg-neutral-500/15 text-[var(--sm-muted-fg)]'
                                                            }`}
                                                        >
                                                            {item.isActive !== false ? 'Actif' : 'Inactif'}
                                                        </button>
                                                    </td>
                                                    <td className="py-2.5 flex items-center gap-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleUpdateMarquee(item)}
                                                            className="font-semibold text-[#E58A00] hover:underline cursor-pointer"
                                                        >
                                                            Enregistrer
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => item.id && handleDeleteMarquee(item.id)}
                                                            aria-label="Supprimer"
                                                            className="text-red-600 hover:underline cursor-pointer"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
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
