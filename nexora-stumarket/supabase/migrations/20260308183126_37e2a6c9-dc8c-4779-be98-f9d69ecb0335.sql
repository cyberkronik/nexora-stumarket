
-- Create user_settings table
CREATE TABLE public.user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Notification preferences
  notification_messages boolean NOT NULL DEFAULT true,
  notification_orders boolean NOT NULL DEFAULT true,
  notification_item_sold boolean NOT NULL DEFAULT true,
  notification_price_drops boolean NOT NULL DEFAULT true,
  notification_new_listings boolean NOT NULL DEFAULT true,
  notification_reviews boolean NOT NULL DEFAULT true,
  notification_meetup_reminders boolean NOT NULL DEFAULT true,
  notification_promotions boolean NOT NULL DEFAULT false,
  
  -- Privacy
  show_profile_public boolean NOT NULL DEFAULT true,
  allow_messages boolean NOT NULL DEFAULT true,
  show_online_status boolean NOT NULL DEFAULT true,
  show_sold_items boolean NOT NULL DEFAULT true,
  
  -- Security
  two_factor_enabled boolean NOT NULL DEFAULT false,
  
  -- Marketplace preferences
  preferred_categories text[] NOT NULL DEFAULT '{}',
  price_alert_min numeric DEFAULT 0,
  price_alert_max numeric DEFAULT 10000,
  campus_location text NOT NULL DEFAULT '',
  distance_filter text NOT NULL DEFAULT 'campus_only',
  
  -- Appearance
  theme_preference text NOT NULL DEFAULT 'system',
  language text NOT NULL DEFAULT 'en',
  
  -- Profile extras
  bio text NOT NULL DEFAULT '',
  phone_number text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT '',
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE(user_id)
);

-- RLS
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own settings" ON public.user_settings
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" ON public.user_settings
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" ON public.user_settings
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- Auto-create settings for new users
CREATE OR REPLACE FUNCTION public.handle_new_user_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.user_settings (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_settings
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_settings();

-- Updated_at trigger
CREATE TRIGGER update_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Avatar storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

-- Storage policies for avatars
CREATE POLICY "Users can upload own avatar" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can update own avatar" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Anyone can view avatars" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'avatars');
