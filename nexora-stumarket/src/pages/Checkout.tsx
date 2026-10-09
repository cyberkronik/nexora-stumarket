import { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, CreditCard, Package, User, MapPin, AlertTriangle, Banknote, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import OrderConfirmationModal from '@/components/orders/OrderConfirmationModal';
import { supabase } from '@/integrations/supabase/client';
import { rowToProduct } from '@/lib/productAdapter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import type { Product } from '@/types';

type PaymentMethod = 'paystack' | 'cod';

const Checkout = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const productId = searchParams.get('productId');
  const [product, setProduct] = useState<Product | null>(null);
  const [productLoading, setProductLoading] = useState(true);

  const [isOrdering, setIsOrdering] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [orderCode, setOrderCode] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paystack');

  // Fetch the product from Supabase
  useEffect(() => {
    if (!productId) {
      setProductLoading(false);
      return;
    }
    let cancelled = false;

    const fetchProduct = async () => {
      setProductLoading(true);

      const { data: productRow, error: productErr } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .maybeSingle();

      if (cancelled) return;

      if (productErr || !productRow) {
        console.error('Failed to load product for checkout:', productErr);
        setProduct(null);
        setProductLoading(false);
        return;
      }

      let sellerProfile = null;
      if (productRow.seller_id) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('id, full_name, email, university, role')
          .eq('id', productRow.seller_id)
          .maybeSingle();
        sellerProfile = prof;
      }

      if (cancelled) return;
      setProduct(rowToProduct(productRow, sellerProfile));
      setProductLoading(false);
    };

    fetchProduct();
    return () => { cancelled = true; };
  }, [productId]);

  // When user returns from Paystack with ?paid=1, show the confirmation modal.
  useEffect(() => {
    if (searchParams.get('paid') === '1') {
      const stored = sessionStorage.getItem('pendingOrder');
      if (stored) {
        try {
          const { orderId: oid, orderCode: oc } = JSON.parse(stored);
          setOrderId(oid);
          setOrderCode(oc);
          setShowOrderModal(true);
          sessionStorage.removeItem('pendingOrder');
        } catch { /* ignore */ }
      }
    }
  }, [searchParams]);

  const buyerName = useMemo(() => {
    return profile?.full_name || user?.user_metadata?.full_name || user?.email || 'Anonymous';
  }, [profile, user]);

  if (productLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <p className="text-muted-foreground">Product not found.</p>
          <Link to="/marketplace" className="mt-4 inline-block text-primary hover:underline">Back to marketplace</Link>
        </div>
        <Footer />
      </div>
    );
  }

  if (!user) {
    navigate('/login');
    return null;
  }

  const handleConfirmOrder = async () => {
    if (!agreed) {
      toast({ title: 'Please confirm', description: 'You must agree to proceed with this purchase.', variant: 'destructive' });
      return;
    }

    setIsOrdering(true);
    try {
      if (paymentMethod === 'cod') {
        // -------- COD path --------
        const { data, error } = await supabase.rpc('create_cod_order', { _product_id: product.id });
        if (error) throw error;
        if (!data) throw new Error('Order creation failed');

        setOrderId(data.id);
        setOrderCode(data.order_code);
        setShowOrderModal(true);
        setIsOrdering(false);
        return;
      }

      // -------- Paystack path --------
      const callbackUrl = `${window.location.origin}/checkout?productId=${product.id}&paid=1`;
      const { data, error } = await supabase.functions.invoke('paystack-init', {
        body: { productId: product.id, callbackUrl },
      });
      if (error) throw error;
      if (!data?.authorization_url) throw new Error('No authorization URL returned');

      sessionStorage.setItem(
        'pendingOrder',
        JSON.stringify({ orderId: data.order_id, orderCode: data.order_code }),
      );

      window.location.href = data.authorization_url;
    } catch (err: any) {
      console.error('Checkout error:', err);
      let reason = '';
      try {
        const body = await err?.context?.json?.();
        if (body?.error) reason = String(body.error);
      } catch { /* ignore */ }
      const friendly = /no longer available/i.test(reason)
        ? 'This item has already been sold.'
        : /not found/i.test(reason)
          ? 'This item is no longer listed.'
          : /unauthorized|authentication/i.test(reason)
            ? 'Please sign in again to continue.'
            : /your own/i.test(reason)
              ? 'You cannot buy your own listing.'
              : 'Could not start the checkout. Please try again.';
      toast({
        title: 'Checkout failed',
        description: friendly,
        variant: 'destructive',
      });
      setIsOrdering(false);
    }
  };

  const serviceFee = paymentMethod === 'paystack' ? Math.round(product.price * 0.05) : 0;
  const total = product.price + serviceFee;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <button onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-heading text-2xl font-bold mb-6 md:text-3xl"
        >
          Checkout
        </motion.h1>

        <div className="grid gap-6 md:grid-cols-5">
          {/* Order Summary */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="md:col-span-3 space-y-4"
          >
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-heading font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-2">
                <Package className="h-4 w-4" /> Order Summary
              </h2>
              <div className="flex gap-4">
                <img
                  src={product.images[0]}
                  alt={product.title}
                  className="h-24 w-24 rounded-xl object-cover border border-border"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-semibold text-sm truncate">{product.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{product.condition} · {product.category}</p>
                  <p className="text-xs text-muted-foreground mt-1">Seller: {product.seller.name}</p>
                  <p className="font-heading font-bold text-primary mt-2">R{product.price.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-heading font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                <User className="h-4 w-4" /> Buyer Details
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium">{buyerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{user.email}</span>
                </div>
              </div>
            </div>

            {/* Payment method */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-heading font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                <CreditCard className="h-4 w-4" /> Payment Method
              </h2>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('paystack')}
                  className={`w-full flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                    paymentMethod === 'paystack'
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:border-primary/40'
                  }`}
                >
                  <CreditCard className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-heading font-semibold text-sm">Pay with Card</p>
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                        Escrow protected
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Secure escrow — funds held until you confirm delivery. 5% service fee applies.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`w-full flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                    paymentMethod === 'cod'
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:border-primary/40'
                  }`}
                >
                  <Banknote className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-heading font-semibold text-sm">Cash on Delivery</p>
                      <span className="inline-flex items-center rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-medium text-green-600">
                        Fee-free
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Pay the seller in cash when you meet to collect the item. No service fee during launch.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Meetup notice */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-heading font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4" /> Meetup & Delivery
              </h2>
              <p className="text-sm text-muted-foreground">
                After placing the order, coordinate with the seller via chat to arrange a safe campus meetup for the exchange.
              </p>
            </div>
          </motion.div>

          {/* Payment summary */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="md:col-span-2"
          >
            <div className="rounded-2xl border border-border bg-card p-5 sticky top-24 space-y-4">
              <h2 className="font-heading font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-2">
                Payment Summary
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Item price</span>
                  <span>R{product.price.toLocaleString()}</span>
                </div>
                {paymentMethod === 'paystack' && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Service fee (5%)</span>
                    <span>R{serviceFee.toLocaleString()}</span>
                  </div>
                )}
                {paymentMethod === 'cod' && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Service fee</span>
                    <span className="text-green-600 font-medium">Free (launch offer)</span>
                  </div>
                )}
                <hr className="border-border" />
                <div className="flex justify-between font-heading font-bold text-lg">
                  <span>Total</span>
                  <span className="text-primary">R{total.toLocaleString()}</span>
                </div>
              </div>

              {paymentMethod === 'paystack' ? (
                <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-[11px] font-medium text-primary">
                    Escrow Protected — funds held securely until you confirm delivery
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2">
                  <Banknote className="h-4 w-4 text-amber-600 shrink-0" />
                  <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    Pay R{total.toLocaleString()} cash to the seller at handover, then scan the QR code to confirm.
                  </span>
                </div>
              )}

              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={e => setAgreed(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-border accent-primary"
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  I confirm that I want to purchase this item and agree to the{' '}
                  <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>
                  {' '}and{' '}
                  <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
                </span>
              </label>

              {!agreed && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  Please check the box above to continue
                </div>
              )}

              <Button
                onClick={handleConfirmOrder}
                disabled={isOrdering || !agreed}
                className="w-full gradient-accent rounded-xl py-3 font-heading font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50 gap-2"
                size="lg"
              >
                {paymentMethod === 'paystack' ? (
                  <>
                    <CreditCard className="h-4 w-4" />
                    {isOrdering ? 'Processing...' : 'Confirm & Pay'}
                  </>
                ) : (
                  <>
                    <Banknote className="h-4 w-4" />
                    {isOrdering ? 'Placing order...' : 'Place Order (Pay on Delivery)'}
                  </>
                )}
              </Button>

              <p className="text-[10px] text-center text-muted-foreground">
                You can cancel before the seller confirms the order.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />

      {product && (
        <OrderConfirmationModal
          open={showOrderModal}
          onOpenChange={(open) => {
            setShowOrderModal(open);
            if (!open) navigate('/orders');
          }}
          product={product}
          orderId={orderId}
          orderCode={orderCode}
        />
      )}
    </div>
  );
};

export default Checkout;