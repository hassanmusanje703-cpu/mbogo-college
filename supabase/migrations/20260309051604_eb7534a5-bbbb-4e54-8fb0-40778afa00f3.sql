-- Make student-photos bucket private
UPDATE storage.buckets SET public = false WHERE id = 'student-photos';

-- Drop public access policy
DROP POLICY IF EXISTS "Anyone can view student photos" ON storage.objects;

-- Create authenticated-only view policy
CREATE POLICY "Authenticated users can view student photos"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'student-photos');
