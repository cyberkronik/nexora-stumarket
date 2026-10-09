import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, X, Loader2, ImagePlus } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const CATEGORIES = [
  { id: 'phones', label: 'Phones' },
  { id: 'hair', label: 'Hair' },
  { id: 'clothes', label: 'Clothes' },
  { id: 'gadgets', label: 'Gadgets' },
  { id: 'home', label: 'Home' },
] as const;

const CONDITIONS = [
  { id: 'new', label: 'New' },
  { id: 'like-new', label: 'Like new' },
  { id: 'good', label: 'Good' },
  { id: 'fair', label: 'Fair' },
] as const;

const MAX_IMAGES = 3;
const MAX_FILE_SIZE_MB = 5;

const CreateListing = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<string>('gadgets');
  const [condition, setCondition] = useState<string>('good');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (!selected.length) return;

    const remaining = MAX_IMAGES - files.length;
    const accepted = selected.slice(0, remaining);

    for (const f of accepted) {
      if (f.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        toast({
          title: 'File too large',
          description: `${f.name} is over ${MAX_FILE_SIZE_MB}MB.`,
          variant: 'destructive',
        });
        return;
      }
      if (!f.type.startsWith('image/')) {
        toast({
          title: 'Invalid file',
          description: `${f.name} is not an image.`,
          variant: 'destructive',
        });
        return;
      }
    }

    setFiles((prev) => [...prev, ...accepted]);
    setPreviews((prev) => [...prev, ...accepted.map((f) => URL.createObjectURL(f))]);

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => {
      URL.revokeObjectURL(prev[idx]);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!title.trim()) {
      toast({ title: 'Missing title', description: 'Enter a title for your item.', variant: 'destructive' });
      return;
    }
    const priceNum = Number(price);
    if (!priceNum || priceNum <= 0) {
      toast({ title: 'Invalid price', description: 'Enter a price greater than 0.', variant: 'destructive' });
      return;
    }
    if (!files.length) {
      toast({ title: 'No images', description: 'Add at least one photo.', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    const productId = crypto.randomUUID();

    try {
      // 1. Upload images to storage: product-images/<userId>/<productId>/<file>
      const imageUrls: string[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop() ?? 'jpg';
        const path = `${user.id}/${productId}/${crypto.randomUUID()}.${ext}`;

        const { error: upErr } = await supabase.storage
          .from('product-images')
          .upload(path, file, { cacheControl: '3600', upsert: false });

        if (upErr) throw new Error(`Image upload failed: ${upErr.message}`);

        const { data: pub } = supabase.storage.from('product-images').getPublicUrl(path);
        imageUrls.push(pub.publicUrl);
      }

      // 2. Insert the product row
      const { error: insErr } = await supabase.from('products').insert({
        id: productId,
        title: title.trim(),
        description: description.trim(),
        price: priceNum,
        currency: 'ZAR',
        category,
        condition,
        images: imageUrls,
        seller_id: user.id,
        seller_name: profile?.full_name || user.email || 'Anonymous',
        is_sold: false,
      });

      if (insErr) throw new Error(`Listing failed: ${insErr.message}`);

      toast({ title: 'Listed!', description: 'Your item is now live on the marketplace.' });
      navigate(`/product/${productId}`);
    } catch (err: any) {
      console.error('Create listing error:', err);
      toast({
        title: 'Could not list item',
        description: err?.message ?? 'Please try again.',
        variant: 'destructive',
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-2xl px-4 py-6">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-heading text-2xl font-bold mb-2 md:text-3xl"
        >
          List an Item
        </motion.h1>
        <p className="text-sm text-muted-foreground mb-6">
          Add photos, set a fair price, and publish. Buyers can pay via card or cash on delivery.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div className="space-y-2">
            <label htmlFor="title" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Title
            </label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. iPhone 14 Pro Max - 256GB"
              maxLength={120}
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label htmlFor="description" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Condition, defects, included accessories, meetup preferences..."
              rows={4}
              maxLength={2000}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Price */}
            <div className="space-y-2">
              <label htmlFor="price" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Price (ZAR)
              </label>
              <Input
                id="price"
                type="number"
                min="1"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 1500"
                required
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <label htmlFor="category" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Condition */}
          <div className="space-y-2">
            <label htmlFor="condition" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Condition
            </label>
            <select
              id="condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {CONDITIONS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>

          {/* Images */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Photos ({files.length}/{MAX_IMAGES})
            </label>
            <div className="grid grid-cols-3 gap-3">
              {previews.map((p, i) => (
                <div key={i} className="relative aspect-square overflow-hidden rounded-xl border border-border">
                  <img src={p} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute right-1 top-1 rounded-full bg-background/90 p-1 text-destructive hover:bg-background"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  {i === 0 && (
                    <span className="absolute bottom-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                      Cover
                    </span>
                  )}
                </div>
              ))}
              {files.length < MAX_IMAGES && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-border text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
                >
                  <ImagePlus className="h-6 w-6" />
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <p className="text-[11px] text-muted-foreground">
              First photo becomes the cover. Max {MAX_FILE_SIZE_MB}MB each.
            </p>
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full gradient-accent rounded-xl py-3 font-heading font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50 gap-2"
            size="lg"
          >
            {submitting ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Publishing...</>
            ) : (
              <><Upload className="h-4 w-4" /> Publish Listing</>
            )}
          </Button>
        </form>
      </div>
      <Footer />
    </div>
  );
};

export default CreateListing;