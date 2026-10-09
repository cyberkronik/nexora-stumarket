CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.email IS NULL OR NEW.email !~* '@(ufs\.ac\.za|ufs4life\.ac\.za)$' THEN
    RAISE EXCEPTION 'Only UFS student emails (@ufs.ac.za) may register';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    'buyer'
  );
  RETURN NEW;
END;
$function$;