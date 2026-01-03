-- ============================================
-- DEBUG NOTIFICATIONS SYSTEM
-- ============================================
-- Run this to debug notification issues

-- Check if notifications table exists and has data
SELECT 
    'Table exists' as status,
    COUNT(*) as total_notifications
FROM public.notifications;

-- Show all notifications with user info
SELECT 
    n.id,
    n.user_id,
    n.title,
    n.message,
    n.type,
    n.location,
    n.read,
    n.created_at,
    p.first_name,
    p.last_name
FROM public.notifications n
LEFT JOIN public.profiles p ON n.user_id = p.user_id
ORDER BY n.created_at DESC
LIMIT 10;

-- Check RLS policies
SELECT 
    schemaname,
    tablename, 
    policyname, 
    cmd,
    qual as condition
FROM pg_policies 
WHERE tablename = 'notifications';

-- Test current user access (run this while logged in)
SELECT 
    'Current user can access notifications' as test,
    auth.uid() as current_user_id,
    COUNT(*) as accessible_notifications
FROM public.notifications 
WHERE user_id = auth.uid();

-- Show user IDs from profiles table
SELECT 
    user_id,
    first_name,
    last_name,
    'Profile exists' as status
FROM public.profiles
ORDER BY first_name
LIMIT 10;

-- Check if there are any notifications at all
SELECT 
    COUNT(*) as total_notifications,
    COUNT(CASE WHEN read = false THEN 1 END) as unread_notifications,
    COUNT(CASE WHEN type = 'emergency_alert' THEN 1 END) as emergency_alerts
FROM public.notifications;
