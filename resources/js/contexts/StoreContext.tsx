import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '@/data/i18n';
import { ApiError, apiFetch, getAccessToken, mapApiProductToUi, setAccessToken } from '@/lib/api';
import {
    CartItem,
    CartPricing,
    Language,
    Product,
    PromoCode,
    ThemeMode,
    UserProfile,
    formatPrice,
    getDiscountedPrice,
} from '@/types/store';

interface StoreContextValue {
    user: UserProfile | null;
    authLoading: boolean;
    cart: CartItem[];
    cartPricing: CartPricing | null;
    cartCount: number;
    favorites: Product[];
    favoritesCount: number;
    theme: ThemeMode;
    resolvedTheme: 'light' | 'dark';
    language: Language;
    isFirstOrder: boolean;
    activePromo: PromoCode | null;
    toastMessage: string | null;
    login: (email: string, password: string) => Promise<UserProfile>;
    register: (data: {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        phone?: string;
    }) => Promise<UserProfile>;
    logout: () => Promise<void>;
    refreshCart: () => Promise<void>;
    refreshWishlist: () => Promise<void>;
    refreshUser: () => Promise<void>;
    addToCart: (product: Product, options?: { variantId?: string; quantity?: number }) => Promise<void>;
    removeFromCart: (cartItemId: string) => Promise<void>;
    updateCartQuantity: (cartItemId: string, quantity: number) => Promise<void>;
    clearCart: () => Promise<void>;
    toggleFavorite: (productId: string) => Promise<void>;
    isFavorite: (productId: string) => boolean;
    setTheme: (mode: ThemeMode) => void;
    toggleTheme: () => void;
    setLanguage: (lang: Language) => void;
    toggleLanguage: () => void;
    applyPromoCode: (code: string) => Promise<{ ok: boolean; message: string }>;
    removePromoCode: () => Promise<void>;
    applyGiftCard: (code: string) => Promise<{ ok: boolean; message: string }>;
    t: (key: string) => string;
    showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCartItems(apiItems: any[], lang: Language): CartItem[] {
    if (!Array.isArray(apiItems)) return [];
    return apiItems.map((item) => {
        const variant = item.variant || {};
        const product = variant.product || {};
        const nameObj = (product.name && typeof product.name === 'object' ? product.name : {}) as Record<string, string>;
        const rawCents = variant.priceOverride ?? product.basePrice ?? 0;
        const compareCents = product.compareAtPrice ?? null;
        const unitCents = compareCents && compareCents > rawCents ? compareCents : rawCents;

        return {
            id: item.id,
            variantId: item.variantId,
            productId: product.id || '',
            ref: product.sku || '',
            slug: product.slug || '',
            name: nameObj[lang === 'EN' ? 'en' : 'fr'] || nameObj.fr || product.slug || 'Article',
            image:
                product.images?.[0]?.url ||
                'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
            unitPrice: unitCents / 100,
            discountPercent: Number(product.discountPercent || 0),
            color: { name: variant.colorName || 'Noir', hex: variant.colorHex || '#111111' },
            size: variant.size === 'UNIQUE' ? 'Unique' : variant.size || 'M',
            cut: variant.fit || 'Normal',
            pattern: variant.pattern || 'Uni',
            quantity: Number(item.quantity || 1),
        };
    });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [authLoading, setAuthLoading] = useState<boolean>(true);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [cartPricing, setCartPricing] = useState<CartPricing | null>(null);
    const [activePromo, setActivePromo] = useState<PromoCode | null>(null);
    const [favorites, setFavorites] = useState<Product[]>([]);
    const [theme, setThemeState] = useState<ThemeMode>(() => {
        if (typeof window === 'undefined') return 'system';
        try {
            const saved = localStorage.getItem('supermade-theme');
            return saved === 'light' || saved === 'dark' ? saved : 'system';
        } catch {
            return 'system';
        }
    });
    const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);
    const [language, setLanguageState] = useState<Language>(() => {
        if (typeof window === 'undefined') return 'FR';
        try {
            return localStorage.getItem('supermade-lang') === 'EN' ? 'EN' : 'FR';
        } catch {
            return 'FR';
        }
    });
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const showToast = useCallback((msg: string) => {
        setToastMessage(msg);
    }, []);

    useEffect(() => {
        if (!toastMessage) return;
        const timer = setTimeout(() => setToastMessage(null), 3000);
        return () => clearTimeout(timer);
    }, [toastMessage]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const applyCartPayload = useCallback((res: any) => {
        setCart(mapCartItems(res?.items || [], language));
        setCartPricing(res?.pricing || null);
        setActivePromo(res?.promoCode || null);
    }, [language]);

    const refreshCart = useCallback(async () => {
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const res = await apiFetch<any>('/cart');
            applyCartPayload(res);
        } catch {
            // ignore network error when backend is offline
        }
    }, [applyCartPayload]);

