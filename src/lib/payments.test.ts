import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/auth', () => ({
  getIdToken: vi.fn().mockResolvedValue('mock-token'),
}));

import { backofficeApi } from './api';

describe('backofficeApi payments (T10 tienda-checkout-manual)', () => {
  const fetchMock = vi.fn();
  beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('GETs /backoffice/payments/pending y devuelve items con fromOtherNumber', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => ({ items: [{ orderId: 'o-1', orderCode: 'A-124', status: 'PENDING', paymentStatus: 'PROOF_RECEIVED', totalCents: 12000, fromOtherNumber: true, createdAt: '2026-12-01T00:00:00.000Z' }] }) } as any);
    const items = await backofficeApi.listPendingPayments();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.armachecafe.com/backoffice/payments/pending');
    expect(items).toHaveLength(1);
    expect(items[0].fromOtherNumber).toBe(true);
  });

  it('POSTea confirm con deliveryDate YYYY-MM-DD', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => ({ success: true }) } as any);
    const res = await backofficeApi.confirmPayment('o-1', '2026-12-05');
    expect(fetchMock.mock.calls[0][0]).toContain('/backoffice/payments/o-1/confirm');
    expect(fetchMock.mock.calls[0][1]?.method).toBe('POST');
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({ deliveryDate: '2026-12-05' });
    expect(res).toEqual({ success: true });
  });

  it('rechaza deliveryDate vacía sin llamar a fetch', async () => {
    await expect(backofficeApi.confirmPayment('o-1', '')).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('POSTea reject con motivo obligatorio', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK', json: async () => ({ success: true }) } as any);
    const res = await backofficeApi.rejectPayment('o-1', 'Monto no coincide');
    expect(fetchMock.mock.calls[0][0]).toContain('/backoffice/payments/o-1/reject');
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({ reason: 'Monto no coincide' });
    expect(res).toEqual({ success: true });
  });

  it('rechaza motivo vacío sin llamar a fetch', async () => {
    await expect(backofficeApi.rejectPayment('o-1', '  ')).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('propaga 409 ya confirmada / SHA duplicado como API error', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 409, statusText: 'Conflict', text: async () => '{"code":"PROOF_SHA_DUPLICATE"}' } as any);
    await expect(backofficeApi.confirmPayment('o-1', '2026-12-05')).rejects.toThrow(/409/);
  });

  it('propaga 404 sin prueba como API error', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404, statusText: 'Not Found', text: async () => '{"code":"NOT_FOUND"}' } as any);
    await expect(backofficeApi.confirmPayment('o-9', '2026-12-05')).rejects.toThrow(/404/);
  });
});
