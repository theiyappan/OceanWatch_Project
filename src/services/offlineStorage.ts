// Offline Storage Service for managing posts when offline
interface OfflinePost {
  id: string;
  data: any;
  timestamp: number;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  retryCount: number;
  error?: string;
}

const OFFLINE_POSTS_KEY = 'oceanwatch_offline_posts';
const MAX_RETRY_ATTEMPTS = 3;

class OfflineStorageService {
  // Get all offline posts from localStorage
  getOfflinePosts(): OfflinePost[] {
    try {
      const posts = localStorage.getItem(OFFLINE_POSTS_KEY);
      return posts ? JSON.parse(posts) : [];
    } catch (error) {
      console.error('Error reading offline posts:', error);
      return [];
    }
  }

  // Save a post to offline storage
  saveOfflinePost(postData: any): string {
    const offlinePost: OfflinePost = {
      id: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      data: postData,
      timestamp: Date.now(),
      status: 'pending',
      retryCount: 0
    };

    const posts = this.getOfflinePosts();
    posts.push(offlinePost);
    this.savePosts(posts);
    
    console.log('Post saved offline:', offlinePost.id);
    return offlinePost.id;
  }

  // Update post status
  updatePostStatus(postId: string, status: OfflinePost['status'], error?: string): void {
    const posts = this.getOfflinePosts();
    const postIndex = posts.findIndex(p => p.id === postId);
    
    if (postIndex !== -1) {
      posts[postIndex].status = status;
      if (error) {
        posts[postIndex].error = error;
      }
      if (status === 'failed') {
        posts[postIndex].retryCount++;
      }
      this.savePosts(posts);
    }
  }

  // Remove successfully synced posts
  removePost(postId: string): void {
    const posts = this.getOfflinePosts();
    const filteredPosts = posts.filter(p => p.id !== postId);
    this.savePosts(filteredPosts);
    console.log('Removed offline post:', postId);
  }

  // Get pending posts for sync
  getPendingPosts(): OfflinePost[] {
    const posts = this.getOfflinePosts();
    return posts.filter(p => 
      p.status === 'pending' || 
      (p.status === 'failed' && p.retryCount < MAX_RETRY_ATTEMPTS)
    );
  }

  // Clear all offline posts
  clearOfflinePosts(): void {
    localStorage.removeItem(OFFLINE_POSTS_KEY);
    console.log('Cleared all offline posts');
  }

  // Get count of pending posts
  getPendingCount(): number {
    return this.getPendingPosts().length;
  }

  // Check if a post can be retried
  canRetry(postId: string): boolean {
    const posts = this.getOfflinePosts();
    const post = posts.find(p => p.id === postId);
    return post ? post.retryCount < MAX_RETRY_ATTEMPTS : false;
  }

  // Private method to save posts to localStorage
  private savePosts(posts: OfflinePost[]): void {
    try {
      localStorage.setItem(OFFLINE_POSTS_KEY, JSON.stringify(posts));
    } catch (error) {
      console.error('Error saving offline posts:', error);
      // If localStorage is full, remove oldest synced posts
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        const filteredPosts = posts.filter(p => p.status !== 'synced');
        localStorage.setItem(OFFLINE_POSTS_KEY, JSON.stringify(filteredPosts));
      }
    }
  }

  // Get storage size info
  getStorageInfo(): { count: number; size: string } {
    const posts = this.getOfflinePosts();
    const size = new Blob([JSON.stringify(posts)]).size;
    return {
      count: posts.length,
      size: `${(size / 1024).toFixed(2)} KB`
    };
  }
}

// Export singleton instance
export const offlineStorage = new OfflineStorageService();
export default offlineStorage;
