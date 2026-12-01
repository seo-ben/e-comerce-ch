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

export interface ProductVariant {
    id: string;
    sku: string;
    colorName: string;
    colorHex: string;
    size: string;
    fit: string;
    pattern: string;
    priceOverride: number | null;
    stock: number;
    reservedStock: number;
}

export interface Product {
    id: string;
    ref: string;
    slug: string;
    name: string;
    category: CatalogCategory;
    categorySlug?: string;
    isNew?: boolean;
    isBestSeller?: boolean;
    gender: Gender;
    type: string;
    subType?: string;
    price: number; // in euros
    priceCents: number;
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
    variants: ProductVariant[];
}

export interface CartItem {
    id: string;
    variantId: string;
    productId: string;
    ref: string;
    slug: string;
    name: string;
    image: string;
    unitPrice: number; // in euros
    discountPercent: number;
    color: ProductColor;
    size: string;
    cut: string;
    pattern: string;
    quantity: number;
}

export interface CartPricing {
    subtotalBeforeProductDiscount: number; // cents
    productDiscountTotal: number;
    subtotal: number;
    promoDiscount: number;
    firstOrderDiscount: number;
    giftCardDiscount: number;
    shippingCost: number;
    total: number;
}

export interface UserProfile {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    role: 'CUSTOMER' | 'ADMIN' | 'MANAGER';
    locale: string;
    theme: 'LIGHT' | 'DARK';
    isFirstOrderDone: boolean;
    memberTier: 'STANDARD' | 'SILVER' | 'GOLD';
    loyaltyPoints: number;
}

export interface PromoCode {
    code: string;
    type: 'PERCENT' | 'FIXED' | 'FREE_SHIPPING';
    value: number;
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

export function getDiscountedPrice(price: number, discountPercent: number): number {
    if (!discountPercent || discountPercent <= 0) return price;
    return Math.round(price * (1 - discountPercent / 100) * 100) / 100;
}

export function formatPrice(amount: number): string {
    const rounded = Math.round(amount * 100) / 100;
    return Number.isInteger(rounded) ? `${rounded} €` : `${rounded.toFixed(2).replace('.', ',')} €`;
}

export function formatCents(cents: number): string {
    return formatPrice(cents / 100);
}
