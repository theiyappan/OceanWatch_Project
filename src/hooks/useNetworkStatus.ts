import { useState, useEffect } from 'react';

interface NetworkStatus {
  isOnline: boolean;
  wasOffline: boolean;
  connectionType?: string;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

export const useNetworkStatus = (): NetworkStatus => {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>({
    isOnline: navigator.onLine,
    wasOffline: false
  });

  useEffect(() => {
    const updateNetworkStatus = () => {
      const isCurrentlyOnline = navigator.onLine;
      
      setNetworkStatus(prev => {
        const wasOffline = !prev.isOnline && isCurrentlyOnline;
        
        // Get connection info if available
        const connection = (navigator as any).connection || 
                          (navigator as any).mozConnection || 
                          (navigator as any).webkitConnection;
        
        const status: NetworkStatus = {
          isOnline: isCurrentlyOnline,
          wasOffline: wasOffline
        };

        if (connection) {
          status.connectionType = connection.type;
          status.effectiveType = connection.effectiveType;
          status.downlink = connection.downlink;
          status.rtt = connection.rtt;
        }

        // Log status changes
        if (prev.isOnline !== isCurrentlyOnline) {
          console.log(`Network status changed: ${isCurrentlyOnline ? 'ONLINE' : 'OFFLINE'}`);
          
          // Dispatch custom event for other components to listen
          window.dispatchEvent(new CustomEvent('network-status-change', {
            detail: { isOnline: isCurrentlyOnline, wasOffline }
          }));
        }

        return status;
      });
    };

    // Add event listeners
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);

    // Check connection changes if API is available
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;
    
    if (connection) {
      connection.addEventListener('change', updateNetworkStatus);
    }

    // Initial check
    updateNetworkStatus();

    // Periodic check as backup (every 5 seconds)
    const intervalId = setInterval(updateNetworkStatus, 5000);

    // Cleanup
    return () => {
      window.removeEventListener('online', updateNetworkStatus);
      window.removeEventListener('offline', updateNetworkStatus);
      
      if (connection) {
        connection.removeEventListener('change', updateNetworkStatus);
      }
      
      clearInterval(intervalId);
    };
  }, []);

  return networkStatus;
};

export default useNetworkStatus;
