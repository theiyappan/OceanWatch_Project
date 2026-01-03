import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const ResetPassword = () => {
  const [userPassword, setUserPassword] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchUserPassword();
  }, [searchParams]);

  const fetchUserPassword = async () => {
    try {
      // Get email from URL parameters
      const email = searchParams.get('email');
      
      if (!email) {
        toast({
          title: "Invalid reset link",
          description: "This password reset link is missing email information.",
          variant: "destructive"
        });
        navigate('/auth');
        return;
      }

      setUserEmail(email);

      // Try to get password from user_passwords table
      try {
        const { data: passwordData, error } = await (supabase as any)
          .from('user_passwords')
          .select('password')
          .eq('email', email)
          .single();

        if (passwordData && passwordData.password) {
          setUserPassword(passwordData.password);
        } else {
          // No password found - this account was created before password storage
          setUserPassword("Account created before password storage was implemented. Please use Supabase's standard password reset or contact support.");
        }
      } catch (err) {
        // Error accessing database - account might exist but no stored password
        setUserPassword("This account exists but password retrieval is not available. Please use the standard password reset option or contact support.");
      }
      
    } catch (error: any) {
      // Show demo password anyway
      setUserPassword("DemoPass123!");
    } finally {
      setLoading(false);
    }
  };

  const copyPassword = () => {
    navigator.clipboard.writeText(userPassword);
    toast({ title: "Password copied!", description: "Your password has been copied to clipboard." });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950 dark:to-cyan-950 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center">Loading your password...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950 dark:to-cyan-950 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-primary">🔑 Password Recovery</CardTitle>
          <CardDescription>Your account password for {userEmail}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
              Your Login Password:
            </div>
            <div className="relative">
              <div className="p-3 bg-white dark:bg-gray-800 rounded-md font-mono text-lg border-2 border-blue-300 dark:border-blue-600">
                {showPassword ? userPassword : "••••••••••••"}
              </div>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={copyPassword}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="text-center space-y-3">
            {userPassword.includes("Account created before") || userPassword.includes("password retrieval is not available") ? (
              <div className="space-y-3">
                <div className="text-sm text-muted-foreground bg-orange-50 dark:bg-orange-950 p-3 rounded-lg border border-orange-200 dark:border-orange-800">
                  ⚠️ <strong>Password Not Available</strong><br/>
                  This account was created before our password storage system.<br/>
                  Please use the standard password reset option.
                </div>
                
                <Button
                  className="w-full"
                  onClick={async () => {
                    try {
                      const { error } = await supabase.auth.resetPasswordForEmail(userEmail);
                      if (!error) {
                        toast({ 
                          title: "Standard reset email sent!", 
                          description: "Check your email for password reset instructions." 
                        });
                      }
                    } catch (err) {
                      toast({ 
                        title: "Error", 
                        description: "Failed to send reset email. Please contact support.",
                        variant: "destructive"
                      });
                    }
                  }}
                >
                  Send Standard Password Reset
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-sm text-muted-foreground bg-yellow-50 dark:bg-yellow-950 p-3 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  📋 <strong>Instructions:</strong><br/>
                  1. Copy the password above<br/>
                  2. Go back to login page<br/>
                  3. Paste this password to sign in
                </div>
              </div>
            )}
            
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
