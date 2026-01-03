import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, User, Clock, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { isCurrentUserAdmin } from "@/utils/adminUtils";

interface PostReport {
  id: string;
  post_id: string;
  user_id: string;
  reason: string;
  created_at: string;
  reporter_name?: string;
}

interface PostReportsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postId: string | null;
  postTitle?: string;
}

const PostReportsDialog = ({ open, onOpenChange, postId, postTitle }: PostReportsDialogProps) => {
  const [reports, setReports] = useState<PostReport[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open && postId) {
      fetchReports();
    }
  }, [open, postId]);

  const fetchReports = async () => {
    if (!postId) return;
    
    setLoading(true);
    try {
      console.log('Fetching reports for post:', postId);
      
      // First try to use the admin view for better data
      const { data: adminViewData, error: adminViewError } = await (supabase as any)
        .from('admin_post_reports_view')
        .select('*')
        .eq('post_id', postId)
        .order('reported_at', { ascending: false });

      console.log('Admin view result:', { adminViewData, adminViewError });

      if (!adminViewError) {
        // Admin view worked, use the data (even if empty)
        if (adminViewData && adminViewData.length > 0) {
          const formattedReports = adminViewData.map((report: any) => ({
            id: report.report_id,
            post_id: report.post_id,
            user_id: report.reporter_user_id,
            reason: report.reason,
            created_at: report.reported_at,
            reporter_name: report.reporter_name
          }));
          console.log('Formatted reports from admin view:', formattedReports);
          setReports(formattedReports as unknown as PostReport[]);
        } else {
          console.log('Admin view worked but no reports found');
          setReports([]);
        }
        return;
      } else {
        console.log('Admin view failed, trying direct table access:', adminViewError);
      }
      
      // If admin view has no data or fails, try direct table access

      console.log('Trying direct table access...');
      const { data: reportsData, error: reportsError } = await (supabase as any)
        .from('post_reports')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: false });
        
      console.log('Direct table result:', { reportsData, reportsError });

      if (reportsError) {
        console.error('Database error:', reportsError);
        
        // If table doesn't exist, show helpful message
        if (reportsError.message?.includes('relation') && reportsError.message?.includes('does not exist')) {
          console.warn('Database table/view does not exist.');
          setReports([]);
          toast({
            title: "Setup Required",
            description: "Post reports system needs to be set up. Please run the SQL setup script in Supabase.",
            variant: "destructive",
          });
          return;
        }
        
        // If permission denied, it might be RLS policy issue
        if (reportsError.message?.includes('permission denied') || reportsError.message?.includes('RLS')) {
          console.warn('Permission denied - checking if user is admin...');
          const isAdminUser = await isCurrentUserAdmin();
          console.log('Is admin user:', isAdminUser);
          
          if (!isAdminUser) {
            toast({
              title: "Access Denied",
              description: "Only admin users can view reports.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Database Access Issue",
              description: "RLS policies may need adjustment. Check Supabase settings.",
              variant: "destructive",
            });
          }
          setReports([]);
          return;
        }
        
        throw reportsError;
      }

      if (!reportsData || reportsData.length === 0) {
        console.log('No reports found in direct table query');
        setReports([]);
        return;
      }

      // Get unique reporter IDs
      const reporterIds = [...new Set(reportsData.map((report: any) => report.user_id as string))];

      // Fetch profiles for reporters
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name')
        .in('user_id', reporterIds as string[]);

      // Create a map of user_id to profile for quick lookup
      const profilesMap = new Map();
      if (profilesData) {
        profilesData.forEach(profile => {
          profilesMap.set(profile.user_id, profile);
        });
      }

      // Combine reports with reporter information
      const reportsWithReporters = reportsData.map((report: any) => {
        const profile = profilesMap.get(report.user_id);
        let reporter_name = 'Anonymous User';
        
        if (profile) {
          const firstName = profile.first_name || '';
          const lastName = profile.last_name || '';
          const fullName = `${firstName} ${lastName}`.trim();
          reporter_name = fullName || 'Anonymous User';
        }

        return {
          ...report,
          reporter_name
        };
      });

      console.log('Final reports with reporters:', reportsWithReporters);
      setReports(reportsWithReporters as unknown as PostReport[]);
    } catch (error: unknown) {
      console.error("Reports fetch error:", error);
      
      // Provide more specific error messages
      let errorMessage = 'Unknown error';
      if (error instanceof Error) {
        if (error.message.includes('relation') && error.message.includes('does not exist')) {
          errorMessage = 'Reports system not set up. Please run the SQL setup script.';
        } else if (error.message.includes('permission denied') || error.message.includes('RLS')) {
          errorMessage = 'Permission denied. Please check admin access or RLS policies.';
        } else if (error.message.includes('JWT')) {
          errorMessage = 'Authentication error. Please log in again.';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Error",
        description: `Failed to fetch reports: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDismissReport = async (reportId: string) => {
    try {
      const { error } = await (supabase as any)
        .from('post_reports')
        .delete()
        .eq('id', reportId);

      if (error) throw error;

      toast({ title: 'Report dismissed successfully' });
      fetchReports(); // Refresh the reports list
    } catch (error: unknown) {
      toast({ 
        title: 'Failed to dismiss report', 
        description: error instanceof Error ? error.message : 'Unknown error', 
        variant: 'destructive' 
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto z-[10000] bg-background/95 backdrop-blur-sm" style={{zIndex: 10000}}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Reports for: {postTitle || 'Post'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-8">Loading reports...</div>
          ) : reports.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No reports found for this post.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  {reports.length} Report{reports.length !== 1 ? 's' : ''} found
                </div>
              </div>
              
              {reports.map((report) => (
                <Card key={report.id} className="border-l-4 border-l-orange-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <User className="h-4 w-4" />
                          <span>Reported by: {report.reporter_name}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>{formatDate(report.created_at)}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDismissReport(report.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Reason:</div>
                      <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                        {report.reason}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PostReportsDialog;
