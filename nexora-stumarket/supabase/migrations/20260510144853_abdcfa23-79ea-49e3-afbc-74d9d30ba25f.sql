ALTER TABLE public.seller_verifications
  ADD COLUMN IF NOT EXISTS extracted_name text,
  ADD COLUMN IF NOT EXISTS extracted_student_number text,
  ADD COLUMN IF NOT EXISTS ocr_status text NOT NULL DEFAULT 'pending';