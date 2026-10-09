import { useState, useEffect } from 'react';
import { Users, ShoppingBag, AlertTriangle, TrendingUp, Check, X, Eye, Ban, Loader2, ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Verification {
  id: string;
  user_id: string;
  id_front_path: string;
  id_back_path: string | null;
  status: string;
  created_at: string;
  reviewer_notes: string | null;
  extracted_name: string | null;
  extracted_student_number: string | null;
  ocr_status: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

interface WebhookAttempt {
  id: string;
  request_id: string;
  event_type: string | null;
  reference: string | null;
  order_id: string | null;
  attempt: number;
  outcome: string;
  http_status: number | null;
  error_message: string | null;
  retried: boolean;
  duration_ms: number | null;
  created_at: string;
}

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<'verifications' | 'users' | 'listings' | 'transactions' | 'webhooks'>('verifications');
  const [profiles, setProfiles] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [webhookAttempts, setWebhookAttempts] = useState<WebhookAttempt[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, { front?: string; back?: string }>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [actioning, setActioning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const profileById = (id: string) => profiles.find(p => p.id === id);

  const loadVerifications = async () => {
    const { data, error: vErr } = await supabase.rpc('admin_list_verifications');
    if (vErr) {
      console.error('Verifications fetch error:', vErr);
      return;
    }
    const list = (data || []) as Verification[];
    setVerifications(list);
    // Pre-sign URLs for images
    const urlMap: Record<string, { front?: string; back?: string }> = {};
    await Promise.all(list.map(async v => {
      const front = await supabase.storage.from('student-ids').createSignedUrl(v.id_front_path, 3600);
      const back = v.id_back_path ? await supabase.storage.from('student-ids').createSignedUrl(v.id_back_path, 3600) : null;
      urlMap[v.id] = {
        front: front.data?.signedUrl,
        back: back?.data?.signedUrl,
      };
    }));
    setPreviewUrls(urlMap);
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      const [profilesRes, ordersRes] = await Promise.all([
        supabase.rpc('admin_list_profiles'),
        supabase.rpc('admin_list_orders'),
      ]);
      if (profilesRes.error || ordersRes.error) {
        const err = profilesRes.error || ordersRes.error;
        console.error('Admin data fetch error:', err);
        setError('Access denied or failed to load data.');
        setLoading(false);
        return;
      }
      setProfiles(profilesRes.data || []);
      setOrders(ordersRes.data || []);
      await loadVerifications();
      await loadWebhookAttempts();
      setLoading(false);
    };
    fetchData();
  }, []);

  const loadWebhookAttempts = async () => {
    const { data, error: wErr } = await supabase.rpc('admin_list_webhook_attempts', { _limit: 200 });
    if (wErr) {
      console.error('Webhook attempts fetch error:', wErr);
      return;
    }
    setWebhookAttempts((data || []) as WebhookAttempt[]);
  };

  const handleReview = async (verificationId: string, approve: boolean) => {
    setActioning(verificationId);
    const notes = reviewNotes[verificationId] || null;
    const { error: rErr } = await supabase.rpc('admin_review_verification', {
      _verification_id: verificationId,
      _approve: approve,
      _notes: notes,
    });
    setActioning(null);
    if (rErr) {
      console.error('Review error:', rErr);
      toast({ title: 'Error', description: 'Failed to save decision.', variant: 'destructive' });
      return;
    }
    toast({ title: approve ? 'Seller approved' : 'Verification rejected' });
    await loadVerifications();
    // Refresh profiles to reflect role change
    const { data } = await supabase.rpc('admin_list_profiles');
    setProfiles(data || []);
  };

  const pendingVerifications = verifications.filter(v => v.status === 'pending');
  const totalListings = orders.length;
  const activeSellers = profiles.filter(p => p.role === 'seller').length;
  const disputes = orders.filter((o: any) => o.status === 'disputed').length;
  const revenue = orders.reduce((sum: number, o: any) => sum + Number(o.amount || 0), 0);

  const stats = [
    { label: 'Total Orders', value: String(totalListings), icon: <ShoppingBag className="h-5 w-5" />, color: 'text-primary' },
    { label: 'Active Sellers', value: String(activeSellers), icon: <Users className="h-5 w-5" />, color: 'text-success' },
    { label: 'Disputes', value: String(disputes), icon: <AlertTriangle className="h-5 w-5" />, color: 'text-destructive' },
    { label: 'Revenue (ZAR)', value: `R${revenue.toLocaleString()}`, icon: <TrendingUp className="h-5 w-5" />, color: 'text-accent' },
  ];

  const statusColors: Record<string, string> = {
    pending: 'bg-muted text-muted-foreground',
    held: 'bg-accent/10 text-accent',
    released: 'bg-success/10 text-success',
    confirmed: 'bg-success/10 text-success',
    disputed: 'bg-destructive/10 text-destructive',
    refunded: 'bg-muted text-muted-foreground',
    cancelled: 'bg-muted text-muted-foreground',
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

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <p className="text-lg font-semibold text-destructive">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <h1 className="font-heading text-2xl font-bold mb-6">Admin Dashboard</h1>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-8 md:grid-cols-4">
          {stats.map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="rounded-xl border border-border bg-card p-5 shadow-card">
              <div className={`mb-2 ${s.color}`}>{s.icon}</div>
              <p className="font-heading text-2xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-border">
          {(['verifications', 'users', 'listings', 'transactions', 'webhooks'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`border-b-2 px-4 py-3 text-sm font-medium capitalize transition-colors ${
                activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}>
              {tab}{tab === 'verifications' && pendingVerifications.length > 0 && (
                <span className="ml-1.5 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">{pendingVerifications.length}</span>
              )}
            </button>
          ))}
        </div>

        {/* Verifications */}
        {activeTab === 'verifications' && (
          <div className="space-y-4">
            {verifications.length === 0 && (
              <p className="text-sm text-muted-foreground">No verification submissions yet.</p>
            )}
            {verifications.map(v => {
              const profile = profileById(v.user_id);
              const urls = previewUrls[v.id] || {};
              const isActioning = actioning === v.id;
              return (
                <div key={v.id} className="rounded-xl border border-border bg-card p-5 shadow-card">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="h-10 w-10 rounded-full gradient-primary flex items-center justify-center text-sm text-primary-foreground font-bold shrink-0">
                      {(v.extracted_name || profile?.full_name || '?')[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{v.extracted_name || profile?.full_name || 'Unknown user'}</p>
                      <p className="text-xs text-muted-foreground">{profile?.email} · {profile?.university || 'UFS'}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Submitted {new Date(v.created_at).toLocaleString()}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                      v.status === 'pending' ? 'bg-accent/10 text-accent' :
                      v.status === 'approved' ? 'bg-success/10 text-success' :
                      'bg-destructive/10 text-destructive'
                    }`}>{v.status}</span>
                  </div>

                  {/* Extracted from ID */}
                  <div className="mb-4 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                    <p className="font-semibold text-muted-foreground mb-1.5">Extracted from student card</p>
                    {v.ocr_status === 'pending' && (
                      <p className="text-muted-foreground italic flex items-center gap-1.5">
                        <Loader2 className="h-3 w-3 animate-spin" /> Reading card…
                      </p>
                    )}
                    {v.ocr_status === 'failed' && (
                      <p className="text-destructive italic">Could not read card automatically — review manually.</p>
                    )}
                    {v.ocr_status !== 'done' && (
                      <button
                        type="button"
                        className="mt-2 text-primary underline text-xs"
                        onClick={async () => {
                          const { error } = await supabase.functions.invoke('ocr-student-id', { body: { verification_id: v.id } });
                          if (error) console.error('OCR retry failed:', error);
                          await loadVerifications();
                        }}
                      >
                        Read card now
                      </button>
                    )}
                    {v.ocr_status === 'done' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-muted-foreground">Name on card</p>
                          <p className="font-medium">{v.extracted_name || '—'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">STUD number</p>
                          <p className="font-mono font-medium">{v.extracted_student_number || '—'}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <ImagePreview label="Front" url={urls.front} />
                    <ImagePreview label="Back" url={urls.back} />
                  </div>

                  {v.status === 'pending' && (
                    <>
                      <textarea
                        placeholder="Optional notes (sent to user on rejection)"
                        value={reviewNotes[v.id] || ''}
                        onChange={e => setReviewNotes(prev => ({ ...prev, [v.id]: e.target.value }))}
                        className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm mb-3 outline-none focus:ring-2 focus:ring-ring"
                        rows={2}
                      />
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleReview(v.id, true)} disabled={isActioning} aria-label="Approve verification"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-success/10 px-3 py-2.5 text-sm font-semibold text-success hover:bg-success/20 transition-colors disabled:opacity-50">
                          {isActioning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-5 w-5" strokeWidth={3} />} Approve
                        </button>
                        <button onClick={() => handleReview(v.id, false)} disabled={isActioning} aria-label="Reject verification"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/20 transition-colors disabled:opacity-50">
                          {isActioning ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-5 w-5" strokeWidth={3} />} Reject
                        </button>
                      </div>
                    </>
                  )}
                  {v.status !== 'pending' && (v.reviewed_by || v.reviewed_at) && (
                    <p className="text-xs text-muted-foreground">
                      Reviewed by <span className="font-medium text-foreground">
                        {profileById(v.reviewed_by || '')?.full_name || profileById(v.reviewed_by || '')?.email || 'admin'}
                      </span>
                      {v.reviewed_at && <> · {new Date(v.reviewed_at).toLocaleString()}</>}
                    </p>
                  )}
                  {v.status === 'rejected' && v.reviewer_notes && (
                    <p className="text-xs text-muted-foreground italic mt-1">Notes: {v.reviewer_notes}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Users */}
        {activeTab === 'users' && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Every account signed up on the app, newest first.
            </p>
            {profiles.length === 0 && (
              <p className="text-sm text-muted-foreground">No accounts found.</p>
            )}
            {profiles.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/30">
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Name</th>
                      <th className="px-3 py-2 font-medium">Email</th>
                      <th className="px-3 py-2 font-medium">Role</th>
                      <th className="px-3 py-2 font-medium">University</th>
                      <th className="px-3 py-2 font-medium">Signed up</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...profiles]
                      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                      .map(p => (
                        <tr key={p.id} className="border-t border-border">
                          <td className="px-3 py-2.5 font-medium">{p.full_name || '—'}</td>
                          <td className="px-3 py-2.5 text-muted-foreground">{p.email}</td>
                          <td className="px-3 py-2.5">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                              p.role === 'admin' ? 'bg-destructive/10 text-destructive' :
                              p.role === 'seller' ? 'bg-success/10 text-success' :
                              'bg-muted text-muted-foreground'
                            }`}>{p.role}</span>
                          </td>
                          <td className="px-3 py-2.5 text-muted-foreground">{p.university || '—'}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                            {new Date(p.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Listings (orders) */}
        {activeTab === 'listings' && (
          <div className="space-y-3">
            {orders.length === 0 && <p className="text-sm text-muted-foreground">No orders found.</p>}
            {orders.map(order => (
              <div key={order.id} className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <ShoppingBag className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{order.product_title}</p>
                  <p className="text-xs text-muted-foreground">R{Number(order.amount).toLocaleString()} · {order.seller_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="rounded-lg bg-secondary p-2 text-muted-foreground hover:text-foreground transition-colors"><Eye className="h-4 w-4" /></button>
                  <button className="rounded-lg bg-destructive/10 p-2 text-destructive hover:bg-destructive/20 transition-colors"><Ban className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Transactions */}
        {activeTab === 'transactions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="pb-3 font-medium">Product</th>
                  <th className="pb-3 font-medium">Buyer</th>
                  <th className="pb-3 font-medium">Seller</th>
                  <th className="pb-3 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id} className="border-b border-border">
                    <td className="py-3 font-medium">{order.product_title}</td>
                    <td className="py-3 text-muted-foreground">{order.buyer_name}</td>
                    <td className="py-3 text-muted-foreground">{order.seller_name}</td>
                    <td className="py-3 font-medium">R{Number(order.amount).toLocaleString()}</td>
                    <td className="py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusColors[order.status] || 'bg-muted text-muted-foreground'}`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Webhook attempts */}
        {activeTab === 'webhooks' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Audit log of every Paystack webhook delivery and retry attempt.
              </p>
              <button
                onClick={loadWebhookAttempts}
                className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-secondary/80"
              >
                Refresh
              </button>
            </div>
            {webhookAttempts.length === 0 && (
              <p className="text-sm text-muted-foreground">No webhook attempts recorded yet.</p>
            )}
            {webhookAttempts.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/30">
                    <tr className="text-left text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Time</th>
                      <th className="px-3 py-2 font-medium">Event</th>
                      <th className="px-3 py-2 font-medium">Reference</th>
                      <th className="px-3 py-2 font-medium">Order</th>
                      <th className="px-3 py-2 font-medium">Attempt</th>
                      <th className="px-3 py-2 font-medium">Outcome</th>
                      <th className="px-3 py-2 font-medium">HTTP</th>
                      <th className="px-3 py-2 font-medium">Duration</th>
                      <th className="px-3 py-2 font-medium">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {webhookAttempts.map(w => {
                      const outcomeStyle =
                        w.outcome === 'success' ? 'bg-success/10 text-success' :
                        w.outcome === 'permanent_error' ? 'bg-destructive/10 text-destructive' :
                        w.outcome === 'transient_error' ? 'bg-accent/10 text-accent' :
                        'bg-muted text-muted-foreground';
                      return (
                        <tr key={w.id} className="border-t border-border">
                          <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                            {new Date(w.created_at).toLocaleString()}
                          </td>
                          <td className="px-3 py-2 font-mono">{w.event_type || '—'}</td>
                          <td className="px-3 py-2 font-mono truncate max-w-[140px]" title={w.reference || ''}>{w.reference || '—'}</td>
                          <td className="px-3 py-2 font-mono truncate max-w-[140px]" title={w.order_id || ''}>{w.order_id?.slice(0, 8) || '—'}</td>
                          <td className="px-3 py-2">
                            {w.attempt}{w.retried && <span className="ml-1 text-muted-foreground">(retry)</span>}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`rounded-full px-2 py-0.5 font-medium ${outcomeStyle}`}>
                              {w.outcome}
                            </span>
                          </td>
                          <td className="px-3 py-2">{w.http_status ?? '—'}</td>
                          <td className="px-3 py-2 text-muted-foreground">{w.duration_ms != null ? `${w.duration_ms}ms` : '—'}</td>
                          <td className="px-3 py-2 text-destructive truncate max-w-[200px]" title={w.error_message || ''}>
                            {w.error_message || ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const ImagePreview = ({ label, url }: { label: string; url?: string }) => (
  <div className="rounded-xl border border-border bg-background overflow-hidden">
    <p className="text-xs font-semibold px-3 py-1.5 border-b border-border">{label}</p>
    {url ? (
      <a href={url} target="_blank" rel="noreferrer" className="block aspect-[16/10] bg-muted">
        <img src={url} alt={label} className="h-full w-full object-cover" />
      </a>
    ) : (
      <div className="aspect-[16/10] flex items-center justify-center text-muted-foreground">
        <ImageIcon className="h-6 w-6" />
      </div>
    )}
  </div>
);

export default AdminDashboard;
