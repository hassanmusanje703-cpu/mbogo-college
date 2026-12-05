DROP POLICY IF EXISTS "Authenticated users can view student photos" ON storage.objects;

CREATE POLICY "Admins or owning student can view student photos"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-photos'
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.photo_url = storage.objects.name
    )
  )
);

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_profile_id(uuid) FROM anon, authenticated;