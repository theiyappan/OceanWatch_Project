import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const TestNotification = () => {
  const [creating, setCreating] = useState(false);
  const { toast } = useToast();

  const createTestNotification = async () => {
    setCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Error",
          description: "Please sign in first",
          variant: "destructive"
        });
        return;
      }

      console.log('Creating test notification for user:', user.id, user.email);

      const testNotification = {
        user_id: user.id,
        title: "🧪 Test Notification",
        message: "This is a test notification to verify the system is working.",
        type: "info",
        location: "Test Location",
        read: false
      };

      const { data, error } = await (supabase as any)
        .from('notifications')
        .insert([testNotification])
        .select();

      console.log('Test notification result:', { data, error });

      if (error) {
        throw error;
      }

      toast({
        title: "Test Notification Created",
        description: "Check your notification bell to see if it appears!",
        variant: "default"
      });

    } catch (error: any) {
      console.error('Error creating test notification:', error);
      toast({
        title: "Failed to Create Test Notification",
        description: error.message || "Unknown error",
        variant: "destructive"
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="p-4 border rounded-lg bg-muted/50">
      <h3 className="font-medium mb-2">🧪 Test Notifications</h3>
      <p className="text-sm text-muted-foreground mb-3">
        Create a test notification for yourself to debug the system
      </p>
      <Button 
        onClick={createTestNotification} 
        disabled={creating}
        variant="outline"
        size="sm"
      >
        {creating ? "Creating..." : "Create Test Notification"}
      </Button>
    </div>
  );
};

export default TestNotification;
