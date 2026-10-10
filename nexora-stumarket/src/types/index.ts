import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, ShieldCheck, CreditCard, MessageCircle, Zap, Heart, Store, Package } from 'lucide-react';
import { motion } from 'framer-motion';
import heroImage from '@/assets/hero-banner.jpg';
import ProductCard from '@/components/products/ProductCard';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import { categories as categoryMeta } from '@/data/mockData';
import { categoryIcon } from '@/lib/categoryIcons';
import { supabase } from '@/integrations/supabase/client';
import { rowToProduct } from '@/lib/productAdapter';
import type { Product } from '@/types';

const categoryStyles: Record<string, { bg: string }> = {
  phones: { bg: 'from-primary/15 to-verified/15' },
  hair: { bg: 'from-warm/15 to-primary/10' },
  clothes: { bg: 'from-success/15 to-primary/10' },
  gadgets: { bg: 'from-primary/10 to-muted/20' },
  home: { bg: 'from-warm/10 to-success/15' },
};

const Index = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_sold', false)
        .order('created_at', { ascending: false })
        .limit(8);

      if (cancelled) return;

      if (error) {
        console.error('Failed to load homepage products:', error);
        setProducts([]);
        setLoading(false);
        return;
      }

      const sellerIds = [...new Set((data ?? []).map((p: any) => p.seller_id))];
      const profileMap = new Map<string, any>();

      if (sellerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, email, university, role')
          .in('id', sellerIds);
        (profiles ?? []).forEach((p: any) => profileMap.set(p.id, p));
      }

      if (cancelled) return;

      setProducts(
        (data ?? []).map((row: any) =>
          rowToProduct(row, profileMap.get(row.seller_id) ?? null)
        )
      );
      setLoading(false);
    };

    fetchProducts();

    // Refresh when sellers add new items
    const channel = supabase
      .channel('homepage-products')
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

  // Compute category counts from real data
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      if (p.isSold) continue;
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const freshListings = products.slice(0, 4);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Nexora Market Deals at Your Res Door"
        description="Buy and sell safely on campus at the University of the Free State with verified student sellers and escrow-protected payments."
        path="/"
      />
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0">
          <img src={heroImage} alt="Students trading on campus" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-primary/85" />
        </div>
        <div className="container relative mx-auto px-4 py-28 md:py-36 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="mx-auto max-w-3xl"
          >
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground/80">
              Nexora Deals at Your Res Door
            </p>
            <h1 className="font-heading text-5xl font-extrabold leading-tight text-primary-foreground md:text-6xl">
              Buy &amp; Sell on Campus
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-primary-foreground/85 md:text-xl">
              The <span className="font-semibold text-primary-foreground">University of the Free State's</span> trusted student marketplace. Verified sellers, escrow payments, real deals.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/marketplace"
                className="inline-flex items-center justify-center gap-2 rounded bg-primary-foreground px-8 py-3 text-sm font-bold uppercase tracking-wider text-primary shadow-md transition-colors hover:bg-primary-foreground/90"
              >
                Explore the Market <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 rounded border-2 border-primary-foreground px-8 py-3 text-sm font-bold uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary-foreground hover:text-primary"
              >
                <Store className="h-4 w-4" /> Open Your Shop
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="border-b border-border bg-secondary">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 gap-8 text-center md:grid-cols-3">
            {[
              { icon: <ShieldCheck className="h-8 w-8" />, title: 'Verified Students', desc: 'Every seller is ID-verified before listing' },
              { icon: <CreditCard className="h-8 w-8" />, title: 'Escrow Protection', desc: 'Your money is safe until delivery' },
              { icon: <MessageCircle className="h-8 w-8" />, title: 'Real-time Chat', desc: 'Talk directly & negotiate with sellers' },
            ].map((item, i) => (
              <div key={i} className="flex flex-col items-center gap-3 px-4">
                <div className="text-primary">{item.icon}</div>
                <p className="font-heading text-base font-bold">{item.title}</p>
                <p className="text-sm text-muted-foreground max-w-xs">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container mx-auto px-4 py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-sm font-semibold text-primary uppercase tracking-wider mb-2"
            >
              Categories
            </motion.p>
            <h2 className="font-heading text-3xl font-extrabold">Shop by Category</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          {categoryMeta.slice(0, 4).map((cat, i) => {
            const style = categoryStyles[cat.id] || { bg: 'from-primary/20 to-accent/20' };
            const Icon = categoryIcon(cat.id);
            const count = categoryCounts[cat.id] ?? 0;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
              >
                <Link
                  to={`/marketplace?cat=${cat.id}`}
                  className="group relative flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-2 overflow-hidden"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${style.bg} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
                  <Icon className="relative h-10 w-10 text-primary transition-transform duration-300 group-hover:scale-110" />
                  <div className="relative text-center">
                    <span className="font-heading font-bold text-base block">{cat.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {count} {count === 1 ? 'listing' : 'listings'}
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured Listings */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 gradient-mesh" />
        <div className="absolute inset-0 pattern-grid" />
        <div className="container relative mx-auto px-4">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">Hot Right Now</p>
              <h2 className="font-heading text-3xl font-extrabold">Fresh Listings</h2>
            </div>
            <Link to="/marketplace" className="group text-sm font-semibold text-primary hover:text-primary/80 flex items-center gap-1.5 transition-colors">
              View all <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-[4/5] rounded-2xl border border-border bg-card animate-pulse" />
              ))}
            </div>
          ) : freshListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-40" />
              <p className="font-heading text-lg font-bold mb-2">No listings yet</p>
              <p className="text-sm text-muted-foreground mb-6">
                Be the first to list an item on Nexora Market.
              </p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Store className="h-4 w-4" /> Open Your Shop
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
              {freshListings.map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Social proof */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { quote: "Sold my old MacBook in 2 hours! Best marketplace for students.", name: "Naledi M.", uni: "UFS" },
            { quote: "Finally a safe way to buy secondhand on campus. The escrow feature is awesome", name: "Thabo K.", uni: "UFS" },
            { quote: "Got my hair done by a verified seller. Amazing quality and fair pricing!", name: "Amahle D.", uni: "UFS" },
          ].map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15, duration: 0.5 }}
              className="rounded-2xl border border-border bg-card p-6 shadow-card"
            >
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">"{t.quote}"</p>
              <div>
                <p className="font-heading font-bold text-sm">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.uni}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-sunset" />
        <div className="absolute inset-0 pattern-dots opacity-15" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="container relative mx-auto px-4 py-24 text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-2 mb-6">
            <Heart className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-primary-foreground/80">Join UFS campus sellers</span>
          </div>
          <h2 className="font-heading text-4xl font-extrabold text-primary-foreground mb-4 md:text-5xl">
            Ready to start selling?
          </h2>
          <p className="text-primary-foreground/70 mb-10 max-w-lg mx-auto text-lg">
            Join verified student sellers at the University of the Free State.
          </p>
          <Link
            to="/register"
            className="group gradient-primary inline-flex items-center gap-3 rounded-2xl px-10 py-5 font-heading text-lg font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            Open Your Nexora Shop <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;