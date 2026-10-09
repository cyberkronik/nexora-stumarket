import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/products/ProductCard';
import SellerBadge from '@/components/shared/SellerBadge';
import StarRating from '@/components/shared/StarRating';
import { mockUsers, mockProducts, mockReviews } from '@/data/mockData';

const SellerProfile = () => {
  const { id } = useParams();
  const seller = mockUsers.find(u => u.id === id);
  const products = mockProducts.filter(p => p.sellerId === id);
  const reviews = mockReviews.filter(r => r.sellerId === id);

  if (!seller) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Seller not found</div>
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
                <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Joined {seller.joinedAt}</span>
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
            <Link to="/messages" className="flex items-center gap-2 rounded-xl border border-border px-5 py-3 font-heading font-semibold text-sm transition-colors hover:bg-secondary shrink-0">
              <MessageCircle className="h-4 w-4" /> Message
            </Link>
          </div>
        </motion.div>

        <h2 className="font-heading text-xl font-bold mb-4">Listings ({products.length})</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 mb-12">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>

        {reviews.length > 0 && (
          <>
            <h2 className="font-heading text-xl font-bold mb-4">Reviews ({reviews.length})</h2>
            <div className="flex flex-col gap-4 mb-12">
              {reviews.map(r => (
                <div key={r.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <StarRating rating={r.rating} size={14} />
                    <span className="text-sm font-medium">{r.buyerName}</span>
                    <span className="text-xs text-muted-foreground">{r.createdAt}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{r.text}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default SellerProfile;
