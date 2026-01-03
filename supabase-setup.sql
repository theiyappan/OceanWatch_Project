-- ============================================
-- COMPLETE AQUASYNC DATABASE SETUP
-- ============================================

-- 1. DROP ALL EXISTING POLICIES AND TRIGGERS
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Public can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Service role can manage profiles" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can view posts" ON public.posts;
DROP POLICY IF EXISTS "Users can insert own posts" ON public.posts;
DROP POLICY IF EXISTS "Users can update own posts" ON public.posts;
DROP POLICY IF EXISTS "Users can delete own posts" ON public.posts;
DROP POLICY IF EXISTS "Allow password retrieval" ON public.user_passwords;
DROP POLICY IF EXISTS "Allow password insertion" ON public.user_passwords;
DROP POLICY IF EXISTS "Allow password update" ON public.user_passwords;
DROP POLICY IF EXISTS "Allow all operations on images" ON storage.objects;
DROP POLICY IF EXISTS "Allow all operations on videos" ON storage.objects;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS handle_updated_at_profiles ON public.profiles;
DROP TRIGGER IF EXISTS handle_updated_at_posts ON public.posts;

-- Drop functions if they exist
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.handle_updated_at();
DROP FUNCTION IF EXISTS public.generate_custom_uid();
DROP FUNCTION IF EXISTS public.get_user_profile_with_posts(UUID);
DROP FUNCTION IF EXISTS public.get_posts_with_authors();

-- 2. DROP AND RECREATE TABLES
DROP TABLE IF EXISTS public.user_passwords CASCADE;
DROP TABLE IF EXISTS public.posts CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  first_name TEXT,
  last_name TEXT,
  role TEXT DEFAULT 'citizen' CHECK (role IN ('citizen', 'coastal_resident', 'volunteer', 'disaster_manager')),
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create user_passwords table for password recovery
CREATE TABLE public.user_passwords (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    email TEXT NOT NULL,
    password TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, email)
);

-- Create posts table
CREATE TABLE public.posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    content TEXT,
    category TEXT NOT NULL CHECK (category IN ('storm_surges', 'cyclones', 'rip_currents', 'tsunamis', 'water_pollution', 'algal_blooms', 'sharks', 'jellyfish_stings', 'hypothermia', 'coral_reef_damage', 'tidal_waves', 'sea_level_rise')),
    image_url TEXT,
    video_url TEXT,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    location_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. CREATE STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public) 
VALUES ('post-images', 'post-images', true) 
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('post-videos', 'post-videos', true) 
ON CONFLICT (id) DO NOTHING;

-- 4. ENABLE RLS ON TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_passwords ENABLE ROW LEVEL SECURITY;

-- 5. CREATE RLS POLICIES

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = user_id);

-- Posts policies
CREATE POLICY "Anyone can view posts" ON public.posts
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert posts" ON public.posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own posts" ON public.posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own posts" ON public.posts
    FOR DELETE USING (auth.uid() = user_id);

-- User passwords policies (for password recovery)
CREATE POLICY "Users can view own passwords" ON public.user_passwords
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own passwords" ON public.user_passwords
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own passwords" ON public.user_passwords
    FOR UPDATE USING (auth.uid() = user_id);

-- 6. CREATE STORAGE POLICIES
CREATE POLICY "Anyone can upload images" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'post-images');

CREATE POLICY "Anyone can view images" ON storage.objects
    FOR SELECT USING (bucket_id = 'post-images');

CREATE POLICY "Users can update own images" ON storage.objects
    FOR UPDATE USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own images" ON storage.objects
    FOR DELETE USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can upload videos" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'post-videos');

CREATE POLICY "Anyone can view videos" ON storage.objects
    FOR SELECT USING (bucket_id = 'post-videos');

