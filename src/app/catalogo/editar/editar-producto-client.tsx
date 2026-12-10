'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { backofficeApi, type BackofficeProduct, type BackofficeCategory } from '@/lib/api';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { ProductImageManager } from '@/components/catalog/product-image-manager';

function flattenCategories(level1: BackofficeCategory[], children: Record<string, BackofficeCategory[]>): BackofficeCategory[] {
  return [...level1, ...Object.values(children).flat()];
}

export function EditarProductoClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // productId comes from the query string (?id=...), read at runtime — reliable in static export.
  const productId = searchParams.get('id') ?? '';

  const [product, setProduct] = useState<BackofficeProduct | null>(null);
  const [categories, setCategories] = useState<BackofficeCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priceCents, setPriceCents] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    backofficeApi.listCategories()
      .then((t) => setCategories(flattenCategories(t.level1, t.children).filter((c) => c.isActive)))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!productId) return;
    backofficeApi.getProduct(productId)
      .then((p) => {
        setProduct(p);
        setName(p.name);
        setDescription(p.description ?? '');
        setCategoryId(p.categoryId);
        setPriceCents(String(p.priceCents / 100));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Error al cargar producto'))
      .finally(() => setLoading(false));
  }, [productId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !priceCents) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await backofficeApi.updateProduct(productId, {
        name,
        description: description || undefined,
        categoryId,
        priceCents: Math.round(Number(priceCents) * 100),
      });
      setSuccess('Producto actualizado correctamente');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar producto');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl space-y-6">
        <div className="h-8 w-48 bg-gray-100 rounded animate-pulse" />
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!product && error) {
    return (
      <div className="max-w-2xl space-y-6" data-testid="edit-product-error">
        <Link href="/catalogo/" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="w-4 h-4" /> Volver al catálogo
        </Link>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6" data-testid="editar-producto-page">
      <div className="flex items-center gap-3">
        <Link href="/catalogo/" className="text-gray-400 hover:text-gray-700" title="Volver">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-display font-bold text-gray-900">Editar Producto</h1>
        {product && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${product.published ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
            {product.published ? 'Público' : 'No publicado'}
          </span>
        )}
      </div>

      {/* Product image manager */}
      {product && (
        <ProductImageManager
          productId={product.productId}
          productName={product.name}
          initialImages={product.images ?? []}
        />
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div>
          <label htmlFor="edit-name" className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
          <input id="edit-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="edit-product-name" />
        </div>
        <div>
          <label htmlFor="edit-desc" className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
          <textarea id="edit-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="edit-product-description" />
        </div>
        <div>
          <label htmlFor="edit-category" className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
          <select id="edit-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" data-testid="edit-product-category">
            <option value="">Elegir categoría…</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="edit-price" className="block text-sm font-medium text-gray-700 mb-1">Precio (S/) *</label>
          <input id="edit-price" type="number" step="0.01" min="0.01" required value={priceCents} onChange={(e) => setPriceCents(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="edit-product-price" />
          <p className="text-xs text-gray-400 mt-1">Actualiza el precio de la variante por defecto.</p>
        </div>

        {error && <p className="text-sm text-red-600" data-testid="edit-product-error">{error}</p>}
        {success && <p className="text-sm text-green-600" data-testid="edit-product-success">{success}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={submitting || !name || !priceCents} className="flex-1 py-2.5 bg-brand-primary text-white font-medium rounded-lg hover:bg-brand-primary/90 disabled:opacity-50" data-testid="edit-product-submit">
            {submitting ? 'Guardando...' : 'Guardar Cambios'}
          </button>
          <button type="button" onClick={() => router.push('/catalogo/')} className="px-4 py-2.5 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
