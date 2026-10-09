import { useEffect, useRef } from 'react';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface BehaviorConfig {
  /** Current page identifier e.g. 'marketplace', 'product-detail' */
  page: string;
  /** Product category being browsed, if any */
  category?: string;
  /** Product title being viewed, if any */
  productTitle?: string;
}

const SHOWN_KEY = 'nexora_behavior_shown';

function getShown(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(SHOWN_KEY) || '{}');
  } catch { return {}; }
}

function markShown(key: string) {
  const shown = getShown();
  shown[key] = Date.now();
  sessionStorage.setItem(SHOWN_KEY, JSON.stringify(shown));
}

function wasShownRecently(key: string, cooldownMs = 120_000): boolean {
  const shown = getShown();
  return shown[key] ? Date.now() - shown[key] < cooldownMs : false;
}

/**
 * Fires behavior-based notifications/toasts based on user browsing patterns.
 * - Browsing time nudges
 * - Category interest signals
 * - Product view urgency
 */
export function useBehaviorNotifications({ page, category, productTitle }: BehaviorConfig) {
  const { user } = useAuth();
  const startRef = useRef(Date.now());

  // Browsing-time nudge: after spending 45s on marketplace
  useEffect(() => {
    if (page !== 'marketplace') return;
    const key = 'browse_nudge';
    if (wasShownRecently(key, 300_000)) return;

    const timer = setTimeout(() => {
      markShown(key);
      toast({
        title: 'Still browsing?',
        description: 'Save items to your wishlist so you don\'t lose them!',
        duration: 5000,
      });
    }, 45_000);

    return () => clearTimeout(timer);
  }, [page]);

  // Category interest: after browsing same category for 20s
  useEffect(() => {
    if (page !== 'marketplace' || !category || category === 'all') return;
    const key = `cat_interest_${category}`;
    if (wasShownRecently(key, 180_000)) return;

    const timer = setTimeout(() => {
      markShown(key);
      toast({
        title: `Into ${category}?`,
        description: `New ${category} listings drop daily — save your faves!`,
        duration: 5000,
      });
    }, 20_000);

    return () => clearTimeout(timer);
  }, [page, category]);

  // Product detail urgency: after viewing a product for 15s
  useEffect(() => {
    if (page !== 'product-detail' || !productTitle) return;
    const key = `product_urgency_${productTitle}`;
    if (wasShownRecently(key, 300_000)) return;

    const timer = setTimeout(() => {
      markShown(key);
      toast({
        title: 'This item is popular',
        description: `"${productTitle}" has been viewed ${Math.floor(Math.random() * 15) + 8} times today. Don't miss out!`,
        duration: 6000,
      });
    }, 15_000);

    return () => clearTimeout(timer);
  }, [page, productTitle]);

  // Return-visitor nudge
  useEffect(() => {
    if (!user) return;
    const key = 'return_welcome';
    const lastVisit = localStorage.getItem('nexora_last_visit');
    const now = Date.now();

    if (lastVisit && now - parseInt(lastVisit) > 3600_000 && !wasShownRecently(key, 3600_000)) {
      markShown(key);
      toast({
        title: 'Welcome back!',
        description: 'Check out what\'s new since your last visit.',
        duration: 4000,
      });
    }
    localStorage.setItem('nexora_last_visit', String(now));
  }, [user]);
}