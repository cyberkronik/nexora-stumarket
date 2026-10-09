import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Loader2, CheckCircle2, Clock, XCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const MAX_BYTES = 5 * 1024 * 1024;

const VerifySeller = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'none' | 'pending' | 'approved' | 'rejected'>('none');
  const [notes, setNotes] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('seller_verifications')
        .select('status, reviewer_notes')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data) {
        setStatus(data.status as any);
        setNotes(data.reviewer_notes);
      }
      setLoading(false);
    })();
  }, [user]);

  const validate = (file: File | null, label: string) => {
    if (!file) return null;
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      return `${label} must be JPG or PNG.`;
    }
    if (file.size > MAX_BYTES) return `${label} must be under 5MB.`;
    return null;
  };

  const upload = async (file: File, name: string) => {
    const ext = file.name.split('.').pop();
    // Path is always scoped to the caller's own folder.
    const path = `${user!.id}/${name}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('student-ids')
      .upload(path, file, { upsert: true });
    if (error) throw error;
    return path;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !front) return;
    const fErr = validate(front, 'Front image');
    const bErr = validate(back, 'Back image');
    if (fErr || bErr) {
      toast({ title: 'Invalid file', description: fErr || bErr!, variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const frontPath = await upload(front, 'front');
      const backPath = back ? await upload(back, 'back') : null;
      const { data: row, error } = await supabase.rpc('submit_seller_verification', {
        _front_path: frontPath,
        _back_path: backPath,
      });
      if (error) throw error;
      // Fire-and-forget OCR — admin panel will display extracted name when ready
      const rec = Array.isArray(row) ? row[0] : row;
      let verificationId: string | undefined = (rec as any)?.id ?? (typeof rec === 'string' ? rec : undefined);
      if (!verificationId) {
        const { data: latest } = await supabase
          .from('seller_verifications').select('id')
          .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
        verificationId = latest?.id;
      }
      if (verificationId) {
        supabase.functions.invoke('ocr-student-id', { body: { verification_id: verificationId } })
          .then(({ error }) => error && console.warn('OCR invoke failed:', error))
          .catch(err => console.warn('OCR invoke failed:', err));
      }
      setStatus('pending');
      toast({ title: 'Submitted!', description: 'Admin will review your card shortly.' });
    } catch (err: any) {
      console.error('Verification submit error:', err);
      toast({ title: 'Upload failed', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-2xl px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl gradient-primary p-3 shadow-glow-primary">
              <ShieldCheck className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-extrabold">Become a Verified Seller</h1>
              <p className="text-sm text-muted-foreground">Upload your UFS student card to unlock selling.</p>
            </div>
          </div>

          {status === 'approved' && (
            <div className="mb-6 rounded-2xl border border-success/30 bg-success/10 p-5 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-sm">You're verified!</p>
                <p className="text-sm text-muted-foreground">You can now list items for sale.</p>
                <button onClick={() => navigate('/seller-dashboard')}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  Go to Seller Dashboard <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {status === 'pending' && (
            <div className="mb-6 rounded-2xl border border-accent/30 bg-accent/10 p-5 flex items-start gap-3">
              <Clock className="h-5 w-5 text-accent shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Review in progress</p>
                <p className="text-sm text-muted-foreground">Your card is being reviewed. You'll be notified once approved.</p>
              </div>
            </div>
          )}

          {status === 'rejected' && (
            <div className="mb-6 rounded-2xl border border-destructive/30 bg-destructive/10 p-5 flex items-start gap-3">
              <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Verification rejected</p>
                {notes && <p className="text-sm text-muted-foreground mt-1">Reason: {notes}</p>}
                <p className="text-sm text-muted-foreground mt-1">Please re-upload a clearer photo below.</p>
              </div>
            </div>
          )}

          {status !== 'pending' && status !== 'approved' && (
            <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-card">
              <div>
                <p className="font-semibold text-sm mb-1">What we accept</p>
                <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                  <li>UFS student card (FUNDI / UV) showing your photo, full name, and STUD number</li>
                  <li>Clear, well-lit photo with all corners visible</li>
                  <li>JPG or PNG, max 5MB per image</li>
                </ul>
              </div>

              <FileField
                label="Front of card (required)"
                file={front}
                onChange={setFront}
                hint="Photo, name, STUD number, UFS logo visible"
              />
              <FileField
                label="Back of card (optional)"
                file={back}
                onChange={setBack}
                hint="Speeds up review"
              />

              <button type="submit" disabled={!front || submitting}
                className="w-full gradient-primary flex items-center justify-center gap-2 rounded-2xl py-3.5 font-heading font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.01] disabled:opacity-50">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Submit for Review <ArrowRight className="h-4 w-4" /></>}
              </button>

              <button type="button" onClick={() => navigate('/marketplace')}
                className="w-full text-xs text-muted-foreground hover:text-foreground transition">
                Skip for now — I'll do this later
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};

const FileField = ({ label, file, onChange, hint }: { label: string; file: File | null; onChange: (f: File | null) => void; hint: string }) => (
  <div>
    <label className="mb-1.5 block text-sm font-semibold">{label}</label>
    <label className="flex items-center justify-center rounded-2xl border-2 border-dashed border-border bg-background p-6 cursor-pointer hover:border-primary transition-colors">
      <input type="file" accept="image/jpeg,image/png" className="hidden"
        onChange={e => onChange(e.target.files?.[0] || null)} />
      <div className="text-center">
        <Upload className="mx-auto h-6 w-6 text-muted-foreground mb-2" />
        {file ? (
          <>
            <p className="text-sm font-medium truncate max-w-[240px]">{file.name}</p>
            <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB · click to change</p>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Click to upload</p>
            <p className="text-xs text-muted-foreground/70 mt-0.5">{hint}</p>
          </>
        )}
      </div>
    </label>
  </div>
);

export default VerifySeller;
