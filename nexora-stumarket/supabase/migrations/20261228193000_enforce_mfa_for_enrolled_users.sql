CREATE TABLE public.account_security (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  require_mfa BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.account_security ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own account security"
  ON public.account_security
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON public.account_security FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.account_security TO authenticated;

CREATE OR REPLACE FUNCTION public.set_mfa_enforced(_required BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF auth.jwt() ->> 'aal' IS DISTINCT FROM 'aal2'
    AND (
      _required
      OR EXISTS (
        SELECT 1
        FROM auth.mfa_factors
        WHERE user_id = auth.uid()
          AND status = 'verified'
      )
    )
  THEN
    RAISE EXCEPTION 'Authenticator verification required';
  END IF;

  INSERT INTO public.account_security (user_id, require_mfa, updated_at)
  VALUES (auth.uid(), _required, now())
  ON CONFLICT (user_id) DO UPDATE
    SET require_mfa = EXCLUDED.require_mfa,
        updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.set_mfa_enforced(BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_mfa_enforced(BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION public.mfa_assurance_satisfied()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT NOT (
    COALESCE(
      (
        SELECT security.require_mfa
        FROM public.account_security AS security
        WHERE security.user_id = auth.uid()
      ),
      FALSE
    )
    OR EXISTS (
      SELECT 1
      FROM auth.mfa_factors
      WHERE user_id = auth.uid()
        AND status = 'verified'
    )
  ) OR COALESCE(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

REVOKE ALL ON FUNCTION public.mfa_assurance_satisfied() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mfa_assurance_satisfied() TO authenticated;

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'profiles',
    'products',
    'orders',
    'seller_verifications',
    'user_settings',
    'wishlists',
    'reviews',
    'notifications',
    'webhook_attempts'
  ]
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON public.%I',
      'MFA required for enrolled accounts',
      table_name
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.mfa_assurance_satisfied()) WITH CHECK (public.mfa_assurance_satisfied())',
      'MFA required for enrolled accounts',
      table_name
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_mfa_for_user_data_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
    AND COALESCE(auth.jwt() ->> 'role', '') <> 'service_role'
    AND NOT public.mfa_assurance_satisfied()
  THEN
    RAISE EXCEPTION 'Authenticator verification required';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_mfa_for_order_changes
  BEFORE INSERT OR UPDATE OR DELETE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_mfa_for_user_data_changes();

CREATE TRIGGER enforce_mfa_for_verification_changes
  BEFORE INSERT OR UPDATE OR DELETE ON public.seller_verifications
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_mfa_for_user_data_changes();
