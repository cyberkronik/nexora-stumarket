import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import nexoraLogo from '@/assets/nexora-logo.png';

const Footer = () => (
  <footer className="border-t border-border bg-secondary">
    <div className="container mx-auto px-4 py-16">
      <div className="grid gap-12 md:grid-cols-4">
        <div className="md:pr-8">
          <Link to="/" className="flex items-center gap-2.5 mb-4">
            <img src={nexoraLogo} alt="Nexora Market" className="h-8 w-8 rounded object-contain" />
            <span className="font-heading text-base font-bold uppercase tracking-wide text-primary">Nexora Market</span>
          </Link>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The trusted campus marketplace for South African students. Buy, sell, and connect safely.
          </p>
          <p className="mt-4 text-xs text-muted-foreground/70 leading-relaxed">
            Nexora Market is a trading name of Fallnex Industries (Pty) Ltd.<br />
            Reg. No. 2026/549007/07.
          </p>
        </div>
        <div>
          <h4 className="font-heading font-bold mb-5 text-xs uppercase tracking-[0.2em] text-foreground">Marketplace</h4>
          <ul className="flex flex-col gap-3 text-sm">
            <li><Link to="/marketplace?cat=phones" className="text-muted-foreground hover:text-primary transition-colors">Phones</Link></li>
            <li><Link to="/marketplace?cat=hair" className="text-muted-foreground hover:text-primary transition-colors">Hair</Link></li>
            <li><Link to="/marketplace?cat=clothes" className="text-muted-foreground hover:text-primary transition-colors">Clothes</Link></li>
            <li><Link to="/marketplace?cat=gadgets" className="text-muted-foreground hover:text-primary transition-colors">Gadgets</Link></li>
            <li><Link to="/marketplace?cat=home" className="text-muted-foreground hover:text-primary transition-colors">Home</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-heading font-bold mb-5 text-xs uppercase tracking-[0.2em] text-foreground">Company</h4>
          <ul className="flex flex-col gap-3 text-sm">
            <li><span className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">About Us</span></li>
            <li><span className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">Safety Centre</span></li>
            <li><span className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">Help &amp; Support</span></li>
          </ul>
        </div>
        <div>
          <h4 className="font-heading font-bold mb-5 text-xs uppercase tracking-[0.2em] text-foreground">Legal</h4>
          <ul className="flex flex-col gap-3 text-sm">
            <li><Link to="/terms" className="text-muted-foreground hover:text-primary transition-colors">Terms of Service</Link></li>
            <li><Link to="/privacy" className="text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="mt-14 border-t border-border pt-6 flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground md:flex-row">
        <p>© 2026 Fallnex Industries (Pty) Ltd, trading as Nexora Market. All rights reserved.</p>
        <p className="flex items-center gap-1.5">
          Made with <Heart className="h-3 w-3 text-primary fill-primary" /> for UFS students
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;