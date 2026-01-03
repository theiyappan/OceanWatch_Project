import React, { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import { User, UserX, Shield } from "lucide-react";
import authCache from '@/services/authCache';
import { useLanguage } from "@/contexts/LanguageContext";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const AuthStatusIndicator = () => {
  const { t } = useLanguage();
  const [cachedUser, setCachedUser] = useState(authCache.getCachedUser());
  
  useEffect(() => {
    // Check cache status periodically
    const interval = setInterval(() => {
      setCachedUser(authCache.getCachedUser());
    }, 10000); // Check every 10 seconds
    
    return () => clearInterval(interval);
  }, []);
  
  if (!cachedUser) {
    return null;
  }
  
  const displayName = authCache.getDisplayName();
  const hoursAgo = Math.floor((Date.now() - cachedUser.lastUpdated) / (1000 * 60 * 60));
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="fixed top-20 right-4 z-40">
            <Badge 
              variant="secondary" 
              className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900/30 border-green-500"
            >
              <Shield className="h-3 w-3 text-green-600 dark:text-green-400" />
              <span className="text-xs text-green-700 dark:text-green-300">
                {t('Offline Ready')}
              </span>
            </Badge>
          </div>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="font-medium">{displayName}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t('Credentials cached')} {hoursAgo > 0 ? `${hoursAgo}h ago` : 'recently'}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('You can create posts offline')}
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default AuthStatusIndicator;
