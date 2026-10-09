CREATE TABLE public.webhook_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id text NOT NULL,
  event_type text,
  reference text,
  order_id uuid,
  attempt integer NOT NULL DEFAULT 1,
  outcome text NOT NULL,
  http_status integer,
  error_message text,
  retried boolean NOT NULL DEFAULT false,
  duration_ms integer,
  payload jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_webhook_attempts_request_id ON public.webhook_attempts(request_id);
CREATE INDEX idx_webhook_attempts_reference ON public.webhook_attempts(reference);
CREATE INDEX idx_webhook_attempts_order_id ON public.webhook_attempts(order_id);
CREATE INDEX idx_webhook_attempts_created_at ON public.webhook_attempts(created_at DESC);

ALTER TABLE public.webhook_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read webhook attempts"
ON public.webhook_attempts
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.admin_list_webhook_attempts(_limit integer DEFAULT 200)
RETURNS SETOF public.webhook_attempts
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;
  RETURN QUERY
    SELECT * FROM public.webhook_attempts
    ORDER BY created_at DESC
    LIMIT GREATEST(_limit, 1);
END;
$$;