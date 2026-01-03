import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, AlertTriangle, Info, CheckCircle, X, Trash2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  location?: string;
  read: boolean;
  created_at: string;
}

interface NotificationInboxProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unreadCount: number;
  onUnreadCountChange: (count: number) => void;
}

const NotificationInbox = ({ open, onOpenChange, unreadCount, onUnreadCountChange }: NotificationInboxProps) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('No user found for notifications');
        return;
      }

      console.log('Fetching notifications for user:', user.id, user.email);

      const { data, error } = await (supabase as any)
        .from('notifications')
        .select('id, user_id, title, message, type, location, read, created_at, updated_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      console.log('Notifications query result:', { 
        success: !error, 
        count: data?.length || 0, 
        data: data?.slice(0, 3), // Show first 3 for debugging
        error 
      });

      if (error) {
        console.error('Database error fetching notifications:', error);
        throw error;
      }

      const notifications = data || [];
      setNotifications(notifications);
      
      // Update unread count
      const unreadCount = notifications.filter(n => !n.read).length;
      onUnreadCountChange(unreadCount);
      
      console.log('✅ Notifications loaded successfully:', {
        total: notifications.length,
        unread: unreadCount,
        emergency_alerts: notifications.filter(n => n.type === 'emergency_alert').length
      });

    } catch (error: any) {
      console.error('Error fetching notifications:', error);
      
      // Provide specific error messages based on the error type
      let errorMessage = "Failed to load notifications";
      
      if (error.message?.includes('relation "notifications" does not exist')) {
        errorMessage = "Notifications table not found. Please run the SQL setup script.";
      } else if (error.message?.includes('permission denied')) {
        errorMessage = "Permission denied. Please check RLS policies.";
      } else if (error.message?.includes('JWT')) {
        errorMessage = "Authentication error. Please sign in again.";
      } else if (error.message) {
        errorMessage = `Database error: ${error.message}`;
      }
      
      toast({
        title: "Error Loading Notifications",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: number) => {
    try {
      const { error } = await (supabase as any)
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );

      // Update unread count
      const newUnreadCount = notifications.filter(n => n.id !== notificationId && !n.read).length;
      onUnreadCountChange(newUnreadCount);

    } catch (error: any) {
      console.error('Error marking as read:', error);
    }
  };

  const markAsUnread = async (notificationId: number) => {
    try {
      const { error } = await (supabase as any)
        .from('notifications')
        .update({ read: false })
        .eq('id', notificationId);

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: false } : n)
      );

      // Update unread count
      const newUnreadCount = notifications.filter(n => n.id !== notificationId || !n.read).length + 1;
      onUnreadCountChange(newUnreadCount);

    } catch (error: any) {
      console.error('Error marking as unread:', error);
    }
  };

  const deleteNotification = async (notificationId: number) => {
    try {
      const { error } = await (supabase as any)
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;

      // Update local state
      const deletedNotification = notifications.find(n => n.id === notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));

      // Update unread count if deleted notification was unread
      if (deletedNotification && !deletedNotification.read) {
        onUnreadCountChange(unreadCount - 1);
      }

      toast({
        title: "Deleted",
        description: "Notification deleted successfully"
      });

    } catch (error: any) {
      console.error('Error deleting notification:', error);
      toast({
        title: "Error",
        description: "Failed to delete notification",
        variant: "destructive"
      });
    }
  };

  const markAllAsRead = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await (supabase as any)
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);

      if (error) throw error;

      // Update local state
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      onUnreadCountChange(0);

      toast({
        title: "Success",
        description: "All notifications marked as read"
      });

    } catch (error: any) {
      console.error('Error marking all as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'emergency_alert':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getNotificationTypeColor = (type: string) => {
    switch (type) {
      case 'emergency_alert':
        return 'destructive';
      case 'info':
        return 'default';
      case 'success':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor(diffInHours * 60);
      return `${diffInMinutes} min ago`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)} hours ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <div 
          className="fixed inset-0 z-[9999] bg-black/60" 
          style={{
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)'
          }}
        />
      )}
      <DialogContent className="max-w-2xl max-h-[80vh] z-[10000] bg-background/95 backdrop-blur-sm" style={{zIndex: 10000}}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {unreadCount}
                </Badge>
              )}
            </DialogTitle>
            {notifications.length > 0 && unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={markAllAsRead}>
                Mark All Read
              </Button>
            )}
          </div>
        </DialogHeader>
        
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground mt-2">Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium">No notifications</p>
              <p className="text-muted-foreground">You're all caught up!</p>
            </div>
          ) : (
            <ScrollArea className="max-h-[50vh]">
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 rounded-lg border transition-colors ${
                      !notification.read 
                        ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800' 
                        : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {getNotificationIcon(notification.type)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className={`font-medium text-sm ${!notification.read ? 'font-semibold' : ''}`}>
                            {notification.title}
                          </h4>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Badge variant={getNotificationTypeColor(notification.type) as any} className="text-xs">
                              {notification.type.replace('_', ' ').toUpperCase()}
                            </Badge>
                            {!notification.read && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            )}
                          </div>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-2">
                          {notification.message}
                        </p>
                        
                        {notification.location && (
                          <p className="text-xs text-muted-foreground mb-2">
                            📍 {notification.location}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            {formatDate(notification.created_at)}
                          </span>
                          
                          <div className="flex items-center gap-1">
                            {notification.read ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAsUnread(notification.id)}
                                className="h-6 px-2 text-xs"
                              >
                                <Mail className="h-3 w-3 mr-1" />
                                Unread
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAsRead(notification.id)}
                                className="h-6 px-2 text-xs"
                              >
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Read
                              </Button>
                            )}
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteNotification(notification.id)}
                              className="h-6 px-2 text-xs text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NotificationInbox;
