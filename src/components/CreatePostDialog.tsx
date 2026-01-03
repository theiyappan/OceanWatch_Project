import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogOverlay } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, MapPin, X, Loader2, Camera, WifiOff, Wifi } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { LocationSearch } from "@/components/LocationSearch";
import useNetworkStatus from "@/hooks/useNetworkStatus";
import offlineStorage from "@/services/offlineStorage";
import syncManager from "@/services/syncManager";
import authCache from "@/services/authCache";

interface CreatePostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPostCreated: () => void;
}

const CATEGORY_OPTIONS = [
  { value: 'storm_surges', label: 'Storm Surges' },
  { value: 'cyclones', label: 'Cyclones' },
  { value: 'rip_currents', label: 'Rip Currents' },
  { value: 'tsunamis', label: 'Tsunamis' },
  { value: 'water_pollution', label: 'Water Pollution' },
  { value: 'algal_blooms', label: 'Algal Blooms' },
  { value: 'sharks', label: 'Sharks' },
  { value: 'jellyfish_stings', label: 'Jellyfish Stings' },
  { value: 'hypothermia', label: 'Hypothermia' },
  { value: 'coral_reef_damage', label: 'Coral Reef Damage' },
  { value: 'tidal_waves', label: 'Tidal Waves' },
  { value: 'sea_level_rise', label: 'Sea Level Rise' },
];

