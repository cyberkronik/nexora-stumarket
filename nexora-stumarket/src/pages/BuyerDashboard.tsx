import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, CheckCircle, Clock, AlertTriangle, TrendingUp, CreditCard } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface Order {
  id: string;
  order_code: string;
  product_title: string;
  seller_name: string;
  amount: number;
  currency: string;
  status: string;
  verified_at: string | null;
  created_at: string;
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode }> = {
  pending: { label: 'Pending', variant: 'outline', icon: <Clock className="h-3.5 w-3.5" /> },
  confirmed: { label: 'Confirmed', variant: 'default', icon: <CheckCircle className="h-3.5 w-3.5" /> },
  disputed: { label: 'Disputed', variant: 'destructive', icon: <AlertTriangle className="h-3.5 w-3.5" /> },
};

const BuyerDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);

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
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const stats = {
    totalOrders: orders.length,
    confirmed: orders.filter(o => o.status === 'confirmed').length,
    pending: orders.filter(o => o.status === 'pending').length,
    totalSpent: orders.filter(o => o.status !== 'disputed').reduce((sum, o) => sum + Number(o.amount), 0),
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-8">
            <div className="rounded-xl bg-primary/10 p-2.5">
              <ShoppingBag className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold">My Dashboard</h1>
              <p className="text-sm text-muted-foreground">Track your purchases and spending</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            {[
              { label: 'Total Orders', value: stats.totalOrders, icon: <ShoppingBag className="h-5 w-5 text-primary" />, bg: 'bg-primary/10' },
              { label: 'Confirmed', value: stats.confirmed, icon: <CheckCircle className="h-5 w-5 text-success" />, bg: 'bg-success/10' },
              { label: 'Pending', value: stats.pending, icon: <Clock className="h-5 w-5 text-warm" />, bg: 'bg-warm/10' },
              { label: 'Total Spent', value: `R${stats.totalSpent.toLocaleString()}`, icon: <CreditCard className="h-5 w-5 text-primary" />, bg: 'bg-primary/10' },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <Card className="border-border">
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className={`rounded-xl p-3 ${s.bg}`}>{s.icon}</div>
                    <div>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                      <p className="font-heading text-xl font-bold">{s.value}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Recent Orders */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Recent Purchases
              </CardTitle>
            </CardHeader>
            <CardContent>
              {fetching ? (
                <div className="space-y-3 py-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingBag className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                  <p className="text-sm font-medium text-muted-foreground">No purchases yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Your orders will appear here once you buy something</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Seller</TableHead>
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
                            <TableCell className="text-sm text-muted-foreground">{order.seller_name}</TableCell>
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
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
      <Footer />
    </div>
  );
};

export default BuyerDashboard;
