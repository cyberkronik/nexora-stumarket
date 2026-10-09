import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/products/ProductCard';
import { useWishlist } from '@/hooks/useWishlist';
import { useAuth } from '@/contexts/AuthContext';
import { mockProducts } from '@/data/mockData';

const Wishlist = () => {
  const { user } = useAuth();
  const { wishlistIds, isSaved, toggle, loading } = useWishlist();

  const savedProducts = mockProducts.filter(p => wishlistIds.has(p.id));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <Heart className="h-6 w-6 text-primary fill-primary" />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-bold">My Wishlist</h1>
            <p className="text-sm text-muted-foreground">
              {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'}
            </p>
          </div>
        </div>

        {!user ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="rounded-2xl bg-primary/10 p-5 mb-5">
              <Heart className="h-10 w-10 text-primary" />
            </div>
            <h2 className="font-heading text-xl font-bold mb-2">Sign in to view your wishlist</h2>
            <p className="text-muted-foreground text-sm mb-6 max-w-sm">Save your favourite items and get notified when prices drop.</p>
            <Link
              to="/login"
              className="gradient-primary inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-heading font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.02]"
            >
              Sign In <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl bg-muted h-64" />
            ))}
          </div>
        ) : savedProducts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="rounded-2xl bg-secondary p-5 mb-5">
              <ShoppingBag className="h-10 w-10 text-muted-foreground" />
            </div>
            <h2 className="font-heading text-xl font-bold mb-2">Your wishlist is empty</h2>
            <p className="text-muted-foreground text-sm mb-6 max-w-sm">Tap the heart icon on any listing to save it here.</p>
            <Link
              to="/marketplace"
              className="gradient-primary inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-heading font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.02]"
            >
              Browse Marketplace <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {savedProducts.map((product, i) => (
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

export default Wishlist;
