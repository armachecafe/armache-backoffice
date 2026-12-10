'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { backofficeApi, type BackofficeCategory } from '@/lib/api';

function flattenCategories(level1: BackofficeCategory[], children: Record<string, BackofficeCategory[]>): BackofficeCategory[] {
  return [...level1, ...Object.values(children).flat()];
}

export default function NuevoProductoPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<BackofficeCategory[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [variantName, setVariantName] = useState('');
  const [sku, setSku] = useState('');
  const [weight, setWeight] = useState('');
  const [price, setPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    backofficeApi.listCategories()
      .then((t) => {
        const all = flattenCategories(t.level1, t.children).filter((c) => c.isActive);
        setCategories(all);
        if (all.length === 1) setCategoryId(all[0].categoryId);
      })
      .catch(() => setCategories([]));
  }, []);

  const valid = name.trim() !== '' && description.trim() !== '' && categoryId !== '' && sku.trim() !== '' && Number(weight) > 0 && Number(price) > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await backofficeApi.createProduct({
        name: name.trim(),
        description: description.trim(),
        categoryId,
        variants: [{
          name: variantName.trim() || 'Presentación única',
          sku: sku.trim(),
          weight: Number(weight),
          priceCents: Math.round(Number(price) * 100),
          isDefault: true,
        }],
      });
      // Redirect to edit page where the image manager is available
      router.push(`/catalogo/editar/?id=${result.productId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear producto');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6" data-testid="nuevo-producto-page">
      <h1 className="text-2xl font-display font-bold text-gray-900">Nuevo Producto</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div>
          <label htmlFor="prod-name" className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
          <input id="prod-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="product-name" />
        </div>
        <div>
          <label htmlFor="prod-desc" className="block text-sm font-medium text-gray-700 mb-1">Descripción *</label>
          <textarea id="prod-desc" rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="product-description" />
        </div>
        <div>
          <label htmlFor="prod-category" className="block text-sm font-medium text-gray-700 mb-1">Categoría *</label>
          <select id="prod-category" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" data-testid="product-category">
            <option value="">Elegir categoría…</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>{c.name}</option>
            ))}
          </select>
        </div>

        <fieldset className="border border-gray-200 rounded-lg p-4 space-y-4">
          <legend className="text-sm font-medium text-gray-700 px-1">Presentación (variante única)</legend>
          <div>
            <label htmlFor="prod-variant-name" className="block text-sm font-medium text-gray-700 mb-1">Nombre presentación</label>
            <input id="prod-variant-name" type="text" value={variantName} onChange={(e) => setVariantName(e.target.value)} placeholder="Presentación única" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="product-variant-name" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-sku" className="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
              <input id="prod-sku" type="text" required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="CAFE-GESHA-250" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono" data-testid="product-sku" />
            </div>
            <div>
              <label htmlFor="prod-weight" className="block text-sm font-medium text-gray-700 mb-1">Peso (g) *</label>
              <input id="prod-weight" type="number" step="1" min="1" required value={weight} onChange={(e) => setWeight(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="product-weight" />
            </div>
            <div>
              <label htmlFor="prod-price" className="block text-sm font-medium text-gray-700 mb-1">Precio (S/) *</label>
              <input id="prod-price" type="number" step="0.01" min="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="product-price" />
            </div>
          </div>
        </fieldset>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">
          💡 Se crea en borrador (DRAFT). Tras crearlo podrás subir hasta 3 imágenes y publicarlo desde el catálogo.
        </p>

        <button type="submit" disabled={submitting || !valid} className="w-full py-2.5 bg-brand-primary text-white font-medium rounded-lg hover:bg-brand-primary/90 disabled:opacity-50" data-testid="product-submit">
          {submitting ? 'Creando...' : 'Crear Producto'}
        </button>
      </form>
    </div>
  );
}
