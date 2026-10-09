import { ShieldCheck, Award } from 'lucide-react';

const SellerBadge = ({ isVerified, isTrusted }: { isVerified: boolean; isTrusted: boolean }) => (
  <div className="flex items-center gap-1.5">
    {isVerified && (
      <span className="inline-flex items-center gap-1 rounded-full bg-verified/10 px-2.5 py-1 text-xs font-medium text-verified">
        <ShieldCheck className="h-3.5 w-3.5" /> Verified
      </span>
    )}
    {isTrusted && (
      <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
        <Award className="h-3.5 w-3.5" /> Trusted
      </span>
    )}
  </div>
);

export default SellerBadge;
