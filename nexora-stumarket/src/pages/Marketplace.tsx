import { useState, useEffect, useRef } from 'react';
import { Search, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/products/ProductCard';
import CategoryPicker from '@/components/marketplace/CategoryPicker';
import SEO from '@/components/seo/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { categories } from '@/data/mockData';
import { supabase } from '@/integrations/supabase/client';
import { rowToProduct } from '@/lib/productAdapter';
import {
  cursorFromProduct,
  MARKETPLACE_PAGE_SIZE,
  sanitizeMarketplaceSearch,
  type MarketplaceCursor,
} from '@/lib/marketplaceQuery';
import { useWishlist } from '@/hooks/useWishlist';
import { useBehaviorNotifications } from '@/hooks/useBehaviorNotifications';
import type { Product, ProductCategory } from '@/types';

const validCategories: string[] = categories.map(c => c.id);

const CONDITIONS = [
  { id: 'new', label: 'New' },
  { id: 'like-new', label: 'Like new' },
  { id: 'good', label: 'Good' },
  { id: 'fair', label: 'Fair' },
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
];

const Marketplace = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const catParam = searchParams.get('cat');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>(
    catParam && validCategories.includes(catParam) ? (catParam as ProductCategory) : 'all'
  );
  const [activeConditions, setActiveConditions] = useState<string[]>([]);
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [allProductsCount, setAllProductsCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [cursors, setCursors] = useState<Array<MarketplaceCursor | null>>([]);
  const [loading, setLoading] = useState(true);
  const cursor = page > 0 ? cursors[page - 1] ?? null : null;
  const { isSaved, toggle } = useWishlist();
  useBehaviorNotifications({
    page: 'marketplace',
    category: activeCategory === 'all' ? undefined : activeCategory,
  });

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [searchInput]);

  useEffect(() => {
    const cat = searchParams.get('cat');
    if (cat && validCategories.includes(cat)) {
      setActiveCategory(cat as ProductCategory);
    } else if (!cat) {
      setActiveCategory('all');
    }
  }, [searchParams]);

  useEffect(() => {
    setPage(0);
    setCursors([]);
  }, [debouncedSearch, activeCategory, activeConditions, priceMin, priceMax, sortBy]);

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);

      const safeSearch = sanitizeMarketplaceSearch(debouncedSearch);
      let countQuery = supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('is_sold', false);

      if (activeCategory !== 'all') countQuery = countQuery.eq('category', activeCategory);
      if (activeConditions.length > 0) countQuery = countQuery.in('condition', activeConditions);

      const min = priceMin ? Number(priceMin) : null;
      const max = priceMax ? Number(priceMax) : null;
      const minPrice = min !== null && Number.isFinite(min) ? min : null;
      const maxPrice = max !== null && Number.isFinite(max) ? max : null;
      if (minPrice !== null) countQuery = countQuery.gte('price', minPrice);
      if (maxPrice !== null) countQuery = countQuery.lte('price', maxPrice);
      if (safeSearch) countQuery = countQuery.or(`title.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%`);

      const [productsResult, countResult] = await Promise.all([
        supabase.rpc('search_marketplace_products', {
          _search: safeSearch || null,
          _category: activeCategory === 'all' ? null : activeCategory,
          _conditions: activeConditions.length > 0 ? activeConditions : null,
          _min_price: minPrice,
          _max_price: maxPrice,
          _sort: sortBy,
          _cursor_created_at: cursor?.createdAt ?? null,
          _cursor_price: cursor?.price ?? null,
          _cursor_id: cursor?.id ?? null,
          _page_size: MARKETPLACE_PAGE_SIZE,
        }),
        countQuery,
      ]);

      if (cancelled) return;

      if (productsResult.error) {
        console.error('Failed to load products:', productsResult.error);
        setProducts([]);
        setTotalCount(0);
        setLoading(false);
        return;
      }
      if (countResult.error) throw countResult.error;

      const productsData = productsResult.data ?? [];
      const sellerIds = [...new Set(productsData.map(product => product.seller_id))];
      const profileMap = new Map<string, {
        id: string;
        full_name: string;
        email: string;
        university: string;
        role: string;
        rating_avg: number;
        review_count: number;
      }>();

      if (sellerIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, email, university, role, rating_avg, review_count')
          .in('id', sellerIds);
        if (profilesError) {
          console.error('Failed to load seller profiles:', profilesError);
        }
        (profilesData ?? []).forEach(profile => profileMap.set(profile.id, profile));
      }

      if (cancelled) return;

      setProducts(productsData.map(row => rowToProduct(row, profileMap.get(row.seller_id) ?? null)));
      setTotalCount(countResult.count ?? 0);
      if (productsData.length > 0) {
        const nextCursor = cursorFromProduct(productsData[productsData.length - 1]);
        setCursors(current => {
          const next = current.slice(0, page);
          next[page] = nextCursor;
          return next;
        });
      }
      setLoading(false);
    };

    fetchProducts().catch(error => {
      if (cancelled) return;
      console.error('Failed to load marketplace listings:', error);
      setProducts([]);
      setTotalCount(0);
      setLoading(false);
    });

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
  }, [
    activeCategory,
    activeConditions,
    cursor?.createdAt,
    cursor?.id,
    cursor?.price,
    debouncedSearch,
    page,
    priceMax,
    priceMin,
    sortBy,
  ]);

  const pageCount = Math.ceil(totalCount / MARKETPLACE_PAGE_SIZE);
  useEffect(() => {
    if (page > 0 && page >= pageCount) setPage(Math.max(0, pageCount - 1));
  }, [page, pageCount]);

  useEffect(() => {
    let cancelled = false;
    const refreshCounts = async () => {
      const [counts, allCount] = await Promise.all([
        Promise.all(categories.map(async category => {
          const { count, error } = await supabase
            .from('products')
            .select('id', { count: 'exact', head: true })
            .eq('is_sold', false)
            .eq('category', category.id);
          if (error) throw error;
          return [category.id, count ?? 0] as const;
        })),
        supabase
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('is_sold', false),
      ]);

      if (cancelled) return;
      if (allCount.error) throw allCount.error;
      setCategoryCounts(Object.fromEntries(counts));
      setAllProductsCount(allCount.count ?? 0);
    };

    refreshCounts().catch(error => {
      if (cancelled) return;
      console.error('Failed to load marketplace category counts:', error);
    });

    const channel = supabase
      .channel('marketplace-counts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
        refreshCounts().catch(error => console.error('Failed to refresh marketplace counts:', error));
      })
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

  const toggleCondition = (id: string) => {
    setActiveConditions(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const clearFilters = () => {
    setActiveConditions([]);
    setPriceMin('');
    setPriceMax('');
    setSortBy('newest');
    setSearchInput('');
  };

  const hasActiveFilters =
    activeConditions.length > 0 ||
    priceMin !== '' ||
    priceMax !== '' ||
    sortBy !== 'newest' ||
    searchInput !== '';

  const filtered = products;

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

        <div className="flex flex-col gap-4 mb-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              aria-label="Search listings"
              placeholder="Search listings..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              className="w-full rounded-xl border border-input bg-card pl-10 pr-10 py-3 text-sm outline-none focus:ring-2 focus:ring-ring transition-shadow"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(v => !v)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                showFilters || hasActiveFilters
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border bg-card text-foreground/80 hover:border-primary/40'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {hasActiveFilters && (
                <span className="h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
            <CategoryPicker
              active={activeCategory}
              onChange={handleCategoryChange}
              counts={categoryCounts}
              totalCount={allProductsCount}
            />
          </div>
        </div>

        {showFilters && (
          <div className="rounded-2xl border border-border bg-card p-5 mb-6 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Condition
              </p>
              <div className="flex flex-wrap gap-2">
                {CONDITIONS.map(c => (
                  <button
                    key={c.id}
                    onClick={() => toggleCondition(c.id)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                      activeConditions.includes(c.id)
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Price range (ZAR)
              </p>
              <div className="flex items-center gap-3 max-w-xs">
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="Min"
                  value={priceMin}
                  onChange={e => setPriceMin(e.target.value)}
                  className="text-sm"
                />
                <span className="text-muted-foreground text-sm">to</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="Max"
                  value={priceMax}
                  onChange={e => setPriceMax(e.target.value)}
                  className="text-sm"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Sort by
              </p>
              <div className="flex flex-wrap gap-2">
                {SORT_OPTIONS.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setSortBy(s.id)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                      sortBy === s.id
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {hasActiveFilters && (
              <div className="pt-2 border-t border-border">
                <Button variant="outline" size="sm" onClick={clearFilters} className="gap-2">
                  <X className="h-3.5 w-3.5" />
                  Clear all filters
                </Button>
              </div>
            )}
          </div>
        )}

        {!loading && (
          <p className="text-sm text-muted-foreground mb-4">
            {totalCount} {totalCount === 1 ? 'listing' : 'listings'}
            {debouncedSearch && ` matching "${debouncedSearch}"`}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Search className="h-12 w-12 mb-4" />
            <p className="font-heading font-semibold text-lg">No listings found</p>
            <p className="text-sm">
              {hasActiveFilters ? 'Try removing some filters' : 'Be the first to list an item!'}
            </p>
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters} className="mt-4">
                Clear filters
              </Button>
            )}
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
        {!loading && pageCount > 1 && (
          <nav aria-label="Marketplace pages" className="mt-8 flex items-center justify-center gap-4">
            <Button variant="outline" disabled={page === 0} onClick={() => setPage(current => current - 1)}>
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page + 1} of {pageCount}
            </span>
            <Button variant="outline" disabled={page + 1 >= pageCount} onClick={() => setPage(current => current + 1)}>
              Next
            </Button>
          </nav>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Marketplace;