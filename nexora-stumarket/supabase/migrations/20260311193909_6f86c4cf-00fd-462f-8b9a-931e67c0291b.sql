
-- Drop the overly permissive public SELECT policy on avatars storage
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;

-- Create a restricted policy allowing only authenticated users
CREATE POLICY "Authenticated users can view avatars"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars');
