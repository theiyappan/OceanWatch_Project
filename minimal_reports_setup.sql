-- ============================================
-- MINIMAL POST REPORTS SETUP
-- ============================================
-- Just create table and allow inserts - nothing fancy

-- Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.post_reports (
    id SERIAL PRIMARY KEY,
    post_id UUID NOT NULL,
    user_id UUID NOT NULL,
    reason TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Remove ALL existing policies to start fresh
DROP POLICY IF EXISTS "users_can_report" ON public.post_reports;
DROP POLICY IF EXISTS "users_view_own_reports" ON public.post_reports;
DROP POLICY IF EXISTS "admin_view_all_reports" ON public.post_reports;
DROP POLICY IF EXISTS "admin_delete_reports" ON public.post_reports;
DROP POLICY IF EXISTS "admin_update_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_user_insert_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_user_view_own_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_admin_view_all_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_admin_delete_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_admin_update_reports" ON public.post_reports;

-- Enable RLS
ALTER TABLE public.post_reports ENABLE ROW LEVEL SECURITY;

-- Create ONE simple policy: authenticated users can insert
CREATE POLICY "authenticated_users_can_insert" ON public.post_reports
    FOR INSERT 
    WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Create ONE simple policy: users can view their own reports
CREATE POLICY "users_can_view_own" ON public.post_reports
    FOR SELECT 
    USING (auth.uid() = user_id);

-- Admin can view all
CREATE POLICY "admin_can_view_all" ON public.post_reports
    FOR SELECT 
    USING ((SELECT email FROM auth.users WHERE id = auth.uid()) = 'aquasyncad@gmail.com');

-- Admin can delete
CREATE POLICY "admin_can_delete" ON public.post_reports
    FOR DELETE 
    USING ((SELECT email FROM auth.users WHERE id = auth.uid()) = 'aquasyncad@gmail.com');

-- Grant permissions
GRANT ALL ON public.post_reports TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE post_reports_id_seq TO authenticated;

-- Test insert (this should work for any authenticated user)
SELECT 'Setup complete - users should be able to insert reports now' as status;
