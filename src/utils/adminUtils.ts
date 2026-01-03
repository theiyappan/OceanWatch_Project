import { supabase } from "@/integrations/supabase/client";

// Admin email ID
const ADMIN_EMAIL = "aquasyncad@gmail.com";

/**
 * Check if the current user is an admin
 * @returns Promise<boolean> - true if user is admin, false otherwise
 */
export const isCurrentUserAdmin = async (): Promise<boolean> => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.email) {
      return false;
    }
    return session.user.email === ADMIN_EMAIL;
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
};

/**
 * Check if a given email is an admin email
 * @param email - Email to check
 * @returns boolean - true if email is admin, false otherwise
 */
export const isAdminEmail = (email: string): boolean => {
  return email === ADMIN_EMAIL;
};

/**
 * Get admin role for user metadata
 * @returns string - "admin" role
 */
export const getAdminRole = (): string => {
  return "admin";
};
