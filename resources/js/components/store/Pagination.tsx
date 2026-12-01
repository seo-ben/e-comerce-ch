import { ChevronRight } from 'lucide-react';
import { useStore } from '@/contexts/StoreContext';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    perPage: number;
    onPageChange: (page: number) => void;
    onPerPageChange: (perPage: number) => void;
}

export function Pagination({ currentPage, totalPages, perPage, onPageChange, onPerPageChange }: PaginationProps) {
    const { t } = useStore();
    const pages = Array.from({ length: Math.max(1, totalPages) }, (_, i) => i + 1);

    return (
        <nav
            aria-label="Pagination du catalogue"
            className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--sm-border)] pt-6 font-sans text-xs text-[var(--sm-muted-fg)]"
        >
            {/* Left: Afficher 12 */}
            <div className="flex items-center gap-2 rounded-lg border border-[var(--sm-border)] px-3 py-1.5">
                <label htmlFor="per-page-select" className="text-[var(--sm-muted-fg)]">
                    {t('pagination.show')}
                </label>
                <select
                    id="per-page-select"
                    value={perPage}
                    onChange={(e) => onPerPageChange(Number(e.target.value))}
                    className="bg-transparent font-semibold text-[var(--sm-fg)] focus:outline-none cursor-pointer"
                >
                    <option value={12}>12 {t('pagination.pages')}</option>
                    <option value={24}>24 {t('pagination.pages')}</option>
                    <option value={36}>36 {t('pagination.pages')}</option>
                </select>
            </div>

            {/* Center/Right: page numbers + next */}
            <div className="flex items-center gap-1.5">
                {pages.map((p) => (
                    <button
                        key={p}
                        type="button"
                        onClick={() => onPageChange(p)}
                        aria-label={`Page ${p}`}
                        aria-current={p === currentPage ? 'page' : undefined}
                        className={`flex h-7 w-7 items-center justify-center rounded border text-xs transition cursor-pointer ${
                            p === currentPage
                                ? 'border-[var(--sm-fg)] bg-[var(--sm-fg)] text-[var(--sm-bg)] font-semibold'
                                : 'border-[var(--sm-border)] text-[var(--sm-muted-fg)] hover:border-[var(--sm-fg)] hover:text-[var(--sm-fg)]'
                        }`}
                    >
                        {p}
                    </button>
                ))}
                <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                    aria-label="Page suivante"
                    className="flex h-7 items-center gap-1 rounded border border-[var(--sm-border)] px-2.5 text-xs text-[var(--sm-fg)] transition hover:border-[var(--sm-fg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                    <span>{t('pagination.next')}</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            </div>
        </nav>
    );
}
