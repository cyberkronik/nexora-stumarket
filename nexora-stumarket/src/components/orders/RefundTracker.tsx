import { useEffect, useState } from 'react';
import { ShieldCheck, ArrowRight, CheckCircle, Clock, Wallet } from 'lucide-react';
import { motion } from 'framer-motion';
import { Progress } from '@/components/ui/progress';

interface RefundTrackerProps {
  cancelledAt?: string;
}

const REFUND_STEPS = [
  { label: 'Cancelled', description: 'Order cancelled', icon: CheckCircle },
  { label: 'Processing', description: 'Refund initiated', icon: Clock },
  { label: 'Refunded', description: 'Funds returned', icon: Wallet },
];

const RefundTracker = ({ cancelledAt }: RefundTrackerProps) => {
  const [currentStep, setCurrentStep] = useState(0);

  // Simulate refund progression: step 0 immediately, step 1 after 2s, step 2 after 6s
  useEffect(() => {
    setCurrentStep(0);
    const t1 = setTimeout(() => setCurrentStep(1), 2000);
    const t2 = setTimeout(() => setCurrentStep(2), 6000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [cancelledAt]);

  const progressValue = currentStep === 0 ? 15 : currentStep === 1 ? 55 : 100;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className="w-full rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-3"
    >
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
        <span className="text-[11px] font-bold text-primary uppercase tracking-wider">Escrow Refund Status</span>
      </div>

      <Progress value={progressValue} className="h-1.5" />

      <div className="flex items-center justify-between gap-1">
        {REFUND_STEPS.map((step, i) => {
          const Icon = step.icon;
          const isActive = i <= currentStep;
          return (
            <div key={step.label} className="flex items-center gap-1 flex-1">
              <div className="flex flex-col items-center text-center flex-1">
                <div className={`h-7 w-7 rounded-full flex items-center justify-center transition-colors duration-500 ${
                  isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                }`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <p className={`text-[10px] font-semibold mt-1 transition-colors duration-500 ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                  {step.label}
                </p>
                <p className="text-[9px] text-muted-foreground">{step.description}</p>
              </div>
              {i < REFUND_STEPS.length - 1 && (
                <ArrowRight className={`h-3 w-3 shrink-0 mb-5 transition-colors duration-500 ${i < currentStep ? 'text-primary' : 'text-muted-foreground'}`} />
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-muted-foreground text-center">
        {currentStep < 2
          ? 'Your escrow funds are being returned to your account…'
          : 'Refund complete — funds have been returned to your account.'}
      </p>
    </motion.div>
  );
};

export default RefundTracker;
