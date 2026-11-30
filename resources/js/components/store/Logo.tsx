import { Link } from '@inertiajs/react';

interface LogoProps {
    className?: string;
    size?: 'sm' | 'md' | 'lg';
    asLink?: boolean;
}

/**
 * Placeholder brand logo: "LO" in white + "GO" in gray.
 * Easily replaceable with an SVG or image asset.
 */
export function Logo({ className = '', size = 'md', asLink = true }: LogoProps) {
    const sizeClasses = {
        sm: 'text-base tracking-wider',
        md: 'text-xl sm:text-2xl tracking-wider',
        lg: 'text-3xl tracking-wider',
    }[size];

    const content = (
        <span className={`inline-flex items-baseline font-serif font-bold select-none ${sizeClasses} ${className}`}>
            <span className="text-white">LO</span>
            <span className="text-[#8e8e93]">GO</span>
        </span>
    );

    if (!asLink) return content;

    return (
        <Link href="/" aria-label="Supermade — Accueil" className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-[#e58a00]">
            {content}
        </Link>
    );
}
