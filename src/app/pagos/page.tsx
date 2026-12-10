'use client';

import { useEffect, useState, useCallback } from 'react';
import { backofficeApi, type BackofficePendingPayment } from '@/lib/api';
import { usePermissions } from '@/contexts/permissions-context';
import { PaymentQueue } from '@/components/payments/payment-queue';

export default function PagosPage() {
  const { can, isLoading: permLoading } = usePermissions();
  const [items, setItems] = useState<BackofficePendingPayment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await backofficeApi.listPendingPayments());
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (!permLoading && can('order:payment:read')) fetchPending(); }, [permLoading, can, fetchPending]);

  if (!permLoading && !can('order:payment:read')) {
    return <div className="space-y-4" data-testid="pagos-page"><h1 className="text-2xl font-display font-bold text-gray-900">Pagos por revisar</h1><p className="text-sm text-gray-500" data-testid="pagos-forbidden">Sin permiso order:payment:read.</p></div>;
  }

  return (
    <div className="space-y-4" data-testid="pagos-page">
      <h1 className="text-2xl font-display font-bold text-gray-900">Pagos por revisar</h1>
      <p className="text-sm text-gray-500">Ordenadas por vencimiento. Confirmar pide la fecha de entrega (viaja en el order_confirm). Rechazar pide motivo obligatorio.</p>
      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-28 bg-gray-100 rounded-lg animate-pulse" />)}</div>
      ) : (
        <PaymentQueue items={items} canConfirm={can('order:payment:confirm')} onChanged={fetchPending} />
      )}
    </div>
  );
}
