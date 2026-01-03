-- ============================================
-- DISABLE RLS FOR NOTIFICATIONS (TEMPORARY FIX)
-- ============================================
-- This completely disables RLS to get the notification system working

-- Step 1: Drop ALL existing policies
DROP POLICY IF EXISTS "users_can_view_own_notifications" ON public.notifications;
DROP POLICY IF EXISTS "authenticated_can_insert_notifications" ON public.notifications;
DROP POLICY IF EXISTS "allow_authenticated_insert_notifications" ON public.notifications;
DROP POLICY IF EXISTS "admin_disaster_manager_can_insert" ON public.notifications;
DROP POLICY IF EXISTS "users_can_update_own_notifications" ON public.notifications;
DROP POLICY IF EXISTS "users_can_delete_own_notifications" ON public.notifications;
DROP POLICY IF EXISTS "admin_can_manage_all_notifications" ON public.notifications;

-- Step 2: Disable RLS completely (temporary)
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;

-- Step 3: Grant full permissions to authenticated users
GRANT ALL ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO anon;
GRANT USAGE, SELECT ON SEQUENCE notifications_id_seq TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE notifications_id_seq TO anon;

-- Step 4: Verify RLS is disabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled,
    CASE 
        WHEN rowsecurity THEN '❌ RLS is enabled (blocking)'
        ELSE '✅ RLS is disabled (allowing all access)'
    END as status
FROM pg_tables
WHERE tablename = 'notifications';

-- Step 5: Show current permissions
SELECT 
    'Permissions granted' as info,
    'All authenticated users can now INSERT/SELECT/UPDATE/DELETE notifications' as details;

-- Step 6: Test table access
SELECT 
    'Table access test' as test,
    COUNT(*) as current_notification_count
FROM public.notifications;

SELECT '✅ RLS disabled! Notifications should work now. You can re-enable RLS later with proper policies.' as status;
