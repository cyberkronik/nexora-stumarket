-- 1) Trigger-only functions: no one should call these directly
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_settings() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_new_order() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_order_status_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_role_self_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_verification_status_self_change() FROM PUBLIC, anon, authenticated;

-- 2) All remaining SECURITY DEFINER functions require a signed-in user; block anonymous callers
REVOKE EXECUTE ON FUNCTION public.admin_list_orders() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_list_profiles() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_list_verifications() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_list_webhook_attempts(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_verification(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_update_role(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.buyer_cancel_order(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_order(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_pending_order(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_own_role(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_own_verification_status() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.seller_confirm_order(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.seller_dispute_order(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.submit_seller_verification(text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.verify_order_by_code(uuid, text) FROM PUBLIC, anon;