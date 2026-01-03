# OceanWatch Local Supabase Setup Guide

This guide will help you set up Supabase locally for the OceanWatch project.

## Prerequisites

- Node.js (v18 or higher)
- Docker Desktop (for running local Supabase services)
- Git

## Step 1: Install Supabase CLI

Choose one of the following methods:

### Option A: Using npm (Recommended)
```bash
npm install -g supabase
```

### Option B: Using Chocolatey (Windows)
```bash
choco install supabase
```

### Option C: Using Scoop (Windows)
```bash
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase
```

### Option D: Direct Download
1. Go to [Supabase CLI releases](https://github.com/supabase/cli/releases)
2. Download the Windows binary
3. Add it to your PATH

## Step 2: Verify Installation

```bash
supabase --version
```

## Step 3: Start Local Supabase Services

1. Make sure Docker Desktop is running
2. Navigate to your project directory:
   ```bash
   cd "e:\hari krishnaa college\SIH\sih after so many git push\oceanwatch-report"
   ```
3. Start Supabase services:
   ```bash
   supabase start
   ```

This will start the following services:
- **API Gateway**: http://127.0.0.1:54321
- **Database**: postgresql://postgres:postgres@127.0.0.1:54322/postgres
- **Studio (Dashboard)**: http://127.0.0.1:54323
- **Inbucket (Email testing)**: http://127.0.0.1:54324
- **Storage**: http://127.0.0.1:54321/storage/v1

## Step 4: Apply Database Schema

The database schema will be automatically applied from the migration files when you start Supabase. If you need to reset the database:

```bash
supabase db reset
```

## Step 5: Configure Environment Variables

1. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```

2. The `.env.local` file should contain:
   ```env
   VITE_SUPABASE_URL=http://127.0.0.1:54321
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
   ```

## Step 6: Start Your Development Server

```bash
npm run dev
```

## Step 7: Access Services

- **Your App**: http://localhost:3000 (or the port shown by Vite)
- **Supabase Studio**: http://127.0.0.1:54323
- **Email Testing**: http://127.0.0.1:54324

## Database Schema Overview

Your local database includes:

### Tables:
- `profiles` - User profile information with custom UIDs
- `posts` - Ocean hazard reports and posts
- `user_passwords` - Password recovery system

### Storage Buckets:
- `post-images` - For storing post images
- `post-videos` - For storing post videos

### Key Features:
- Row Level Security (RLS) enabled
- Automatic profile creation on user signup
- Custom UID generation (U1, U2, U3, etc.)
- Password recovery system
- Image and video storage

## Useful Commands

### Stop Supabase services:
```bash
supabase stop
```

### View service status:
```bash
supabase status
```

### Reset database (clears all data):
```bash
supabase db reset
```

### Generate TypeScript types:
```bash
supabase gen types typescript --local > src/integrations/supabase/types.ts
```

### View logs:
```bash
supabase logs
```

## Troubleshooting

### Docker Issues
- Make sure Docker Desktop is running
- Try restarting Docker if services fail to start

### Port Conflicts
- If ports are in use, you can modify them in `supabase/config.toml`

### Database Connection Issues
- Check if all services are running with `supabase status`
- Verify environment variables are set correctly

### Migration Issues
- If migrations fail, try `supabase db reset` to start fresh

## Switching Between Local and Production

To switch back to production Supabase:
1. Remove or rename `.env.local`
2. The app will fall back to the production URLs in the client configuration

To switch to local development:
1. Ensure `.env.local` exists with local URLs
2. Make sure local Supabase services are running

## Next Steps

1. Test user registration and login
2. Try creating posts with images
3. Verify data persistence
4. Test the password recovery system
5. Explore the Supabase Studio dashboard

Your OceanWatch app is now ready for local development with a fully functional Supabase backend!
