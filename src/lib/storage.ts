import { supabase } from "@/integrations/supabase/client";

/**
 * Get a signed URL for a student photo.
 * photo_url may be a full URL (legacy) or just a file path.
 */
export async function getStudentPhotoUrl(photoUrl: string | null): Promise<string | null> {
  if (!photoUrl) return null;

  // If it's already a full URL (legacy data), return as-is
  if (photoUrl.startsWith("http")) return photoUrl;

  // Otherwise it's a file path in the private bucket — create a signed URL
  const { data, error } = await supabase.storage
    .from("student-photos")
    .createSignedUrl(photoUrl, 3600); // 1 hour expiry

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
