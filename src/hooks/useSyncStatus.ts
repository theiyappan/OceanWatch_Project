import { useState, useEffect } from 'react';
import syncManager, { SyncStatus } from '@/services/syncManager';
import offlineStorage from '@/services/offlineStorage';

export const useSyncStatus = () => {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isSyncing: false,
    pendingCount: 0,
    currentPost: 0,
    message: 'Idle'
  });

  const [offlinePosts, setOfflinePosts] = useState<any[]>([]);

  useEffect(() => {
    // Initial status
    updateStatus();

    // Subscribe to sync status changes
    const unsubscribe = syncManager.subscribe((status) => {
      setSyncStatus(status);
      updateOfflinePosts();
    });

    // Update offline posts periodically
    const interval = setInterval(() => {
      updateOfflinePosts();
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const updateStatus = () => {
    setSyncStatus(syncManager.getSyncStatus());
    updateOfflinePosts();
  };

  const updateOfflinePosts = () => {
    const posts = offlineStorage.getOfflinePosts();
    setOfflinePosts(posts);
  };

  const forceSync = async () => {
    await syncManager.forceSyncNow();
  };

  const clearOfflinePosts = () => {
    syncManager.clearAllOfflinePosts();
    updateOfflinePosts();
  };

  return {
    syncStatus,
    offlinePosts,
    forceSync,
    clearOfflinePosts,
    pendingCount: syncStatus.pendingCount
  };
};

export default useSyncStatus;
