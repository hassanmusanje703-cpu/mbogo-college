REVOKE EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) FROM public;
GRANT EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) TO service_role;