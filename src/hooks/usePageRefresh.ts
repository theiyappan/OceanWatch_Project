import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const usePageRefresh = () => {
  const location = useLocation();

  useEffect(() => {
    // Force a gentle refresh of the page content when route changes
    // This helps ensure fresh data and clean state
    const refreshTimeout = setTimeout(() => {
      // Scroll to top on route change
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      // Clear any cached data or temporary states
      // This is a gentle refresh that doesn't reload the entire page
      const event = new CustomEvent('pageRefresh', { 
        detail: { pathname: location.pathname } 
      });
      window.dispatchEvent(event);
    }, 100);

    return () => clearTimeout(refreshTimeout);
  }, [location.pathname]);

  return location;
};
