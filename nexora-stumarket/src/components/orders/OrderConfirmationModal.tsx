import { buildOrderQrValue } from '@/lib/orderQr';
import { QRCodeSVG } from 'qrcode.react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, Download, ShieldCheck, Clock, ArrowRight } from 'lucide-react';
import type { Product } from '@/types';

interface OrderConfirmationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product;
  orderId: string;
  orderCode: string;
}

const escrowSteps = [
  { label: 'Payment Held', description: 'Funds secured in escrow', active: true },
  { label: 'Seller Confirms', description: 'Seller verifies via QR scan', active: false },
  { label: 'Funds Released', description: 'Payment sent to seller', active: false },
];

const OrderConfirmationModal = ({ open, onOpenChange, product, orderId, orderCode }: OrderConfirmationModalProps) => {
  const qrPayload = buildOrderQrValue(orderId, orderCode);

  const handleDownload = () => {
    const svg = document.querySelector('#order-qr-code svg') as SVGElement;
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexora-order-${orderCode}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <CheckCircle className="h-5 w-5 text-primary" />
            Order Confirmed!
          </DialogTitle>
          <DialogDescription>
            Show this QR code to the seller to verify your purchase.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-4">
          <div id="order-qr-code" className="rounded-2xl border border-border bg-white p-4">
            <QRCodeSVG
              value={qrPayload}
              size={200}
              level="H"
              includeMargin={false}
            />
          </div>

          <div className="text-center space-y-1">
            <p className="text-xs text-muted-foreground font-mono">Order #{orderCode.toUpperCase()}</p>
            <p className="font-heading font-semibold text-sm">{product.title}</p>
            <p className="text-primary font-bold">R{product.price.toLocaleString()}</p>
          </div>

          {/* Escrow Status Tracker */}
          <div className="w-full rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="text-xs font-bold text-primary uppercase tracking-wider">Escrow Payment Status</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              {escrowSteps.map((step, i) => (
                <div key={step.label} className="flex items-center gap-1 flex-1">
                  <div className="flex flex-col items-center text-center flex-1">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      step.active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {step.active ? <Clock className="h-4 w-4" /> : i + 1}
                    </div>
                    <p className={`text-[10px] font-semibold mt-1 ${step.active ? 'text-primary' : 'text-muted-foreground'}`}>
                      {step.label}
                    </p>
                    <p className="text-[9px] text-muted-foreground">{step.description}</p>
                  </div>
                  {i < escrowSteps.length - 1 && (
                    <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0 mb-6" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={handleDownload} className="gap-2">
            <Download className="h-4 w-4" /> Save QR Code
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderConfirmationModal;
