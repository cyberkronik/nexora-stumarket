import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, MessageCircle, Pencil, Trash2, CheckCircle2, Share2, Package, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ListingStats {
  views: number;
  saves: number;
  chats: number;
}

interface Listing {
  id: string;
  title: string;
  price: number;
  currency: string;
  images: string[];
  is_sold: boolean;
  created_at: string;
  category: string;
  stats?: ListingStats;
}

const daysSince = (iso: string) => {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
};

const MyListings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);

    const { data: rows, error } = await supabase
      .from('products')
      .select('*')
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load listings:', error);
      setLoading(false);
      return;
    }

    const withStats: Listing[] = [];
    for (const row of rows ?? []) {
      const { data: stats } = await supabase.rpc('get_listing_stats', { _product_id: row.id });
      withStats.push({ ...row, stats: stats ?? { views: 0, saves: 0, chats: 0 } });
    }

    setListings(withStats);
    setSelected(new Set());
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === listings.length) setSelected(new Set());
    else setSelected(new Set(listings.map(l => l.id)));
  };

  const markOneSold = async (id: string) => {
    setBusy(true);
    const { error } = await supabase.rpc('bulk_mark_sold', { _product_ids: [id] });
    setBusy(false);
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    setListings(prev => prev.map(l => (l.id === id ? { ...l, is_sold: true } : l)));
    toast({ title: 'Marked as sold' });
  };

  const deleteOne = async (id: string) => {
    setBusy(true);
    const { error } = await supabase.rpc('bulk_delete_listings', { _product_ids: [id] });
    setBusy(false);
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    setListings(prev => prev.filter(l => l.id !== id));
    setSelected(prev => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
    toast({ title: 'Listing deleted' });
  };

  const bulkMarkSold = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    const { error } = await supabase.rpc('bulk_mark_sold', { _product_ids: [...selected] });
    setBusy(false);
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    setListings(prev => prev.map(l => (selected.has(l.id) ? { ...l, is_sold: true } : l)));
    setSelected(new Set());
    toast({ title: `${selected.size} listings marked sold` });
  };

  const bulkDelete = async () => {
    setBusy(true);
    const { error } = await supabase.rpc('bulk_delete_listings', { _product_ids: [...selected] });
    setBusy(false);
    setConfirmDelete(false);
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    setListings(prev => prev.filter(l => !selected.has(l.id)));
    setSelected(new Set());
    toast({ title: 'Listings deleted' });
  };

  const bulkPriceAdjust = async () => {
    if (selected.size === 0) return;
    const input = window.prompt('Price adjustment (% change). Example: -10 for 10% off, 5 for 5% up');
    if (!input) return;
    const pct = Number(input);
    if (!Number.isFinite(pct)) {
      toast({ title: 'Invalid number', variant: 'destructive' });
      return;
    }

    setBusy(true);
    const { error } = await supabase.rpc('bulk_adjust_price', {
      _product_ids: [...selected],
      _percent_change: pct,
    });
    setBusy(false);
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    await load();
    toast({ title: `Prices adjusted by ${pct}%` });
  };

  const shareListing = async (listing: Listing) => {
    const url = `${window.location.origin}/product/${listing.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: listing.title, url });
      } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copied' });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
        <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-40" />
        <p className="font-heading font-semibold mb-2">No listings yet</p>
        <p className="text-sm text-muted-foreground mb-4">
          Publish your first item to start selling on campus.
        </p>
        <Link to="/sell">
          <Button>List an Item</Button>
        </Link>
      </div>
    );
  }

  const allSelected = selected.size === listings.length && listings.length > 0;

  return (
    <div className="space-y-4">
      {/* Bulk bar */}
      {listings.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="h-4 w-4 accent-primary"
            />
            {selected.size === 0
              ? `Select all (${listings.length})`
              : `${selected.size} selected`}
          </label>

          {selected.size > 0 && (
            <>
              <div className="h-5 w-px bg-border mx-1" />
              <Button size="sm" variant="outline" onClick={bulkMarkSold} disabled={busy} className="gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark Sold
              </Button>
              <Button size="sm" variant="outline" onClick={bulkPriceAdjust} disabled={busy}>
                Adjust Price
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
                className="gap-1.5 text-destructive border-destructive/40 hover:bg-destructive/10"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </>
          )}
        </div>
      )}

      {/* Listings */}
      <div className="space-y-3">
        {listings.map(listing => {
          const isSelected = selected.has(listing.id);
          const days = daysSince(listing.created_at);
          return (
            <Card key={listing.id} className={`transition-colors ${isSelected ? 'border-primary' : ''}`}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(listing.id)}
                    className="mt-1 h-4 w-4 accent-primary shrink-0"
                  />

                  <img
                    src={listing.images?.[0] || 'https://via.placeholder.com/80?text=No+Image'}
                    alt={listing.title}
                    className="h-20 w-20 rounded-lg object-cover border border-border shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="min-w-0">
                        <Link
                          to={`/product/${listing.id}`}
                          className="font-heading font-semibold text-sm hover:underline truncate block"
                        >
                          {listing.title}
                        </Link>
                        <p className="text-xs text-muted-foreground capitalize">
                          {listing.category} · {days} {days === 1 ? 'day' : 'days'} live
                        </p>
                      </div>
                      <Badge variant={listing.is_sold ? 'secondary' : 'default'} className="shrink-0">
                        {listing.is_sold ? 'Sold' : 'Active'}
                      </Badge>
                    </div>

                    <p className="font-heading font-bold text-primary">
                      R{Number(listing.price).toLocaleString()}
                    </p>

                    {/* Stats row */}
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> {listing.stats?.views ?? 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" /> {listing.stats?.saves ?? 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5" /> {listing.stats?.chats ?? 0}
                      </span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Link to={`/sell?edit=${listing.id}`}>
                        <Button size="sm" variant="outline" className="gap-1.5 h-8 text-xs">
                          <Pencil className="h-3 w-3" /> Edit
                        </Button>
                      </Link>

                      {!listing.is_sold && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => markOneSold(listing.id)}
                          disabled={busy}
                          className="gap-1.5 h-8 text-xs"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Mark Sold
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => shareListing(listing)}
                        className="gap-1.5 h-8 text-xs"
                      >
                        <Share2 className="h-3 w-3" /> Share
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => deleteOne(listing.id)}
                        disabled={busy}
                        className="gap-1.5 h-8 text-xs text-destructive border-destructive/40 hover:bg-destructive/10 ml-auto"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Delete confirmation */}
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selected.size} listing{selected.size === 1 ? '' : 's'}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes them from the marketplace. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={bulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MyListings;