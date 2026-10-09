import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { CheckCircle, XCircle, ScanLine, Camera, Loader2, Banknote } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { parseOrderQr } from '@/lib/orderQr';

type VerifyState = 'idle' | 'scanning' | 'verifying' | 'success' | 'error';

interface OrderData {
  id: string;
  order_code: string;
  product_title: string;
  amount: number;
  currency: string;
  status: string;
  buyer_name: string;
  verified_at: string | null;
  payment_method?: string;
}

const ScanOrder = () => {
  const [state, setState] = useState<VerifyState>('idle');
  const [order, setOrder] = useState<OrderData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const { toast } = useToast();
  const { profile, user } = useAuth();

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // Auto-verify when the page is opened straight from a scanned QR link
  useEffect(() => {
    const o = searchParams.get('o');
    const c = searchParams.get('c');
    if (!user || (!o && !c)) return;
    setSearchParams({}, { replace: true });
    verifyOrder({ orderId: o ?? undefined, orderCode: c ?? undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (profile?.role !== 'seller' && profile?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const startScanner = async () => {
    setState('scanning');
    setOrder(null);
    setErrorMsg('');

    // Give React a tick to render the #qr-reader element before html5-qrcode
    // tries to attach to it. This is required on mobile.
    await new Promise((resolve) => setTimeout(resolve, 150));

    const el = document.getElementById('qr-reader');
    if (!el) {
      setState('error');
      setErrorMsg('Scanner element not ready. Please try again.');
      return;
    }

    try {
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          try {
            await scanner.stop();
          } catch { /* ignore */ }
          scannerRef.current = null;
          await handleScanned(decodedText);
        },
        () => {} // ignore scan errors
      );
    } catch (err: any) {
      console.error('Scanner start error:', err);
      const msg = String(err?.message ?? err ?? '').toLowerCase();
      setState('error');
      setErrorMsg(
        msg.includes('permission') || msg.includes('denied') || msg.includes('notallowed')
          ? 'Camera blocked. Open browser settings for this site → Camera → Allow, then reload.'
          : msg.includes('notfound') || msg.includes('no camera')
            ? 'No camera detected on this device.'
            : msg.includes('notreadable') || msg.includes('in use')
              ? 'Camera is in use by another app. Close it and try again.'
              : msg.includes('secure') || msg.includes('https')
                ? 'Camera needs HTTPS. Open the site via https://, not http://.'
                : `Could not start camera: ${err?.message ?? 'unknown error'}`
      );
      scannerRef.current = null;
    }
  };

  const handleScanned = async (decodedText: string) => {
    const parsed = parseOrderQr(decodedText);
    if (!parsed.orderId && !parsed.orderCode) {
      setState('error');
      setErrorMsg('That QR code is not a Nexora order code.');
      return;
    }
    await verifyOrder(parsed);
  };

  const verifyOrder = async ({ orderId, orderCode }: { orderId?: string; orderCode?: string }) => {
    setState('verifying');
    setErrorMsg('');
    setOrder(null);
    try {
      const { data, error } = await supabase.rpc('verify_order_by_code', {
        _order_id: orderId ?? undefined,
        _order_code: orderCode ?? undefined,
      });

      if (error) throw error;
      if (!data) throw new Error('Order not found');

      const confirmed = (Array.isArray(data) ? data[0] : data) as OrderData;
      setOrder(confirmed);
      setState('success');

      const isCod = confirmed.payment_method === 'cod';
      toast({
        title: isCod ? 'Cash received' : 'Order verified',
        description: isCod
          ? `#${confirmed.order_code.toUpperCase()} confirmed — cash handed over.`
          : `#${confirmed.order_code.toUpperCase()} confirmed.`,
      });
    } catch (err: any) {
      setState('error');
      console.error('Scan verify error:', err);
      const raw: string = err?.message ?? '';
      setErrorMsg(
        raw.includes('already been verified') ? 'This order has already been verified.'
        : raw.includes('cancelled') ? 'This order was cancelled and cannot be verified.'
        : raw.includes('not been paid') ? 'This order has not been paid yet.'
        : raw.includes('not the seller') ? 'This order belongs to a different seller.'
        : raw.includes('not found') ? 'No order matches this code.'
        : 'Could not verify this order. Please try again.'
      );
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseOrderQr(manualCode);
    if (!parsed.orderId && !parsed.orderCode) {
      setState('error');
      setErrorMsg('Please enter a valid order code.');
      return;
    }
    await verifyOrder(parsed);
  };

  const reset = () => {
    setState('idle');
    setOrder(null);
    setErrorMsg('');
    setManualCode('');
  };

  const isCod = order?.payment_method === 'cod';

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8 max-w-lg">
        <h1 className="font-heading text-2xl font-bold mb-2 text-center">Scan Order QR Code</h1>
        <p className="text-muted-foreground text-sm text-center mb-8">
          Scan the buyer's QR code to verify and confirm the order.
        </p>

        {state === 'idle' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-6">
            <div className="rounded-2xl border-2 border-dashed border-border p-12 flex flex-col items-center gap-4">
              <Camera className="h-16 w-16 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Ready to scan</p>
            </div>
            <Button onClick={startScanner} size="lg" className="gap-2 w-full">
              <ScanLine className="h-5 w-5" /> Start Scanning
            </Button>
            <form onSubmit={handleManualSubmit} className="w-full space-y-2">
              <label htmlFor="manual-order-code" className="text-xs uppercase tracking-wider text-muted-foreground">
                Or enter the order code manually
              </label>
              <div className="flex gap-2">
                <Input
                  id="manual-order-code"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="e.g. 4f9c21a7b3e8"
                  className="font-mono"
                />
                <Button type="submit" variant="outline" disabled={!manualCode.trim()}>
                  Verify
                </Button>
              </div>
            </form>
          </motion.div>
        )}

        {state === 'scanning' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4">
            <div id="qr-reader" className="w-full rounded-2xl overflow-hidden" />
            <p className="text-sm text-muted-foreground animate-pulse">Point camera at QR code...</p>
            <Button
              variant="outline"
              onClick={() => {
                scannerRef.current?.stop().catch(() => {});
                scannerRef.current = null;
                reset();
              }}
            >
              Cancel
            </Button>
          </motion.div>
        )}

        {state === 'verifying' && (
          <div className="flex flex-col items-center gap-4 py-12">
            <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            <p className="text-sm text-muted-foreground">Verifying order...</p>
          </div>
        )}

        {state === 'success' && order && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4">
            <div className="rounded-2xl border border-border bg-card p-6 w-full">
              <div className="flex items-center justify-center mb-4">
                {isCod ? (
                  <Banknote className="h-16 w-16 text-green-500" />
                ) : (
                  <CheckCircle className="h-16 w-16 text-green-500" />
                )}
              </div>
              <h2 className="font-heading font-bold text-xl text-center mb-2">
                {isCod ? 'Cash Payment Received' : 'Order Verified!'}
              </h2>
              {isCod && (
                <p className="text-sm text-center text-muted-foreground mb-4">
                  The buyer has paid in cash. Order marked complete.
                </p>
              )}
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Order Code</span>
                  <span className="font-mono font-semibold">#{order.order_code.toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Product</span>
                  <span className="font-semibold">{order.product_title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-bold text-primary">R{Number(order.amount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Buyer</span>
                  <span>{order.buyer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-500">
                    {isCod ? 'Cash Received' : 'Confirmed'}
                  </span>
                </div>
              </div>
            </div>
            <Button onClick={reset} className="w-full gap-2">
              <ScanLine className="h-4 w-4" /> Scan Another
            </Button>
          </motion.div>
        )}

        {state === 'error' && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4">
            <div className="rounded-2xl border border-destructive/30 bg-card p-6 w-full text-center">
              <XCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
              <h2 className="font-heading font-bold text-xl mb-2">Verification Failed</h2>
              <p className="text-sm text-muted-foreground">{errorMsg}</p>
              {order && (
                <div className="mt-4 text-left space-y-2 text-sm border-t border-border pt-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Order Code</span>
                    <span className="font-mono">#{order.order_code.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Product</span>
                    <span>{order.product_title}</span>
                  </div>
                </div>
              )}
            </div>
            <Button onClick={reset} variant="outline" className="w-full">
              Try Again
            </Button>
          </motion.div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default ScanOrder;