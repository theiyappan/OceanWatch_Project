import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Use environment variables for flexible configuration
// For local development, these will be set to local Supabase instance
// For production, these will be set to your hosted Supabase instance
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://xmsmpbfuvinwkjkkogba.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhtc21wYmZ1dmlud2tqa2tvZ2JhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgxNzIzNjgsImV4cCI6MjA3Mzc0ODM2OH0.NDUG5Dvy5J9kaZxN1H0iYOzF9EnXKiVZeUgTbz9vjsg";

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Helper to check if we're using local Supabase
export const isLocalSupabase = SUPABASE_URL.includes('127.0.0.1') || SUPABASE_URL.includes('localhost');