const CreatePostDialog = ({ open, onOpenChange, onPostCreated }: CreatePostDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<{url: string, type: 'image' | 'video', file: File}[]>([]);
  const [uploadConfirmOpen, setUploadConfirmOpen] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);

  // Network status hook
  const { isOnline } = useNetworkStatus();

  // Reset loading state when dialog closes
  React.useEffect(() => {
    if (!open) {
      setLoading(false);
      setUploadConfirmOpen(false);
      setMediaFiles([]);
      setMediaPreviews([]);
      // Clear file input
      const fileInput = document.getElementById('media') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    }
  }, [open]);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "" as "storm_surges" | "cyclones" | "rip_currents" | "tsunamis" | "water_pollution" | "algal_blooms" | "sharks" | "jellyfish_stings" | "hypothermia" | "coral_reef_damage" | "tidal_waves" | "sea_level_rise" | "",
    locationName: "",
    latitude: null as number | null,
    longitude: null as number | null,
  });
  
  const { toast } = useToast();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Removed duplicate-prevention distance logic to allow multiple posts

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      files.forEach(file => {
        const isVideo = file.type.startsWith('video/');
        const reader = new FileReader();
        reader.onload = (e) => {
          const url = e.target?.result as string;
          setMediaPreviews(prev => [...prev, {
            url,
            type: isVideo ? 'video' : 'image',
            file
          }]);
        };
        reader.readAsDataURL(file);
      });
      setMediaFiles(prev => [...prev, ...files]);
    }
  };

  const handleCameraCapture = async () => {
    try {
      // Request camera permission and access
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment', // Prefer rear camera
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: true // Enable audio for video recording
      });
      
      setStream(mediaStream);
      setCameraOpen(true);
      
      toast({
        title: "Camera opened",
        description: "Camera is ready. Take photos or record videos.",
      });
    } catch (error) {
      console.error('Camera access error:', error);
      toast({
        title: "Camera access denied",
        description: "Please allow camera and microphone access to use camera features",
        variant: "destructive",
      });
    }
  };

  const capturePhoto = () => {
    if (!stream) return;
    
    const video = document.getElementById('camera-video') as HTMLVideoElement;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (video && context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `camera-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
          const url = canvas.toDataURL();
          setMediaFiles(prev => [...prev, file]);
          setMediaPreviews(prev => [...prev, { url, type: 'image', file }]);
          
          // Stop camera and close
          stopCamera();
          
          toast({
            title: "Photo captured",
            description: "Your photo has been added to the report",
          });
        }
      }, 'image/jpeg', 0.8);
    }
  };

  const startVideoRecording = () => {
    if (!stream) return;
    
    try {
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const file = new File([blob], `video-recording-${Date.now()}.webm`, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setMediaFiles(prev => [...prev, file]);
        setMediaPreviews(prev => [...prev, { url, type: 'video', file }]);
        
        stopCamera();
        
        toast({
          title: "Video recorded",
          description: "Your video has been added to the report",
        });
      };
      
      setMediaRecorder(recorder);
      recorder.start();
      setIsRecording(true);
      
      toast({
        title: "Recording started",
        description: "Recording video... Click stop when finished.",
      });
    } catch (error) {
      console.error('Video recording error:', error);
      toast({
        title: "Recording failed",
        description: "Unable to start video recording",
        variant: "destructive",
      });
    }
  };

  const stopVideoRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  const stopCamera = () => {
    if (isRecording && mediaRecorder) {
      stopVideoRecording();
    }
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraOpen(false);
    setIsRecording(false);
    setMediaRecorder(null);
  };

  // Cleanup camera stream when dialog closes
  React.useEffect(() => {
    if (!open && stream) {
      stopCamera();
    }
  }, [open, stream]);

  const getCurrentLocation = () => {
    setGettingLocation(true);
    
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your browser doesn't support geolocation",
        variant: "destructive",
      });
      setGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData(prev => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }));
        setGettingLocation(false);
        toast({
          title: "Location captured",
          description: "Your current location has been added to the report",
        });
      },
      (error) => {
        console.error("Geolocation error:", error);
        toast({
          title: "Location access denied",
          description: "Unable to get your current location",
          variant: "destructive",
        });
        setGettingLocation(false);
      }
    );
  };

  const uploadMedia = async (file: File, userId: string): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;
    const bucketName = file.type.startsWith('video/') ? 'post-videos' : 'post-images';

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from(bucketName)
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const handleSubmitClick = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.category) {
      toast({
        title: "Missing required fields",
        description: "Please fill in the title and category",
        variant: "destructive",
      });
      return;
    }

    setUploadConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setUploadConfirmOpen(false);
    setLoading(true);

    try {
      // Try to get the current user, with multiple fallback options
      let userId: string | null = null;
      let userEmail: string | null = null;
      
      // First, try to get from Supabase (works when online)
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          userId = user.id;
          userEmail = user.email || null;
          // Update the auth cache while we're online
          await authCache.updateFromSession(supabase);
        }
      } catch (authError) {
        console.log('Direct auth check failed, trying session:', authError);
        
        // Try to get from session
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            userId = session.user.id;
            userEmail = session.user.email || null;
            // Update cache with session data
            authCache.saveUser(session.user.id, session.user.email || '');
          }
        } catch (sessionError) {
          console.log('Session check also failed:', sessionError);
        }
      }

      // If still no user, try the cache (works offline)
      if (!userId) {
        const cachedUser = authCache.getCachedUser();
        if (cachedUser) {
          userId = cachedUser.id;
          userEmail = cachedUser.email;
          console.log('Using cached user credentials:', userId);
        }
      }

      // Final check - if offline and we have cached credentials, use them
      // If online and no credentials, throw error
      if (!userId) {
        if (!isOnline && authCache.hasValidCache()) {
          const cachedUser = authCache.getCachedUser();
          userId = cachedUser!.id;
          userEmail = cachedUser!.email;
        } else if (!isOnline) {
          // Offline with no cached credentials - use temporary ID
          userId = `offline_temp_${Date.now()}`;
          console.log('No cached credentials, using temporary ID:', userId);
          toast({
            title: "No cached credentials",
            description: "Please sign in when online to enable offline posting",
            variant: "destructive"
          });
        } else {
          // Online but not authenticated
          throw new Error("Not authenticated. Please sign in to create reports.");
        }
      }

      // Prepare post data
      const postData = {
        user_id: userId,
        title: formData.title,
        content: formData.content || null,
        category: formData.category as "storm_surges" | "cyclones" | "rip_currents" | "tsunamis" | "water_pollution" | "algal_blooms" | "sharks" | "jellyfish_stings" | "hypothermia" | "coral_reef_damage" | "tidal_waves" | "sea_level_rise",
        image_url: null as string | null,
        video_url: null as string | null,
        latitude: formData.latitude,
        longitude: formData.longitude,
        location_name: formData.locationName || null,
      };

      // Check if online
      if (!isOnline) {
        // Save post offline
        console.log('Offline mode: Saving post locally');
        
        // Convert media files to base64 for offline storage
        if (mediaFiles.length > 0) {
          const mediaData: string[] = [];
          for (const file of mediaFiles) {
            const reader = new FileReader();
            const base64 = await new Promise<string>((resolve) => {
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(file);
            });
            mediaData.push(base64);
          }
          // Store media data separately or as part of post data
          (postData as any).offline_media = mediaData;
          (postData as any).offline_media_types = mediaPreviews.map(p => p.type);
        }

        // Save to offline storage
        const offlineId = offlineStorage.saveOfflinePost(postData);
        
        toast({
          title: "Saved offline",
          description: "Your report will be posted when you're back online",
          duration: 5000,
        });

        // Reset form
        setFormData({
          title: "",
          content: "",
          category: "",
          locationName: "",
          latitude: null,
          longitude: null,
        });
        setMediaFiles([]);
        setMediaPreviews([]);
        
        // Close dialog and refresh
        onOpenChange(false);
        onPostCreated();
        
        // Try to sync immediately if connection is restored
        setTimeout(() => {
          if (navigator.onLine) {
            syncManager.syncPendingPosts();
          }
        }, 1000);
        
      } else {
        // Online mode - normal posting
        // Double-check we're actually online before trying to post
        if (!navigator.onLine) {
          console.log('Network appears to be offline, saving locally instead');
          
          // Convert media to base64 for offline storage if needed
          if (mediaFiles.length > 0) {
            const mediaData: string[] = [];
            for (const file of mediaFiles) {
              const reader = new FileReader();
              const base64 = await new Promise<string>((resolve) => {
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(file);
              });
              mediaData.push(base64);
            }
            (postData as any).offline_media = mediaData;
            (postData as any).offline_media_types = mediaPreviews.map(p => p.type);
          }
          
          // Fall back to offline storage
          const offlineId = offlineStorage.saveOfflinePost(postData);
          toast({
            title: "Saved offline",
            description: "Network unavailable. Your report will be posted when you're back online",
            duration: 5000,
          });
          
          // Reset form
          setFormData({
            title: "",
            content: "",
            category: "",
            locationName: "",
            latitude: null,
            longitude: null,
          });
          setMediaFiles([]);
          setMediaPreviews([]);
          
          // Close dialog and refresh
          onOpenChange(false);
          onPostCreated();
        } else {
          // We're online, proceed with normal posting
          let mediaUrls: string[] = [];
          if (mediaFiles.length > 0) {
            for (const file of mediaFiles) {
              const url = await uploadMedia(file, userId);
              if (url) mediaUrls.push(url);
            }
          }

          postData.image_url = mediaUrls.find((_, index) => mediaPreviews[index]?.type === 'image') || null;
          postData.video_url = mediaUrls.find((_, index) => mediaPreviews[index]?.type === 'video') || null;

          const { error } = await supabase
            .from('posts')
            .insert(postData);

          if (error) {
            // If we get a network error, save offline instead
            if (error.message && (
              error.message.includes('fetch') || 
              error.message.includes('network') || 
              error.message.includes('Failed to fetch') ||
              error.message.includes('NetworkError')
            )) {
              console.log('Network error detected, saving offline:', error);
              
              // Convert media to base64 for offline storage if needed
              if (mediaFiles.length > 0) {
                const mediaData: string[] = [];
                for (const file of mediaFiles) {
                  const reader = new FileReader();
                  const base64 = await new Promise<string>((resolve) => {
                    reader.onloadend = () => resolve(reader.result as string);
                    reader.readAsDataURL(file);
                  });
                  mediaData.push(base64);
                }
                (postData as any).offline_media = mediaData;
                (postData as any).offline_media_types = mediaPreviews.map(p => p.type);
              }
              
              const offlineId = offlineStorage.saveOfflinePost(postData);
              toast({
                title: "Saved offline",
                description: "Connection lost. Your report has been saved and will be posted when online",
                duration: 5000,
              });
              
              // Reset form after saving offline
              setFormData({
                title: "",
                content: "",
                category: "",
                locationName: "",
                latitude: null,
                longitude: null,
              });
              setMediaFiles([]);
              setMediaPreviews([]);
              
              // Close dialog and refresh
              onOpenChange(false);
              onPostCreated();
            } else {
              // Some other error, not network-related
              throw error;
            }
          } else {
            // Success - show toast
            toast({
              title: "Report created successfully",
              description: "Your ocean hazard report has been posted",
            });
            
            // Reset form on success
            setFormData({
              title: "",
              content: "",
              category: "",
              locationName: "",
              latitude: null,
              longitude: null,
            });
            setMediaFiles([]);
            setMediaPreviews([]);
            
            // Close the dialog first, then call onPostCreated
            onOpenChange(false);
            onPostCreated();
          }
        }
      }
    } catch (error: any) {
      console.error('Error in handleConfirmSubmit:', error);
      
      // Check if this is a network-related error that should trigger offline save
      if (error.message && (
        error.message.includes('fetch') || 
        error.message.includes('network') || 
        error.message.includes('Failed to fetch') ||
        error.message.includes('NetworkError') ||
        error.message.includes('TypeError: Failed to fetch')
      )) {
        console.log('Network error in outer catch, saving offline:', error);
        
        try {
          // Get user ID for offline storage
          let fallbackUserId: string | null = null;
          
          // Try to get from cache first
          const cachedUser = authCache.getCachedUser();
          if (cachedUser) {
            fallbackUserId = cachedUser.id;
          } else {
            // Use temporary ID if no cached user
            fallbackUserId = `offline_temp_${Date.now()}`;
          }
          
          // Prepare post data for offline storage
          const postData = {
            user_id: fallbackUserId,
            title: formData.title,
            content: formData.content || null,
            category: formData.category as "storm_surges" | "cyclones" | "rip_currents" | "tsunamis" | "water_pollution" | "algal_blooms" | "sharks" | "jellyfish_stings" | "hypothermia" | "coral_reef_damage" | "tidal_waves" | "sea_level_rise",
            image_url: null as string | null,
            video_url: null as string | null,
            latitude: formData.latitude,
            longitude: formData.longitude,
            location_name: formData.locationName || null,
          };
          
          // Convert media to base64 for offline storage if needed
          if (mediaFiles.length > 0) {
            const mediaData: string[] = [];
            for (const file of mediaFiles) {
              const reader = new FileReader();
              const base64 = await new Promise<string>((resolve) => {
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(file);
              });
              mediaData.push(base64);
            }
            (postData as any).offline_media = mediaData;
            (postData as any).offline_media_types = mediaPreviews.map(p => p.type);
          }
          
          const offlineId = offlineStorage.saveOfflinePost(postData);
          toast({
            title: "Saved offline",
            description: "Network error detected. Your report has been saved and will be posted when online",
            duration: 5000,
          });
          
          // Reset form after saving offline
          setFormData({
            title: "",
            content: "",
            category: "",
            locationName: "",
            latitude: null,
            longitude: null,
          });
          setMediaFiles([]);
          setMediaPreviews([]);
          
          // Close dialog and refresh
          onOpenChange(false);
          onPostCreated();
          
        } catch (offlineError) {
          console.error('Failed to save offline:', offlineError);
          toast({
            title: "Error saving report",
            description: "Failed to save report offline. Please try again.",
            variant: "destructive",
          });
        }
      } else {
        // Non-network error
        toast({
          title: "Error creating report",
          description: error.message || "An unexpected error occurred",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogOverlay 
        className="fixed inset-0 z-[9999] bg-black/60" 
        style={{
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}
      />
      <DialogContent 
        className="max-w-2xl max-h-[90vh] overflow-y-auto z-[10000] bg-background/95" 
        style={{zIndex: 10000}}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Create Ocean Hazard Report
            {!isOnline && (
              <div className="flex items-center gap-1 text-sm text-orange-500">
                <WifiOff className="h-4 w-4" />
                <span>Offline Mode</span>
              </div>
            )}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmitClick} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => handleInputChange("title", e.target.value)}
              placeholder="Brief description of the hazard"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Select value={formData.category} onValueChange={(value) => handleInputChange("category", value)} required>
              <SelectTrigger>
                <SelectValue placeholder="Select hazard category" />
              </SelectTrigger>
              <SelectContent className="z-[10001]">
                {CATEGORY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="content">Description</Label>
            <Textarea
              id="content"
              value={formData.content}
              onChange={(e) => handleInputChange("content", e.target.value)}
              placeholder="Detailed description of the hazard, conditions, and any relevant information"
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="media">Image or Video</Label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex items-center gap-2 flex-1">
                <Input
                  id="media"
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  onChange={handleMediaUpload}
                  className="flex-1"
                />
                <Upload className="h-4 w-4 text-muted-foreground" />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleCameraCapture}
                className="flex items-center gap-2 whitespace-nowrap"
              >
                <Camera className="h-4 w-4" />
                Use Camera
              </Button>
            </div>
            {mediaPreviews.length > 0 && (
              <div className="mt-2 space-y-2">
                {mediaPreviews.map((preview, index) => (
                  <div key={index} className="relative">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setMediaPreviews(prev => prev.filter((_, i) => i !== index));
                        setMediaFiles(prev => prev.filter((_, i) => i !== index));
                        // Clear file input if no files remain
                        if (mediaPreviews.length === 1) {
                          const fileInput = document.getElementById('media') as HTMLInputElement;
                          if (fileInput) fileInput.value = '';
                        }
                      }}
                      className="absolute top-2 right-2 z-10 bg-black/50 hover:bg-black/70 text-white"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                    {preview.type === 'video' ? (
                      <video
                        src={preview.url}
                        controls
                        className="w-full h-48 object-cover rounded-lg"
                      />
                    ) : (
                      <img
                        src={preview.url}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-48 object-cover rounded-lg"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Camera Preview */}
          {cameraOpen && (
            <div className="space-y-4 border rounded-lg p-4 bg-muted/20">
              <div className="flex items-center justify-between">
                <Label>Camera Preview</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={stopCamera}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="relative">
                <video
                  id="camera-video"
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-64 object-cover rounded-lg bg-black"
                  ref={(video) => {
                    if (video && stream) {
                      video.srcObject = stream;
                    }
                  }}
                />
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4 items-center">
                  {/* Photo Capture Button */}
                  <Button
                    type="button"
                    onClick={capturePhoto}
                    disabled={isRecording}
                    className="bg-white hover:bg-gray-100 text-black border-4 border-white rounded-full w-16 h-16 p-0"
                    title="Take Photo"
                  >
                    <div className="w-12 h-12 bg-black rounded-full" />
                  </Button>
                  
                  {/* Video Record Button */}
                  <Button
                    type="button"
                    onClick={isRecording ? stopVideoRecording : startVideoRecording}
                    className={`${
                      isRecording 
                        ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                        : 'bg-white hover:bg-gray-100'
                    } text-black border-4 border-white rounded-full w-16 h-16 p-0`}
                    title={isRecording ? "Stop Recording" : "Start Video Recording"}
                  >
                    <div className={`w-8 h-8 ${isRecording ? 'bg-white rounded-sm' : 'bg-red-500 rounded-full'}`} />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Position your camera to capture the ocean hazard. Click the circle button for photos or the red button to record videos.
                {isRecording && <span className="block text-red-500 font-medium mt-1">● Recording in progress...</span>}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Location</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={getCurrentLocation}
                disabled={gettingLocation}
                className="flex items-center gap-2"
              >
                {gettingLocation ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                {gettingLocation ? "Getting location..." : "Use current location"}
              </Button>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="locationName">Location</Label>
              <LocationSearch
                placeholder="Search for beach, city, or landmark..."
                value={formData.locationName}
                onLocationSelect={(location) => {
                  setFormData(prev => ({
                    ...prev,
                    locationName: location.name,
                    latitude: location.coordinates?.[0] || null,
                    longitude: location.coordinates?.[1] || null,
                  }));
                }}
              />
            </div>

            {formData.latitude && formData.longitude && (
              <div className="text-sm text-muted-foreground">
                Coordinates: {formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Report"}
            </Button>
          </div>
        </form>
      </DialogContent>
      
      {/* Upload Confirmation Dialog */}
      <AlertDialog open={uploadConfirmOpen} onOpenChange={setUploadConfirmOpen}>
        <AlertDialogContent className="z-[10002]" style={{zIndex: 10002}}>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Post Upload</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to create this ocean hazard report? Once posted, it will be visible to all users.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmSubmit}>
              Create Report
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};

export default CreatePostDialog;