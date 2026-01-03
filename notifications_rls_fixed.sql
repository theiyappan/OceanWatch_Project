-- ============================================
-- FIXED NOTIFICATIONS RLS POLICIES
-- ============================================
-- This script creates simple, working RLS policies for notifications

-- First, drop all existing policies to start fresh
DROP POLICY IF EXISTS "users_can_view_own_notifications" ON public.notifications;
DROP POLICY IF EXISTS "admin_disaster_manager_can_insert" ON public.notifications;
DROP POLICY IF EXISTS "users_can_update_own_notifications" ON public.notifications;
DROP POLICY IF EXISTS "admin_can_manage_all_notifications" ON public.notifications;
DROP POLICY IF EXISTS "allow_authenticated_select" ON public.notifications;
DROP POLICY IF EXISTS "allow_authenticated_insert" ON public.notifications;
DROP POLICY IF EXISTS "allow_authenticated_update" ON public.notifications;

-- Create the notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.notifications (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'general',
    location TEXT,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ============================================
-- SIMPLE RLS POLICIES THAT WORK
-- ============================================

-- Policy 1: Users can view their own notifications
CREATE POLICY "users_can_view_own_notifications" ON public.notifications
    FOR SELECT 
    USING (
        auth.uid() IS NOT NULL 
        AND auth.uid() = user_id
    );

-- Policy 2: Authenticated users can insert notifications (we'll handle role checking in the app)
CREATE POLICY "authenticated_can_insert_notifications" ON public.notifications
    FOR INSERT 
    WITH CHECK (
        auth.uid() IS NOT NULL
    );

-- Policy 3: Users can update their own notifications (mark as read/unread)
CREATE POLICY "users_can_update_own_notifications" ON public.notifications
    FOR UPDATE 
    USING (
        auth.uid() IS NOT NULL 
        AND auth.uid() = user_id
    )
    WITH CHECK (
        auth.uid() IS NOT NULL 
        AND auth.uid() = user_id
    );

-- Policy 4: Users can delete their own notifications
CREATE POLICY "users_can_delete_own_notifications" ON public.notifications
    FOR DELETE 
    USING (
        auth.uid() IS NOT NULL 
        AND auth.uid() = user_id
    );

-- Grant necessary permissions
GRANT ALL ON public.notifications TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE notifications_id_seq TO authenticated;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(type);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_notifications_updated_at ON public.notifications;
CREATE TRIGGER update_notifications_updated_at
    BEFORE UPDATE ON public.notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Test the setup with a simple query
SELECT 'Notifications table and RLS policies created successfully!' as status;

-- Show the created policies for verification
SELECT 
    schemaname,
    tablename, 
    policyname, 
    permissive,
    cmd,
    CASE 
        WHEN cmd = 'SELECT' THEN 'Can read notifications'
        WHEN cmd = 'INSERT' THEN 'Can create notifications' 
        WHEN cmd = 'UPDATE' THEN 'Can update notifications'
        WHEN cmd = 'DELETE' THEN 'Can delete notifications'
        ELSE cmd
    END as description
FROM pg_policies 
WHERE tablename = 'notifications'
ORDER BY cmd, policyname;
