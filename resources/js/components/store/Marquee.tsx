import { Link } from '@inertiajs/react';

export interface MarqueeItemData {
    id?: string;
    label: string;
    url: string;
    color?: string;
    position?: number;
    isActive?: boolean;
}

const DEFAULT_MARQUEE_ITEMS: MarqueeItemData[] = [
    { label: 'Promo 10%', url: '/soldes', color: 'white' },
    { label: 'Code promo', url: '/soldes?promo=SUPER10', color: 'orange' },
    { label: 'Tombola', url: '/tombola', color: 'white' },
    { label: 'Livraison', url: '/livraison', color: 'orange' },
];

interface MarqueeProps {
    items?: MarqueeItemData[];
}

export function Marquee({ items }: MarqueeProps) {
    const activeItems = items === undefined ? DEFAULT_MARQUEE_ITEMS : items.filter((item) => item.isActive !== false);

    if (activeItems.length === 0) {
        return null;
    }

    const renderItems = (prefix: string) =>
        activeItems.map((item, idx) => {
            const isOrange = item.color === 'orange';
            const className = `mx-6 sm:mx-10 text-sm sm:text-base underline underline-offset-4 transition-opacity hover:opacity-80 ${
                isOrange ? 'text-[#E58A00]' : 'text-white'
            }`;
            const isExternal = /^https?:\/\//i.test(item.url);

            return (
                <span key={`${prefix}-${item.id ?? idx}`} className="inline-flex items-center">
                    {isExternal ? (
                        <a href={item.url} target="_blank" rel="noreferrer" className={className}>
                            {item.label}
                        </a>
                    ) : (
                        <Link href={item.url || '/'} className={className}>
                            {item.label}
                        </Link>
                    )}
                    <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
                </span>
            );
        });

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
