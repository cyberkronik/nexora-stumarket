export const MARKETPLACE_PAGE_SIZE = 24;

export interface MarketplaceCursor {
  id: string;
  createdAt: string;
  price: number;
}

export const cursorFromProduct = (product: {
  id: string;
  created_at: string;
  price: number;
}): MarketplaceCursor => ({
  id: product.id,
  createdAt: product.created_at,
  price: Number(product.price),
});

export const sanitizeMarketplaceSearch = (value: string) =>
  value
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
