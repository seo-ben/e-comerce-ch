import { useStore } from '@/contexts/StoreContext';

interface PromoRibbonProps {
    className?: string;
    label?: string;
}

export function PromoRibbon({ className = '', label }: PromoRibbonProps) {
    const { t } = useStore();
    return (
        <div
            className={`promo-ribbon inline-flex items-center justify-center px-8 py-3 text-center text-sm sm:text-base font-serif leading-tight ${className}`}
        >
            <span>{label ?? t('promo.firstOrder')}</span>
        </div>
    );
}
