import { Link, router, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    Heart,
    Languages,
    Menu,
    Moon,
    Search,
    ShoppingBag,
    Sun,
    User,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useStore } from '@/contexts/StoreContext';
import { Logo } from './Logo';
import { CLOTHING_LEVEL_1, MegaMenu, PANTALONS_SUBMENU } from './MegaMenu';

export function Header() {
    const { url } = usePage();
    const { cartCount, favoritesCount, resolvedTheme, toggleTheme, language, toggleLanguage, t } = useStore();

    const [megaMenuOpen, setMegaMenuOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [mobileClothingOpen, setMobileClothingOpen] = useState(false);
    const [mobilePantalonsOpen, setMobilePantalonsOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);
    const navRef = useRef<HTMLElement>(null);

    const pathname = url.split('?')[0];

    const navItems = [
        { label: t('nav.new'), href: '/nouveau', hasDropdown: false },
        { label: t('nav.bestsellers'), href: '/meilleures-ventes', hasDropdown: true },
        { label: t('nav.clothing'), href: '/vetements', hasDropdown: true, isMega: true },
        { label: t('nav.sales'), href: '/soldes', hasDropdown: true },
        { label: t('nav.accessories'), href: '/accessoires', hasDropdown: true },
        { label: t('nav.about'), href: '/a-propos', hasDropdown: false },
    ];

    useEffect(() => {
        if (searchOpen) {
            searchInputRef.current?.focus();
        }
    }, [searchOpen]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMegaMenuOpen(false);
                setSearchOpen(false);
                setMobileMenuOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        setSearchOpen(false);
        router.visit(`/recherche?q=${encodeURIComponent(searchQuery.trim())}`);
    };

    return (
        <header className="sticky top-0 z-40 w-full bg-black text-white border-b border-neutral-900">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                {/* Left: Mobile burger + Logo */}
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((v) => !v)}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="mobile-nav-drawer"
                        aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                        className="inline-flex items-center justify-center rounded-md p-1.5 text-white hover:bg-neutral-800 lg:hidden cursor-pointer"
                    >
                        {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
                    </button>
                    <Logo size="md" />
                </div>

                {/* Center: Full navigation in small-caps */}
                <nav
                    ref={navRef}
                    aria-label="Navigation principale"
                    className="hidden lg:flex items-center justify-center gap-6 xl:gap-8"
                >
                    {navItems.map((item) => {
                        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                        if (item.isMega) {
                            return (
                                <div
                                    key={item.href}
                                    className="relative"
                                    onMouseEnter={() => setMegaMenuOpen(true)}
                                    onMouseLeave={() => setMegaMenuOpen(false)}
                                >
                                    <div className="flex items-center gap-1">
                                        <Link
                                            href={item.href}
                                            aria-current={isActive ? 'page' : undefined}
                                            className={`inline-flex items-center gap-1 py-1 text-xs tracking-[0.12em] uppercase transition-colors hover:text-[#E58A00] ${
                                                isActive
                                                    ? 'underline underline-offset-4 decoration-2 text-white'
                                                    : 'text-neutral-200'
                                            }`}
                                        >
                                            <span>{item.label}</span>
                                        </Link>
                                        <button
                                            type="button"
                                            aria-expanded={megaMenuOpen}
                                            aria-label="Ouvrir le menu Vêtements"
                                            onClick={() => setMegaMenuOpen((v) => !v)}
                                            className="p-0.5 text-neutral-300 hover:text-[#E58A00] cursor-pointer"
                                        >
                                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    </div>
                                    <MegaMenu open={megaMenuOpen} onClose={() => setMegaMenuOpen(false)} />
                                </div>
                            );
                        }

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={isActive ? 'page' : undefined}
                                className={`inline-flex items-center gap-1 py-1 text-xs tracking-[0.12em] uppercase transition-colors hover:text-[#E58A00] ${
                                    isActive
                                        ? 'underline underline-offset-4 decoration-2 text-white'
                                        : 'text-neutral-200'
                                }`}
                            >
                                <span>{item.label}</span>
                                {item.hasDropdown && <ChevronDown className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right: Action icons */}
                <div className="flex items-center gap-2 sm:gap-3.5">
                    <button
                        type="button"
                        onClick={() => setSearchOpen((v) => !v)}
                        aria-label="Rechercher un produit"
                        aria-expanded={searchOpen}
                        className="rounded-md p-1.5 text-white transition-colors hover:text-[#E58A00] cursor-pointer"
                    >
                        <Search className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        onClick={toggleLanguage}
                        aria-label={`Changer de langue (actuelle : ${language})`}
                        className="inline-flex items-center gap-1 rounded-md p-1.5 text-xs font-sans font-medium text-white transition-colors hover:text-[#E58A00] cursor-pointer"
                    >
                        <Languages className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                        <span className="hidden sm:inline">{language}</span>
                    </button>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={resolvedTheme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
                        className="rounded-md p-1.5 text-white transition-colors hover:text-[#E58A00] cursor-pointer"
                    >
                        {resolvedTheme === 'dark' ? (
                            <Sun className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                        ) : (
                            <Moon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                        )}
                    </button>

                    <Link
                        href="/favoris"
                        aria-label={`Favoris (${favoritesCount})`}
                        className="relative rounded-md p-1.5 text-white transition-colors hover:text-[#E58A00]"
                    >
                        <Heart className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                        {favoritesCount > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E58A00] px-1 font-sans text-[10px] font-bold text-black">
                                {favoritesCount}
                            </span>
                        )}
                    </Link>

                    <Link
                        href="/compte"
                        aria-label="Mon compte"
                        className="rounded-md p-1.5 text-white transition-colors hover:text-[#E58A00]"
                    >
                        <User className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                    </Link>

                    <Link
                        href="/panier"
                        aria-label={`Panier (${cartCount} article${cartCount > 1 ? 's' : ''})`}
                        className="relative rounded-md p-1.5 text-white transition-colors hover:text-[#E58A00]"
                    >
                        <ShoppingBag className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                        {cartCount > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E58A00] px-1 font-sans text-[10px] font-bold text-black">
                                {cartCount}
                            </span>
                        )}
                    </Link>
                </div>
            </div>

            {/* Expandable Search Bar */}
            {searchOpen && (
                <div className="border-t border-neutral-800 bg-neutral-950 px-4 py-3 sm:px-6">
                    <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-2 font-sans">
                        <input
                            ref={searchInputRef}
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Rechercher un hoodie, pantalon cargo, sacoche, réf. HO-001…"
                            aria-label="Rechercher des produits"
                            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2 text-sm text-white placeholder:text-neutral-400 focus:border-[#E58A00] focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="rounded-lg bg-[#E58A00] px-4 py-2 text-sm font-semibold text-black hover:bg-[#cc7a00] cursor-pointer"
                        >
                            Rechercher
                        </button>
                    </form>
                </div>
            )}

            {/* Mobile Drawer Navigation with Accordion */}
            {mobileMenuOpen && (
                <nav
                    id="mobile-nav-drawer"
                    aria-label="Navigation mobile"
                    className="border-t border-neutral-800 bg-black px-4 py-4 lg:hidden"
                >
                    <ul className="space-y-2">
                        {navItems.map((item) => {
                            const isActive = pathname === item.href;
                            if (item.isMega) {
                                return (
                                    <li key={item.href} className="border-b border-neutral-900 pb-2">
                                        <div className="flex items-center justify-between">
                                            <Link
                                                href={item.href}
                                                onClick={() => setMobileMenuOpen(false)}
                                                aria-current={isActive ? 'page' : undefined}
                                                className={`py-2 text-sm tracking-widest uppercase ${
                                                    isActive ? 'underline underline-offset-4 text-[#E58A00]' : 'text-white'
                                                }`}
                                            >
                                                {item.label}
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => setMobileClothingOpen((v) => !v)}
                                                aria-expanded={mobileClothingOpen}
                                                aria-label="Afficher les catégories de vêtements"
                                                className="p-2 text-neutral-300 cursor-pointer"
                                            >
                                                <ChevronDown
                                                    className={`h-4 w-4 transition-transform ${
                                                        mobileClothingOpen ? 'rotate-180' : ''
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </div>
                                        {mobileClothingOpen && (
                                            <ul className="mt-1 space-y-1 pl-4 border-l border-neutral-800">
                                                {CLOTHING_LEVEL_1.map((sub) => (
                                                    <li key={sub.label}>
                                                        {sub.hasSubmenu ? (
                                                            <div>
                                                                <div className="flex items-center justify-between">
                                                                    <Link
                                                                        href={`/vetements?type=${encodeURIComponent(sub.query)}`}
                                                                        onClick={() => setMobileMenuOpen(false)}
                                                                        className="py-1.5 text-sm text-neutral-300 hover:text-white"
                                                                    >
                                                                        {sub.label}
                                                                    </Link>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setMobilePantalonsOpen((v) => !v)}
                                                                        aria-expanded={mobilePantalonsOpen}
                                                                        aria-label="Sous-catégories Pantalons"
                                                                        className="p-1.5 text-neutral-400 cursor-pointer"
                                                                    >
                                                                        <ChevronDown
                                                                            className={`h-3.5 w-3.5 transition-transform ${
                                                                                mobilePantalonsOpen ? 'rotate-180' : ''
                                                                            }`}
                                                                            aria-hidden="true"
                                                                        />
                                                                    </button>
                                                                </div>
                                                                {mobilePantalonsOpen && (
                                                                    <ul className="pl-4 space-y-1 border-l border-neutral-800">
                                                                        {PANTALONS_SUBMENU.map((p) => (
                                                                            <li key={p}>
                                                                                <Link
                                                                                    href={`/vetements?type=Pantalons&subType=${encodeURIComponent(p)}`}
                                                                                    onClick={() => setMobileMenuOpen(false)}
                                                                                    className="block py-1 text-xs text-neutral-400 hover:text-white"
                                                                                >
                                                                                    {p}
                                                                                </Link>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <Link
                                                                href={`/vetements?type=${encodeURIComponent(sub.query)}`}
                                                                onClick={() => setMobileMenuOpen(false)}
                                                                className="block py-1.5 text-sm text-neutral-300 hover:text-white"
                                                            >
                                                                {sub.label}
                                                            </Link>
                                                        )}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </li>
                                );
                            }

                            return (
                                <li key={item.href} className="border-b border-neutral-900 pb-2">
                                    <Link
                                        href={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={`block py-2 text-sm tracking-widest uppercase ${
                                            isActive ? 'underline underline-offset-4 text-[#E58A00]' : 'text-white'
                                        }`}
                                    >
                                        {item.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            )}
        </header>
    );
}
