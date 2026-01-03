import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { User, Key, Eye, EyeOff } from "lucide-react";
import Header from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { isCurrentUserAdmin } from "@/utils/adminUtils";

const Profile = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [postCount, setPostCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Change password states
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [confirmPasswordChangeOpen, setConfirmPasswordChangeOpen] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false
  });
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    gender: "",
    dateOfBirth: "",
    role: "",
    address: "",
    state: "",
    city: "",
    pincode: "",
    email: "",
  });

  const { toast } = useToast();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        
        // Check if user is admin
        const adminStatus = await isCurrentUserAdmin();
        setIsAdmin(adminStatus);
        
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        const role = (user.user_metadata as any)?.role || "";
        const address = (user.user_metadata as any)?.address || "";
        const state = (user.user_metadata as any)?.state || "";
        const city = (user.user_metadata as any)?.city || "";
        const pincode = (user.user_metadata as any)?.pincode || "";

        setFormData({
          firstName: (profile as any)?.first_name || "",
          lastName: (profile as any)?.last_name || "",
          gender: (profile as any)?.gender || "",
          dateOfBirth: (profile as any)?.date_of_birth || "",
          role,
          address,
          state,
          city,
          pincode,
          email: user.email || "",
        });

        // Only fetch post count for non-admin users
        if (!adminStatus) {
          const { count } = await supabase
            .from('posts')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id);

          setPostCount(count || 0);
        }
      } catch (e: any) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleChange = (key: string, value: string) => setFormData(prev => ({ ...prev, [key]: value }));

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Update profiles table
      const { error: pErr } = await supabase.from('profiles').upsert({
        user_id: user.id,
        first_name: formData.firstName || null,
        last_name: formData.lastName || null,
        gender: formData.gender || null,
        date_of_birth: formData.dateOfBirth || null,
      }, { onConflict: 'user_id' });
      if (pErr) throw pErr;

      // Update user metadata with role and address
      const { error: uErr } = await supabase.auth.updateUser({
        data: { 
          role: formData.role || null, 
          address: formData.address || null,
          state: formData.state || null,
          city: formData.city || null,
          pincode: formData.pincode || null
        }
      });
      if (uErr) throw uErr;

      toast({ title: 'Profile updated', description: 'Your profile has been saved.' });
      
      // Refresh the page after successful save
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (e: any) {
      toast({ title: 'Failed to save', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
  };

  const togglePasswordVisibility = (field: 'old' | 'new' | 'confirm') => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleClosePasswordDialog = () => {
    setChangePasswordOpen(false);
    setConfirmPasswordChangeOpen(false);
    setPasswordData({ oldPassword: "", newPassword: "", confirmPassword: "" });
    setShowPasswords({ old: false, new: false, confirm: false });
  };

  const validatePasswordChange = () => {
    const { oldPassword, newPassword, confirmPassword } = passwordData;
    
    if (!oldPassword || !newPassword || !confirmPassword) {
      toast({ title: 'Error', description: 'All password fields are required.', variant: 'destructive' });
      return false;
    }
    
    if (oldPassword === newPassword) {
      toast({ title: 'Error', description: 'New password cannot be the same as old password.', variant: 'destructive' });
      return false;
    }
    
    if (newPassword !== confirmPassword) {
      toast({ title: 'Error', description: 'New password and confirm password do not match.', variant: 'destructive' });
      return false;
    }
    
    if (newPassword.length < 6) {
      toast({ title: 'Error', description: 'New password must be at least 6 characters long.', variant: 'destructive' });
      return false;
    }
    
    return true;
  };

  const handleChangePassword = () => {
    if (validatePasswordChange()) {
      setConfirmPasswordChangeOpen(true);
    }
  };

  const confirmChangePassword = async () => {
    setPwdLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) throw new Error('User email not found');

      // Update password using Supabase auth
      const { error } = await supabase.auth.updateUser({
        password: passwordData.newPassword
      });

      if (error) throw error;

      // Immediately close all dialogs and reset form
      setConfirmPasswordChangeOpen(false);
      setChangePasswordOpen(false);
      setPasswordData({ oldPassword: "", newPassword: "", confirmPassword: "" });
      setShowPasswords({ old: false, new: false, confirm: false });
      
      // Show success message after closing
      toast({ title: 'Success', description: 'Password changed successfully.' });
      
    } catch (error: any) {
      // Close confirmation dialog but keep main dialog open for retry
      setConfirmPasswordChangeOpen(false);
      toast({ 
        title: 'Error', 
        description: error.message || 'Failed to change password.', 
        variant: 'destructive' 
      });
    } finally {
      setPwdLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header currentTime={currentTime} />
        <div className="container mx-auto px-4 py-8">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header currentTime={currentTime} />
      <div className="container mx-auto px-4 py-8 grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" value={formData.firstName} onChange={(e) => handleChange('firstName', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" value={formData.lastName} onChange={(e) => handleChange('lastName', e.target.value)} />
                </div>
                
                {/* Admin users only see basic profile fields */}
                {!isAdmin && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select value={formData.gender} onValueChange={(v) => handleChange('gender', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dob">Date of Birth</Label>
                      <Input id="dob" type="date" value={formData.dateOfBirth} onChange={(e) => handleChange('dateOfBirth', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">Role</Label>
                      <Select value={formData.role} onValueChange={(v) => handleChange('role', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="citizen">Citizen</SelectItem>
                          <SelectItem value="coastal_resident">Coastal Resident</SelectItem>
                          <SelectItem value="volunteer">Volunteer</SelectItem>
                          <SelectItem value="disaster_manager">Disaster Manager</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
                
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="address">Street Address</Label>
                  <Input id="address" value={formData.address} onChange={(e) => handleChange('address', e.target.value)} placeholder="Street address" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input id="state" value={formData.state} onChange={(e) => handleChange('state', e.target.value)} placeholder="State" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={formData.city} onChange={(e) => handleChange('city', e.target.value)} placeholder="City" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pincode">PIN Code</Label>
                  <Input id="pincode" value={formData.pincode} onChange={(e) => handleChange('pincode', e.target.value)} placeholder="PIN Code" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={formData.email} disabled />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={() => setChangePasswordOpen(true)}>
                  <Key className="h-4 w-4 mr-2" />
                  Change Password
                </Button>
                <Button onClick={saveProfile} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Only show overview card for non-admin users */}
        {!isAdmin && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">Posts:</span> {postCount}</div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Change Password Dialog */}
      <Dialog open={changePasswordOpen} onOpenChange={(open) => !open && handleClosePasswordDialog()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Change Password
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="oldPassword">Current Password</Label>
              <div className="relative">
                <Input
                  id="oldPassword"
                  type={showPasswords.old ? "text" : "password"}
                  value={passwordData.oldPassword}
                  onChange={(e) => handlePasswordChange('oldPassword', e.target.value)}
                  placeholder="Enter current password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => togglePasswordVisibility('old')}
                >
                  {showPasswords.old ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showPasswords.new ? "text" : "password"}
                  value={passwordData.newPassword}
                  onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
                  placeholder="Enter new password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => togglePasswordVisibility('new')}
                >
                  {showPasswords.new ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showPasswords.confirm ? "text" : "password"}
                  value={passwordData.confirmPassword}
                  onChange={(e) => handlePasswordChange('confirmPassword', e.target.value)}
                  placeholder="Confirm new password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => togglePasswordVisibility('confirm')}
                >
                  {showPasswords.confirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={handleClosePasswordDialog}>
                Cancel
              </Button>
              <Button onClick={handleChangePassword}>
                Change Password
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmPasswordChangeOpen} onOpenChange={setConfirmPasswordChangeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Password Change</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to change your password? This action cannot be undone and you will need to use your new password for future logins.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmChangePassword} disabled={pwdLoading}>
              {pwdLoading ? 'Changing...' : 'Confirm Change'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Profile;
