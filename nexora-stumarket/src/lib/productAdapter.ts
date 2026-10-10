import type { Product, User, ProductCategory, ProductCondition } from '@/types';

interface DbProductRow {
  id: string;
  title: string;
  description: string | null;
  price: number | string;
  currency: string | null;
  category: string | null;
  condition: string | null;
  images: string[] | null;
  seller_id: string;
  seller_name: string;
  is_sold: boolean;
  created_at: string;
  updated_at?: string;
}

interface DbProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  university: string | null;
  role: string | null;
  rating_avg?: number | null;
  review_count?: number | null;
}

export function rowToProduct(
  row: DbProductRow,
  sellerProfile?: DbProfileRow | null
): Product {
  const seller: User = {
    id: row.seller_id,
    name: sellerProfile?.full_name || row.seller_name || 'Anonymous',
    email: sellerProfile?.email || '',
    avatar: '',
    role: (sellerProfile?.role as User['role']) ?? 'seller',
    university: sellerProfile?.university || 'University of the Free State',
    isVerified: true,
    isTrustedSeller: (sellerProfile?.review_count ?? 0) >= 10,
    totalSales: 0,
    rating: Number(sellerProfile?.rating_avg ?? 0),
    reviewCount: Number(sellerProfile?.review_count ?? 0),
    joinedAt: '',
  };

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    price: Number(row.price),
    currency: row.currency ?? 'ZAR',
    category: (row.category ?? 'gadgets') as ProductCategory,
    condition: (row.condition ?? 'good') as ProductCondition,
    images:
      row.images && row.images.length > 0
        ? row.images
        : ['https://via.placeholder.com/400x400?text=No+Image'],
    sellerId: row.seller_id,
    seller,
    createdAt: row.created_at,
    isSold: row.is_sold,
  };
}