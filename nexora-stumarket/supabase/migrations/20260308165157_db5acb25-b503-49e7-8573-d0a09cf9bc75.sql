
-- Fix: Remove overly permissive INSERT policy since triggers use SECURITY DEFINER
DROP POLICY "System can insert notifications" ON public.notifications;
