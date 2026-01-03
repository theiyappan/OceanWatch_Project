import { useState, useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, MapPin, Clock, Filter, Trash2, Flag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { usePageRefresh } from "@/hooks/usePageRefresh";
import CreatePostDialog from "@/components/CreatePostDialog";
import Header from "@/components/Header";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/utils/dateUtils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { isCurrentUserAdmin } from "@/utils/adminUtils";
import PostReportsDialog from "@/components/PostReportsDialog";
import PostCard from "@/components/PostCard";
// Removed TranslatedText and TranslationTest usage
import { PostTranslator } from "@/components/PostTranslator";
import OfflinePostsIndicator from "@/components/OfflinePostsIndicator";
import useSyncStatus from "@/hooks/useSyncStatus";
import useNetworkStatus from "@/hooks/useNetworkStatus";
import { WifiOff } from "lucide-react";
import authCache from "@/services/authCache";
import AuthStatusIndicator from "@/components/AuthStatusIndicator";

interface Post {
  id: string;
  title: string;
  content: string | null;
  category: "storm_surges" | "cyclones" | "rip_currents" | "tsunamis" | "water_pollution" | "algal_blooms" | "sharks" | "jellyfish_stings" | "hypothermia" | "coral_reef_damage" | "tidal_waves" | "sea_level_rise";
  image_url: string | null;
  video_url: string | null;
  location_name: string | null;
  created_at: string;
  user_id: string;
  author_name?: string; // We'll add this manually
  isOffline?: boolean; // For offline posts
  offlineStatus?: string; // Status of offline post
}

const CATEGORY_LABELS = {
  storm_surges: "Storm Surges",
  cyclones: "Cyclones",
  rip_currents: "Rip Currents",
  tsunamis: "Tsunamis",
  water_pollution: "Water Pollution",
  algal_blooms: "Algal Blooms",
  sharks: "Sharks",
  jellyfish_stings: "Jellyfish Stings",
  hypothermia: "Hypothermia",
  coral_reef_damage: "Coral Reef Damage",
  tidal_waves: "Tidal Waves",
  sea_level_rise: "Sea Level Rise",
};

const Home = () => {
  usePageRefresh(); // Enable page refresh on navigation
  const [posts, setPosts] = useState<Post[]>([]);
  const [combinedPosts, setCombinedPosts] = useState<any[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [userFilter, setUserFilter] = useState<string>("all"); // all, own
  const [currentTime, setCurrentTime] = useState(new Date());
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [postDetailOpen, setPostDetailOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [reportsDialogOpen, setReportsDialogOpen] = useState(false);
  const [reportsPostId, setReportsPostId] = useState<string | null>(null);
  const [reportsPostTitle, setReportsPostTitle] = useState<string>("");
  const { offlinePosts } = useSyncStatus();
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    getCurrentUser();
    fetchPosts();
    
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getCurrentUser = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setCurrentUserId(session.user.id);
        // Check if user is admin
        const adminStatus = await isCurrentUserAdmin();
        setIsAdmin(adminStatus);
        
        // Update auth cache for offline access
        await authCache.updateFromSession(supabase);
        console.log('Auth cache updated for offline access');
      }
    } catch (error) {
      console.error('Error getting current user:', error);
      
      // Try to use cached credentials if available
      const cachedUser = authCache.getCachedUser();
      if (cachedUser) {
        setCurrentUserId(cachedUser.id);
        console.log('Using cached user credentials');
      }
    }
  };

  useEffect(() => {
    // Combine online posts with offline posts
    const offlinePostsFormatted = offlinePosts.map(op => ({
      ...op.data,
      id: op.id,
      created_at: new Date(op.timestamp).toISOString(),
      isOffline: true,
      offlineStatus: op.status,
      author_name: 'You (Offline)'
    }));
    
    const combined = [...offlinePostsFormatted, ...posts];
    setCombinedPosts(combined);
  }, [posts, offlinePosts]);

  useEffect(() => {
    let filtered = combinedPosts;
    
    // Apply category filter
    if (categoryFilter !== "all") {
      filtered = filtered.filter(post => post.category === categoryFilter);
    }
    
    // Apply user filter
    if (userFilter === "own" && currentUserId) {
      filtered = filtered.filter(post => post.user_id === currentUserId);
    }
    
    setFilteredPosts(filtered);
  }, [combinedPosts, categoryFilter, userFilter, currentUserId]);

  const fetchPosts = async () => {
    // Skip fetching if offline to avoid error messages
    if (!isOnline) {
      console.log('Offline mode: Skipping posts fetch');
      setPosts([]); // Clear online posts when offline
      setLoading(false);
      return;
    }

    try {
      // First, fetch all posts
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (postsError) throw postsError;

      if (!postsData || postsData.length === 0) {
        setPosts([]);
        return;
      }

      // Get unique user IDs
      const userIds = [...new Set(postsData.map(post => post.user_id))];

      // Fetch all profiles for these users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name')
        .in('user_id', userIds);

      // Create a map of user_id to profile for quick lookup
      const profilesMap = new Map();
      if (profilesData) {
        profilesData.forEach(profile => {
          profilesMap.set(profile.user_id, profile);
        });
      }

      // Combine posts with author information
      const postsWithAuthors = postsData.map((post: { user_id: string; [key: string]: unknown }) => {
        const profile = profilesMap.get(post.user_id);
        let author_name = 'Anonymous User';
        
        if (profile) {
          const firstName = profile.first_name || '';
          const lastName = profile.last_name || '';
          const fullName = `${firstName} ${lastName}`.trim();
          author_name = fullName || 'Anonymous User';
        }

        return {
          ...post,
          author_name
        };
      });
      
      setPosts(postsWithAuthors as Post[]);
    } catch (error: unknown) {
      console.error("Posts fetch error:", error);
      
      // Only show error toast if we're online (to avoid showing errors when offline)
      if (isOnline) {
        // Check if it's a network error
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        if (!errorMessage.includes('fetch') && !errorMessage.includes('network')) {
          toast({
            title: "Error",
            description: `Failed to fetch posts: ${errorMessage}`,
            variant: "destructive",
          });
        }
      }
      
      // Set empty posts array on error
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  // Listen for offline posts sync completion
  useEffect(() => {
    const handleOfflinePostsSynced = (event: any) => {
      console.log('Offline posts synced, refreshing posts...', event.detail);
      // Only refresh if we're online (sync only happens when online anyway)
      if (isOnline) {
        setLoading(true);
        setTimeout(() => {
          fetchPosts();
        }, 500); // Small delay to show loading state
      }
    };

    window.addEventListener('offline-posts-synced', handleOfflinePostsSynced);

    return () => {
      window.removeEventListener('offline-posts-synced', handleOfflinePostsSynced);
    };
  }, [isOnline]);

  // Fetch posts when coming back online
  useEffect(() => {
    if (isOnline) {
      console.log('Back online, fetching posts...');
      fetchPosts();
    }
  }, [isOnline]);

  // Removed local formatDate; using utils/dateUtils.formatDate with language

  const getUserName = (post: Post) => {
    return post.author_name || 'Anonymous User';
  };

  const handleDeleteConfirm = async () => {
    if (!postToDelete) return;
    
    try {
      // Admin can delete any post, regular users can only delete their own posts
      const deleteQuery = supabase.from('posts').delete().eq('id', postToDelete);
      if (!isAdmin) {
        deleteQuery.eq('user_id', currentUserId);
      }
      
      const { error } = await deleteQuery;
      if (error) throw error;
      
      toast({ title: 'Post deleted successfully' });
      fetchPosts();
    } catch (error: unknown) {
      toast({ title: 'Failed to delete post', description: error instanceof Error ? error.message : 'Unknown error', variant: 'destructive' });
    } finally {
      setDeleteConfirmOpen(false);
      setPostToDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen relative">
        <Header currentTime={currentTime} />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-xl">Loading posts...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <Header currentTime={currentTime} />
      
      <div className="container mx-auto px-4 py-8">
        {/* Translation test removed */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">{t('Ocean Hazard Reports')}</h1>
            <p className="text-muted-foreground text-lg">{t('Community-driven ocean safety reporting')}</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder={t('Filter by category')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('All Categories')}</SelectItem>
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{t(label)}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={t('Filter by user')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('All Posts')}</SelectItem>
                <SelectItem value="own">{t('My Posts Only')}</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Hide create post button for admin users */}
            {!isAdmin && (
              <Button onClick={() => setCreatePostOpen(true)} className="whitespace-nowrap">
                <Plus className="mr-2 h-4 w-4" />
                {t('Create Report')}
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {filteredPosts.length === 0 ? (
        <div className="col-span-full text-center py-12">
          <p className="text-muted-foreground text-lg">{t('No reports found')}</p>
          <p className="text-sm text-muted-foreground mt-2">{t('Try adjusting your filters or create a new report')}</p>
        </div>
      ) : (
        filteredPosts.map((post, index) => {
          // For offline posts, add a visual indicator
          if (post.isOffline) {
            return (
              <div key={post.id} className="relative">
                <div className="absolute top-2 right-2 z-10 flex items-center gap-1 bg-orange-500/90 text-white px-2 py-1 rounded-md text-xs">
                  <WifiOff className="h-3 w-3" />
                  <span>{post.offlineStatus === 'pending' ? 'Pending' : post.offlineStatus === 'syncing' ? 'Syncing...' : 'Failed'}</span>
                </div>
                <PostCard
                  post={post}
                  currentUserId={currentUserId}
                  isAdmin={isAdmin}
                  onPostClick={(post) => {
                    if (!post.isOffline) {
                      setSelectedPost(post);
                      setPostDetailOpen(true);
                    } else {
                      toast({
                        title: 'Offline Post',
                        description: 'This post will be available once synced',
                      });
                    }
                  }}
                  onDeleteClick={(postId) => {
                    // Offline posts can be deleted from local storage
                    if (post.isOffline) {
                      // This will be handled by the OfflinePostsIndicator
                      toast({
                        title: 'Cannot delete offline post here',
                        description: 'Use the sync indicator to manage offline posts',
                      });
                    } else {
                      setPostToDelete(postId);
                      setDeleteConfirmOpen(true);
                    }
                  }}
                  onReportClick={(postId) => {
                    if (!post.isOffline) {
                      setReportPostId(postId);
                      setReportOpen(true);
                    }
                  }}
                  onViewReports={(postId, title) => {
                    if (!post.isOffline) {
                      setReportsPostId(postId);
                      setReportsPostTitle(title);
                      setReportsDialogOpen(true);
                    }
                  }}
                  getUserName={getUserName}
                />
              </div>
            );
          }
          
          return (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              onPostClick={(post) => {
                setSelectedPost(post);
                setPostDetailOpen(true);
              }}
              onDeleteClick={(postId) => {
                setPostToDelete(postId);
                setDeleteConfirmOpen(true);
              }}
              onReportClick={(postId) => {
                setReportPostId(postId);
                setReportOpen(true);
              }}
              onViewReports={(postId, title) => {
                setReportsPostId(postId);
                setReportsPostTitle(title);
                setReportsDialogOpen(true);
              }}
              getUserName={getUserName}
            />
          );
        })
        )}
        </div>
      </div>

    <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        {reportOpen && (
          <div 
            className="fixed inset-0 z-[9999] bg-black/60" 
            style={{
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)'
            }}
          />
        )}
        <DialogContent className="z-[10000] bg-background/95 backdrop-blur-sm" style={{zIndex: 10000}}>
          <DialogHeader>
            <DialogTitle>Report Post</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Textarea id="reason" value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="False info, abusive content, etc." />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button>
              <Button onClick={async () => {
                // Basic validation
                if (!reportPostId || !reportReason.trim()) { 
                  toast({ title: 'Please provide a reason', variant: 'destructive' }); 
                  return; 
                }
                
                try {
                  // Get current user
                  const { data: { user } } = await supabase.auth.getUser();
                  if (!user) { 
                    toast({ title: 'Please sign in to report', variant: 'destructive' }); 
                    return; 
                  }
                  
                  // Insert report into database
                  const { error } = await (supabase as any)
                    .from('post_reports')
                    .insert({ 
                      post_id: reportPostId, 
                      user_id: user.id, 
                      reason: reportReason.trim() 
                    });
                  
                  if (error) {
                    console.error('Error inserting report:', error);
                    toast({ 
                      title: 'Failed to submit report', 
                      description: error.message, 
                      variant: 'destructive' 
                    });
                  } else {
                    console.log('Report submitted successfully');
                    toast({ 
                      title: 'Report submitted', 
                      description: 'Thank you for your report' 
                    });
                    setReportReason('');
                    setReportOpen(false);
                  }
                } catch (err: any) {
                  console.error('Unexpected error:', err);
                  toast({ 
                    title: 'Error', 
                    description: 'Something went wrong', 
                    variant: 'destructive' 
                  });
                }
              }}>Submit</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Post Detail Dialog */}
      <Dialog open={postDetailOpen} onOpenChange={setPostDetailOpen}>
        {postDetailOpen && (
          <div 
            className="fixed inset-0 z-[9999] bg-black/60" 
            style={{
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)'
            }}
          />
        )}
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto z-[10000] bg-background/95 backdrop-blur-sm" style={{zIndex: 10000}}>
          {selectedPost && (
            <PostTranslator post={selectedPost}>
              {(translatedPost, isTranslating) => (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Badge variant="secondary">
                        {t(CATEGORY_LABELS[translatedPost.category as keyof typeof CATEGORY_LABELS])}
                      </Badge>
                      {translatedPost.title}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 relative">
                    {isTranslating && (
                      <div className="absolute top-2 right-2 z-10">
                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                    {/* Media Section */}
                    {(translatedPost.image_url || translatedPost.video_url) && (
                      <div className="w-full">
                        {translatedPost.video_url ? (
                          <video
                            src={translatedPost.video_url}
                            controls
                            className="w-full max-h-96 object-contain rounded-lg"
                          />
                        ) : (
                          <img
                            src={translatedPost.image_url}
                            alt={translatedPost.title}
                            className="w-full max-h-96 object-contain rounded-lg"
                          />
                        )}
                      </div>
                    )}
                    
                    {/* Content Section */}
                    <div className="space-y-4">
                      {translatedPost.content && (
                        <div>
                          <h3 className="font-semibold mb-2">{t('Description')}</h3>
                          <p className="text-muted-foreground whitespace-pre-wrap">{translatedPost.content}</p>
                        </div>
                      )}
                      
                      {/* Metadata */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Clock className="h-4 w-4" />
                            <span>{formatDate(translatedPost.created_at, language)}</span>
                          </div>
                          {translatedPost.location_name && (
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="h-4 w-4" />
                              <span>{translatedPost.location_name}</span>
                            </div>
                          )}
                        </div>
                        <div className="space-y-2">
                          <div className="text-sm">
                            <span className="font-medium">{t('Reported by')}:</span> {translatedPost.author_name || getUserName(translatedPost)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </PostTranslator>
          )}
        </DialogContent>
      </Dialog>

      <CreatePostDialog 
        open={createPostOpen}
        onOpenChange={setCreatePostOpen}
        onPostCreated={() => {
          fetchPosts();
          setCreatePostOpen(false);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Post</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this post? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Post Reports Dialog (Admin only) */}
      <PostReportsDialog
        open={reportsDialogOpen}
        onOpenChange={setReportsDialogOpen}
        postId={reportsPostId}
        postTitle={reportsPostTitle}
      />
      
      {/* Auth Status Indicator */}
      <AuthStatusIndicator />
      
      {/* Offline Posts Indicator */}
      <OfflinePostsIndicator />
    </div>
  );
};

export default Home;