import { Link } from 'react-router-dom';
import { Star, ShieldCheck, Award, Heart } from 'lucide-react';
import type { Product } from '@/types';
import { motion } from 'framer-motion';

interface Props {
  product: Product;
  index?: number;
  isSaved?: boolean;
  onToggleWishlist?: (productId: string, title: string) => void;
}

const ProductCard = ({ product, index = 0, isSaved = false, onToggleWishlist }: Props) => {
  const conditionStyles: Record<string, string> = {
    new: 'bg-success/15 text-success border-success/20',
    'like-new': 'bg-verified/15 text-verified border-verified/20',
    good: 'bg-warm/15 text-warm border-warm/20',
    fair: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link to={`/product/${product.id}`} className="group block">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-2">
          <div className="relative aspect-square overflow-hidden bg-muted">
            <img
              src={product.images[0]}
              alt={product.title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <button
              onClick={e => { e.preventDefault(); e.stopPropagation(); onToggleWishlist?.(product.id, product.title); }}
              aria-label={isSaved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
              aria-pressed={isSaved}
              className={`absolute right-3 top-3 rounded-full p-2 backdrop-blur-sm shadow-card transition-all duration-200 hover:scale-110 ${
                isSaved
                  ? 'bg-destructive/90 opacity-100'
                  : 'bg-card/80 opacity-0 group-hover:opacity-100 hover:bg-card'
              }`}
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-destructive-foreground text-destructive-foreground' : 'text-accent-foreground'}`} />
            </button>
            <div className="absolute left-3 top-3">
              <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${conditionStyles[product.condition]}`}>
                {product.condition}
              </span>
            </div>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">{product.category}</p>
            <h3 className="font-heading font-bold text-sm leading-tight line-clamp-2 mb-2 text-card-foreground group-hover:text-primary transition-colors">
              {product.title}
            </h3>
            <p className="font-heading text-xl font-extrabold text-gradient">
              R{product.price.toLocaleString()}
            </p>
            <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
              <div className="h-7 w-7 rounded-full gradient-primary flex items-center justify-center text-[11px] text-primary-foreground font-bold ring-2 ring-card">
                {product.seller.name[0]}
              </div>
              <span className="text-xs text-muted-foreground flex-1 truncate font-medium">{product.seller.name}</span>
              {product.seller.isVerified && <ShieldCheck className="h-4 w-4 text-verified" />}
              {product.seller.isTrustedSeller && <Award className="h-4 w-4 text-warm" />}
              <div className="flex items-center gap-0.5 rounded-full bg-warm/10 px-2 py-0.5">
                <Star className="h-3 w-3 fill-warm text-warm" />
                <span className="text-[11px] font-bold text-warm">{product.seller.rating}</span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default ProductCard;