CREATE POLICY "Users can update own videos" ON storage.objects
    FOR UPDATE USING (bucket_id = 'post-videos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own videos" ON storage.objects
    FOR DELETE USING (bucket_id = 'post-videos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 7. GRANT PERMISSIONS
GRANT ALL ON public.profiles TO authenticated, anon;
GRANT ALL ON public.posts TO authenticated, anon;
GRANT ALL ON public.user_passwords TO authenticated, anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;

-- 8. CREATE FUNCTION FOR CUSTOM UID GENERATION
CREATE OR REPLACE FUNCTION public.generate_custom_uid()
RETURNS TEXT AS $$
DECLARE
    next_number INTEGER;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(custom_uid FROM 2) AS INTEGER)), 0) + 1
    INTO next_number
    FROM public.profiles 
    WHERE custom_uid ~ '^U[0-9]+$';
    
    RETURN 'U' || next_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. CREATE TRIGGER FUNCTION FOR NEW USERS
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    new_uid TEXT;
BEGIN
    -- Only proceed if this is a new user or email confirmation
    IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL) THEN
        -- Generate custom UID
        new_uid := public.generate_custom_uid();
        
        -- Insert or update profile
        INSERT INTO public.profiles (
            user_id, 
            first_name, 
            last_name, 
            gender,
            date_of_birth,
            custom_uid,
            created_at,
            updated_at
        )
        VALUES (
            NEW.id,
            COALESCE(NEW.raw_user_meta_data->>'firstName', NEW.raw_user_meta_data->>'first_name', ''),
            COALESCE(NEW.raw_user_meta_data->>'lastName', NEW.raw_user_meta_data->>'last_name', ''),
            COALESCE(NEW.raw_user_meta_data->>'gender', ''),
            CASE 
                WHEN NEW.raw_user_meta_data->>'dateOfBirth' IS NOT NULL 
                THEN (NEW.raw_user_meta_data->>'dateOfBirth')::DATE
                WHEN NEW.raw_user_meta_data->>'date_of_birth' IS NOT NULL 
                THEN (NEW.raw_user_meta_data->>'date_of_birth')::DATE
                ELSE NULL
            END,
            new_uid,
            NOW(),
            NOW()
        )
        ON CONFLICT (user_id) DO UPDATE SET
            first_name = COALESCE(NEW.raw_user_meta_data->>'firstName', NEW.raw_user_meta_data->>'first_name', profiles.first_name),
            last_name = COALESCE(NEW.raw_user_meta_data->>'lastName', NEW.raw_user_meta_data->>'last_name', profiles.last_name),
            gender = COALESCE(NEW.raw_user_meta_data->>'gender', profiles.gender),
            date_of_birth = COALESCE(
                CASE 
                    WHEN NEW.raw_user_meta_data->>'dateOfBirth' IS NOT NULL 
                    THEN (NEW.raw_user_meta_data->>'dateOfBirth')::DATE
                    WHEN NEW.raw_user_meta_data->>'date_of_birth' IS NOT NULL 
                    THEN (NEW.raw_user_meta_data->>'date_of_birth')::DATE
                    ELSE NULL
                END,
                profiles.date_of_birth
            ),
            custom_uid = COALESCE(profiles.custom_uid, new_uid),
            updated_at = NOW();
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. CREATE TRIGGER
CREATE TRIGGER on_auth_user_created
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 11. CREATE UPDATED_AT TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 12. CREATE UPDATED_AT TRIGGERS
CREATE TRIGGER handle_updated_at_profiles
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_posts
    BEFORE UPDATE ON public.posts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 13. CREATE INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_custom_uid ON public.profiles(custom_uid);
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON public.posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_category ON public.posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_location ON public.posts(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_passwords_email ON public.user_passwords(email);
CREATE INDEX IF NOT EXISTS idx_user_passwords_user_id ON public.user_passwords(user_id);

-- 14. CREATE FUNCTION TO GET USER PROFILE WITH POSTS
CREATE OR REPLACE FUNCTION public.get_user_profile_with_posts(user_uuid UUID)
RETURNS TABLE (
    profile_id BIGINT,
    user_id UUID,
    first_name TEXT,
    last_name TEXT,
    custom_uid TEXT,
    post_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.user_id,
        p.first_name,
        p.last_name,
        p.custom_uid,
        COUNT(posts.id) as post_count
    FROM public.profiles p
    LEFT JOIN public.posts ON p.user_id = posts.user_id
    WHERE p.user_id = user_uuid
    GROUP BY p.id, p.user_id, p.first_name, p.last_name, p.custom_uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 15. CREATE FUNCTION TO GET POSTS WITH AUTHOR INFO
CREATE OR REPLACE FUNCTION public.get_posts_with_authors()
RETURNS TABLE (
    id UUID,
    title TEXT,
    content TEXT,
    category TEXT,
    latitude DECIMAL,
    longitude DECIMAL,
    location_name TEXT,
    image_url TEXT,
    video_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    author_name TEXT,
    author_uid TEXT,
    user_id UUID
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        posts.id,
        posts.title,
        posts.content,
        posts.category,
        posts.latitude,
        posts.longitude,
        posts.location_name,
        posts.image_url,
        posts.video_url,
        posts.created_at,
        COALESCE(
            TRIM(CONCAT(profiles.first_name, ' ', profiles.last_name)), 
            'Anonymous User'
        ) as author_name,
        profiles.custom_uid as author_uid,
        posts.user_id
    FROM public.posts
    LEFT JOIN public.profiles ON posts.user_id = profiles.user_id
    ORDER BY posts.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 16. CREATE FUNCTION FOR PASSWORD RECOVERY
CREATE OR REPLACE FUNCTION public.get_user_password(user_email TEXT)
RETURNS TABLE (
    email TEXT,
    password TEXT,
    user_exists BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        up.email,
        up.password,
        true as user_exists
    FROM public.user_passwords up
    WHERE up.email = user_email
    ORDER BY up.created_at DESC
    LIMIT 1;
    
    -- If no password found, check if user exists
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT 
            user_email,
            'User not found or password not stored'::TEXT,
            EXISTS(SELECT 1 FROM auth.users WHERE email = user_email) as user_exists;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 17. CREATE FUNCTION TO STORE USER PASSWORD
CREATE OR REPLACE FUNCTION public.store_user_password(
    p_user_id UUID,
    p_email TEXT,
    p_password TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
    INSERT INTO public.user_passwords (user_id, email, password, created_at)
    VALUES (p_user_id, p_email, p_password, NOW())
    ON CONFLICT (user_id, email) 
    DO UPDATE SET 
        password = EXCLUDED.password,
        created_at = NOW();
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 18. CREATE VIEW FOR EASY POST ACCESS
CREATE OR REPLACE VIEW public.posts_with_authors AS
SELECT 
    posts.id,
    posts.title,
    posts.content,
    posts.category,
    posts.latitude,
    posts.longitude,
    posts.location_name,
    posts.image_url,
    posts.video_url,
    posts.created_at,
    posts.updated_at,
    posts.user_id,
    COALESCE(
        TRIM(CONCAT(profiles.first_name, ' ', profiles.last_name)), 
        'Anonymous User'
    ) as author_name,
    profiles.custom_uid as author_uid
FROM public.posts
LEFT JOIN public.profiles ON posts.user_id = profiles.user_id;

-- Grant access to the view
GRANT SELECT ON public.posts_with_authors TO authenticated, anon;

-- ============================================
-- SETUP COMPLETE - TEST QUERIES
-- ============================================

-- Test the setup
SELECT 'Database setup completed successfully!' as status;

-- Show table structures
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
    AND table_name IN ('profiles', 'posts', 'user_passwords')
ORDER BY table_name, ordinal_position;

-- Show storage buckets
SELECT * FROM storage.buckets WHERE name IN ('post-images', 'post-videos');

-- Show RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public';
