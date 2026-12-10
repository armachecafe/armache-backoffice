import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/auth', () => ({
  getIdToken: vi.fn().mockResolvedValue('mock-token'),
}));

import { backofficeApi } from './api';

describe('backofficeApi catalog (estado + categorias)', () => {
  const fetchMock = vi.fn();
  beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('GETea /backoffice/categories y devuelve el arbol', async () => {
    const tree = { level1: [{ categoryId: 'nuestro-cafe', name: 'Nuestro Café', slug: 'nuestro-cafe', sortOrder: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }], children: {} };
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => tree } as any);
    const res = await backofficeApi.listCategories();
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.armachecafe.com/backoffice/categories');
    expect(res.level1).toHaveLength(1);
    expect(res.level1[0].categoryId).toBe('nuestro-cafe');
  });

  it('POSTea publish y resuelve success sin depender del cuerpo', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => ({ productId: 'p-1', status: 'PUBLISHED' }) } as any);
    const res = await backofficeApi.publishProduct('p-1');
    expect(fetchMock.mock.calls[0][0]).toContain('/backoffice/catalog/products/p-1/publish');
    expect(fetchMock.mock.calls[0][1]?.method).toBe('POST');
    expect(res).toEqual({ success: true });
  });

  it('POSTea unpublish', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => ({ success: true }) } as any);
    const res = await backofficeApi.unpublishProduct('p-1');
    expect(fetchMock.mock.calls[0][0]).toContain('/backoffice/catalog/products/p-1/unpublish');
    expect(res).toEqual({ success: true });
  });

  it('crea producto DRAFT con descripcion y una variante', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 201, statusText: 'Created', json: async () => ({ productId: 'p-9' }) } as any);
    const res = await backofficeApi.createProduct({
      name: 'Café Gesha 250g',
      description: 'Café de especialidad, proceso natural.',
      categoryId: 'nuestro-cafe',
      variants: [{ name: 'Bolsa 250g', sku: 'CAFE-GESHA-250', weight: 250, priceCents: 4200, isDefault: true }],
    });
    expect(fetchMock.mock.calls[0][0]).toContain('/backoffice/catalog/products');
    expect(fetchMock.mock.calls[0][1]?.method).toBe('POST');
    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body.variants).toHaveLength(1);
    expect(body.variants[0].sku).toBe('CAFE-GESHA-250');
    expect(body).not.toHaveProperty('slug');
    expect(body).not.toHaveProperty('status');
    expect(res).toEqual({ productId: 'p-9' });
  });

  it('PATCHea nombre/descripcion/categoria/precio (sin status ni slug)', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => ({ success: true }) } as any);
    const res = await backofficeApi.updateProduct('p-1', { name: 'Nuevo nombre', categoryId: 'derivados', priceCents: 1500 });
    expect(fetchMock.mock.calls[0][0]).toContain('/backoffice/catalog/products/p-1');
    expect(fetchMock.mock.calls[0][1]?.method).toBe('PATCH');
    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body).toEqual({ name: 'Nuevo nombre', categoryId: 'derivados', priceCents: 1500 });
    expect(res).toEqual({ success: true });
  });
});

describe('backofficeApi catalog list status filter', () => {
  const fetchMock = vi.fn();
  beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('pasa ?status= al backend', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => ({ items: [] }) } as any);
    await backofficeApi.listProducts({ status: 'DRAFT', pageSize: 50 });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/backoffice/catalog/products?');
    expect(url).toContain('status=DRAFT');
  });
});
