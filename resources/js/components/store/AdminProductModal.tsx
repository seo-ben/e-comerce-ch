import { ImagePlus, Link2, Upload, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { API_BASE_URL, ApiError, apiFetch, getAccessToken } from '@/lib/api';

interface CategoryOption {
    id: string;
    name: string;
}

interface AdminProductModalProps {
    open: boolean;
    categories: CategoryOption[];
    onClose: () => void;
    onCreated: () => Promise<void>;
    onToast: (msg: string) => void;
}

export function AdminProductModal({ open, categories, onClose, onCreated, onToast }: AdminProductModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const [sku, setSku] = useState('');
    const [nameFr, setNameFr] = useState('');
    const [slug, setSlug] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [gender, setGender] = useState<'UNISEX' | 'MEN' | 'WOMEN'>('UNISEX');
    const [priceEur, setPriceEur] = useState('75');
    const [discountPercent, setDiscountPercent] = useState('0');
    const [initialStock, setInitialStock] = useState('12');
    const [material, setMaterial] = useState('Coton 80 % / Polyester 20 %');
    const [descriptionFr, setDescriptionFr] = useState('');
    const [isNew, setIsNew] = useState(true);
    const [isBestSeller, setIsBestSeller] = useState(false);

    const [imageMode, setImageMode] = useState<'url' | 'upload'>('url');
    const [imageUrl, setImageUrl] = useState(
        'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
    );
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (categories.length > 0 && !categoryId) {
            setCategoryId(categories[0].id);
        }
    }, [categories, categoryId]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    const handleFileUpload = async (file: File | undefined) => {
        if (!file) return;
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const token = getAccessToken();
            const res = await fetch(`${API_BASE_URL}/admin/uploads/image`, {
                method: 'POST',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                credentials: 'include',
                body: formData,
            });
            if (!res.ok) {
                throw new Error('Échec de l’envoi de l’image.');
            }
            const data = (await res.json()) as { url: string };
            setImageUrl(data.url);
            onToast('Image importée avec succès.');
        } catch (err) {
            onToast(err instanceof Error ? err.message : 'Erreur upload image.');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await apiFetch('/admin/products', {
                method: 'POST',
                body: JSON.stringify({
                    sku,
                    slug: slug || sku.toLowerCase(),
                    nameFr,
                    descriptionFr,
                    categoryId: categoryId || categories[0]?.id,
                    gender,
                    basePrice: Math.round(Number(priceEur) * 100),
                    discountPercent: Number(discountPercent || 0),
                    material,
                    imageUrl,
                    initialStock: Number(initialStock || 12),
                    isNew,
                    isBestSeller,
                }),
            });
            onToast('Produit créé avec succès !');
            setSku('');
            setNameFr('');
            setSlug('');
            setDescriptionFr('');
            await onCreated();
            onClose();
        } catch (err) {
            onToast(err instanceof ApiError ? err.message : 'Erreur création produit.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="add-product-modal-title"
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
            className="m-auto w-[min(94vw,760px)] rounded-2xl border border-[var(--sm-border)] bg-[var(--sm-bg)] p-6 text-[var(--sm-fg)] shadow-2xl font-sans"
        >
            <div className="flex items-center justify-between border-b border-[var(--sm-border)] pb-4">
                <h1 id="add-product-modal-title" className="text-xl font-serif font-bold">
                    Ajouter un nouveau produit
                </h1>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fermer la fenêtre"
                    className="rounded-lg p-1.5 text-[var(--sm-muted-fg)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-fg)] cursor-pointer"
                >
                    <X className="h-5 w-5" aria-hidden="true" />
                </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                        <label htmlFor="prod-sku" className="mb-1 block text-xs font-semibold">
                            Référence SKU *
                        </label>
                        <input
                            id="prod-sku"
                            type="text"
                            required
                            autofocus
                            value={sku}
                            onChange={(e) => setSku(e.target.value)}
                            placeholder="ex: HO-099"
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="prod-name" className="mb-1 block text-xs font-semibold">
                            Nom du produit (FR) *
                        </label>
                        <input
                            id="prod-name"
                            type="text"
                            required
                            value={nameFr}
                            onChange={(e) => setNameFr(e.target.value)}
                            placeholder="ex: Hoodie Boxy Noir"
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="prod-slug" className="mb-1 block text-xs font-semibold">
                            Slug URL (optionnel)
                        </label>
                        <input
                            id="prod-slug"
                            type="text"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                            placeholder="ex: hoodie-boxy-noir"
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="prod-cat" className="mb-1 block text-xs font-semibold">
                            Catégorie *
                        </label>
                        <select
                            id="prod-cat"
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        >
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="prod-gender" className="mb-1 block text-xs font-semibold">
                            Genre
                        </label>
                        <select
                            id="prod-gender"
                            value={gender}
                            onChange={(e) => setGender(e.target.value as 'UNISEX' | 'MEN' | 'WOMEN')}
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        >
                            <option value="UNISEX">Unisexe</option>
                            <option value="MEN">Masculin</option>
                            <option value="WOMEN">Féminin</option>
                        </select>
                    </div>

                    <div>
                        <label htmlFor="prod-material" className="mb-1 block text-xs font-semibold">
                            Matière
                        </label>
                        <input
                            id="prod-material"
                            type="text"
                            value={material}
                            onChange={(e) => setMaterial(e.target.value)}
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="prod-price" className="mb-1 block text-xs font-semibold">
                            Prix (€) *
                        </label>
                        <input
                            id="prod-price"
                            type="number"
                            min={1}
                            step="0.01"
                            required
                            value={priceEur}
                            onChange={(e) => setPriceEur(e.target.value)}
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="prod-discount" className="mb-1 block text-xs font-semibold">
                            Remise (%)
                        </label>
                        <input
                            id="prod-discount"
                            type="number"
                            min={0}
                            max={90}
                            value={discountPercent}
                            onChange={(e) => setDiscountPercent(e.target.value)}
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="prod-stock" className="mb-1 block text-xs font-semibold">
                            Stock initial (par taille)
                        </label>
                        <input
                            id="prod-stock"
                            type="number"
                            min={0}
                            value={initialStock}
                            onChange={(e) => setInitialStock(e.target.value)}
                            className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor="prod-desc" className="mb-1 block text-xs font-semibold">
                        Description courte
                    </label>
                    <textarea
                        id="prod-desc"
                        rows={2}
                        value={descriptionFr}
                        onChange={(e) => setDescriptionFr(e.target.value)}
                        placeholder="Décrivez la coupe, la matière et le style…"
                        className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                    />
                </div>

                {/* Image Section: URL or File Upload */}
                <div className="rounded-xl border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold flex items-center gap-1.5">
                            <ImagePlus className="h-4 w-4 text-[#E58A00]" aria-hidden="true" />
                            <span>Image du produit</span>
                        </span>
                        <div className="flex gap-1.5">
                            <button
                                type="button"
                                onClick={() => setImageMode('url')}
                                className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                                    imageMode === 'url'
                                        ? 'bg-black text-white dark:bg-white dark:text-black'
                                        : 'border border-[var(--sm-border)] text-[var(--sm-muted-fg)]'
                                }`}
                            >
                                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Lien URL</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setImageMode('upload')}
                                className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                                    imageMode === 'upload'
                                        ? 'bg-black text-white dark:bg-white dark:text-black'
                                        : 'border border-[var(--sm-border)] text-[var(--sm-muted-fg)]'
                                }`}
                            >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Depuis mon PC</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)]">
                            {imageUrl && <img src={imageUrl} alt="Aperçu" className="h-full w-full object-cover" />}
                        </div>

                        {imageMode === 'url' ? (
                            <div className="flex-1">
                                <label htmlFor="prod-img-url" className="mb-1 block text-xs text-[var(--sm-muted-fg)]">
                                    URL de l&apos;image
                                </label>
                                <input
                                    id="prod-img-url"
                                    type="url"
                                    value={imageUrl}
                                    onChange={(e) => setImageUrl(e.target.value)}
                                    placeholder="https://..."
                                    className="w-full rounded-lg border border-[var(--sm-border)] bg-[var(--sm-bg)] px-3 py-2 text-xs focus:border-[#E58A00] focus:outline-none"
                                />
                            </div>
                        ) : (
                            <div className="flex-1">
                                <label htmlFor="prod-img-file" className="mb-1 block text-xs text-[var(--sm-muted-fg)]">
                                    Choisir un fichier image (JPG, PNG, WebP — max 5 Mo)
                                </label>
                                <input
                                    id="prod-img-file"
                                    type="file"
                                    accept="image/*"
                                    disabled={uploading}
                                    onChange={(e) => void handleFileUpload(e.target.files?.[0])}
                                    className="block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-[#E58A00] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#cc7a00] cursor-pointer"
                                />
                                {uploading && (
                                    <p className="mt-1 text-xs text-[#E58A00]">Envoi de l&apos;image en cours…</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--sm-border)] pt-4">
                    <div className="flex gap-5 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isNew}
                                onChange={(e) => setIsNew(e.target.checked)}
                            />
                            <span>Nouvel arrivage</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isBestSeller}
                                onChange={(e) => setIsBestSeller(e.target.checked)}
                            />
                            <span>Meilleure vente</span>
                        </label>
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-[var(--sm-border)] px-4 py-2 text-xs font-semibold hover:bg-[var(--sm-surface)] cursor-pointer"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || uploading}
                            className="rounded-lg bg-[#E58A00] px-5 py-2 text-xs font-semibold text-white hover:bg-[#cc7a00] disabled:opacity-50 cursor-pointer"
                        >
                            {submitting ? 'Enregistrement…' : 'Enregistrer le produit'}
                        </button>
                    </div>
                </div>
            </form>
        </dialog>
    );
}
