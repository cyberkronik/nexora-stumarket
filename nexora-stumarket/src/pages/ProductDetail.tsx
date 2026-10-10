import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, MessageCircle, CreditCard, ChevronLeft, ChevronRight, Zap, ShieldCheck, Loader2, Pencil, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import SellerBadge from '@/components/shared/SellerBadge';
import StarRating from '@/components/shared/StarRating';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { rowToProduct } from '@/lib/productAdapter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useBehaviorNotifications } from '@/hooks/useBehaviorNotifications';
import type { Product } from '@/types';

interface Review {
  id: string;
  buyer_id: string;
  rating: number;
  comment: string;
  created_at: string;
  buyer_name?: string;
}

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgIndex, setImgIndex] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const { user } = useAuth();
  const { toast } = useToast();
  useBehaviorNotifications({ page: 'product-detail', productTitle: product?.title });

  const [viewers, setViewers] = useState(1);
  const [viewersReady, setViewersReady] = useState(false);

  // Fetch product + seller + reviews
  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const fetchAll = async () => {
      setLoading(true);

      const { data: productRow, error: productErr } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (cancelled) return;

      if (productErr || !productRow) {
        console.error('Failed to load product:', productErr);
        setProduct(null);
        setLoading(false);
        return;
      }

      // Fire-and-forget view increment
      supabase
        .rpc('increment_product_view', { _product_id: id })
        .then(() => {}, () => {});

      // Fetch seller + reviews in parallel
      const [profRes, reviewRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name, email, university, role, rating_avg, review_count')
          .eq('id', productRow.seller_id)
          .maybeSingle(),
        supabase
          .from('reviews')
          .select('id, buyer_id, rating, comment, created_at')
          .eq('seller_id', productRow.seller_id)
          .order('created_at', { ascending: false })
          .limit(10),
      ]);

      if (cancelled) return;

      setProduct(rowToProduct(productRow, profRes.data));

      const reviewRows = (reviewRes.data ?? []) as Review[];

      if (reviewRows.length > 0) {
        const buyerIds = [...new Set(reviewRows.map(r => r.buyer_id))];
        const { data: buyerProfiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', buyerIds);
        const nameMap = new Map((buyerProfiles ?? []).map((p: any) => [p.id, p.full_name]));

        reviewRows.forEach(r => {
          r.buyer_name = nameMap.get(r.buyer_id) || 'Anonymous';
        });
      }

      if (cancelled) return;
      setReviews(reviewRows);
      setImgIndex(0);
      setLoading(false);
    };

    fetchAll();
    return () => { cancelled = true; };
  }, [id]);

  // Realtime presence for viewer count
  useEffect(() => {
    if (!product?.id || !user) {
      setViewersReady(false);
      return;
    }
    let cancelled = false;

    let tabId = sessionStorage.getItem('nexora_tab_id');
    if (!tabId) {
      tabId = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('nexora_tab_id', tabId);
    }
    const viewerId = `${user.id}-${tabId}`;

    const channel = supabase.channel(`viewers:${product.id}`, {
      config: { presence: { key: viewerId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        if (cancelled) return;
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setViewers(Math.max(1, count));
        setViewersReady(true);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [product?.id, user]);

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

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <p className="text-muted-foreground">Product not found</p>
          <Link to="/marketplace" className="mt-4 inline-block text-primary hover:underline">Back to marketplace</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const isOwner = user && product.sellerId === user.id;

  const handleBuyNow = () => {
    if (!user) {
      toast({ title: 'Please sign in', description: 'You need to be logged in to place an order.', variant: 'destructive' });
      navigate('/login');
      return;
    }
    if (isOwner) {
      toast({ title: 'Cannot buy your own item', description: 'You listed this product.', variant: 'destructive' });
      return;
    }
    navigate(`/checkout?productId=${product.id}`);
  };

  const handleMarkSold = async () => {
    const { error } = await supabase.rpc('bulk_mark_sold', { _product_ids: [product.id] });
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Marked as sold' });
    navigate('/seller-dashboard');
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={`${product.title} — R${product.price.toLocaleString()} on Nexora Market`}
        description={`${product.title} (${product.condition}) sold by ${product.seller.name} at ${product.seller.university}. ${product.description.slice(0, 100)}`}
        path={`/product/${product.id}`}
        image={product.images[0]}
        type="product"
      />
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <Link to="/marketplace" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to marketplace
        </Link>

        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          {/* Gallery */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="relative">
            <div className="aspect-square max-h-[50vh] md:max-h-none overflow-hidden rounded-2xl bg-muted flex items-center justify-center">
              <img src={product.images[imgIndex]} alt={product.title} className="max-h-full max-w-full object-contain" />
            </div>
            {product.images.length > 1 && (
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-3">
                <button aria-label="Previous image" onClick={() => setImgIndex(i => (i - 1 + product.images.length) % product.images.length)} className="rounded-full bg-card/80 p-2 shadow-card backdrop-blur-sm">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button aria-label="Next image" onClick={() => setImgIndex(i => (i + 1) % product.images.length)} className="rounded-full bg-card/80 p-2 shadow-card backdrop-blur-sm">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="mt-3 flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setImgIndex(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`h-16 w-16 overflow-hidden rounded-lg border-2 transition-colors ${i === imgIndex ? 'border-primary' : 'border-border'}`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </motion.div>

          {/* Info */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              {product.category} · {product.condition}
            </span>
            <h1 className="font-heading text-xl font-bold mb-2 sm:text-2xl lg:text-3xl">{product.title}</h1>

            {viewersReady && viewers >= 2 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 mb-3"
              >
                <Zap className="h-3.5 w-3.5 shrink-0 text-destructive animate-pulse" />
                <span className="text-xs font-semibold text-destructive sm:text-sm">
                  {viewers} students viewing this now
                </span>
              </motion.div>
            )}

            <p className="font-heading text-2xl font-bold text-primary mb-3 sm:text-3xl">
              R{product.price.toLocaleString()}
            </p>

            <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5 mb-4">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="text-[11px] font-medium text-primary sm:text-xs">
                Escrow Protected — funds held until you confirm delivery
              </span>
            </div>

            {/* Owner action bar */}
            {isOwner && (
              <div className="flex flex-wrap items-center gap-2 mb-4 rounded-xl border border-primary/20 bg-primary/5 p-3">
                <span className="text-xs font-semibold text-primary mr-1">Your listing:</span>
                <Link to={`/sell?edit=${product.id}`}>
                  <Button size="sm" variant="outline" className="gap-1.5 h-8 text-xs">
                    <Pencil className="h-3 w-3" /> Edit
                  </Button>
                </Link>
                {!product.isSold && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleMarkSold}
                    className="gap-1.5 h-8 text-xs"
                  >
                    <CheckCircle2 className="h-3 w-3" /> Mark Sold
                  </Button>
                )}
              </div>
            )}

            <p className="text-muted-foreground text-sm leading-relaxed mb-6">{product.description}</p>

            {!isOwner && (
              <div className="flex gap-2 mb-6 sm:gap-3 sm:mb-8">
                <button
                  onClick={handleBuyNow}
                  className="flex-1 gradient-accent flex items-center justify-center gap-2 rounded-xl py-3 font-heading font-semibold text-sm text-accent-foreground transition-all hover:opacity-90 sm:py-3.5"
                >
                  <CreditCard className="h-4 w-4" /> Buy Now
                </button>
                <Link
                  to={`/messages?sellerId=${product.sellerId}&sellerName=${encodeURIComponent(product.seller.name)}&productId=${product.id}&productTitle=${encodeURIComponent(product.title)}`}
                  className="flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 font-heading font-semibold text-sm transition-colors hover:bg-secondary sm:px-5 sm:py-3.5"
                >
                  <MessageCircle className="h-4 w-4" /> Chat
                </Link>
              </div>
            )}

            {/* Seller Card */}
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-12 w-12 rounded-full gradient-primary flex items-center justify-center text-lg text-primary-foreground font-bold">
                  {product.seller.name[0]}
                </div>
                <div className="flex-1">
                  <Link to={`/seller/${product.seller.id}`} className="font-heading font-semibold hover:underline">
                    {product.seller.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{product.seller.university}</p>
                </div>
              </div>
              <SellerBadge isVerified={product.seller.isVerified} isTrusted={product.seller.isTrustedSeller} />
              <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                {product.seller.reviewCount > 0 ? (
                  <div className="flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                    <span className="font-medium text-foreground">{product.seller.rating}</span>
                    <span>({product.seller.reviewCount} {product.seller.reviewCount === 1 ? 'review' : 'reviews'})</span>
                  </div>
                ) : (
                  <span>No reviews yet</span>
                )}
              </div>
            </div>

            {/* Reviews */}
            {reviews.length > 0 && (
              <div className="mt-8">
                <h2 className="font-heading font-semibold mb-4">
                  Seller Reviews ({product.seller.reviewCount})
                </h2>
                <div className="flex flex-col gap-4">
                  {reviews.map(r => (
                    <div key={r.id} className="rounded-lg border border-border p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <StarRating rating={r.rating} size={14} />
                        <span className="text-xs font-medium">{r.buyer_name}</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ProductDetail;