    const refreshWishlist = useCallback(async () => {
        if (!getAccessToken()) {
            setFavorites([]);
            return;
        }
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const rows = await apiFetch<any[]>('/wishlist');
            setFavorites(rows.map((r) => mapApiProductToUi(r.product, language)));
        } catch {
            setFavorites([]);
        }
    }, [language]);

    const refreshUser = useCallback(async () => {
        if (!getAccessToken()) {
            setUser(null);
            setAuthLoading(false);
            return;
        }
        try {
            const me = await apiFetch<UserProfile>('/auth/me');
            setUser(me);
        } catch {
            setAccessToken(null);
            setUser(null);
        } finally {
            setAuthLoading(false);
        }
    }, []);

    useEffect(() => {
        void (async () => {
            await refreshUser();
            await refreshCart();
            await refreshWishlist();
        })();
    }, [refreshUser, refreshCart, refreshWishlist]);

    useEffect(() => {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => setSystemTheme(mq.matches ? 'dark' : 'light');
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    const resolvedTheme: 'light' | 'dark' = theme === 'system' ? systemTheme : theme;

    useEffect(() => {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
        if (meta) meta.content = theme === 'system' ? 'light dark' : theme;
        document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    }, [theme, resolvedTheme]);

    const setTheme = useCallback((mode: ThemeMode) => {
        setThemeState(mode);
        try {
            if (mode === 'system') localStorage.removeItem('supermade-theme');
            else localStorage.setItem('supermade-theme', mode);
        } catch {
            // ignore
        }
    }, []);

    const toggleTheme = useCallback(() => {
        const target: 'light' | 'dark' = resolvedTheme === 'dark' ? 'light' : 'dark';
        setTheme(target === systemTheme ? 'system' : target);
    }, [resolvedTheme, systemTheme, setTheme]);

    const setLanguage = useCallback((lang: Language) => {
        setLanguageState(lang);
        try {
            localStorage.setItem('supermade-lang', lang);
        } catch {
            // ignore
        }
    }, []);

    const toggleLanguage = useCallback(() => {
        setLanguage(language === 'FR' ? 'EN' : 'FR');
    }, [language, setLanguage]);

    const login = useCallback(
        async (email: string, password: string) => {
            const res = await apiFetch<{ user: UserProfile; accessToken: string }>('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            });
            setAccessToken(res.accessToken);
            setUser(res.user);
            await refreshCart();
            await refreshWishlist();
            showToast(`Bienvenue ${res.user.firstName} !`);
            return res.user;
        },
        [refreshCart, refreshWishlist, showToast],
    );

    const register = useCallback(
        async (data: { email: string; password: string; firstName: string; lastName: string; phone?: string }) => {
            const res = await apiFetch<{ user: UserProfile; accessToken: string }>('/auth/register', {
                method: 'POST',
                body: JSON.stringify(data),
            });
            setAccessToken(res.accessToken);
            setUser(res.user);
            await refreshCart();
            await refreshWishlist();
            showToast(`Compte créé ! Bienvenue ${res.user.firstName}.`);
            return res.user;
        },
        [refreshCart, refreshWishlist, showToast],
    );

    const logout = useCallback(async () => {
        try {
            await apiFetch('/auth/logout', { method: 'POST' });
        } catch {
            // ignore
        }
        setAccessToken(null);
        setUser(null);
        setFavorites([]);
        await refreshCart();
        showToast('Déconnecté.');
    }, [refreshCart, showToast]);

    const addToCart = useCallback(
        async (product: Product, options?: { variantId?: string; quantity?: number }) => {
            const variantId = options?.variantId || product.variants?.[0]?.id;
            if (!variantId) {
                showToast('Aucune variante disponible pour ce produit.');
                return;
            }
            const quantity = Math.max(1, options?.quantity ?? 1);
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const res = await apiFetch<any>('/cart/items', {
                    method: 'POST',
                    body: JSON.stringify({ variantId, quantity }),
                });
                applyCartPayload(res);
                const unitFinal = getDiscountedPrice(product.price, product.discountPercent);
                showToast(`${product.name} ajouté au panier · ${formatPrice(unitFinal)}`);
            } catch (err) {
                showToast(err instanceof ApiError ? err.message : 'Impossible d’ajouter au panier.');
            }
        },
        [applyCartPayload, showToast],
    );

    const updateCartQuantity = useCallback(
        async (cartItemId: string, quantity: number) => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const res = await apiFetch<any>(`/cart/items/${cartItemId}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ quantity }),
                });
                applyCartPayload(res);
            } catch (err) {
                showToast(err instanceof ApiError ? err.message : 'Erreur lors de la mise à jour.');
            }
        },
        [applyCartPayload, showToast],
    );

    const removeFromCart = useCallback(
        async (cartItemId: string) => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const res = await apiFetch<any>(`/cart/items/${cartItemId}`, {
                    method: 'DELETE',
                });
                applyCartPayload(res);
            } catch (err) {
                showToast(err instanceof ApiError ? err.message : 'Erreur lors de la suppression.');
            }
        },
        [applyCartPayload, showToast],
    );

    const clearCart = useCallback(async () => {
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const res = await apiFetch<any>('/cart', { method: 'DELETE' });
            applyCartPayload(res);
        } catch {
            setCart([]);
        }
    }, [applyCartPayload]);

    const isFavorite = useCallback(
        (productId: string) => favorites.some((p) => p.id === productId),
        [favorites],
    );

    const toggleFavorite = useCallback(
        async (productId: string) => {
            if (!getAccessToken()) {
                showToast('Connectez-vous sur /compte pour enregistrer vos favoris.');
                return;
            }
            const exists = isFavorite(productId);
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const rows = await apiFetch<any[]>(`/wishlist/${productId}`, {
                    method: exists ? 'DELETE' : 'POST',
                });
                setFavorites(rows.map((r) => mapApiProductToUi(r.product, language)));
                showToast(exists ? 'Retiré des favoris' : 'Ajouté aux favoris');
            } catch (err) {
                showToast(err instanceof ApiError ? err.message : 'Erreur favoris.');
            }
        },
        [isFavorite, language, showToast],
    );

    const applyPromoCode = useCallback(
        async (code: string) => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const res = await apiFetch<any>('/cart/promo', {
                    method: 'POST',
                    body: JSON.stringify({ code }),
                });
                applyCartPayload(res);
                return { ok: true, message: `Code ${code.toUpperCase()} appliqué.` };
            } catch (err) {
                return {
                    ok: false,
                    message: err instanceof ApiError ? err.message : 'Code promo invalide.',
                };
            }
        },
        [applyCartPayload],
    );

    const removePromoCode = useCallback(async () => {
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const res = await apiFetch<any>('/cart/promo', { method: 'DELETE' });
            applyCartPayload(res);
        } catch {
            // ignore
        }
    }, [applyCartPayload]);

    const applyGiftCard = useCallback(
        async (code: string) => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const res = await apiFetch<any>('/cart/gift-card', {
                    method: 'POST',
                    body: JSON.stringify({ code }),
                });
                applyCartPayload(res);
                return { ok: true, message: 'Carte cadeau appliquée.' };
            } catch (err) {
                return {
                    ok: false,
                    message: err instanceof ApiError ? err.message : 'Carte cadeau invalide.',
                };
            }
        },
        [applyCartPayload],
    );

    const t = useCallback(
        (key: string) => translations[language][key] ?? translations.FR[key] ?? key,
        [language],
    );

    const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
    const favoritesCount = favorites.length;
    const isFirstOrder = user ? !user.isFirstOrderDone : true;

    const value = useMemo<StoreContextValue>(
        () => ({
            user,
            authLoading,
            cart,
            cartPricing,
            cartCount,
            favorites,
            favoritesCount,
            theme,
            resolvedTheme,
            language,
            isFirstOrder,
            activePromo,
            toastMessage,
            login,
            register,
            logout,
            refreshCart,
            refreshWishlist,
            refreshUser,
            addToCart,
            removeFromCart,
            updateCartQuantity,
            clearCart,
            toggleFavorite,
            isFavorite,
            setTheme,
            toggleTheme,
            setLanguage,
            toggleLanguage,
            applyPromoCode,
            removePromoCode,
            applyGiftCard,
            t,
            showToast,
        }),
        [
            user,
            authLoading,
            cart,
            cartPricing,
            cartCount,
            favorites,
            favoritesCount,
            theme,
            resolvedTheme,
            language,
            isFirstOrder,
            activePromo,
            toastMessage,
            login,
            register,
            logout,
            refreshCart,
            refreshWishlist,
            refreshUser,
            addToCart,
            removeFromCart,
            updateCartQuantity,
            clearCart,
            toggleFavorite,
            isFavorite,
            setTheme,
            toggleTheme,
            setLanguage,
            toggleLanguage,
            applyPromoCode,
            removePromoCode,
            applyGiftCard,
            t,
            showToast,
        ],
    );

    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
    const ctx = useContext(StoreContext);
    if (!ctx) throw new Error('useStore must be used within a StoreProvider');
    return ctx;
}
