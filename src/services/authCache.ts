// Authentication Cache Service
// Stores user authentication details in localStorage for offline access

interface CachedUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  lastUpdated: number;
}

const AUTH_CACHE_KEY = 'oceanwatch_auth_cache';
const CACHE_EXPIRY_HOURS = 24 * 7; // Cache for 7 days

class AuthCacheService {
  // Save user details to cache
  saveUser(userId: string, email: string, firstName?: string, lastName?: string): void {
    const cachedUser: CachedUser = {
      id: userId,
      email,
      firstName,
      lastName,
      lastUpdated: Date.now()
    };
    
    try {
      localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(cachedUser));
      console.log('User details cached for offline access');
    } catch (error) {
      console.error('Failed to cache user details:', error);
    }
  }

  // Get cached user details
  getCachedUser(): CachedUser | null {
    try {
      const cached = localStorage.getItem(AUTH_CACHE_KEY);
      if (!cached) return null;
      
      const user = JSON.parse(cached) as CachedUser;
      
      // Check if cache is expired
      const hoursElapsed = (Date.now() - user.lastUpdated) / (1000 * 60 * 60);
      if (hoursElapsed > CACHE_EXPIRY_HOURS) {
        console.log('Auth cache expired, clearing...');
        this.clearCache();
        return null;
      }
      
      return user;
    } catch (error) {
      console.error('Failed to get cached user:', error);
      return null;
    }
  }

  // Update cache from Supabase session
  async updateFromSession(supabase: any): Promise<CachedUser | null> {
    try {
      // Try to get current session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        // Get profile data if available
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('user_id', session.user.id)
          .single();
        
        // Save to cache
        this.saveUser(
          session.user.id,
          session.user.email || '',
          profile?.first_name,
          profile?.last_name
        );
        
        return this.getCachedUser();
      }
    } catch (error) {
      console.error('Failed to update auth cache from session:', error);
    }
    
    return null;
  }

  // Clear the cache
  clearCache(): void {
    try {
      localStorage.removeItem(AUTH_CACHE_KEY);
      console.log('Auth cache cleared');
    } catch (error) {
      console.error('Failed to clear auth cache:', error);
    }
  }

  // Check if user is cached
  hasValidCache(): boolean {
    const user = this.getCachedUser();
    return user !== null;
  }

  // Get display name from cached user
  getDisplayName(): string {
    const user = this.getCachedUser();
    if (!user) return 'Anonymous User';
    
    if (user.firstName || user.lastName) {
      return `${user.firstName || ''} ${user.lastName || ''}`.trim();
    }
    
    return user.email || 'Anonymous User';
  }
}

// Export singleton instance
export const authCache = new AuthCacheService();
export default authCache;
