import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, MessageCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/products/ProductCard';
import SellerBadge from '@/components/shared/SellerBadge';
import StarRating from '@/components/shared/StarRating';
import { supabase } from '@/integrations/supabase/client';
import { rowToProduct } from '@/lib/productAdapter';
import type { Product, User } from '@/types';

const SellerProfile = () => {
  const { id } = useParams();
  const [seller, setSeller] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);

      // 1. Fetch the seller profile
      const { data: profileRow, error: profileErr } = await supabase
        .from('profiles')
        .select('id, full_name, email, university, role')
        .eq('id', id)
        .maybeSingle();

      if (cancelled) return;

      if (profileErr || !profileRow) {
        setSeller(null);
        setProducts([]);
        setLoading(false);
        return;
      }

      const sellerView: User = {
        id: profileRow.id,
        name: profileRow.full_name || 'Anonymous',
        email: profileRow.email || '',
        avatar: '',
        role: (profileRow.role as User['role']) ?? 'seller',
        university: profileRow.university || 'University of the Free State',
        isVerified: true,
        isTrustedSeller: false,
        totalSales: 0,
        rating: 5.0,
        reviewCount: 0,
        joinedAt: '',
      };
      setSeller(sellerView);

      // 2. Fetch this seller's products
      const { data: productRows } = await supabase
        .from('products')
        .select('*')
        .eq('seller_id', id)
        .eq('is_sold', false)
        .order('created_at', { ascending: false });

      if (cancelled) return;

      setProducts(
        (productRows ?? []).map((row: any) => rowToProduct(row, profileRow))
      );
      setLoading(false);
    };

    load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
          Seller not found
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <Link to="/marketplace" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-border bg-card p-6 md:p-8 mb-8">
          <div className="flex flex-col items-center text-center md:flex-row md:text-left md:items-start gap-6">
            <div className="h-24 w-24 rounded-full gradient-primary flex items-center justify-center text-3xl text-primary-foreground font-bold shrink-0">
              {seller.name[0]}
            </div>
            <div className="flex-1">
              <h1 className="font-heading text-2xl font-bold mb-1">{seller.name}</h1>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-sm text-muted-foreground mb-3">
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {seller.university}</span>
                {seller.joinedAt && (
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Joined {seller.joinedAt}</span>
                )}
              </div>
              <SellerBadge isVerified={seller.isVerified} isTrusted={seller.isTrustedSeller} />
              <div className="mt-3 flex items-center justify-center md:justify-start gap-4">
                <div className="flex items-center gap-1.5">
                  <StarRating rating={seller.rating} size={16} />
                  <span className="text-sm font-medium">{seller.rating}</span>
                  <span className="text-xs text-muted-foreground">({seller.reviewCount})</span>
                </div>
                <span className="text-sm text-muted-foreground">{seller.totalSales} sales</span>
              </div>
            </div>
            <Link
              to={`/messages?sellerId=${seller.id}&sellerName=${encodeURIComponent(seller.name)}`}
              className="flex items-center gap-2 rounded-xl border border-border px-5 py-3 font-heading font-semibold text-sm transition-colors hover:bg-secondary shrink-0"
            >
              <MessageCircle className="h-4 w-4" /> Message
            </Link>
          </div>
        </motion.div>

        <h2 className="font-heading text-xl font-bold mb-4">Listings ({products.length})</h2>
        {products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center mb-12">
            <p className="text-sm text-muted-foreground">This seller hasn't listed anything yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 mb-12">
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default SellerProfile;