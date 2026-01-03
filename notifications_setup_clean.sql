-- ============================================
-- CLEAN NOTIFICATIONS TABLE SETUP
-- ============================================
-- This script safely creates the notifications system

-- Drop existing policies first to avoid conflicts
DROP POLICY IF EXISTS "users_can_view_own_notifications" ON public.notifications;
DROP POLICY IF EXISTS "admin_disaster_manager_can_insert" ON public.notifications;
DROP POLICY IF EXISTS "users_can_update_own_notifications" ON public.notifications;
DROP POLICY IF EXISTS "admin_can_manage_all_notifications" ON public.notifications;

-- Drop existing table if needed (CAREFUL: This will delete all data)
-- DROP TABLE IF EXISTS public.notifications CASCADE;

-- Create notifications table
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (fresh start)
-- Users can view their own notifications
CREATE POLICY "users_can_view_own_notifications" ON public.notifications
    FOR SELECT 
    USING (auth.uid() = user_id);

-- Admin and disaster managers can insert notifications (send alerts)
CREATE POLICY "admin_disaster_manager_can_insert" ON public.notifications
    FOR INSERT 
    WITH CHECK (
        auth.uid() IS NOT NULL AND (
            (SELECT email FROM auth.users WHERE id = auth.uid()) = 'aquasyncad@gmail.com' 
            OR (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) = 'disaster_manager'
        )
    );

-- Users can update their own notifications (mark as read)
CREATE POLICY "users_can_update_own_notifications" ON public.notifications
    FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Admin can view and manage all notifications
CREATE POLICY "admin_can_manage_all_notifications" ON public.notifications
    FOR ALL 
    USING (
        (SELECT email FROM auth.users WHERE id = auth.uid()) = 'aquasyncad@gmail.com'
    );

-- Grant permissions
GRANT ALL ON public.notifications TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE notifications_id_seq TO authenticated;

-- Create a function to automatically update updated_at timestamp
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

-- Create a view for emergency alerts
DROP VIEW IF EXISTS public.emergency_alerts;
CREATE VIEW public.emergency_alerts AS
SELECT 
    n.*,
    p.first_name,
    p.last_name
FROM public.notifications n
LEFT JOIN public.profiles p ON n.user_id = p.user_id
WHERE n.type = 'emergency_alert'
ORDER BY n.created_at DESC;

-- Grant access to the view
GRANT SELECT ON public.emergency_alerts TO authenticated;

-- Test the setup
SELECT 'Notifications system created successfully!' as status;

-- Show current policies (for verification)
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'notifications';
