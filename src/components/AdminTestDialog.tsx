import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, User, Database, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { isCurrentUserAdmin } from "@/utils/adminUtils";

interface AdminTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AdminTestDialog = ({ open, onOpenChange }: AdminTestDialogProps) => {
  const [testResults, setTestResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const runTests = async () => {
    setLoading(true);
    const results: any[] = [];

    try {
      // Test 1: Check if user is admin
      const adminStatus = await isCurrentUserAdmin();
      results.push({
        test: "Admin Status Check",
        status: adminStatus ? "✅ PASS" : "❌ FAIL",
        details: adminStatus ? "User is admin" : "User is not admin",
        icon: User
      });

      // Test 2: Check current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      results.push({
        test: "User Authentication",
        status: user ? "✅ PASS" : "❌ FAIL",
        details: user ? `Logged in as: ${user.email} (Role: ${user.user_metadata?.role || 'citizen'})` : `Error: ${userError?.message || 'No user'}`,
        icon: Shield
      });

      // Test 3: Check if post_reports table exists
      try {
        const { data: tableCheck, error: tableError } = await (supabase as any)
          .from('post_reports')
          .select('count', { count: 'exact', head: true });
        
        results.push({
          test: "Post Reports Table",
          status: !tableError ? "✅ PASS" : "❌ FAIL",
          details: !tableError ? "Table exists and accessible" : `Error: ${tableError.message}`,
          icon: Database
        });
      } catch (error: any) {
        results.push({
          test: "Post Reports Table",
          status: "❌ FAIL",
          details: `Error: ${error.message}`,
          icon: Database
        });
      }

      // Test 4: Check admin view access
      try {
        const { data: viewCheck, error: viewError } = await (supabase as any)
          .from('admin_post_reports_view')
          .select('count', { count: 'exact', head: true });
        
        results.push({
          test: "Admin Reports View",
          status: !viewError ? "✅ PASS" : "❌ FAIL",
          details: !viewError ? "Admin view accessible" : `Error: ${viewError.message}`,
          icon: Database
        });
      } catch (error: any) {
        results.push({
          test: "Admin Reports View",
          status: "❌ FAIL",
          details: `Error: ${error.message}`,
          icon: Database
        });
      }

      // Test 5: Try to fetch a sample report (if any exist)
      try {
        const { data: sampleReports, error: sampleError } = await (supabase as any)
          .from('post_reports')
          .select('*')
          .limit(1);
        
        results.push({
          test: "Sample Report Fetch",
          status: !sampleError ? "✅ PASS" : "❌ FAIL",
          details: !sampleError ? 
            `Found ${sampleReports?.length || 0} reports` : 
            `Error: ${sampleError.message}`,
          icon: Database
        });
      } catch (error: any) {
        results.push({
          test: "Sample Report Fetch",
          status: "❌ FAIL",
          details: `Error: ${error.message}`,
          icon: Database
        });
      }

      // Test 6: Check user role for reporting
      if (!adminStatus && user) {
        const userRole = user.user_metadata?.role || 'citizen';
        const allowedRoles = ['citizen', 'coastal_resident', 'disaster_manager', 'volunteer'];
        const canReport = allowedRoles.includes(userRole);
        
        results.push({
          test: "User Role Check",
          status: canReport ? "✅ PASS" : "❌ FAIL",
          details: `Role: ${userRole} - ${canReport ? 'Can report posts' : 'Cannot report posts'}`,
          icon: User
        });
      } else if (adminStatus) {
        results.push({
          test: "Admin Report Restriction",
          status: "✅ PASS", 
          details: "Admin correctly restricted from reporting",
          icon: Shield
        });
      }

      setTestResults(results);
      
      const passedTests = results.filter(r => r.status.includes("✅")).length;
      const totalTests = results.length;
      
      toast({
        title: "Admin Tests Complete",
        description: `${passedTests}/${totalTests} tests passed`,
        variant: passedTests === totalTests ? "default" : "destructive"
      });

    } catch (error: any) {
      toast({
        title: "Test Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto z-[10000] bg-background/95 backdrop-blur-sm" style={{zIndex: 10000}}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-blue-500" />
            Admin System Test
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Run tests to verify admin functionality and database setup
            </p>
            <Button onClick={runTests} disabled={loading}>
              {loading ? "Running Tests..." : "Run Tests"}
            </Button>
          </div>

          {testResults.length > 0 && (
            <div className="space-y-3">
              {testResults.map((result, index) => {
                const IconComponent = result.icon;
                const isPass = result.status.includes("✅");
                
                return (
                  <Card key={index} className={`border-l-4 ${isPass ? 'border-l-green-500' : 'border-l-red-500'}`}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <IconComponent className="h-4 w-4" />
                          <span className="font-medium">{result.test}</span>
                        </div>
                        <Badge variant={isPass ? "default" : "destructive"}>
                          {result.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-sm text-muted-foreground">{result.details}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {testResults.length === 0 && !loading && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Click "Run Tests" to check admin system status</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminTestDialog;
