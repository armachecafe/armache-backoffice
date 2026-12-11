import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('@/contexts/permissions-context', () => ({
  usePermissions: () => ({ can: () => false, hasRole: () => false, role: '', permissions: [], isLoading: false }),
}));

import { OrderDetailAdmin } from './order-detail-admin';

// order-detail-admin.tsx usa el runtime automático de Next (sin `import React`);
// vitest transforma a runtime clásico, así que exponemos React globalmente.
(globalThis as any).React = React;

function renderTimeline(timeline: { status: string; timestamp: string }[]) {
  const order = {
    orderId: 'o-1',
    orderCode: 'A-124',
    status: 'DELIVERED',
    totalCents: 12000,
    shippingCents: 0,
    items: [],
    timeline,
    notes: [],
    customer: { name: 'Test', email: 't@t.com' },
    createdAt: '2026-12-01T00:00:00.000Z',
  } as any;
  return renderToStaticMarkup(
    React.createElement(OrderDetailAdmin, { order, onUpdate: () => {} }),
  );
}

describe('OrderDetailAdmin timeline (historia de la orden)', () => {
  const oldestFirst = [
    { status: 'CONFIRMED', timestamp: '2026-12-01T10:00:00.000Z' },
    { status: 'PREPARING', timestamp: '2026-12-02T10:00:00.000Z' },
    { status: 'DELIVERED', timestamp: '2026-12-03T10:00:00.000Z' },
  ];

  it('muestra lo más reciente primero aunque el backend mande lo más viejo primero', () => {
    const html = renderTimeline(oldestFirst);
    expect(html.indexOf('DELIVERED')).toBeLessThan(html.indexOf('PREPARING'));
    expect(html.indexOf('PREPARING')).toBeLessThan(html.indexOf('CONFIRMED'));
  });

  it('resalta como actual el evento más reciente', () => {
    const html = renderTimeline(oldestFirst);
    expect(html.indexOf('bg-brand-primary')).toBeLessThan(html.indexOf('DELIVERED'));
  });

  it('ya ordenado descendente queda igual (no duplica ni invierte)', () => {
    const html = renderTimeline([...oldestFirst].reverse());
    expect(html.indexOf('DELIVERED')).toBeLessThan(html.indexOf('PREPARING'));
    expect(html.indexOf('PREPARING')).toBeLessThan(html.indexOf('CONFIRMED'));
  });
});
