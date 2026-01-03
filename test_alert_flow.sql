-- ============================================
-- TEST EMERGENCY ALERT FLOW
-- ============================================
-- This script tests the complete alert flow from admin to users

-- Step 1: Check if notifications table exists
SELECT 
    'Notifications table status' as test,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'notifications') 
        THEN 'EXISTS' 
        ELSE 'MISSING' 
    END as status;

-- Step 2: Check current user count
SELECT 
    'Total users in system' as test,
    COUNT(*) as user_count
FROM public.profiles;

-- Step 3: Create a test emergency alert for all users
-- (This simulates what the admin SendAlertDialog does)
INSERT INTO public.notifications (user_id, title, message, type, location, read)
SELECT 
    p.user_id,
    '🧪 Test Emergency Alert - Test Location',
    'This is a test emergency alert to verify the notification system is working properly.',
    'emergency_alert',
    'Test Location',
    false
FROM public.profiles p
WHERE p.user_id IS NOT NULL;

-- Step 4: Verify notifications were created
SELECT 
    'Test notifications created' as test,
    COUNT(*) as notification_count,
    COUNT(CASE WHEN read = false THEN 1 END) as unread_count
FROM public.notifications 
WHERE title LIKE '%Test Emergency Alert%';

-- Step 5: Show sample notifications
SELECT 
    'Sample notifications' as test,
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
WHERE n.title LIKE '%Test Emergency Alert%'
ORDER BY n.created_at DESC
LIMIT 5;

-- Step 6: Check RLS policies are working
SELECT 
    'RLS Policies' as test,
    policyname,
    cmd as permission_type
FROM pg_policies 
WHERE tablename = 'notifications'
ORDER BY cmd;

-- Step 7: Clean up test data (optional - uncomment to run)
-- DELETE FROM public.notifications WHERE title LIKE '%Test Emergency Alert%';

SELECT '✅ Alert flow test completed! Check the results above.' as final_status;
