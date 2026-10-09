ALTER TABLE public.profiles DISABLE TRIGGER USER;
UPDATE public.profiles SET role = 'admin' WHERE id = '3725c8ce-245c-41c9-b60f-0981dc2bc373';
ALTER TABLE public.profiles ENABLE TRIGGER USER;