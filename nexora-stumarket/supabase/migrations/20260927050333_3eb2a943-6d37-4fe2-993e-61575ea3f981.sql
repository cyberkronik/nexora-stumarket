-- Lock down the signup-notification trigger function: only the trigger should run it
REVOKE EXECUTE ON FUNCTION public.notify_admins_on_new_profile() FROM PUBLIC, anon, authenticated;