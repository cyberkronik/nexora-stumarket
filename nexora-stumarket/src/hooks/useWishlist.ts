import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export function useWishlist() {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setWishlistIds(new Set()); setLoading(false); return; }
    const load = async () => {
      const { data } = await supabase
        .from('wishlists')
        .select('product_id')
        .eq('user_id', user.id);
      setWishlistIds(new Set((data || []).map(d => d.product_id)));
      setLoading(false);
    };
    load();
  }, [user]);

  const toggle = useCallback(async (productId: string, productTitle?: string) => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please log in to save items to your wishlist.' });
      return;
    }
    const isSaved = wishlistIds.has(productId);
    if (isSaved) {
      setWishlistIds(prev => { const s = new Set(prev); s.delete(productId); return s; });
      await supabase.from('wishlists').delete().eq('user_id', user.id).eq('product_id', productId);
      toast({ title: 'Removed from wishlist', description: productTitle || 'Item removed', duration: 2000 });
    } else {
      setWishlistIds(prev => new Set(prev).add(productId));
      await supabase.from('wishlists').insert({ user_id: user.id, product_id: productId });
      toast({ title: 'Saved to wishlist', description: productTitle || 'Item saved', duration: 2000 });
    }
  }, [user, wishlistIds]);

  const isSaved = useCallback((productId: string) => wishlistIds.has(productId), [wishlistIds]);

  return { wishlistIds, isSaved, toggle, loading };
}
