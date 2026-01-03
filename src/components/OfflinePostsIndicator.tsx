import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WifiOff, Wifi, Clock, Loader2, RefreshCw, Trash2, AlertCircle, CheckCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/utils/dateUtils";
import useSyncStatus from '@/hooks/useSyncStatus';
import useNetworkStatus from '@/hooks/useNetworkStatus';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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

const OfflinePostsIndicator = () => {
  const { t, language } = useLanguage();
  const { isOnline } = useNetworkStatus();
  const { syncStatus, offlinePosts, forceSync, clearOfflinePosts } = useSyncStatus();
  const [clearDialogOpen, setClearDialogOpen] = React.useState(false);
  const [expandedPosts, setExpandedPosts] = React.useState(false);

  // Don't show anything if there are no offline posts
  if (offlinePosts.length === 0 && !syncStatus.isSyncing) {
    return null;
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'syncing':
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'synced':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return t('Pending');
      case 'syncing':
        return t('Syncing...');
      case 'synced':
        return t('Synced');
      case 'failed':
        return t('Failed');
      default:
        return status;
    }
  };

  return (
    <>
      {/* Floating Sync Status Bar */}
      <div className="fixed bottom-4 right-4 z-50 max-w-sm">
        <Card className="shadow-lg border-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                {isOnline ? (
                  <Wifi className="h-4 w-4 text-green-500" />
                ) : (
                  <WifiOff className="h-4 w-4 text-orange-500" />
                )}
                {isOnline ? t('Online') : t('Offline')}
              </CardTitle>
              {offlinePosts.length > 0 && (
                <Badge variant={isOnline ? "default" : "secondary"}>
                  {offlinePosts.length} {t('pending')}
                </Badge>
              )}
            </div>
          </CardHeader>
          
          {(offlinePosts.length > 0 || syncStatus.isSyncing) && (
            <CardContent className="pt-0 space-y-3">
              {/* Sync Status */}
              {syncStatus.isSyncing && (
                <div className="flex items-center gap-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{syncStatus.message}</span>
                </div>
              )}

              {/* Action Buttons */}
              {offlinePosts.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExpandedPosts(!expandedPosts)}
                    className="flex-1"
                  >
                    {expandedPosts ? t('Hide') : t('Show')} {t('Posts')}
                  </Button>
                  
                  {isOnline && !syncStatus.isSyncing && (
                    <Button
                      size="sm"
                      onClick={forceSync}
                      className="flex items-center gap-1"
                    >
                      <RefreshCw className="h-3 w-3" />
                      {t('Sync Now')}
                    </Button>
                  )}
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setClearDialogOpen(true)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              )}

              {/* Expanded Posts List */}
              {expandedPosts && offlinePosts.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {offlinePosts.map((post) => (
                    <div
                      key={post.id}
                      className="p-2 bg-muted rounded-lg space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {post.data.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t(CATEGORY_LABELS[post.data.category as keyof typeof CATEGORY_LABELS])}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(post.status)}
                          <span className="text-xs">{getStatusText(post.status)}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{formatDate(new Date(post.timestamp).toISOString(), language)}</span>
                        {post.error && (
                          <span className="text-red-500">
                            {post.retryCount}/{3} retries
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          )}
        </Card>
      </div>

      {/* Clear Confirmation Dialog */}
      <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Clear Offline Posts')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('Are you sure you want to clear all offline posts? This action cannot be undone and the posts will not be synced.')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                clearOfflinePosts();
                setClearDialogOpen(false);
                toast({
                  title: t('Offline posts cleared'),
                  description: t('All offline posts have been removed'),
                });
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('Clear All')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default OfflinePostsIndicator;
