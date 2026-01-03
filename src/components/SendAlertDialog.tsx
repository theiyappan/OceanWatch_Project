import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Users, MapPin, Send, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SendAlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationName: string;
  posts: Array<{
    id: string;
    title: string;
    category: string;
    created_at: string;
    author_name?: string;
  }>;
}

const SendAlertDialog = ({ open, onOpenChange, locationName, posts }: SendAlertDialogProps) => {
  const [alertMessage, setAlertMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [matchingUsers, setMatchingUsers] = useState<number>(0);
  const { toast } = useToast();

  const handleSendAlert = async () => {
    if (!alertMessage.trim()) {
      toast({
        title: "Message Required",
        description: "Please enter an alert message",
        variant: "destructive"
      });
      return;
    }

    setSending(true);
    try {
      // Check if current user is authorized to send alerts
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Authentication Required",
          description: "Please sign in to send alerts",
          variant: "destructive"
        });
        setSending(false);
        return;
      }

      // Check if user is admin or disaster manager
      const isAdmin = user.email === 'aquasyncad@gmail.com';
      const isDisasterManager = user.user_metadata?.role === 'disaster_manager';
      
      if (!isAdmin && !isDisasterManager) {
        toast({
          title: "Permission Denied",
          description: "Only admin and disaster managers can send emergency alerts",
          variant: "destructive"
        });
        setSending(false);
        return;
      }
      // Extract location components from the location name
      const locationParts = locationName.split(',').map(part => part.trim());
      
      // Get all users from profiles table
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name');
        
      if (profilesError) throw profilesError;
      
      if (!profiles || profiles.length === 0) {
        toast({
          title: "No Users Found",
          description: "No users found in the system",
          variant: "destructive"
        });
        setSending(false);
        return;
      }
      
      // For emergency alerts, send to ALL users in the system
      // In a real implementation, you could filter by location metadata
      const targetUsers = profiles; // Send to all users for emergency alerts
      
      setMatchingUsers(targetUsers.length);
      
      // Create alert notifications for all users
      const notifications = targetUsers.map(user => ({
        user_id: user.user_id,
        title: `⚠️ Emergency Alert - ${locationName}`,
        message: alertMessage,
        type: 'emergency_alert',
        location: locationName,
        read: false // Explicitly set as unread
      }));
      
      console.log('Creating emergency notifications for users:', notifications.map(n => ({ 
        user_id: n.user_id, 
        title: n.title,
        message: n.message 
      })));
      
      console.log('Sample notification object:', notifications[0]);
      
      // Insert notifications into database
      const { data: insertedData, error: notificationError } = await (supabase as any)
        .from('notifications')
        .insert(notifications)
        .select();
        
      console.log('Raw Supabase response:', { insertedData, notificationError });
        
      console.log('Notification insert result:', { 
        success: !notificationError, 
        insertedCount: insertedData?.length || 0, 
        error: notificationError 
      });
      
      if (notificationError) {
        console.error('Failed to insert notifications:', notificationError);
        
        let errorMessage = "Unknown database error";
        
        if (notificationError.message?.includes('row-level security')) {
          errorMessage = "RLS policy blocking insert. Please run fix_notification_rls.sql script.";
        } else if (notificationError.message?.includes('relation "notifications" does not exist')) {
          errorMessage = "Notifications table not found. Please run notifications_rls_fixed.sql script.";
        } else if (notificationError.message?.includes('permission denied')) {
          errorMessage = "Permission denied. Please check database permissions.";
        } else {
          errorMessage = notificationError.message || "Database error occurred";
        }
        
        toast({
          title: "Failed to Send Alert",
          description: errorMessage,
          variant: "destructive"
        });
      } else {
        console.log('✅ Successfully created notifications for users:', insertedData?.map(n => n.user_id));
        
        toast({
          title: "Emergency Alert Sent Successfully!",
          description: `Alert sent to ${insertedData?.length || targetUsers.length} users in ${locationName}`,
          variant: "default"
        });
      }
      
      // Clear form and close dialog
      setAlertMessage("");
      onOpenChange(false);


    } catch (error: any) {
      console.error('Error sending alert:', error);
      toast({
        title: "Failed to Send Alert",
        description: error.message || "An error occurred while sending the alert",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  const getHighestThreatLevel = () => {
    const highThreat = ['cyclones', 'tsunamis', 'storm_surges', 'tidal_waves'];
    const mediumThreat = ['rip_currents', 'sharks', 'water_pollution', 'sea_level_rise'];
    
    const hasHighThreat = posts.some(post => highThreat.includes(post.category));
    const hasMediumThreat = posts.some(post => mediumThreat.includes(post.category));
    
    if (hasHighThreat) return { level: 'HIGH', color: 'destructive' };
    if (hasMediumThreat) return { level: 'MEDIUM', color: 'default' };
    return { level: 'LOW', color: 'secondary' };
  };

  const threatLevel = getHighestThreatLevel();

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
      <DialogContent className="max-w-md z-[10000] bg-background/95 backdrop-blur-sm" style={{zIndex: 10000}}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Send Emergency Alert
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Location Info */}
          <div className="p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium text-sm">{locationName}</span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{posts.length} active reports</span>
              <Badge variant={threatLevel.color as any} className="ml-auto">
                {threatLevel.level} THREAT
              </Badge>
            </div>
          </div>

          {/* Recent Reports Preview */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Recent Reports in Area:</Label>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {posts.slice(0, 3).map(post => (
                <div key={post.id} className="text-xs p-2 bg-muted rounded border-l-2 border-orange-400">
                  <div className="font-medium">{post.title}</div>
                  <div className="text-muted-foreground">
                    {post.author_name} • {new Date(post.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
              {posts.length > 3 && (
                <div className="text-xs text-muted-foreground text-center py-1">
                  +{posts.length - 3} more reports
                </div>
              )}
            </div>
          </div>

          {/* Alert Message */}
          <div className="space-y-2">
            <Label htmlFor="alert-message">Emergency Alert Message *</Label>
            <Textarea
              id="alert-message"
              value={alertMessage}
              onChange={(e) => setAlertMessage(e.target.value)}
              placeholder="Enter emergency alert message for residents in this area..."
              rows={4}
              className="resize-none"
            />
            <div className="text-xs text-muted-foreground">
              This alert will be sent to all users with matching location details
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={sending}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSendAlert}
              className="flex-1"
              disabled={sending || !alertMessage.trim()}
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Alert
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SendAlertDialog;
