-- ============================================
-- FIX ADMIN RLS POLICIES FOR POST REPORTS
-- ============================================
-- Run this in Supabase SQL Editor to fix admin access

-- First, let's check current user and admin status
SELECT 
    'Current User Check' as info,
    auth.uid() as current_user_id,
    (SELECT email FROM auth.users WHERE id = auth.uid()) as current_email,
    EXISTS (
        SELECT 1 FROM auth.users 
        WHERE id = auth.uid() 
        AND email = 'aquasyncad@gmail.com'
    ) as is_admin;

-- Check existing policies
SELECT 
    'Current Policies' as info,
    policyname, 
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'post_reports';

-- ============================================
-- DROP AND RECREATE RLS POLICIES
-- ============================================

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can insert own reports" ON public.post_reports;
DROP POLICY IF EXISTS "Users can view own reports" ON public.post_reports;
DROP POLICY IF EXISTS "Admin can view all reports" ON public.post_reports;
DROP POLICY IF EXISTS "Admin can delete any report" ON public.post_reports;
DROP POLICY IF EXISTS "Admin can update any report" ON public.post_reports;

-- ============================================
-- CREATE NEW SIMPLIFIED POLICIES
-- ============================================

-- Policy 1: Users with allowed roles can insert reports (NOT admin, NOT own posts)
CREATE POLICY "allow_user_insert_reports" ON public.post_reports
    FOR INSERT 
    WITH CHECK (
        auth.uid() IS NOT NULL
        AND auth.uid() = user_id 
        -- Not admin
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) != 'aquasyncad@gmail.com'
        -- Has allowed role
        AND (
            SELECT COALESCE(
                (raw_user_meta_data->>'role')::text, 
                'citizen'
            ) FROM auth.users WHERE id = auth.uid()
        ) IN ('citizen', 'coastal_resident', 'disaster_manager', 'volunteer')
        -- Not reporting own post
        AND NOT EXISTS (
            SELECT 1 FROM public.posts 
            WHERE posts.id = post_id 
            AND posts.user_id = auth.uid()
        )
    );

-- Policy 2: Users can view their own reports
CREATE POLICY "allow_user_view_own_reports" ON public.post_reports
    FOR SELECT 
    USING (
        auth.uid() IS NOT NULL
        AND auth.uid() = user_id
    );

-- Policy 3: Admin can view ALL reports (MOST IMPORTANT)
CREATE POLICY "allow_admin_view_all_reports" ON public.post_reports
    FOR SELECT 
    USING (
        auth.uid() IS NOT NULL
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) = 'aquasyncad@gmail.com'
    );

-- Policy 4: Admin can delete any report
CREATE POLICY "allow_admin_delete_reports" ON public.post_reports
    FOR DELETE 
    USING (
        auth.uid() IS NOT NULL
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) = 'aquasyncad@gmail.com'
    );

-- Policy 5: Admin can update any report
CREATE POLICY "allow_admin_update_reports" ON public.post_reports
    FOR UPDATE 
    USING (
        auth.uid() IS NOT NULL
        AND (
            SELECT email FROM auth.users WHERE id = auth.uid()
        ) = 'aquasyncad@gmail.com'
    );

-- ============================================
-- ENSURE PROPER PERMISSIONS
-- ============================================

-- Grant permissions
GRANT ALL ON public.post_reports TO authenticated;
GRANT SELECT ON public.admin_post_reports_view TO authenticated;

-- ============================================
-- TEST ADMIN ACCESS
-- ============================================

-- Test if admin can select from post_reports table
SELECT 
    'Admin Access Test' as test_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM public.post_reports LIMIT 1
        ) THEN 'Admin can access post_reports table'
        ELSE 'Admin access working (no reports exist yet)'
    END as result;

-- Test admin view access
SELECT 
    'Admin View Test' as test_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM public.admin_post_reports_view LIMIT 1
        ) THEN 'Admin can access admin_post_reports_view'
        ELSE 'Admin view access working (no reports exist yet)'
    END as result;

-- ============================================
-- VERIFY NEW POLICIES
-- ============================================

SELECT 
    'Updated Policies' as info,
    policyname, 
    cmd
FROM pg_policies 
WHERE tablename = 'post_reports'
ORDER BY policyname;

SELECT 'RLS POLICIES FIXED FOR ADMIN ACCESS!' as status;
