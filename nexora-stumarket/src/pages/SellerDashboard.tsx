import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, CheckCircle, Clock, AlertTriangle, PlusCircle } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MyListings from '@/components/seller/MyListings';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

interface Order {
  id: string;
  order_code: string;
  product_title: string;
  buyer_name: string;
  amount: number;
  currency: string;
  status: string;
  verified_at: string | null;
  created_at: string;
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode }> = {
  pending: { label: 'Pending', variant: 'outline', icon: <Clock className="h-3.5 w-3.5" /> },
  confirmed: { label: 'Verified', variant: 'default', icon: <CheckCircle className="h-3.5 w-3.5" /> },
  disputed: { label: 'Disputed', variant: 'destructive', icon: <AlertTriangle className="h-3.5 w-3.5" /> },
};

type Tab = 'orders' | 'listings';

const SellerDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);
  const [tab, setTab] = useState<Tab>('orders');

  useEffect(() => {
    if (!loading && !user) navigate('/login');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false });
      setOrders((data as Order[]) || []);
      setFetching(false);
    };
    fetchOrders();

    const channel = supabase
      .channel('seller-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `seller_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setOrders((prev) => [payload.new as Order, ...prev]);
            const audio = new Audio('/sounds/new-order.mp3');
            audio.play().catch(() => {});
            toast({
              title: 'New Order!',
              description: `${(payload.new as Order).buyer_name} ordered ${(payload.new as Order).product_title}`,
            });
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

  const stats = {
    total: orders.length,
    verified: orders.filter(o => o.status === 'confirmed').length,
    pending: orders.filter(o => o.status === 'pending').length,
    revenue: orders.filter(o => o.status === 'confirmed').reduce((sum, o) => sum + Number(o.amount), 0),
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h1 className="font-heading text-2xl font-bold">Seller Dashboard</h1>
            <Button onClick={() => navigate('/sell')} className="gap-2">
              <PlusCircle className="w-4 h-4" />
              List an Item
            </Button>
          </div>

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            {[
              { label: 'Total Orders', value: stats.total, icon: <Package className="h-5 w-5 text-primary" /> },
              { label: 'Verified', value: stats.verified, icon: <CheckCircle className="h-5 w-5 text-green-500" /> },
              { label: 'Pending', value: stats.pending, icon: <Clock className="h-5 w-5 text-muted-foreground" /> },
              { label: 'Revenue', value: `R${stats.revenue.toLocaleString()}`, icon: <span className="text-primary font-bold text-lg">R</span> },
            ].map((s) => (
              <Card key={s.label}>
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="rounded-xl bg-secondary/50 p-3">{s.icon}</div>
                  <div>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="font-heading text-xl font-bold">{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 border-b border-border">
            <button
              onClick={() => setTab('orders')}
              className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                tab === 'orders'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Incoming Orders
            </button>
            <button
              onClick={() => setTab('listings')}
              className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                tab === 'listings'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              My Listings
            </button>
          </div>

          {tab === 'orders' ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-lg">Incoming Orders</CardTitle>
              </CardHeader>
              <CardContent>
                {fetching ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">Loading orders…</p>
                ) : orders.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">No orders yet.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Buyer</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order) => {
                        const cfg = statusConfig[order.status] || statusConfig.pending;
                        return (
                          <TableRow key={order.id}>
                            <TableCell className="font-mono text-xs">#{order.order_code.toUpperCase()}</TableCell>
                            <TableCell className="font-medium text-sm">{order.product_title}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{order.buyer_name}</TableCell>
                            <TableCell className="font-semibold">R{Number(order.amount).toLocaleString()}</TableCell>
                            <TableCell>
                              <Badge variant={cfg.variant} className="gap-1">
                                {cfg.icon} {cfg.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {format(new Date(order.created_at), 'dd MMM yyyy')}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          ) : (
            <MyListings />
          )}
        </motion.div>
      </div>
      <Footer />
    </div>
  );
};

export default SellerDashboard;