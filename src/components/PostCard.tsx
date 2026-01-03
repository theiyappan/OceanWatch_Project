import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, MapPin, Trash2, Flag } from "lucide-react";
import { PostTranslator } from "./PostTranslator";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "../utils/dateUtils";

const CATEGORY_LABELS = {
  storm_surges: "Storm Surges",
  cyclones: "Cyclones", 
  rip_currents: "Rip Currents",
  tsunamis: "Tsunamis",
  water_pollution: "Water Pollution",
  algal_blooms: "Algal Blooms",
  sharks: "Sharks",
  jellyfish_stings: "Jellyfish Stings",
  hypothermia: "Hypothermia",
  coral_reef_damage: "Coral Reef Damage",
  tidal_waves: "Tidal Waves",
  sea_level_rise: "Sea Level Rise",
};

interface PostCardProps {
  post: any;
  currentUserId: string | null;
  isAdmin: boolean;
  onPostClick: (post: any) => void;
  onDeleteClick: (postId: string) => void;
  onReportClick: (postId: string) => void;
  onViewReports?: (postId: string, title: string) => void;
  getUserName: (post: any) => string;
}

export default function PostCard({
  post,
  currentUserId,
  isAdmin,
  onPostClick,
  onDeleteClick,
  onReportClick,
  onViewReports,
  getUserName
}: PostCardProps) {
  const { t, language } = useLanguage();
  return (
    <PostTranslator post={post}>
      {(translatedPost, isTranslating) => (
        <Card 
          className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer relative" 
          onClick={() => onPostClick(translatedPost)}
        >
          {isTranslating && (
            <div className="absolute top-2 right-2 z-10">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
          
          {(translatedPost.image_url || translatedPost.video_url) && (
            <div className="aspect-video overflow-hidden">
              {translatedPost.video_url ? (
                <video
                  src={translatedPost.video_url}
                  controls
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={translatedPost.image_url}
                  alt={translatedPost.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          )}
          
          <CardHeader className="pb-3">
            <div className="flex justify-between items-start gap-2">
              <CardTitle className="text-lg font-semibold line-clamp-2">
                {translatedPost.title}
              </CardTitle>
              <Badge variant="secondary">
                {t(CATEGORY_LABELS[translatedPost.category as keyof typeof CATEGORY_LABELS])}
              </Badge>
            </div>
          </CardHeader>
          
          <CardContent className="pt-0">
            {translatedPost.content && (
              <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                {translatedPost.content}
              </p>
            )}
            
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>{formatDate(translatedPost.created_at, language)}</span>
              </div>
              
              {translatedPost.location_name && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>{translatedPost.location_name}</span>
                </div>
              )}
              
              <div className="pt-2 border-t">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{t('Reported by')}: {translatedPost.author_name || getUserName(translatedPost)}</span>
                  <div className="flex items-center gap-2">
                    {/* Admin can delete any post, regular users can only delete their own */}
                    {(isAdmin || currentUserId === translatedPost.user_id) && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteClick(translatedPost.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                    
                    {/* Show flag button based on user role and post ownership */}
                    {(isAdmin || (currentUserId && currentUserId !== translatedPost.user_id)) && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          if (isAdmin && onViewReports) {
                            // Admin can view reports for this post
                            onViewReports(translatedPost.id, translatedPost.title);
                          } else {
                            // Regular users can report the post (but not their own)
                            onReportClick(translatedPost.id);
                          }
                        }}
                      >
                        <Flag className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </PostTranslator>
  );
}
