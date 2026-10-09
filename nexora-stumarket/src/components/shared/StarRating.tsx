import { Star } from 'lucide-react';

const StarRating = ({ rating, size = 16 }: { rating: number; size?: number }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map(star => (
      <Star
        key={star}
        className={`${star <= Math.round(rating) ? 'fill-warm text-warm' : 'text-border'}`}
        style={{ width: size, height: size }}
      />
    ))}
  </div>
);

export default StarRating;
