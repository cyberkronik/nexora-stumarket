import { useState } from 'react';
import { Star, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: {
    id: string;
    product_title: string;
    seller_name: string;
    seller_id: string;
  } | null;
  onSubmitted?: () => void;
}

const LeaveReviewModal = ({ open, onOpenChange, order, onSubmitted }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setRating(0);
    setHoverRating(0);
    setComment('');
  };

  const handleSubmit = async () => {
    if (!order || !user) return;
    if (rating < 1) {
      toast({ title: 'Pick a rating', description: 'Select 1 to 5 stars.', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('reviews').insert({
      seller_id: order.seller_id,
      buyer_id: user.id,
      order_id: order.id,
      rating,
      comment: comment.trim(),
    });

    if (error) {
      console.error('Review submission failed:', error);
      const friendly = /duplicate|unique/i.test(error.message)
        ? 'You already reviewed this order.'
        : /policy|permission/i.test(error.message)
          ? 'Only completed orders can be reviewed.'
          : error.message;
      toast({ title: 'Could not submit review', description: friendly, variant: 'destructive' });
      setSubmitting(false);
      return;
    }

    toast({ title: 'Review submitted', description: 'Thanks for the feedback!' });
    reset();
    setSubmitting(false);
    onOpenChange(false);
    onSubmitted?.();
  };

  const displayRating = hoverRating || rating;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Rate your experience</DialogTitle>
        </DialogHeader>

        {order && (
          <div className="space-y-4 py-2">
            <div className="rounded-xl border border-border bg-secondary/40 p-3">
              <p className="font-heading font-semibold text-sm">{order.product_title}</p>
              <p className="text-xs text-muted-foreground">from {order.seller_name}</p>
            </div>

            {/* Stars */}
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHoverRating(n)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="transition-transform hover:scale-110 active:scale-95"
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  >
                    <Star
                      className={`h-8 w-8 transition-colors ${
                        n <= displayRating
                          ? 'fill-accent text-accent'
                          : 'text-muted-foreground/40'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {displayRating === 0 && 'Tap to rate'}
                {displayRating === 1 && 'Poor'}
                {displayRating === 2 && 'Fair'}
                {displayRating === 3 && 'Good'}
                {displayRating === 4 && 'Great'}
                {displayRating === 5 && 'Excellent'}
              </p>
            </div>

            {/* Comment */}
            <div className="space-y-1.5">
              <label htmlFor="review-comment" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Comment (optional)
              </label>
              <textarea
                id="review-comment"
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="How was the meetup? Was the item as described?"
                rows={3}
                maxLength={500}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
              />
              <p className="text-[10px] text-muted-foreground text-right">{comment.length}/500</p>
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={() => { reset(); onOpenChange(false); }} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={submitting || rating === 0}
                className="flex-1 gap-2"
              >
                {submitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Submitting</>
                ) : (
                  <>Submit Review</>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default LeaveReviewModal;