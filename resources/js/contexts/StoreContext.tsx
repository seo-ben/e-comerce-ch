import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '@/data/i18n';
import {
    CartItem,
    CutType,
    Language,
    PatternType,
    PROMO_CODES,
    PromoCode,
    Product,
    ProductColor,
    STORE_CONFIG,
    ThemeMode,
    getDiscountedPrice,
} from '@/types/store';

interface StoreContextValue {
    cart: CartItem[];
    cartCount: number;
    favorites: string[];
    favoritesCount: number;
    theme: ThemeMode;
    resolvedTheme: 'light' | 'dark';
    language: Language;
    isFirstOrder: boolean;
    activePromo: PromoCode | null;
    toastMessage: string | null;
    addToCart: (
        product: Product,
        options?: {
            color?: ProductColor;
            size?: string;
            cut?: CutType;
            pattern?: PatternType;
            quantity?: number;
        },
    ) => void;
    removeFromCart: (index: number) => void;
    updateCartQuantity: (index: number, quantity: number) => void;
    clearCart: () => void;
    toggleFavorite: (productId: string) => void;
    isFavorite: (productId: string) => boolean;
    setTheme: (mode: ThemeMode) => void;
    toggleTheme: () => void;
    setLanguage: (lang: Language) => void;
    toggleLanguage: () => void;
    applyPromoCode: (code: string) => { ok: boolean; message: string };
    removePromoCode: () => void;
    setIsFirstOrder: (val: boolean) => void;
    t: (key: string) => string;
    showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

function getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>('supermade-cart', []));
    const [favorites, setFavorites] = useState<string[]>(() => readStorage<string[]>('supermade-favorites', []));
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
            const saved = localStorage.getItem('supermade-lang');
            return saved === 'EN' ? 'EN' : 'FR';
        } catch {
            return 'FR';
        }
    });
    const [isFirstOrder, setIsFirstOrder] = useState<boolean>(() =>
        readStorage<boolean>('supermade-first-order', true),
    );
    const [activePromo, setActivePromo] = useState<PromoCode | null>(() =>
        readStorage<PromoCode | null>('supermade-promo', null),
    );
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const showToast = useCallback((msg: string) => {
        setToastMessage(msg);
    }, []);

    useEffect(() => {
        if (!toastMessage) return;
        const timer = setTimeout(() => setToastMessage(null), 2800);
        return () => clearTimeout(timer);
    }, [toastMessage]);

    useEffect(() => {
        try {
            localStorage.setItem('supermade-cart', JSON.stringify(cart));
        } catch {
            // ignore storage errors
        }
    }, [cart]);

    useEffect(() => {
        try {
            localStorage.setItem('supermade-favorites', JSON.stringify(favorites));
        } catch {
            // ignore
        }
    }, [favorites]);

    useEffect(() => {
        try {
            localStorage.setItem('supermade-first-order', JSON.stringify(isFirstOrder));
        } catch {
            // ignore
        }
    }, [isFirstOrder]);

    useEffect(() => {
        try {
            if (activePromo) {
                localStorage.setItem('supermade-promo', JSON.stringify(activePromo));
            } else {
                localStorage.removeItem('supermade-promo');
            }
        } catch {
            // ignore
        }
    }, [activePromo]);

    // Listen to system color-scheme changes & cross-tab storage sync
    useEffect(() => {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => setSystemTheme(mq.matches ? 'dark' : 'light');
        mq.addEventListener('change', onChange);

        const onStorage = (e: StorageEvent) => {
            if (e.key === 'supermade-theme') {
                setThemeState(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system');
            }
        };
        window.addEventListener('storage', onStorage);

        return () => {
            mq.removeEventListener('change', onChange);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    const resolvedTheme: 'light' | 'dark' = theme === 'system' ? systemTheme : theme;

    // Apply theme to <meta name="color-scheme"> and <html>.dark
    useEffect(() => {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
        if (meta) {
            meta.content = theme === 'system' ? 'light dark' : theme;
        }
        document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    }, [theme, resolvedTheme]);

    const setTheme = useCallback(
        (mode: ThemeMode) => {
            setThemeState(mode);
            try {
                if (mode === 'system') {
                    localStorage.removeItem('supermade-theme');
                } else {
                    localStorage.setItem('supermade-theme', mode);
                }
            } catch {
                // ignore
            }
        },
        [],
    );

    const toggleTheme = useCallback(() => {
        const target: 'light' | 'dark' = resolvedTheme === 'dark' ? 'light' : 'dark';
        if (target === systemTheme) {
            setTheme('system');
        } else {
            setTheme(target);
        }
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

    const addToCart = useCallback(
        (
            product: Product,
            options?: {
                color?: ProductColor;
                size?: string;
                cut?: CutType;
                pattern?: PatternType;
                quantity?: number;
            },
        ) => {
            const color = options?.color ?? product.colors[0];
            const size = options?.size ?? product.sizes[0] ?? 'M';
            const cut = options?.cut ?? product.cuts[0] ?? 'Normal';
            const pattern = options?.pattern ?? product.patterns[0] ?? 'Uni';
            const quantity = Math.max(1, options?.quantity ?? 1);

            setCart((prev) => {
                const idx = prev.findIndex(
                    (item) =>
                        item.productId === product.id &&
                        item.color.name === color.name &&
                        item.size === size &&
                        item.cut === cut &&
                        item.pattern === pattern,
                );
                if (idx >= 0) {
                    const updated = [...prev];
                    updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity };
                    return updated;
                }
                return [
                    ...prev,
                    {
                        productId: product.id,
                        ref: product.ref,
                        slug: product.slug,
                        name: product.name,
                        image: product.images[0],
                        unitPrice: product.price,
                        discountPercent: product.discountPercent,
                        color,
                        size,
                        cut,
                        pattern,
                        quantity,
                    },
                ];
            });

            const unitFinal = getDiscountedPrice(product.price, product.discountPercent);
            showToast(
                language === 'FR'
                    ? `${product.name} (${size}) ajouté au panier · ${unitFinal} ${STORE_CONFIG.currency}`
                    : `${product.name} (${size}) added to cart · ${unitFinal} ${STORE_CONFIG.currency}`,
            );
        },
        [language, showToast],
    );

    const removeFromCart = useCallback((index: number) => {
        setCart((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const updateCartQuantity = useCallback((index: number, quantity: number) => {
        if (quantity <= 0) {
            setCart((prev) => prev.filter((_, i) => i !== index));
            return;
        }
        setCart((prev) => prev.map((item, i) => (i === index ? { ...item, quantity } : item)));
    }, []);

    const clearCart = useCallback(() => {
        setCart([]);
    }, []);

    const toggleFavorite = useCallback(
        (productId: string) => {
            setFavorites((prev) => {
                const exists = prev.includes(productId);
                const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
                showToast(
                    exists
                        ? language === 'FR'
                            ? 'Retiré des favoris'
                            : 'Removed from favorites'
                        : language === 'FR'
                          ? 'Ajouté aux favoris'
                          : 'Added to favorites',
                );
                return next;
            });
        },
        [language, showToast],
    );

    const isFavorite = useCallback((productId: string) => favorites.includes(productId), [favorites]);

    const applyPromoCode = useCallback(
        (rawCode: string) => {
            const normalized = rawCode.trim().toUpperCase();
            if (!normalized) {
                return {
                    ok: false,
                    message: language === 'FR' ? 'Veuillez saisir un code promo.' : 'Please enter a promo code.',
                };
            }
            const found = PROMO_CODES[normalized];
            if (!found) {
                return {
                    ok: false,
                    message:
                        language === 'FR'
                            ? 'Code invalide. Essayez SUPER10, WELCOME15 ou STREET20.'
                            : 'Invalid code. Try SUPER10, WELCOME15 or STREET20.',
                };
            }
            setActivePromo(found);
            return {
                ok: true,
                message:
                    language === 'FR'
                        ? `Code ${found.code} appliqué (${found.label}).`
                        : `Code ${found.code} applied (${found.label}).`,
            };
        },
        [language],
    );

    const removePromoCode = useCallback(() => {
        setActivePromo(null);
    }, []);

    const t = useCallback(
        (key: string) => {
            return translations[language][key] ?? translations.FR[key] ?? key;
        },
        [language],
    );

    const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
    const favoritesCount = favorites.length;

    const value = useMemo<StoreContextValue>(
        () => ({
            cart,
            cartCount,
            favorites,
            favoritesCount,
            theme,
            resolvedTheme,
            language,
            isFirstOrder,
            activePromo,
            toastMessage,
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
            setIsFirstOrder,
            t,
            showToast,
        }),
        [
            cart,
            cartCount,
            favorites,
            favoritesCount,
            theme,
            resolvedTheme,
            language,
            isFirstOrder,
            activePromo,
            toastMessage,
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
            t,
            showToast,
        ],
    );

    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
    const ctx = useContext(StoreContext);
    if (!ctx) {
        throw new Error('useStore must be used within a StoreProvider');
    }
    return ctx;
}
