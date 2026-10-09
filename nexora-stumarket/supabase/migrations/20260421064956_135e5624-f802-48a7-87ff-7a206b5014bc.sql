
-- Create seller_verifications table
CREATE TABLE public.seller_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  id_front_path TEXT NOT NULL,
  id_back_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewer_notes TEXT,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT seller_verifications_status_check CHECK (status IN ('pending','approved','rejected'))
);

ALTER TABLE public.seller_verifications ENABLE ROW LEVEL SECURITY;

-- Users can read own verification
CREATE POLICY "Users can read own verification"
ON public.seller_verifications FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can insert own verification
CREATE POLICY "Users can insert own verification"
ON public.seller_verifications FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- Users can re-upload (update paths) only while pending or rejected, never status
CREATE POLICY "Users can update own pending verification"
ON public.seller_verifications FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND status IN ('pending','rejected'))
WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- Admins can read all
CREATE POLICY "Admins can read all verifications"
ON public.seller_verifications FOR SELECT TO authenticated
USING (public.is_admin());

-- Trigger to prevent status self-modification (only admin RPC can change status)
CREATE OR REPLACE FUNCTION public.prevent_verification_status_self_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Status changes are not permitted';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_verification_status_self_change
BEFORE UPDATE ON public.seller_verifications
FOR EACH ROW EXECUTE FUNCTION public.prevent_verification_status_self_change();

CREATE TRIGGER trg_seller_verifications_updated_at
BEFORE UPDATE ON public.seller_verifications
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('student-ids','student-ids', false);

-- Storage policies: owner can upload/read own files in folder named after their uid
CREATE POLICY "Users can upload own student id"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'student-ids'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can read own student id"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-ids'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update own student id"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'student-ids'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can read all student ids"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'student-ids' AND public.is_admin());

-- Submit verification RPC
CREATE OR REPLACE FUNCTION public.submit_seller_verification(_front_path TEXT, _back_path TEXT)
RETURNS public.seller_verifications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _row public.seller_verifications%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.seller_verifications (user_id, id_front_path, id_back_path, status)
  VALUES (auth.uid(), _front_path, _back_path, 'pending')
  ON CONFLICT (user_id) DO UPDATE
    SET id_front_path = EXCLUDED.id_front_path,
        id_back_path = EXCLUDED.id_back_path,
        status = 'pending',
        reviewer_notes = NULL,
        reviewed_by = NULL,
        reviewed_at = NULL,
        updated_at = now()
  RETURNING * INTO _row;

  -- Notify admins (best-effort: notify any admin)
  INSERT INTO public.notifications (user_id, type, title, message, link)
  SELECT id, 'verification_submitted', '🪪 New Seller Verification',
         'A user submitted a student ID for review', '/admin'
  FROM public.profiles WHERE role = 'admin';

  RETURN _row;
END;
$$;

-- Admin list verifications RPC
CREATE OR REPLACE FUNCTION public.admin_list_verifications()
RETURNS SETOF public.seller_verifications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;
  RETURN QUERY SELECT * FROM public.seller_verifications ORDER BY created_at DESC;
END;
$$;

-- Admin review RPC
CREATE OR REPLACE FUNCTION public.admin_review_verification(
  _verification_id UUID,
  _approve BOOLEAN,
  _notes TEXT
) RETURNS public.seller_verifications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _row public.seller_verifications%ROWTYPE;
  _new_status TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  _new_status := CASE WHEN _approve THEN 'approved' ELSE 'rejected' END;

  UPDATE public.seller_verifications
  SET status = _new_status,
      reviewer_notes = _notes,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  WHERE id = _verification_id
  RETURNING * INTO _row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Verification not found';
  END IF;

  -- On approval, promote to seller
  IF _approve THEN
    UPDATE public.profiles SET role = 'seller' WHERE id = _row.user_id;
  END IF;

  -- Notify user
  INSERT INTO public.notifications (user_id, type, title, message, link)
  VALUES (
    _row.user_id,
    'verification_result',
    CASE WHEN _approve THEN '✅ Seller Verification Approved' ELSE '❌ Seller Verification Rejected' END,
    CASE WHEN _approve
      THEN 'You can now list items for sale. Welcome aboard!'
      ELSE COALESCE('Reason: ' || _notes, 'Please re-upload a clearer student card.')
    END,
    CASE WHEN _approve THEN '/seller-dashboard' ELSE '/verify-seller' END
  );

  RETURN _row;
END;
$$;

-- Helper: get own verification status
CREATE OR REPLACE FUNCTION public.get_own_verification_status()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT status FROM public.seller_verifications WHERE user_id = auth.uid();
$$;
