import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';
import { API_BASE_URL, apiFetch } from '@/lib/api';
import { formatCents } from '@/types/store';

export default function AdminPage() {
    const { user, showToast } = useStore();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [stats, setStats] = useState<any | null>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const isAdmin = user && (user.role === 'ADMIN' || user.role === 'MANAGER');

    const loadAdminData = async () => {
        if (!isAdmin) {
            setLoading(false);
            return;
        }
        try {
            const [s, o] = await Promise.all([apiFetch('/admin/dashboard'), apiFetch<unknown[]>('/admin/orders')]);
            setStats(s);
            setOrders(o);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadAdminData();
    }, [user]);

    const updateStatus = async (orderId: string, status: string) => {
        await apiFetch(`/admin/orders/${orderId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
        showToast(`Statut mis à jour : ${status}`);
        await loadAdminData();
    };

    return (
        <StoreLayout title="Administration Supermade">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 font-sans">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight">ADMINISTRATION</h1>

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
                    <p className="mt-8 text-sm text-[var(--sm-muted-fg)]">Chargement du tableau de bord…</p>
                ) : (
                    <div className="mt-8 space-y-8">
                        {stats && (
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
                        )}

                        <div className="flex flex-wrap gap-3">
                            <a
                                href={`${API_BASE_URL}/admin/export/orders`}
                                className="rounded-lg border border-[var(--sm-border)] px-4 py-2 text-xs font-semibold hover:bg-[var(--sm-surface)]"
                            >
                                Exporter Commandes (CSV)
                            </a>
                            <a
                                href={`${API_BASE_URL}/admin/export/products`}
                                className="rounded-lg border border-[var(--sm-border)] px-4 py-2 text-xs font-semibold hover:bg-[var(--sm-surface)]"
                            >
                                Exporter Produits (CSV)
                            </a>
                        </div>

                        <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6">
                            <h2 className="font-serif text-xl font-bold mb-4">Commandes récentes</h2>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-[var(--sm-border)] text-xs text-[var(--sm-muted-fg)]">
                                            <th className="py-2 pr-4">Numéro</th>
                                            <th className="py-2 pr-4">Client</th>
                                            <th className="py-2 pr-4">Total</th>
                                            <th className="py-2 pr-4">Statut</th>
                                            <th className="py-2">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--sm-border)]">
                                        {orders.map((o) => (
                                            <tr key={o.id}>
                                                <td className="py-2.5 pr-4 font-semibold">{o.number}</td>
                                                <td className="py-2.5 pr-4">{o.email}</td>
                                                <td className="py-2.5 pr-4">{formatCents(o.total)}</td>
                                                <td className="py-2.5 pr-4">{o.status}</td>
                                                <td className="py-2.5">
                                                    <select
                                                        value={o.status}
                                                        onChange={(e) => updateStatus(o.id, e.target.value)}
                                                        className="rounded border border-[var(--sm-border)] bg-[var(--sm-bg)] px-2 py-1 text-xs"
                                                    >
                                                        <option value="PENDING">PENDING</option>
                                                        <option value="PAID">PAID</option>
                                                        <option value="PROCESSING">PROCESSING</option>
                                                        <option value="SHIPPED">SHIPPED</option>
                                                        <option value="DELIVERED">DELIVERED</option>
                                                        <option value="CANCELLED">CANCELLED</option>
                                                    </select>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
