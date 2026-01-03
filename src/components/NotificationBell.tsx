import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import NotificationInbox from "./NotificationInbox";

const NotificationBell = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuthAndFetchCount();
    
    // Set up real-time subscription for notifications
    const channel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications'
        },
        (payload) => {
          console.log('🔔 Real-time notification change detected:', payload.eventType, payload.new);
          // Refresh unread count when notifications change
          setTimeout(() => fetchUnreadCount(), 500); // Small delay to ensure DB is updated
        }
      )
      .subscribe();

    console.log('📡 Real-time subscription set up for notifications');

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const checkAuthAndFetchCount = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setIsAuthenticated(true);
        fetchUnreadCount();
      } else {
        setIsAuthenticated(false);
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      setIsAuthenticated(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { count, error } = await (supabase as any)
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('read', false);

      if (error) throw error;

      setUnreadCount(count || 0);
    } catch (error: any) {
      console.error('Error fetching unread count:', error);
      
      // If notifications table doesn't exist, set count to 0 silently
      if (error.message?.includes('relation "notifications" does not exist')) {
        console.warn('Notifications table not found. Please run the SQL setup script.');
        setUnreadCount(0);
      }
    }
  };

  const handleBellClick = () => {
    setInboxOpen(true);
  };

  // Don't render if user is not authenticated
  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      <div className="relative">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBellClick}
          className="relative p-2 hover:bg-accent"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs font-bold min-w-[20px]"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </div>

      <NotificationInbox
        open={inboxOpen}
        onOpenChange={setInboxOpen}
        unreadCount={unreadCount}
        onUnreadCountChange={setUnreadCount}
      />
    </>
  );
};

export default NotificationBell;
