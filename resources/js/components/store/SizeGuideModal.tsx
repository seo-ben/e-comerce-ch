import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface SizeGuideModalProps {
    open: boolean;
    onClose: () => void;
}

const SIZE_ROWS = [
    { size: 'XS', chest: '84 – 88 cm', waist: '66 – 70 cm', hips: '90 – 94 cm', length: '64 cm' },
    { size: 'S', chest: '88 – 94 cm', waist: '70 – 76 cm', hips: '94 – 100 cm', length: '66 cm' },
    { size: 'M', chest: '94 – 100 cm', waist: '76 – 82 cm', hips: '100 – 106 cm', length: '69 cm' },
    { size: 'L', chest: '100 – 106 cm', waist: '82 – 88 cm', hips: '106 – 112 cm', length: '72 cm' },
    { size: 'XL', chest: '106 – 112 cm', waist: '88 – 94 cm', hips: '112 – 118 cm', length: '74 cm' },
    { size: 'XXL', chest: '112 – 120 cm', waist: '94 – 102 cm', hips: '118 – 126 cm', length: '77 cm' },
];

export function SizeGuideModal({ open, onClose }: SizeGuideModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="size-guide-title"
            {...({ closedby: 'any' } as Record<string, string>)}
            onClose={onClose}
            onClick={(e) => {
                const dialog = dialogRef.current;
                if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
                const r = dialog.getBoundingClientRect();
                if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
                    dialog.close();
                }
            }}
            className="m-auto w-[min(92vw,620px)] rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-bg)] p-6 text-[var(--sm-fg)] shadow-2xl font-sans"
        >
            <div className="flex items-center justify-between border-b border-[var(--sm-border)] pb-4">
                <h1 id="size-guide-title" className="text-lg font-semibold">
                    Guide des tailles Supermade
                </h1>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fermer le guide des tailles"
                    className="rounded-lg p-1.5 text-[var(--sm-muted-fg)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-fg)] cursor-pointer"
                >
                    <X className="h-5 w-5" aria-hidden="true" />
                </button>
            </div>

            <p className="mt-4 text-sm text-[var(--sm-muted-fg)]">
                Mesures indicatives du corps en centimètres. Pour une coupe <strong>Oversize</strong>, prenez votre taille
                habituelle ; pour un rendu plus ajusté, prenez une taille en dessous.
            </p>

            <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                    <thead>
                        <tr className="border-b border-[var(--sm-border)] text-xs uppercase tracking-wider text-[var(--sm-muted-fg)]">
                            <th className="py-2.5 pr-4">Taille</th>
                            <th className="py-2.5 pr-4">Poitrine</th>
                            <th className="py-2.5 pr-4">Tour de taille</th>
                            <th className="py-2.5 pr-4">Hanches</th>
                            <th className="py-2.5">Longueur</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--sm-border)]">
                        {SIZE_ROWS.map((row) => (
                            <tr key={row.size} className="hover:bg-[var(--sm-surface)]">
                                <td className="py-2.5 pr-4 font-semibold">{row.size}</td>
                                <td className="py-2.5 pr-4">{row.chest}</td>
                                <td className="py-2.5 pr-4">{row.waist}</td>
                                <td className="py-2.5 pr-4">{row.hips}</td>
                                <td className="py-2.5">{row.length}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-6 flex justify-end">
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-black cursor-pointer"
                >
                    Compris
                </button>
            </div>
        </dialog>
    );
}
