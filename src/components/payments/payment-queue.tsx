'use client';

import { useState } from 'react';
import { backofficeApi, type BackofficePendingPayment } from '@/lib/api';
import { apiErrorMessage } from '@/lib/api-errors';

function soles(cents: number) {
  return `S/ ${(cents / 100).toFixed(2)}`;
}

export function PaymentQueue({ items, canConfirm, onChanged }: { items: BackofficePendingPayment[]; canConfirm: boolean; onChanged: () => void }) {
  const [dates, setDates] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function handleConfirm(orderId: string) {
    const deliveryDate = dates[orderId] ?? '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) { setError('La fecha de entrega es obligatoria (YYYY-MM-DD)'); return; }
    setBusy(orderId); setError('');
    try {
      await backofficeApi.confirmPayment(orderId, deliveryDate);
      onChanged();
    } catch (err) { setError(apiErrorMessage(err, 'No se pudo confirmar el pago')); } finally { setBusy(''); }
  }

  async function handleReject(orderId: string) {
    const reason = (reasons[orderId] ?? '').trim();
    if (!reason) { setError('El motivo es obligatorio'); return; }
    setBusy(orderId); setError('');
    try {
      await backofficeApi.rejectPayment(orderId, reason);
      onChanged();
    } catch (err) { setError(apiErrorMessage(err, 'No se pudo rechazar el pago')); } finally { setBusy(''); }
  }

  if (items.length === 0) return <p className="text-sm text-gray-500" data-testid="pagos-empty">Sin pagos por revisar.</p>;

  return (
    <div className="space-y-3" data-testid="payment-queue">
      {error && <p className="text-sm text-red-600" data-testid="pagos-error">{error}</p>}
      {items.map((it) => (
        <div key={it.orderId} className="bg-white rounded-xl border border-gray-200 p-4 grid gap-3 md:grid-cols-[1fr_240px]" data-testid={`pago-${it.orderId}`}>
          <div>
            <p className="font-mono font-bold">{it.orderCode} · {soles(it.totalCents)}</p>
            <p className="text-sm text-gray-600">{it.customerName ?? '—'}{it.customerPhone ? ` · ${it.customerPhone}` : ''}</p>
            {it.fromOtherNumber ? (
              <span className="inline-block mt-1 text-xs font-semibold rounded-full px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200" data-testid={`pago-alerta-${it.orderId}`}>Otro número · revisar con cuidado</span>
            ) : (
              <span className="inline-block mt-1 text-xs rounded-full px-2 py-0.5 bg-green-50 text-green-800 border border-green-200">Coincide número y monto</span>
            )}
            {it.proofSha256 && <span className="block font-mono text-[11px] text-gray-400 mt-1">SHA-256: {it.proofSha256.slice(0, 4)}…{it.proofSha256.slice(-4)}</span>}
            {it.proofUrl ? (
              <a href={it.proofUrl} target="_blank" rel="noreferrer" data-testid={`pago-captura-${it.orderId}`}>
                <img src={it.proofUrl} alt={`Captura de pago ${it.orderCode}`} className="mt-2 max-h-48 rounded-lg border" loading="lazy" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-amber-700" data-testid={`pago-captura-${it.orderId}`}>Captura no disponible — verificar por SHA</p>
            )}
          </div>
          <div>
            <label htmlFor={`d-${it.orderId}`} className="block text-xs font-medium text-gray-700">Fecha de entrega (obligatoria)</label>
            <input id={`d-${it.orderId}`} type="date" value={dates[it.orderId] ?? ''} onChange={(e) => setDates((p) => ({ ...p, [it.orderId]: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid={`pago-fecha-${it.orderId}`} />
            <label htmlFor={`m-${it.orderId}`} className="block text-xs font-medium text-gray-700 mt-2">Motivo (si rechazás)</label>
            <input id={`m-${it.orderId}`} type="text" placeholder="Monto no coincide" value={reasons[it.orderId] ?? ''} onChange={(e) => setReasons((p) => ({ ...p, [it.orderId]: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid={`pago-motivo-${it.orderId}`} />
            <div className="flex gap-2 mt-2">
              <button type="button" disabled={!canConfirm || busy === it.orderId} onClick={() => handleConfirm(it.orderId)} className="flex-1 px-3 py-2 bg-green-700 text-white text-sm font-semibold rounded-lg disabled:opacity-50" data-testid={`pago-confirmar-${it.orderId}`}>Confirmar</button>
              <button type="button" disabled={!canConfirm || busy === it.orderId} onClick={() => handleReject(it.orderId)} className="flex-1 px-3 py-2 border border-red-600 text-red-700 text-sm font-semibold rounded-lg disabled:opacity-50" data-testid={`pago-rechazar-${it.orderId}`}>Rechazar</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
