import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface UserSettings {
  notification_messages: boolean;
  notification_orders: boolean;
  notification_item_sold: boolean;
  notification_price_drops: boolean;
  notification_new_listings: boolean;
  notification_reviews: boolean;
  notification_meetup_reminders: boolean;
  notification_promotions: boolean;
  show_profile_public: boolean;
  allow_messages: boolean;
  show_online_status: boolean;
  show_sold_items: boolean;
  two_factor_enabled: boolean;
  preferred_categories: string[];
  price_alert_min: number;
  price_alert_max: number;
  campus_location: string;
  distance_filter: string;
  theme_preference: string;
  language: string;
  bio: string;
  phone_number: string;
  avatar_url: string;
}

const defaultSettings: UserSettings = {
  notification_messages: true,
  notification_orders: true,
  notification_item_sold: true,
  notification_price_drops: true,
  notification_new_listings: true,
  notification_reviews: true,
  notification_meetup_reminders: true,
  notification_promotions: false,
  show_profile_public: true,
  allow_messages: true,
  show_online_status: true,
  show_sold_items: true,
  two_factor_enabled: false,
  preferred_categories: [],
  price_alert_min: 0,
  price_alert_max: 10000,
  campus_location: '',
  distance_filter: 'campus_only',
  theme_preference: 'system',
  language: 'en',
  bio: '',
  phone_number: '',
  avatar_url: '',
};

export function useSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (data) {
        setSettings({
          notification_messages: data.notification_messages,
          notification_orders: data.notification_orders,
          notification_item_sold: data.notification_item_sold,
          notification_price_drops: data.notification_price_drops,
          notification_new_listings: data.notification_new_listings,
          notification_reviews: data.notification_reviews,
          notification_meetup_reminders: data.notification_meetup_reminders,
          notification_promotions: data.notification_promotions,
          show_profile_public: data.show_profile_public,
          allow_messages: data.allow_messages,
          show_online_status: data.show_online_status,
          show_sold_items: data.show_sold_items,
          two_factor_enabled: data.two_factor_enabled,
          preferred_categories: data.preferred_categories || [],
          price_alert_min: data.price_alert_min || 0,
          price_alert_max: data.price_alert_max || 10000,
          campus_location: data.campus_location || '',
          distance_filter: data.distance_filter || 'campus_only',
          theme_preference: data.theme_preference || 'system',
          language: data.language || 'en',
          bio: data.bio || '',
          phone_number: data.phone_number || '',
          avatar_url: data.avatar_url || '',
        });
      } else if (error && error.code === 'PGRST116') {
        // No settings row, create one
        await supabase.from('user_settings').insert({ user_id: user.id });
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const updateSetting = useCallback(async <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    if (!user) return;
    setSettings(prev => ({ ...prev, [key]: value }));
    const { error } = await supabase
      .from('user_settings')
      .update({ [key]: value } as any)
      .eq('user_id', user.id);
    if (error) {
      toast({ title: 'Error', description: 'Failed to save setting.', variant: 'destructive' });
    }
  }, [user]);

  const updateMultiple = useCallback(async (updates: Partial<UserSettings>) => {
    if (!user) return;
    setSettings(prev => ({ ...prev, ...updates }));
    const { error } = await supabase
      .from('user_settings')
      .update(updates as any)
      .eq('user_id', user.id);
    if (error) {
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    }
  }, [user]);

  return { settings, loading, updateSetting, updateMultiple };
}
