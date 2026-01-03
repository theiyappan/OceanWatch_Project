import { supabase } from '@/integrations/supabase/client';
import offlineStorage from './offlineStorage';
import { toast } from '@/hooks/use-toast';
import authCache from './authCache';

class SyncManager {
  private isSyncing: boolean = false;
  private syncQueue: string[] = [];
  private listeners: Set<(status: SyncStatus) => void> = new Set();

  constructor() {
    // Listen for network status changes
    window.addEventListener('network-status-change', (event: any) => {
      if (event.detail.isOnline && event.detail.wasOffline) {
        console.log('Network restored, starting sync...');
        this.syncPendingPosts();
      }
    });

    // Also check on page load/visibility change
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine) {
        this.syncPendingPosts();
      }
    });

    // Initial sync if online
    if (navigator.onLine) {
      setTimeout(() => this.syncPendingPosts(), 1000);
    }
  }

  // Subscribe to sync status updates
  subscribe(listener: (status: SyncStatus) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Notify all listeners
  private notifyListeners(status: SyncStatus): void {
    this.listeners.forEach(listener => listener(status));
  }

  // Main sync method
  async syncPendingPosts(): Promise<void> {
    if (this.isSyncing || !navigator.onLine) {
      return;
    }

    const pendingPosts = offlineStorage.getPendingPosts();
    if (pendingPosts.length === 0) {
      return;
    }

    this.isSyncing = true;
    console.log(`Starting sync for ${pendingPosts.length} posts...`);
    
    this.notifyListeners({
      isSyncing: true,
      pendingCount: pendingPosts.length,
      currentPost: 0,
      message: 'Syncing offline posts...'
    });

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < pendingPosts.length; i++) {
      const post = pendingPosts[i];
      
      this.notifyListeners({
        isSyncing: true,
        pendingCount: pendingPosts.length,
        currentPost: i + 1,
        message: `Syncing post ${i + 1} of ${pendingPosts.length}...`
      });

      try {
        // Update status to syncing
        offlineStorage.updatePostStatus(post.id, 'syncing');

        // Get the current authenticated user - try multiple sources
        let authenticatedUserId: string | null = null;
        
        // First try to get from Supabase
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            authenticatedUserId = user.id;
            // Update cache while we're online
            await authCache.updateFromSession(supabase);
          }
        } catch (error) {
          console.log('Failed to get user from Supabase during sync:', error);
        }
        
        // If no user from Supabase, try cache
        if (!authenticatedUserId) {
          const cachedUser = authCache.getCachedUser();
          if (cachedUser) {
            authenticatedUserId = cachedUser.id;
            console.log('Using cached user for sync:', authenticatedUserId);
          }
        }
        
        // If still no user, we can't sync
        if (!authenticatedUserId) {
          throw new Error('No authentication available. Please sign in to sync posts.');
        }
        
        // Replace temporary offline IDs with real user ID
        if (post.data.user_id && (
          post.data.user_id.startsWith('offline_user_') || 
          post.data.user_id.startsWith('offline_temp_')
        )) {
          console.log(`Replacing temporary ID ${post.data.user_id} with ${authenticatedUserId}`);
          post.data.user_id = authenticatedUserId;
        }

        // Handle offline media if present
        if (post.data.offline_media && post.data.offline_media.length > 0) {
          const mediaUrls: string[] = [];
          
          for (let i = 0; i < post.data.offline_media.length; i++) {
            const base64Data = post.data.offline_media[i];
            const mediaType = post.data.offline_media_types?.[i] || 'image';
            
            // Convert base64 to blob
            const response = await fetch(base64Data);
            const blob = await response.blob();
            
            // Create a file from blob
            const fileName = `${authenticatedUserId}/${Date.now()}_${i}.${mediaType === 'video' ? 'webm' : 'jpg'}`;
            const file = new File([blob], fileName, { type: blob.type });
            
            // Upload to Supabase storage
            const bucketName = mediaType === 'video' ? 'post-videos' : 'post-images';
            const { error: uploadError } = await supabase.storage
              .from(bucketName)
              .upload(fileName, file);
            
            if (!uploadError) {
              const { data } = supabase.storage
                .from(bucketName)
                .getPublicUrl(fileName);
              mediaUrls.push(data.publicUrl);
            }
          }
          
          // Update post data with uploaded media URLs
          if (mediaUrls.length > 0) {
            const imageUrl = mediaUrls.find((_, index) => post.data.offline_media_types?.[index] === 'image');
            const videoUrl = mediaUrls.find((_, index) => post.data.offline_media_types?.[index] === 'video');
            
            if (imageUrl) post.data.image_url = imageUrl;
            if (videoUrl) post.data.video_url = videoUrl;
          }
          
          // Remove offline media data before inserting
          delete post.data.offline_media;
          delete post.data.offline_media_types;
        }

        // Attempt to create the post
        const { data, error } = await supabase
          .from('posts')
          .insert([post.data])
          .select()
          .single();

        if (error) throw error;

        // Success - remove from offline storage
        offlineStorage.removePost(post.id);
        successCount++;
        
        console.log(`Successfully synced post: ${post.id}`);
        
        // Show success toast for individual post
        toast({
          title: 'Post synced',
          description: `Your offline post has been published successfully`,
          duration: 3000
        });

      } catch (error) {
        console.error(`Failed to sync post ${post.id}:`, error);
        failCount++;
        
        // Update status to failed
        offlineStorage.updatePostStatus(
          post.id, 
          'failed', 
          error instanceof Error ? error.message : 'Unknown error'
        );

        // If max retries reached, notify user
        if (!offlineStorage.canRetry(post.id)) {
          toast({
            title: 'Sync failed',
            description: 'Some posts could not be synced. They will be retried later.',
            variant: 'destructive',
            duration: 5000
          });
        }
      }

      // Add small delay between syncs to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    this.isSyncing = false;

    // Final notification
    const finalMessage = successCount > 0 
      ? `Successfully synced ${successCount} post${successCount > 1 ? 's' : ''}`
      : 'Sync completed';

    this.notifyListeners({
      isSyncing: false,
      pendingCount: offlineStorage.getPendingCount(),
      currentPost: 0,
      message: finalMessage,
      successCount,
      failCount
    });

    // Show summary toast
    if (successCount > 0) {
      toast({
        title: 'Sync completed',
        description: finalMessage,
        duration: 4000
      });
      
      // Dispatch custom event to trigger page refresh
      window.dispatchEvent(new CustomEvent('offline-posts-synced', {
        detail: { successCount, failCount }
      }));
    }

    console.log(`Sync completed: ${successCount} success, ${failCount} failed`);

    // If there are still pending posts and we're online, schedule another sync
    if (offlineStorage.getPendingCount() > 0 && navigator.onLine) {
      setTimeout(() => this.syncPendingPosts(), 30000); // Retry in 30 seconds
    }
  }

  // Manually trigger sync
  async forceSyncNow(): Promise<void> {
    if (!navigator.onLine) {
      toast({
        title: 'No internet connection',
        description: 'Cannot sync while offline',
        variant: 'destructive'
      });
      return;
    }

    await this.syncPendingPosts();
  }

  // Get current sync status
  getSyncStatus(): SyncStatus {
    return {
      isSyncing: this.isSyncing,
      pendingCount: offlineStorage.getPendingCount(),
      currentPost: 0,
      message: this.isSyncing ? 'Syncing...' : 'Idle'
    };
  }

  // Clear all offline posts (use with caution)
  clearAllOfflinePosts(): void {
    offlineStorage.clearOfflinePosts();
    this.notifyListeners({
      isSyncing: false,
      pendingCount: 0,
      currentPost: 0,
      message: 'Offline posts cleared'
    });
  }
}

// Type definitions
export interface SyncStatus {
  isSyncing: boolean;
  pendingCount: number;
  currentPost: number;
  message: string;
  successCount?: number;
  failCount?: number;
}

// Export singleton instance
export const syncManager = new SyncManager();
export default syncManager;
