import { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Lightbulb, Megaphone, Trophy, Sparkles } from 'lucide-react';

type MessageType = 'tip' | 'promo' | 'announcement' | 'achievement';

interface WelcomeMessage {
  type: MessageType;
  title: string;
  message: string;
}

type UserRole = 'buyer' | 'seller' | 'all';

interface WelcomeMessage {
  type: MessageType;
  title: string;
  message: string;
  role: UserRole;
}

const WELCOME_MESSAGES: WelcomeMessage[] = [
  // ─── Tips & Onboarding (All) ───
  { role: 'all', type: 'tip', title: 'Quick Tip', message: 'Complete your profile to build trust with buyers & sellers on campus.' },
  { role: 'all', type: 'tip', title: 'Did You Know?', message: 'You can add items to your wishlist and get notified when prices drop!' },
  { role: 'all', type: 'tip', title: 'Pro Tip', message: 'Use the QR scan feature for quick & secure meetup verifications.' },
  { role: 'all', type: 'tip', title: 'Getting Started', message: 'Browse the marketplace to discover deals from students at your campus.' },
  { role: 'all', type: 'tip', title: 'Stay Safe', message: 'Never share your password or payment details outside the platform.' },
  { role: 'all', type: 'tip', title: 'Notifications', message: 'Turn on push notifications in Settings so you never miss an update.' },

  // ─── Buyer-specific Tips ───
  { role: 'buyer', type: 'tip', title: 'Buyer Tip', message: 'Always check seller ratings and reviews before placing an order.' },
  { role: 'buyer', type: 'tip', title: 'Smart Shopping', message: 'Use filters in the marketplace to find exactly what you need faster.' },
  { role: 'buyer', type: 'tip', title: 'Price Alerts', message: 'Set up price alerts in Settings to get notified when items drop in price.' },
  { role: 'buyer', type: 'tip', title: 'Wishlist', message: 'Save items to your wishlist and come back when you\'re ready to buy.' },

  // ─── Seller-specific Tips ───
  { role: 'seller', type: 'tip', title: 'Seller Tip', message: 'Add clear photos and detailed descriptions to sell items faster.' },
  { role: 'seller', type: 'tip', title: 'Boost Sales', message: 'Respond to buyer messages quickly — fast replies lead to more sales.' },
  { role: 'seller', type: 'tip', title: 'Pricing', message: 'Check similar listings to price your items competitively.' },
  { role: 'seller', type: 'tip', title: 'Trusted Badge', message: 'Complete 10+ verified sales to earn your Trusted Seller badge.' },
  { role: 'seller', type: 'tip', title: 'Inventory', message: 'Keep your listings updated — remove sold items promptly to stay credible.' },

  // ─── Promotions (All) ───
  { role: 'all', type: 'promo', title: 'Hot Deals', message: 'Check out trending items in the marketplace — new listings added daily!' },
  { role: 'all', type: 'promo', title: 'Featured', message: 'Explore verified sellers for the safest buying experience on campus.' },
  { role: 'all', type: 'promo', title: 'For You', message: 'Set your preferred categories in Settings to get personalised recommendations.' },

  // ─── Buyer Promotions ───
  { role: 'buyer', type: 'promo', title: 'Deals for You', message: 'New items matching your wishlist have just been listed — go check them out!' },
  { role: 'buyer', type: 'promo', title: 'Save More', message: 'Follow your favourite sellers to get notified when they list new items.' },

  // ─── Seller Promotions ───
  { role: 'seller', type: 'promo', title: 'Grow Your Store', message: 'List 5+ items this week to get featured on the marketplace homepage.' },
  { role: 'seller', type: 'promo', title: 'Quick Sell', message: 'Items priced 10-20% below market average sell 3x faster on Nexora.' },

  // ─── Announcements (All) ───
  { role: 'all', type: 'announcement', title: 'What\'s New', message: 'Escrow protection is now live — your funds are held safely until delivery is confirmed.' },
  { role: 'all', type: 'announcement', title: 'Update', message: 'Real-time order tracking and notifications are now available for all orders.' },
  { role: 'all', type: 'announcement', title: 'Safety First', message: 'Always meet in public campus areas and verify orders using QR codes.' },
  { role: 'all', type: 'announcement', title: 'Community', message: 'Nexora now has 1,000+ active campus traders — join the movement!' },

  // ─── Achievements (All) ───
  { role: 'all', type: 'achievement', title: 'Welcome Back!', message: 'Great to see you again! Keep trading to earn your Trusted Seller badge.' },
  { role: 'all', type: 'achievement', title: 'Keep Going!', message: 'Active traders get featured on the marketplace. Keep listing & buying!' },
  { role: 'all', type: 'achievement', title: 'Campus Trader', message: 'You\'re part of the Nexora community — the safest way to trade on campus.' },

  // ─── Buyer Achievements ───
  { role: 'buyer', type: 'achievement', title: 'Smart Buyer', message: 'You\'ve got great taste! Keep exploring the marketplace for hidden gems.' },
  { role: 'buyer', type: 'achievement', title: 'Loyal Buyer', message: 'Buyers who leave reviews help the whole community — share your experience!' },

  // ─── Seller Achievements ───
  { role: 'seller', type: 'achievement', title: 'Top Seller', message: 'Your sales are growing! Keep it up and climb the leaderboard.' },
  { role: 'seller', type: 'achievement', title: 'Earning Pro', message: 'Every verified sale gets you closer to Trusted Seller status. Keep going!' },
];

const TYPE_ICONS: Record<MessageType, typeof Lightbulb> = {
  tip: Lightbulb,
  promo: Sparkles,
  announcement: Megaphone,
  achievement: Trophy,
};

const getRandomMessage = (role?: string): WelcomeMessage => {
  const userRole: UserRole = role === 'seller' ? 'seller' : 'buyer';
  const filtered = WELCOME_MESSAGES.filter(m => m.role === 'all' || m.role === userRole);
  const idx = Math.floor(Math.random() * filtered.length);
  return filtered[idx];
};

const WelcomeToast = () => {
  const { user, loading, profile } = useAuth();
  const { toast } = useToast();
  const hasShown = useRef(false);
  const prevUser = useRef<string | null>(null);

  useEffect(() => {
    if (loading) return;

    // Detect fresh login: user transitions from null → logged in
    if (user && prevUser.current === null && !hasShown.current) {
      hasShown.current = true;

      // Small delay so the page renders first
      const timer = setTimeout(() => {
        const msg = getRandomMessage(profile?.role);
        toast({
          title: msg.title,
          description: msg.message,
          duration: 6000,
        });
      }, 1200);

      return () => clearTimeout(timer);
    }

    // Track previous user id
    prevUser.current = user?.id ?? null;

    // Reset flag when user logs out so next login triggers again
    if (!user) {
      hasShown.current = false;
    }
  }, [user, loading, toast]);

  return null;
};

export default WelcomeToast;
