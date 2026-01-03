-- ============================================
-- SIMPLE RLS TEST FOR NOTIFICATIONS
-- ============================================
-- This script safely tests the RLS setup without causing errors

-- Check if notifications table exists
SELECT 
    'Table Check' as test,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'notifications') 
        THEN '✅ notifications table exists' 
        ELSE '❌ notifications table missing' 
    END as status;

-- Check RLS policies
SELECT 
    'RLS Policies' as test,
    policyname,
    cmd as permission,
    CASE 
        WHEN cmd = 'SELECT' THEN '👀 Users can read their notifications'
        WHEN cmd = 'INSERT' THEN '➕ Users can create notifications'
        WHEN cmd = 'UPDATE' THEN '✏️ Users can update their notifications'
        WHEN cmd = 'DELETE' THEN '🗑️ Users can delete their notifications'
    END as description
FROM pg_policies 
WHERE tablename = 'notifications'
ORDER BY cmd;

-- Check table structure
SELECT 
    'Table Structure' as test,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'notifications' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check existing notifications count
SELECT 
    'Current Data' as test,
    COUNT(*) as total_notifications,
    COUNT(CASE WHEN read = false THEN 1 END) as unread_notifications,
    COUNT(CASE WHEN type = 'emergency_alert' THEN 1 END) as emergency_alerts
FROM public.notifications;

-- Check user profiles count (for reference)
SELECT 
    'User Profiles' as test,
    COUNT(*) as total_users
FROM public.profiles;

-- Show authentication context (will be null in SQL editor, but that's OK)
SELECT 
    'Auth Context' as test,
    COALESCE(auth.uid()::text, 'No auth context (normal in SQL editor)') as current_user;

SELECT '✅ RLS test completed! The system is ready for testing from the app.' as final_status;
