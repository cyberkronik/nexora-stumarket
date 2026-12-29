import { describe, expect, it } from 'vitest';
import { cursorFromProduct, sanitizeMarketplaceSearch } from './marketplaceQuery';

describe('marketplace query helpers', () => {
  it('creates a stable keyset cursor from the last product', () => {
    expect(cursorFromProduct({ id: 'listing-7', created_at: '2026-01-02T03:04:05Z', price: 1299 }))
      .toEqual({ id: 'listing-7', createdAt: '2026-01-02T03:04:05Z', price: 1299 });
  });

  it('normalizes search text before embedding it in a PostgREST filter', () => {
    expect(sanitizeMarketplaceSearch('  iPhone, (14) % Pro!  ')).toBe('iPhone 14 Pro');
    expect(sanitizeMarketplaceSearch('')).toBe('');
  });
});
