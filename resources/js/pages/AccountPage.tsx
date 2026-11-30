import { Link } from '@inertiajs/react';
import { Package, ShieldCheck, Sparkles, User } from 'lucide-react';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useStore } from '@/contexts/StoreContext';

export default function AccountPage() {
    const { isFirstOrder, setIsFirstOrder, favoritesCount, cartCount } = useStore();

    return (
        <StoreLayout title="Mon Compte">
            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 font-sans">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight">MON COMPTE</h1>
                <p className="mt-2 text-lg font-serif text-[var(--sm-muted-fg)]">
                    Gérez votre profil, vos commandes et vos avantages membres.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 space-y-3">
                        <div className="flex items-center gap-3">
                            <User className="h-5 w-5 text-[#E58A00]" aria-hidden="true" />
                            <h2 className="font-serif text-xl font-bold">Espace Membre</h2>
                        </div>
                        <p className="text-sm text-[var(--sm-muted-fg)]">
                            Statut première commande :{' '}
                            <strong className={isFirstOrder ? 'text-[#0B6B0B]' : 'text-[var(--sm-fg)]'}>
                                {isFirstOrder ? 'Éligible (-15 % automatique)' : 'Déjà utilisée'}
                            </strong>
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsFirstOrder(!isFirstOrder)}
                            className="rounded-lg border border-[var(--sm-fg)] px-4 py-1.5 text-xs font-medium hover:bg-[var(--sm-bg)] cursor-pointer"
                        >
                            Simuler {isFirstOrder ? 'commande déjà passée' : 'première commande'}
                        </button>
                    </div>

                    <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 space-y-3">
                        <div className="flex items-center gap-3">
                            <Package className="h-5 w-5 text-[#E58A00]" aria-hidden="true" />
                            <h2 className="font-serif text-xl font-bold">Activité</h2>
                        </div>
                        <p className="text-sm text-[var(--sm-muted-fg)]">
                            Articles dans le panier : <strong>{cartCount}</strong> · Favoris :{' '}
                            <strong>{favoritesCount}</strong>
                        </p>
                        <div className="flex gap-3 pt-1">
                            <Link href="/suivi-commande" className="text-xs font-semibold text-[#E58A00] hover:underline">
                                Suivre une commande
                            </Link>
                            <Link href="/favoris" className="text-xs font-semibold text-[#E58A00] hover:underline">
                                Voir mes favoris
                            </Link>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 space-y-2">
                        <div className="flex items-center gap-3">
                            <Sparkles className="h-5 w-5 text-[#E58A00]" aria-hidden="true" />
                            <h2 className="font-serif text-xl font-bold">Club & Tombola</h2>
                        </div>
                        <p className="text-sm text-[var(--sm-muted-fg)]">
                            Accès prioritaire aux drops limités et tirages mensuels réservés aux membres.
                        </p>
                        <Link href="/club-membres" className="inline-block text-xs font-semibold text-[#E58A00] hover:underline">
                            Découvrir le Club des membres
                        </Link>
                    </div>

                    <div className="rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-6 space-y-2">
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="h-5 w-5 text-[#0B6B0B]" aria-hidden="true" />
                            <h2 className="font-serif text-xl font-bold">Authentification Laravel</h2>
                        </div>
                        <p className="text-sm text-[var(--sm-muted-fg)]">
                            Connectez-vous ou créez un compte permanent via l&apos;espace sécurisé.
                        </p>
                        <div className="flex gap-3 pt-1">
                            <Link href="/login" className="rounded-lg bg-black px-4 py-1.5 text-xs font-semibold text-white">
                                Se connecter
                            </Link>
                            <Link
                                href="/register"
                                className="rounded-lg border border-[var(--sm-fg)] px-4 py-1.5 text-xs font-semibold"
                            >
                                Créer un compte
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}
