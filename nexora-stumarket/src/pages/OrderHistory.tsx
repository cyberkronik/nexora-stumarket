import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { buildOrderQrValue } from '@/lib/orderQr';
import { QRCodeSVG } from 'qrcode.react';
import { ShoppingBag, CheckCircle, Clock, XCircle, Ban } from 'lucide-react';
import RefundTracker from '@/components/orders/RefundTracker';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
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

interface Order {
  id: string;
  order_code: string;
  product_id: string;
  product_title: string;
  seller_name: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
}

const OrderHistory = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancellingOrder, setCancellingOrder] = useState<Order | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !user) navigate('/login');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false });
      setOrders((data as Order[]) || []);
      setFetching(false);
    };
    fetchOrders();

    const channel = supabase
      .channel('buyer-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `buyer_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setOrders((prev) => [payload.new as Order, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setOrders((prev) => prev.map((o) => o.id === (payload.new as Order).id ? (payload.new as Order) : o));
          } else if (payload.eventType === 'DELETE') {
            setOrders((prev) => prev.filter((o) => o.id !== (payload.old as Order).id));
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const qrPayload = (order: Order) => buildOrderQrValue(order.id, order.order_code);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-heading text-2xl font-bold mb-6 flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-primary" /> My Orders
          </h1>

          {fetching ? (
            <p className="text-sm text-muted-foreground py-12 text-center">Loading orders…</p>
          ) : orders.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">You haven't placed any orders yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {orders.map((order) => (
                <Card key={order.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedOrder(order)}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-heading font-semibold text-sm">{order.product_title}</p>
                        <p className="text-xs text-muted-foreground">by {order.seller_name}</p>
                      </div>
                      <Badge
                        variant={order.status === 'confirmed' ? 'default' : order.status === 'cancelled' ? 'destructive' : 'outline'}
                        className="gap-1 shrink-0"
                      >
                        {order.status === 'confirmed' ? <CheckCircle className="h-3 w-3" /> : order.status === 'cancelled' ? <Ban className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        {order.status === 'confirmed' ? 'Verified' : order.status === 'cancelled' ? 'Cancelled' : 'Pending'}
                      </Badge>
                    </div>
                    <div className="flex items-end justify-between">
                      <p className="font-bold text-primary">R{Number(order.amount).toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(order.created_at), 'dd MMM yyyy')}</p>
                    </div>
                    <p className="text-[10px] font-mono text-muted-foreground">#{order.order_code.toUpperCase()}</p>
                    {order.status === 'cancelled' && (
                      <RefundTracker cancelledAt={order.created_at} />
                    )}
                    {order.status === 'pending' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full mt-1 text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5 text-xs"
                        onClick={(e) => { e.stopPropagation(); setCancellingOrder(order); }}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel Order
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        {selectedOrder && (
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle className="font-heading text-center">Order QR Code</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="rounded-2xl border border-border bg-white p-4">
                <QRCodeSVG value={qrPayload(selectedOrder)} size={180} level="H" />
              </div>
              <div className="text-center space-y-1">
                <p className="font-mono text-xs text-muted-foreground">#{selectedOrder.order_code.toUpperCase()}</p>
                <p className="font-heading font-semibold text-sm">{selectedOrder.product_title}</p>
                <p className="text-primary font-bold">R{Number(selectedOrder.amount).toLocaleString()}</p>
              </div>
              <Badge variant={selectedOrder.status === 'confirmed' ? 'default' : selectedOrder.status === 'cancelled' ? 'destructive' : 'outline'} className="gap-1">
                {selectedOrder.status === 'confirmed' ? <CheckCircle className="h-3.5 w-3.5" /> : selectedOrder.status === 'cancelled' ? <Ban className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                {selectedOrder.status === 'confirmed' ? 'Verified' : selectedOrder.status === 'cancelled' ? 'Cancelled' : 'Pending verification'}
              </Badge>
              {selectedOrder.status === 'cancelled' && (
                <RefundTracker cancelledAt={selectedOrder.created_at} />
              )}
              <div className="flex gap-2">
                {selectedOrder.status === 'pending' && (
                  <Button variant="destructive" size="sm" className="gap-1" onClick={() => { setSelectedOrder(null); setCancellingOrder(selectedOrder); }}>
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setSelectedOrder(null)}>Close</Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>


      {/* Cancel confirmation dialog */}
      <AlertDialog open={!!cancellingOrder} onOpenChange={(open) => !open && setCancellingOrder(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel your order for <span className="font-semibold text-foreground">{cancellingOrder?.product_title}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Order</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!cancellingOrder) return;
                const { error } = await supabase.rpc('buyer_cancel_order', {
                  _order_id: cancellingOrder.id,
                });
                if (error) {
                  console.error('Cancel error:', error);
                  toast({ title: 'Failed to cancel', description: 'Something went wrong. Please try again.', variant: 'destructive' });
                } else {
                  setOrders(prev => prev.map(o => o.id === cancellingOrder.id ? { ...o, status: 'cancelled' } : o));
                  toast({ title: 'Order cancelled', description: 'Your order has been cancelled successfully.' });
                }
                setCancellingOrder(null);
              }}
            >
              Cancel Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Footer />
    </div>
  );
};

export default OrderHistory;
