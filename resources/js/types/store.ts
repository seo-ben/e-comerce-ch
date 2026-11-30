export type Gender = 'Masculin' | 'Féminin' | 'Unisexe';

export type CatalogCategory =
    | 'nouveau'
    | 'meilleures-ventes'
    | 'vetements'
    | 'soldes'
    | 'accessoires';

export type CutType = 'Normal' | 'Oversize' | 'Lin';
export type PatternType = 'Uni' | 'Rayé' | 'Imprimé';
export type ThemeMode = 'light' | 'dark' | 'system';
export type Language = 'FR' | 'EN';

export interface ProductColor {
    name: string;
    hex: string;
}

export interface Product {
    id: string;
    ref: string;
    slug: string;
    name: string;
    category: CatalogCategory;
    isNew?: boolean;
    isBestSeller?: boolean;
    gender: Gender;
    type: string;
    subType?: string;
    price: number;
    discountPercent: number;
    stock: number;
    colors: ProductColor[];
    sizes: string[];
    cuts: CutType[];
    patterns: PatternType[];
    material: string;
    length: string;
    description: string;
    details: string[];
    images: string[];
}

export interface CartItem {
    productId: string;
    ref: string;
    slug: string;
    name: string;
    image: string;
    unitPrice: number;
    discountPercent: number;
    color: ProductColor;
    size: string;
    cut: CutType;
    pattern: PatternType;
    quantity: number;
}

export interface PromoCode {
    code: string;
    type: 'percent' | 'fixed';
    value: number;
    label: string;
}

export const STORE_CONFIG = {
    brandName: 'Supermade',
    currency: '€',
    firstOrderDiscountPercent: 15,
    shippingCost: 4.9,
    freeShippingThreshold: 120,
    estimatedDelivery: '2 à 8 jours ouvrés',
    returnDays: 14,
} as const;

export const PROMO_CODES: Record<string, PromoCode> = {
    SUPER10: { code: 'SUPER10', type: 'percent', value: 10, label: '-10 %' },
    WELCOME15: { code: 'WELCOME15', type: 'percent', value: 15, label: '-15 %' },
    STREET20: { code: 'STREET20', type: 'fixed', value: 20, label: '-20 €' },
};

export function getDiscountedPrice(price: number, discountPercent: number): number {
    if (!discountPercent || discountPercent <= 0) return price;
    return Math.round(price * (1 - discountPercent / 100) * 100) / 100;
}

export function formatPrice(amount: number): string {
    const rounded = Math.round(amount * 100) / 100;
    return Number.isInteger(rounded) ? `${rounded} €` : `${rounded.toFixed(2).replace('.', ',')} €`;
}
