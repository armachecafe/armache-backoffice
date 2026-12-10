'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Eye, EyeOff, Pencil } from 'lucide-react';
import { backofficeApi, type BackofficeProduct } from '@/lib/api';

type StatusTab = 'all' | 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';

const TABS: { id: StatusTab; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'PUBLISHED', label: 'Publicados' },
  { id: 'DRAFT', label: 'Borradores' },
  { id: 'ARCHIVED', label: 'Archivados' },
];

async function fetchByStatus(status: Exclude<StatusTab, 'all'>, search?: string): Promise<BackofficeProduct[]> {
  const r = await backofficeApi.listProducts({ search: search || undefined, pageSize: 50, status });
  return r.items.map((p) => ({ ...p, status }));
}

export default function CatalogoAdminPage() {
  const [products, setProducts] = useState<BackofficeProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<StatusTab>('all');

  const fetchProducts = useCallback(async (searchTerm?: string, activeTab: StatusTab = 'all') => {
    setLoading(true);
    try {
      if (activeTab === 'all') {
        const [pub, draft, arch] = await Promise.all([
          fetchByStatus('PUBLISHED', searchTerm),
          fetchByStatus('DRAFT', searchTerm),
          fetchByStatus('ARCHIVED', searchTerm),
        ]);
        setProducts([...pub, ...draft, ...arch]);
      } else {
        setProducts(await fetchByStatus(activeTab, searchTerm));
      }
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(search, tab); }, [fetchProducts, tab]);

  async function handleUnpublish(productId: string) {
    if (!confirm('¿Despublicar este producto? Ya no será visible en la tienda. Podrás republicarlo después.')) return;
    await backofficeApi.unpublishProduct(productId);
    fetchProducts(search, tab);
  }

  async function handlePublish(productId: string) {
    if (!confirm('¿Publicar este producto? Será visible en la tienda.')) return;
    try {
      await backofficeApi.publishProduct(productId);
    } catch {
      alert('No se pudo publicar. Revisa que tenga variante activa con precio.');
    }
    fetchProducts(search, tab);
  }

  function statusBadge(p: BackofficeProduct) {
    if (p.status === 'DRAFT') {
      return <span className="inline-flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"><EyeOff className="w-3 h-3" /> Borrador</span>;
    }
    if (p.status === 'ARCHIVED') {
      return <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full"><EyeOff className="w-3 h-3" /> Archivado</span>;
    }
    return <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded-full"><Eye className="w-3 h-3" /> Público</span>;
  }

  return (
    <div className="space-y-6" data-testid="catalogo-admin-page">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-display font-bold text-gray-900">Catálogo</h1>
        <Link href="/catalogo/nuevo" className="inline-flex items-center gap-2 px-4 py-2 bg-brand-primary text-white text-sm font-medium rounded-lg hover:bg-brand-primary/90" data-testid="catalogo-new-button">
          <Plus className="w-4 h-4" /> Nuevo Producto
        </Link>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit" role="tablist" aria-label="Filtrar por estado">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${tab === t.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            data-testid={`catalogo-tab-${t.id.toLowerCase()}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-3">
        <input type="text" placeholder="Buscar por nombre o SKU..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchProducts(search, tab)} className="flex-1 max-w-xs px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="catalogo-search" />
        <button onClick={() => fetchProducts(search, tab)} className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200" data-testid="catalogo-search-button">Buscar</button>
      </div>

      {/* Products table */}
      {loading ? (
        <div className="space-y-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />)}</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Producto</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 hidden sm:table-cell">SKU</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Precio</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Estado</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((p) => (
                <tr key={p.productId} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt="" className="w-8 h-8 rounded object-cover" /> : <div className="w-8 h-8 rounded bg-gray-200" />}
                      <span className="font-medium text-gray-900 truncate max-w-[200px]">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs hidden sm:table-cell">{p.sku}</td>
                  <td className="px-4 py-3 text-right font-medium">S/ {(p.priceCents / 100).toFixed(2)}</td>
                  <td className="px-4 py-3 text-center">{statusBadge(p)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Static route + query param (?id=): reliable in static export.
                          A dynamic [productId] route can't be resolved for non-prerendered ids
                          (falls back to '/' → RootPage → /dashboard). */}
                      <Link href={`/catalogo/editar/?id=${p.productId}`} className="text-gray-400 hover:text-brand-primary" title="Editar" data-testid={`catalogo-edit-${p.productId}`}><Pencil className="w-4 h-4" /></Link>
                      {p.published ? (
                        <button onClick={() => handleUnpublish(p.productId)} className="text-gray-400 hover:text-red-600" title="Despublicar" data-testid={`catalogo-unpublish-${p.productId}`}><EyeOff className="w-4 h-4" /></button>
                      ) : (
                        <button onClick={() => handlePublish(p.productId)} className="text-gray-400 hover:text-green-600" title="Publicar" data-testid={`catalogo-publish-${p.productId}`}><Eye className="w-4 h-4" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Sin productos</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
