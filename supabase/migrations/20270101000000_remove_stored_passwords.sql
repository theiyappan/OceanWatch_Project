-- Remove plain-text password storage.
-- Supabase Auth keeps its own password hashes, so sign-in is not affected.
-- Safe to run more than once.
BEGIN;

DROP FUNCTION IF EXISTS public.get_user_password(TEXT);
DROP FUNCTION IF EXISTS public.store_user_password(UUID, TEXT, TEXT);
DROP TABLE IF EXISTS public.user_passwords;

COMMIT;
