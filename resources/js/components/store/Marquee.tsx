import { Link } from '@inertiajs/react';

const MARQUEE_ITEMS = [
    { label: 'Promo 10%', href: '/soldes', orange: false },
    { label: 'Code promo', href: '/soldes?promo=SUPER10', orange: true },
    { label: 'Tombola', href: '/tombola', orange: false },
    { label: 'Livraison', href: '/livraison', orange: true },
];

export function Marquee() {
    const renderItems = (prefix: string) =>
        MARQUEE_ITEMS.map((item, idx) => (
            <span key={`${prefix}-${idx}`} className="inline-flex items-center">
                <Link
                    href={item.href}
                    className={`mx-6 sm:mx-10 text-sm sm:text-base underline underline-offset-4 transition-opacity hover:opacity-80 ${
                        item.orange ? 'text-[#E58A00]' : 'text-white'
                    }`}
                >
                    {item.label}
                </Link>
                <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
            </span>
        ));

    return (
        <div
            className="marquee-container w-full overflow-hidden bg-black py-3 border-y border-neutral-900"
            role="region"
            aria-label="Promotions et informations"
        >
            <div className="marquee-track items-center">
                <div className="flex items-center">{renderItems('a')}</div>
                <div className="flex items-center" aria-hidden="true">
                    {renderItems('b')}
                </div>
                <div className="flex items-center" aria-hidden="true">
                    {renderItems('c')}
                </div>
            </div>
        </div>
    );
}
