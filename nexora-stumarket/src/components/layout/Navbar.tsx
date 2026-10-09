import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, MessageCircle, Sun, Moon, LogOut, ScanLine, LayoutDashboard, ShoppingBag, Settings, Bell, Heart, Shield, PlusCircle } from 'lucide-react';
import NotificationBell from '@/components/notifications/NotificationBell';
import { motion, AnimatePresence } from 'framer-motion';
import nexoraLogo from '@/assets/nexora-logo.png';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from 'next-themes';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const links = [
    { to: '/', label: 'Home' },
    { to: '/marketplace', label: 'Marketplace' },
    { to: '/messages', label: 'Inbox', icon: <MessageCircle className="w-4 h-4" /> },
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-card shadow-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <img src={nexoraLogo} alt="Nexora Market" className="h-8 w-8 rounded object-contain" />
          <span className="font-heading text-lg font-bold uppercase tracking-wide text-primary">
            Nexora
          </span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          {links.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                isActive(link.to)
                  ? 'text-primary'
                  : 'text-foreground/70 hover:text-primary'
              }`}
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
          {user && (
            <>
              <Link
                to="/orders"
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  isActive('/orders') ? 'text-primary' : 'text-foreground/70 hover:text-primary'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                Orders
              </Link>
              <Link
                to={profile?.role === 'seller' ? '/seller-dashboard' : '/buyer-dashboard'}
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  isActive('/seller-dashboard') || isActive('/buyer-dashboard')
                    ? 'text-primary'
                    : 'text-foreground/70 hover:text-primary'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              {profile?.role === 'seller' && (
                <Link
                  to="/sell"
                  className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    isActive('/sell') ? 'text-primary' : 'text-foreground/70 hover:text-primary'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  Sell
                </Link>
              )}
              <Link
                to="/scan"
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  isActive('/scan') ? 'text-primary' : 'text-foreground/70 hover:text-primary'
                }`}
              >
                <ScanLine className="w-4 h-4" />
                Scan
              </Link>
              {profile?.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    isActive('/admin') ? 'text-primary' : 'text-foreground/70 hover:text-primary'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  Admin
                </Link>
              )}
            </>
          )}
        </div>

        <div className="hidden items-center gap-1 md:flex">
          {user && (
            <Link to="/wishlist" aria-label="Wishlist" className={`rounded p-2 transition-colors ${isActive('/wishlist') ? 'text-primary' : 'text-foreground/70 hover:text-primary'}`}>
              <Heart className="h-4 w-4" />
            </Link>
          )}
          <NotificationBell />
          <button onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="rounded p-2 text-foreground/70 hover:text-primary transition-colors">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {user ? (
            <>
              <Link to="/settings" aria-label="Settings" className="rounded p-2 text-foreground/70 hover:text-primary transition-colors">
                <Settings className="h-4 w-4" />
              </Link>
              <button onClick={handleSignOut} aria-label="Sign out" className="rounded p-2 text-foreground/70 hover:text-primary transition-colors">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="ml-3 rounded px-4 py-2 text-xs font-bold uppercase tracking-wider text-foreground/80 hover:text-primary transition-colors">
                Log in
              </Link>
              <Link to="/register" className="rounded bg-primary px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
                Sign Up
              </Link>
            </>
          )}
        </div>


        <button onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? 'Close menu' : 'Open menu'} aria-expanded={isOpen} className="rounded-xl p-2 md:hidden text-foreground">
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-border md:hidden"
          >
            <div className="flex flex-col gap-1 p-4">
              {links.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
                    isActive(link.to) ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'
                  }`}
                >
                  {link.icon}
                  {link.label}
                </Link>
              ))}
              {user && (
                <>
                  <Link to="/orders" onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/orders') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                    <ShoppingBag className="w-4 h-4" /> Orders
                  </Link>
                  <Link to={profile?.role === 'seller' ? '/seller-dashboard' : '/buyer-dashboard'} onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/seller-dashboard') || isActive('/buyer-dashboard') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </Link>
                  {profile?.role === 'seller' && (
                    <Link to="/sell" onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/sell') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                      <PlusCircle className="w-4 h-4" /> Sell
                    </Link>
                  )}
                   <Link to="/scan" onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/scan') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                    <ScanLine className="w-4 h-4" /> Scan
                  </Link>
                  {profile?.role === 'admin' && (
                    <Link to="/admin" onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/admin') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                      <Shield className="w-4 h-4" /> Admin
                    </Link>
                  )}
                   <Link to="/wishlist" onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/wishlist') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                    <Heart className="w-4 h-4" /> Wishlist
                  </Link>
                  <Link to="/notifications" onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/notifications') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                    <Bell className="w-4 h-4" /> Notifications
                  </Link>
                  <Link to="/settings" onClick={() => setIsOpen(false)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${isActive('/settings') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
                    <Settings className="w-4 h-4" /> Settings
                  </Link>
                </>
              )}
              <hr className="my-2 border-border" />
              {user ? (
                <button onClick={() => { handleSignOut(); setIsOpen(false); }} className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground">
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <Link to="/login" onClick={() => setIsOpen(false)} className="flex-1 rounded-xl border border-border py-3 text-center text-sm font-semibold">
                    Log in
                  </Link>
                  <Link to="/register" onClick={() => setIsOpen(false)} className="flex-1 gradient-primary rounded-xl py-3 text-center text-sm font-bold text-primary-foreground">
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;