import type { CutType, Gender, PatternType, Product } from '@/types/store';

function resolveApiBaseUrl(): string {
    const envUrl = import.meta.env.VITE_API_URL as string | undefined;
    if (typeof window !== 'undefined') {
        const host = window.location.hostname;
        if (host && host !== 'localhost' && host !== '127.0.0.1') {
            return `http://${host}:3001/api/v1`;
        }
    }
    return envUrl || 'http://127.0.0.1:3001/api/v1';
}

export const API_BASE_URL = resolveApiBaseUrl();

const TOKEN_KEY = 'supermade-access-token';

export function getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
        return localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

export function setAccessToken(token: string | null): void {
    if (typeof window === 'undefined') return;
    try {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        else localStorage.removeItem(TOKEN_KEY);
    } catch {
        // ignore
    }
}

export class ApiError extends Error {
    statusCode: number;
    code: string;
    constructor(statusCode: number, code: string, message: string) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
    }
}

async function refreshAccessToken(): Promise<string | null> {
    try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { accessToken?: string };
        if (data.accessToken) {
            setAccessToken(data.accessToken);
            return data.accessToken;
        }
        return null;
    } catch {
        return null;
    }
}

export async function apiFetch<T>(
    path: string,
    options: RequestInit & { retryAuth?: boolean } = {},
): Promise<T> {
    const token = getAccessToken();
    const headers = new Headers(options.headers || {});
    if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
        headers.set('Content-Type', 'application/json');
    }
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        credentials: 'include',
    });

    if (res.status === 401 && options.retryAuth !== false && token) {
        const nextToken = await refreshAccessToken();
        if (nextToken) {
            return apiFetch<T>(path, { ...options, retryAuth: false });
        }
        setAccessToken(null);
    }

    if (!res.ok) {
        let errBody: { code?: string; message?: string } = {};
        try {
            errBody = await res.json();
        } catch {
            // ignore
        }
        throw new ApiError(res.status, errBody.code || 'API_ERROR', errBody.message || `Erreur ${res.status}`);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
}

const GENDER_MAP: Record<string, Gender> = {
    MEN: 'Masculin',
    WOMEN: 'Féminin',
    UNISEX: 'Unisexe',
};

const FIT_MAP: Record<string, CutType> = {
    NORMAL: 'Normal',
    OVERSIZE: 'Oversize',
    LIN: 'Lin',
};

const PATTERN_MAP: Record<string, PatternType> = {
    UNI: 'Uni',
    RAYE: 'Rayé',
    IMPRIME: 'Imprimé',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapApiProductToUi(p: any, lang: 'FR' | 'EN' = 'FR'): Product {
    const loc = lang === 'EN' ? 'en' : 'fr';
    const nameObj = (p.name && typeof p.name === 'object' ? p.name : { fr: String(p.name || p.slug) }) as Record<
        string,
        string
    >;
    const descObj = (
        p.description && typeof p.description === 'object' ? p.description : { fr: String(p.description || '') }
    ) as Record<string, string>;

    const variants = Array.isArray(p.variants) ? p.variants : [];
    const colorMap = new Map<string, { name: string; hex: string }>();
    const sizeSet = new Set<string>();

    for (const v of variants) {
        if (v.colorName) colorMap.set(v.colorName, { name: v.colorName, hex: v.colorHex || '#111111' });
        if (v.size) sizeSet.add(v.size === 'UNIQUE' ? 'Unique' : String(v.size));
    }

    const baseCents = Number(p.basePrice || 0);
    const compareCents = p.compareAtPrice ? Number(p.compareAtPrice) : null;
    const rawPriceCents = compareCents && compareCents > baseCents ? compareCents : baseCents;
    const discountPercent = Number(p.discountPercent || 0);

    const catNameObj =
        p.category?.name && typeof p.category.name === 'object'
            ? (p.category.name as Record<string, string>)
            : null;

    return {
        id: p.id,
        ref: p.sku || p.id,
        slug: p.slug,
        name: nameObj[loc] || nameObj.fr || p.slug,
        category: p.category?.type === 'ACCESSORY' ? 'accessoires' : p.isOnSale ? 'soldes' : 'vetements',
        categorySlug: p.category?.slug,
        isNew: Boolean(p.isNew),
        isBestSeller: Boolean(p.isBestSeller),
        gender: GENDER_MAP[p.gender] || 'Unisexe',
        type: catNameObj?.[loc] || catNameObj?.fr || 'Vêtements',
        price: Math.round((rawPriceCents / 100) * 100) / 100,
        priceCents: baseCents,
        discountPercent,
        stock: Number(p.availableStock ?? 12),
        colors: colorMap.size > 0 ? Array.from(colorMap.values()) : [{ name: 'Noir', hex: '#111111' }],
        sizes: sizeSet.size > 0 ? Array.from(sizeSet) : ['S', 'M', 'L', 'XL'],
        cuts: [FIT_MAP[p.fit] || 'Normal', 'Oversize', 'Lin'],
        patterns: [PATTERN_MAP[p.pattern] || 'Uni', 'Rayé', 'Imprimé'],
        material: p.material || 'Coton 80% / Polyester 20%',
        length: p.length || 'Standard',
        description: descObj[loc] || descObj.fr || '',
        details: [
            `Matière : ${p.material || 'Coton 80% / Polyester 20%'}`,
            `Coupe : ${FIT_MAP[p.fit] || 'Normal'}`,
            `Longueur : ${p.length || 'Standard'}`,
        ],
        images:
            Array.isArray(p.images) && p.images.length > 0
                ? p.images.map((img: { url: string }) => img.url)
                : ['https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80'],
        variants,
    };
}
