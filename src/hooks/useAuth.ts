import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import authCache from '@/services/authCache';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('Error getting session:', error);
        } else {
          setSession(session);
          setUser(session?.user ?? null);
        }
      } catch (error) {
        console.error('Error in getInitialSession:', error);
      } finally {
        setLoading(false);
      }
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        
        // Only update state for specific events to prevent unnecessary sign-outs
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          setSession(session);
          setUser(session?.user ?? null);
          
          // Update auth cache when user signs in or token refreshes
          if (session?.user) {
            try {
              await authCache.updateFromSession(supabase);
              console.log('Auth cache updated from session');
            } catch (error) {
              console.error('Failed to update auth cache:', error);
            }
          }
        } else if (event === 'SIGNED_OUT') {
          setSession(null);
          setUser(null);
          
          // Clear auth cache when user signs out
          authCache.clearCache();
          console.log('Auth cache cleared on sign out');
        }
        
        setLoading(false);
      }
    );

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  return {
    user,
    session,
    loading,
    signOut: () => supabase.auth.signOut(),
    getCachedUser: () => authCache.getCachedUser(),
    hasValidCache: () => authCache.hasValidCache(),
    getDisplayName: () => authCache.getDisplayName()
  };
};
