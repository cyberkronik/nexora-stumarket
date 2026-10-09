ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS business_name text NOT NULL DEFAULT '';

-- Allow everyone authenticated to read public seller display info (business_name, role)
CREATE POLICY "Public can read seller business info"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);