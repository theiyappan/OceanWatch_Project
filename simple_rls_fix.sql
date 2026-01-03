-- ============================================
-- SIMPLE RLS FIX FOR POST REPORTS
-- ============================================
-- This creates simpler, more permissive policies that should work

-- First, let's see what's happening
SELECT 
    'Current User Info' as info,
    auth.uid() as user_id,
    (SELECT email FROM auth.users WHERE id = auth.uid()) as email,
    (SELECT raw_user_meta_data FROM auth.users WHERE id = auth.uid()) as metadata;

-- ============================================
-- DROP ALL EXISTING POLICIES
-- ============================================
DROP POLICY IF EXISTS "allow_user_insert_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_user_view_own_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_admin_view_all_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_admin_delete_reports" ON public.post_reports;
DROP POLICY IF EXISTS "allow_admin_update_reports" ON public.post_reports;

-- Drop any other existing policies
DROP POLICY IF EXISTS "Users can insert own reports" ON public.post_reports;
DROP POLICY IF EXISTS "Users can view own reports" ON public.post_reports;
DROP POLICY IF EXISTS "Admin can view all reports" ON public.post_reports;
DROP POLICY IF EXISTS "Admin can delete any report" ON public.post_reports;
DROP POLICY IF EXISTS "Admin can update any report" ON public.post_reports;

-- ============================================
-- CREATE SIMPLE, PERMISSIVE POLICIES
-- ============================================

-- Policy 1: Any authenticated user can insert reports (except admin)
-- We'll handle role checking in the frontend for now
CREATE POLICY "users_can_report" ON public.post_reports
    FOR INSERT 
    WITH CHECK (
        auth.uid() IS NOT NULL
        AND auth.uid() = user_id 
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) != 'aquasyncad@gmail.com'
    );

-- Policy 2: Users can view their own reports
CREATE POLICY "users_view_own_reports" ON public.post_reports
    FOR SELECT 
    USING (
        auth.uid() IS NOT NULL
        AND auth.uid() = user_id
    );

-- Policy 3: Admin can view ALL reports
CREATE POLICY "admin_view_all_reports" ON public.post_reports
    FOR SELECT 
    USING (
        auth.uid() IS NOT NULL
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) = 'aquasyncad@gmail.com'
    );

-- Policy 4: Admin can delete any report
CREATE POLICY "admin_delete_reports" ON public.post_reports
    FOR DELETE 
    USING (
        auth.uid() IS NOT NULL
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) = 'aquasyncad@gmail.com'
    );

-- Policy 5: Admin can update any report
CREATE POLICY "admin_update_reports" ON public.post_reports
    FOR UPDATE 
    USING (
        auth.uid() IS NOT NULL
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) = 'aquasyncad@gmail.com'
    );

-- ============================================
-- ENSURE PERMISSIONS ARE GRANTED
-- ============================================
GRANT ALL ON public.post_reports TO authenticated;
GRANT SELECT ON public.admin_post_reports_view TO authenticated;

-- ============================================
-- TEST THE POLICIES
-- ============================================
SELECT 
    'Policy Test' as test,
    'Checking if current user can insert...' as status;

-- Try a test insert (this will fail but show us the error)
-- INSERT INTO public.post_reports (post_id, user_id, reason) 
-- VALUES ('00000000-0000-0000-0000-000000000000', auth.uid(), 'test');

-- Check final policies
SELECT 
    'Final Policies' as info,
    policyname, 
    cmd
FROM pg_policies 
WHERE tablename = 'post_reports'
ORDER BY policyname;

SELECT 'SIMPLIFIED RLS POLICIES APPLIED!' as status;
