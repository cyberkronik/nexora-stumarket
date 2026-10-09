import { useState, useMemo, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/products/ProductCard';
import CategoryPicker from '@/components/marketplace/CategoryPicker';
import SEO from '@/components/seo/SEO';
import { categories } from '@/data/mockData';
import { supabase } from '@/integrations/supabase/client';
import { rowToProduct } from '@/lib/productAdapter';
import { useWishlist } from '@/hooks/useWishlist';
import { useBehaviorNotifications } from '@/hooks/useBehaviorNotifications';
import type { Product, ProductCategory } from '@/types';

const validCategories: string[] = categories.map(c => c.id);

const Marketplace = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const catParam = searchParams.get('cat');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>(
    catParam && validCategories.includes(catParam) ? (catParam as ProductCategory) : 'all'
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { isSaved, toggle } = useWishlist();
  useBehaviorNotifications({
    page: 'marketplace',
    category: activeCategory === 'all' ? undefined : activeCategory,
  });

  useEffect(() => {
    const cat = searchParams.get('cat');
    if (cat && validCategories.includes(cat)) {
      setActiveCategory(cat as ProductCategory);
    } else if (!cat) {
      setActiveCategory('all');
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);

      // 1. Fetch products
      const { data: productsData, error: productsErr } = await supabase
        .from('products')
        .select('*')
        .eq('is_sold', false)
        .order('created_at', { ascending: false });

      if (cancelled) return;

      if (productsErr) {
        console.error('Failed to load products:', productsErr);
        setProducts([]);
        setLoading(false);
        return;
      }

      // 2. Fetch seller profiles
      const sellerIds = [...new Set((productsData ?? []).map((p: any) => p.seller_id))];
      const profileMap = new Map<string, any>();

      if (sellerIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, email, university, role')
          .in('id', sellerIds);
        (profilesData ?? []).forEach((p: any) => profileMap.set(p.id, p));
      }

      if (cancelled) return;

      // 3. Merge
      setProducts(
        (productsData ?? []).map((row: any) =>
          rowToProduct(row, profileMap.get(row.seller_id) ?? null)
        )
      );
      setLoading(false);
    };

    fetchProducts();

    // Live updates when sellers add/remove items
    const channel = supabase
      .channel('marketplace-products')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => { fetchProducts(); }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const handleCategoryChange = (cat: ProductCategory | 'all') => {
    setActiveCategory(cat);
    if (cat === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ cat });
    }
  };

  const filtered = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.title.toLowerCase().includes(search.toLowerCase());
      const matchCat = activeCategory === 'all' || p.category === activeCategory;
      return matchSearch && matchCat && !p.isSold;
    });
  }, [products, search, activeCategory]);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={activeCategory === 'all' ? 'Marketplace — Nexora Market' : `${activeCategory} — Nexora Market`}
        description={`Browse ${activeCategory === 'all' ? 'all' : activeCategory} listings from verified UFS students. Escrow-protected payments and on-campus pickup.`}
        path={activeCategory === 'all' ? '/marketplace' : `/marketplace?cat=${activeCategory}`}
      />
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="font-heading text-3xl font-bold mb-6">Marketplace</h1>

        <div className="flex flex-col gap-4 mb-8 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              aria-label="Search listings"
              placeholder="Search listings..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring transition-shadow"
            />
          </div>
          <CategoryPicker active={activeCategory} onChange={handleCategoryChange} />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Search className="h-12 w-12 mb-4" />
            <p className="font-heading font-semibold text-lg">No listings found</p>
            <p className="text-sm">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((product, i) => (
              <ProductCard
                key={product.id}
                product={product}
                index={i}
                isSaved={isSaved(product.id)}
                onToggleWishlist={toggle}
              />
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Marketplace;