import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

export const CLOTHING_LEVEL_1 = [
    { label: 'T-shirts', query: 'T-shirts' },
    { label: 'Chemises', query: 'Chemises' },
    { label: 'Polos', query: 'Polos' },
    { label: 'Tops et débardeurs', query: 'Tops et débardeurs' },
    { label: 'Blouses', query: 'Blouses' },
    { label: 'Sweats et hoodies', query: 'Sweats et hoodies' },
    { label: 'Pulls et cardigans', query: 'Pulls et cardigans' },
    { label: 'Jeans', query: 'Jeans' },
    { label: 'Pantalons', query: 'Pantalons', hasSubmenu: true },
    { label: 'Shorts', query: 'Shorts' },
];

export const PANTALONS_SUBMENU = [
    'Jean',
    'Pantalon droit',
    'Pantalon slim',
    'Pantalon skinny',
    'Pantalon palazzo',
    'Pantalon cargo',
    'Pantalon chino',
    'Pantalon cigarette',
    'Pantalon tailleur',
    'Pantalon fluide',
];

interface MegaMenuProps {
    open: boolean;
    onClose: () => void;
}

export function MegaMenu({ open, onClose }: MegaMenuProps) {
    const [pantalonsOpen, setPantalonsOpen] = useState(false);

    if (!open) return null;

    return (
        <div
            className="absolute left-1/2 top-full z-50 pt-2 -translate-x-1/2"
            onMouseLeave={() => setPantalonsOpen(false)}
        >
            <div className="flex items-start gap-2 rounded-2xl bg-black/95 p-3 shadow-2xl border border-neutral-800">
                {/* Level 1 white rounded panel */}
                <ul
                    className="w-60 rounded-xl bg-white py-3 px-4 font-serif text-base text-black shadow-lg"
                    aria-label="Catégories de vêtements"
                >
                    {CLOTHING_LEVEL_1.map((item) => {
                        const isPantalons = Boolean(item.hasSubmenu);
                        return (
                            <li
                                key={item.label}
                                onMouseEnter={() => setPantalonsOpen(isPantalons)}
                            >
                                <div className="flex items-center justify-between">
                                    <Link
                                        href={`/vetements?type=${encodeURIComponent(item.query)}`}
                                        onClick={onClose}
                                        className={`flex w-full items-center justify-between py-1.5 transition-colors hover:text-[#737373] ${
                                            isPantalons && pantalonsOpen ? 'text-[#737373]' : 'text-black'
                                        }`}
                                    >
                                        <span>{item.label}</span>
                                        {isPantalons && (
                                            <ChevronRight
                                                className={`h-4 w-4 transition-opacity ${
                                                    pantalonsOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                                }`}
                                                aria-hidden="true"
                                            />
                                        )}
                                    </Link>
                                </div>
                            </li>
                        );
                    })}
                </ul>

                {/* Level 2 Pantalons submenu */}
                {pantalonsOpen && (
                    <ul
                        className="w-60 rounded-xl bg-white py-3 px-4 font-serif text-base text-black shadow-lg animate-in fade-in-0 zoom-in-95 duration-150"
                        aria-label="Types de pantalons"
                    >
                        {PANTALONS_SUBMENU.map((sub) => (
                            <li key={sub}>
                                <Link
                                    href={`/vetements?type=Pantalons&subType=${encodeURIComponent(sub)}`}
                                    onClick={onClose}
                                    className="block py-1.5 text-black transition-colors hover:text-[#737373]"
                                >
                                    {sub}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
