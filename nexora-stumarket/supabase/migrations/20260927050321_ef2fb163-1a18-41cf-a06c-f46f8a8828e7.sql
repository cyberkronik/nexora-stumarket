-- Notify all admins when a new account is created (profile inserted by handle_new_user trigger)
CREATE OR REPLACE FUNCTION public.notify_admins_on_new_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, message, link)
  SELECT
    p.id,
    'new_signup',
    'New account created',
    COALESCE(NULLIF(NEW.full_name, ''), 'A new user') || ' (' || NEW.email || ') just signed up as a ' || NEW.role || '.',
    '/admin'
  FROM public.profiles p
  WHERE p.role = 'admin';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_created_notify_admins ON public.profiles;
CREATE TRIGGER on_profile_created_notify_admins
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admins_on_new_profile();