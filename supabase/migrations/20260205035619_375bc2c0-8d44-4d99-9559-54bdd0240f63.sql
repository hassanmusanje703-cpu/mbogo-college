-- Remove trigger on auth.users (reserved schema) and rely on backend function instead
DROP TRIGGER IF EXISTS on_auth_user_created_assign_admin ON auth.users;
DROP FUNCTION IF EXISTS public.assign_initial_admin();