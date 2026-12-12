import { describe, it, expect } from 'vitest';

import { buildUpdateProductInput } from './editar-producto-client';

describe('buildUpdateProductInput (puente featured hasta #84)', () => {
  const base = {
    name: 'Café',
    description: 'Bolsa 250g',
    categoryId: 'c-1',
    priceCents: 12000,
  };

  it('no envía featured si no cambió (guardados idénticos a hoy)', () => {
    expect(buildUpdateProductInput({ ...base, featured: false, initialFeatured: false })).toEqual({
      ...base,
    });
    expect(buildUpdateProductInput({ ...base, featured: true, initialFeatured: true })).toEqual({
      ...base,
    });
  });

  it('envía featured solo cuando el switch cambió el valor', () => {
    expect(buildUpdateProductInput({ ...base, featured: true, initialFeatured: false })).toEqual({
      ...base,
      featured: true,
    });
    expect(buildUpdateProductInput({ ...base, featured: false, initialFeatured: true })).toEqual({
      ...base,
      featured: false,
    });
  });

  it('mantiene description vacía como undefined', () => {
    const out = buildUpdateProductInput({ ...base, description: '', featured: false, initialFeatured: false });
    expect(out.description).toBeUndefined();
  });
});
