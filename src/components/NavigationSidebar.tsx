import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { X, Home, Map, BarChart3, Info, Phone, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { isCurrentUserAdmin } from "@/utils/adminUtils";

// Add CSS for better blur support
const blurStyles = `
  .sidebar-overlay {
    backdrop-filter: blur(12px) !important;
    -webkit-backdrop-filter: blur(12px) !important;
    background: rgba(0, 0, 0, 0.7) !important;
  }
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style');
  styleElement.textContent = blurStyles;
  if (!document.head.querySelector('style[data-sidebar-blur]')) {
    styleElement.setAttribute('data-sidebar-blur', 'true');
    document.head.appendChild(styleElement);
  }
}

interface NavigationSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const NavigationSidebar = ({ isOpen, onClose }: NavigationSidebarProps) => {
  const { t } = useLanguage();
  const [emergencyDialogOpen, setEmergencyDialogOpen] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [isAdmin, setIsAdmin] = useState(false);

  // Fetch user role and admin status
  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUserRole(session.user.user_metadata?.role || 'citizen');
          // Check if user is admin
          const adminStatus = await isCurrentUserAdmin();
          setIsAdmin(adminStatus);
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
      }
    };
    
    fetchUserRole();
  }, []);

  // Close sidebar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const sidebar = document.getElementById('navigation-sidebar');
      const target = event.target as Node;
      
      if (isOpen && sidebar && !sidebar.contains(target)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Prevent body scroll when sidebar is open
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Close sidebar on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const navigationItems = [
    {
      to: "/",
      icon: Home,
      label: t('Home'),
      description: "View ocean hazard reports",
      isLink: true
    },
    {
      to: "/map",
      icon: Map,
      label: t('Map'),
      description: "Interactive hazard map",
      isLink: true
    },
    ...(userRole === 'disaster_manager' || userRole === 'volunteer' || isAdmin ? [{
      to: "/analytics",
      icon: BarChart3,
      label: t('Analytics'),
      description: isAdmin ? "Admin analytics & insights" : "Reports analytics & insights",
      isLink: true
    }] : []),
    {
      to: "/about",
      icon: Info,
      label: t('About'),
      description: "Learn about AquaSync",
      isLink: true
    },
    {
      to: "#",
      icon: Phone,
      label: "Emergency Contacts",
      description: "Ocean hazard emergency numbers",
      isLink: false,
      onClick: () => setEmergencyDialogOpen(true)
    }
  ];

  const emergencyContacts = [
    {
      name: "Indian Coast Guard",
      number: "1554",
      description: "Maritime emergencies & rescue"
    },
    {
      name: "National Emergency",
      number: "112",
      description: "All emergency services"
    },
    {
      name: "Disaster Management",
      number: "1078",
      description: "Natural disaster response"
    },
    {
      name: "Police Emergency",
      number: "100",
      description: "Police assistance"
    },
    {
      name: "Fire & Rescue",
      number: "101",
      description: "Fire emergencies"
    },
    {
      name: "Medical Emergency",
      number: "108",
      description: "Ambulance services"
    }
  ];

  return (
    <>
      {/* Overlay */}
      <div
        className={`sidebar-overlay fixed inset-0 z-[9998] transition-all duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Sidebar */}
      <div
        id="navigation-sidebar"
        className={`fixed left-0 top-0 h-full w-80 bg-background border-r shadow-xl z-[9999] transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌊</span>
            <span className="text-xl font-bold text-primary">AquaSync</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pb-20">
          {/* Navigation Items */}
          <nav className="p-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Navigation
            </h3>
            <div className="space-y-2">
              {navigationItems.map((item) => {
                const IconComponent = item.icon;
                
                if (item.isLink) {
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
                      className="flex items-center gap-4 p-4 rounded-lg hover:bg-accent transition-colors group"
                    >
                      <div className="flex-shrink-0">
                        <IconComponent className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-foreground group-hover:text-primary transition-colors">
                          {item.label}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {item.description}
                        </div>
                      </div>
                    </Link>
                  );
                } else {
                  return (
                    <button
                      key={item.label}
                      onClick={() => {
                        item.onClick?.();
                        onClose();
                      }}
                      className="w-full flex items-center gap-4 p-4 rounded-lg hover:bg-accent transition-colors group text-left"
                    >
                      <div className="flex-shrink-0">
                        <IconComponent className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-foreground group-hover:text-primary transition-colors">
                          {item.label}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {item.description}
                        </div>
                      </div>
                    </button>
                  );
                }
              })}
            </div>
          </nav>

        </div>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-6 border-t bg-muted/30">
          <div className="text-center">
            <div className="text-sm text-muted-foreground">
              Community-driven ocean safety
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Stay informed, stay safe
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Contacts Dialog */}
      <Dialog open={emergencyDialogOpen} onOpenChange={setEmergencyDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Emergency Contacts (India)
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {emergencyContacts.map((contact, index) => (
              <a
                key={index}
                href={`tel:${contact.number}`}
                className="flex items-center gap-4 p-3 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors group border border-red-200 dark:border-red-800"
              >
                <div className="flex-shrink-0">
                  <Phone className="h-4 w-4 text-red-500" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-foreground group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                    {contact.name}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {contact.description}
                  </div>
                </div>
                <div className="text-lg font-bold text-red-600 dark:text-red-400">
                  {contact.number}
                </div>
              </a>
            ))}
          </div>
          <div className="text-center pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Tap any number to call directly
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default NavigationSidebar;
