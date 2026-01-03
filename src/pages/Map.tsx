import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, AlertTriangle, TrendingUp, Filter, RotateCcw, Users, FileText, Eye, X, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { MapContainer, TileLayer, Popup, CircleMarker } from 'react-leaflet';
import type { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { isCurrentUserAdmin } from "@/utils/adminUtils";
import SendAlertDialog from "@/components/SendAlertDialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePresence } from "@/hooks/usePresence";
import { usePageRefresh } from "@/hooks/usePageRefresh";
import { LocationSearch } from "@/components/LocationSearch";
import { formatDate } from "../utils/dateUtils";
import { MapPostTranslator } from "@/components/MapPostTranslator";

interface PostLocation {
  id: string;
  title: string;
  category: string;
  latitude: number;
  longitude: number;
  location_name: string | null;
  created_at: string;
  user_id: string;
  author_name?: string;
}

interface HotspotData {
  location: string;
  count: number;
  categories: { [key: string]: number };
  severity: 'low' | 'medium' | 'high';
  lat: number;
  lng: number;
}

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

const OceanMap = () => {
  const { t, language } = useLanguage();
  const { activeUsers } = usePresence();
  usePageRefresh(); // Enable page refresh on navigation
  const [postLocations, setPostLocations] = useState<PostLocation[]>([]);
  const [filteredLocations, setFilteredLocations] = useState<PostLocation[]>([]);
  const [hotspots, setHotspots] = useState<HotspotData[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [userRole, setUserRole] = useState<string>('');
  const [totalPosts, setTotalPosts] = useState(0);
  const [allPosts, setAllPosts] = useState<any[]>([]);
  const [allPostsDialogOpen, setAllPostsDialogOpen] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState({
    category: 'all',
    location: '',
    dateFrom: '',
    dateTo: ''
  });
  
  // Map reference for reset functionality
  const [mapCenter, setMapCenter] = useState<LatLngExpression>([22.9734, 78.6569]);
  const [mapZoom, setMapZoom] = useState(5);
  const [mapKey, setMapKey] = useState(0); // Force re-render
  const [isResetting, setIsResetting] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [sendAlertOpen, setSendAlertOpen] = useState(false);
  const [selectedLocationData, setSelectedLocationData] = useState<{
    locationName: string;
    posts: any[];
  } | null>(null);

  useEffect(() => {
    checkUserRole(); // Use checkUserRole instead of fetchUserRole
    fetchMapData();
    fetchDashboardData();
    
    // Update time every second
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      clearInterval(timeInterval);
    };
  }, []);

  useEffect(() => {
    applyFilters();
  }, [postLocations, filters]);


  const fetchDashboardData = async () => {
    try {
      // Fetch total posts count
      const { count: postsCount } = await supabase
        .from('posts')
        .select('id', { count: 'exact', head: true });
      
      setTotalPosts(postsCount || 0);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...postLocations];

    // Category filter
    if (filters.category !== 'all') {
      filtered = filtered.filter(post => post.category === filters.category);
    }

    // Location filter
    if (filters.location) {
      filtered = filtered.filter(post => 
        post.location_name?.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    // Date filters
    if (filters.dateFrom) {
      filtered = filtered.filter(post => 
        new Date(post.created_at) >= new Date(filters.dateFrom)
      );
    }

    if (filters.dateTo) {
      filtered = filtered.filter(post => 
        new Date(post.created_at) <= new Date(filters.dateTo)
      );
    }

    setFilteredLocations(filtered);
  };

  const resetMapView = () => {
    setIsResetting(true);
    
    // Reset map state variables
    setMapCenter([22.9734, 78.6569]);
    setMapZoom(5);
    
    // Reset all filters to default state
    setFilters({
      category: 'all',
      location: '',
      dateFrom: '',
      dateTo: ''
    });
    
    // Force complete map re-render by changing key
    setMapKey(prev => prev + 1);
    
    // Also try direct map manipulation as backup
    setTimeout(() => {
      const mapElement = document.querySelector('.leaflet-container');
      if (mapElement) {
        const leafletMap = (mapElement as any)._leaflet_map;
        if (leafletMap) {
          leafletMap.setView([22.9734, 78.6569], 5, { animate: true });
          leafletMap.invalidateSize();
        }
      }
      setIsResetting(false);
    }, 500);
  };

  const fetchAllPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Simple transformation for fast loading
      const postsWithProfiles = (data || []).map((post: any) => ({
        ...post,
        profiles: { first_name: 'Ocean', last_name: 'Reporter' }
      }));
      
      setAllPosts(postsWithProfiles);
      setAllPostsDialogOpen(true);
    } catch (error) {
      console.error('Error fetching all posts:', error);
    }
  };

  const checkUserRole = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const adminStatus = await isCurrentUserAdmin();
        const role = user.user_metadata?.role || 'citizen';
        console.log('User role check:', { 
          email: user.email, 
          adminStatus, 
          role, 
          metadata: user.user_metadata 
        });
        setIsAdmin(adminStatus);
        setUserRole(role);
      } else {
        console.log('No user found');
      }
    } catch (error) {
      console.error('Error checking user role:', error);
    }
  };

  const fetchMapData = async () => {
    try {
      // First, fetch all posts with user_id
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('id, title, category, latitude, longitude, location_name, created_at, user_id')
        .not('latitude', 'is', null)
        .not('longitude', 'is', null)
        .order('created_at', { ascending: false });

      if (postsError) throw postsError;

      if (!postsData || postsData.length === 0) {
        setPostLocations([]);
        setHotspots([]);
        return;
      }

      // Get unique user IDs
      const userIds = [...new Set(postsData.map(post => post.user_id))];

      // Fetch all profiles for these users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name')
        .in('user_id', userIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Create a map of user_id to profile for quick lookup
      const profilesMap = new Map();
      if (profilesData && profilesData.length > 0) {
        profilesData.forEach(profile => {
          profilesMap.set(profile.user_id, profile);
        });
      }

      // Combine posts with author information
      const locationsWithAuthors = postsData.map((post: { user_id: string; [key: string]: unknown }) => {
        const profile = profilesMap.get(post.user_id);
        let author_name = 'Anonymous User';
        
        if (profile) {
          const firstName = (profile.first_name || '').trim();
          const lastName = (profile.last_name || '').trim();
          
          if (firstName && lastName) {
            author_name = `${firstName} ${lastName}`;
          } else if (firstName) {
            author_name = firstName;
          } else if (lastName) {
            author_name = lastName;
          }
          
        }

        return {
          ...post,
          author_name
        };
      });
      
      const locations = locationsWithAuthors as PostLocation[];
      setPostLocations(locations);
      
      // Process hotspots
      const locationGroups: { [key: string]: PostLocation[] } = {};
      
      locations.forEach(location => {
        const key = location.location_name || `${location.latitude},${location.longitude}`;
        if (!locationGroups[key]) {
          locationGroups[key] = [];
        }
        locationGroups[key].push(location);
      });

      const processedHotspots: HotspotData[] = Object.entries(locationGroups)
        .map(([locationKey, posts]) => {
          const categoryCount: { [key: string]: number } = {};
          posts.forEach(post => {
            categoryCount[post.category] = (categoryCount[post.category] || 0) + 1;
          });

          const totalCount = posts.length;
          let severity: 'low' | 'medium' | 'high' = 'low';
          
          if (totalCount >= 10) severity = 'high';
          else if (totalCount >= 5) severity = 'medium';

          return {
            location: posts[0].location_name || 'Unknown Location',
            count: totalCount,
            categories: categoryCount,
            severity,
            lat: posts[0].latitude,
            lng: posts[0].longitude,
          };
        })
        .sort((a, b) => b.count - a.count);

      setHotspots(processedHotspots);
    } catch (error) {
      console.error('Error fetching map data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-yellow-500';
      default: return 'bg-green-500';
    }
  };

  const getSeverityBadgeVariant = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'secondary';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header currentTime={currentTime} />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">Loading map data...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header currentTime={currentTime} />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">{t('Live Crowd-Source Map')}</h1>
          <p className="text-muted-foreground">{t('Real-time visualization of ocean hazard reports')}</p>
        </div>

        {/* Dashboard Boxes */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card 
            className={`transition-shadow ${
              (userRole === 'volunteer' || userRole === 'disaster_manager') 
                ? 'cursor-pointer hover:shadow-lg hover:bg-accent' 
                : 'cursor-default'
            }`}
            onClick={() => {
              if (userRole === 'volunteer' || userRole === 'disaster_manager') {
                fetchAllPosts();
              }
            }}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('Online Users')}</p>
                  <p className="text-2xl font-bold">{activeUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className={`transition-shadow ${
              (userRole === 'volunteer' || userRole === 'disaster_manager') 
                ? 'cursor-pointer hover:shadow-lg hover:bg-accent' 
                : 'cursor-default'
            }`}
            onClick={() => {
              if (userRole === 'volunteer' || userRole === 'disaster_manager') {
                fetchAllPosts();
              }
            }}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                  <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('Total Posts')}</p>
                  <p className="text-2xl font-bold">{totalPosts}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('Active Alerts')}</p>
                  <p className="text-2xl font-bold">{hotspots.filter(h => h.severity === 'high').length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <MapPin className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('Hotspots')}</p>
                  <p className="text-2xl font-bold">{hotspots.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              {t('Filters')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label>{t('Category')}</Label>
                <Select value={filters.category} onValueChange={(value) => setFilters(prev => ({ ...prev, category: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent className="z-[10001]">
                    <SelectItem value="all">All Categories</SelectItem>
                    {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t('Location')}</Label>
                <LocationSearch
                  placeholder={t('Search location...')}
                  value={filters.location}
                  onLocationSelect={(location) => {
                    setFilters(prev => ({ ...prev, location: location.name }));
                    // Optionally center map on selected location
                    if (location.coordinates) {
                      setMapCenter([location.coordinates[0], location.coordinates[1]]);
                      setMapZoom(12);
                    }
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label>{t('From Date')}</Label>
                <Input 
                  type="date" 
                  value={filters.dateFrom}
                  onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label>{t('To Date')}</Label>
                <Input 
                  type="date" 
                  value={filters.dateTo}
                  onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label>{t('Actions')}</Label>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setFilters({ category: 'all', location: '', dateFrom: '', dateTo: '' })}
                  >
                    {t('Clear')}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={resetMapView}
                    disabled={isResetting}
                  >
                    <RotateCcw className={`h-4 w-4 ${isResetting ? 'animate-spin' : ''}`} />
                    {isResetting ? 'Resetting...' : 'Reset'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Map Container */}
          <div className="lg:col-span-2">
            <Card className="h-[600px]">
              <CardContent className="p-0 h-full">
                <MapContainer
                  center={mapCenter}
                  zoom={mapZoom}
                  className="w-full h-[600px] rounded-lg"
                  key={`map-${mapKey}-${mapCenter[0]}-${mapCenter[1]}-${mapZoom}`}
                  scrollWheelZoom={true}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {(() => {
                    // Group filtered locations by coordinates
                    const locationGroups: { [key: string]: PostLocation[] } = {};
                    
                    filteredLocations.forEach(location => {
                      const key = `${location.latitude.toFixed(6)},${location.longitude.toFixed(6)}`;
                      if (!locationGroups[key]) {
                        locationGroups[key] = [];
                      }
                      locationGroups[key].push(location);
                    });

                    // Helper function to get threat color
                    const getThreatColor = (category: string) => {
                      const highThreat = ['cyclones', 'tsunamis', 'storm_surges', 'tidal_waves'];
                      const mediumThreat = ['rip_currents', 'sharks', 'water_pollution', 'sea_level_rise'];
                      
                      if (highThreat.includes(category)) return { color: '#dc2626', fillColor: '#ef4444', textColor: 'text-red-600', bgColor: 'bg-red-100' };
                      if (mediumThreat.includes(category)) return { color: '#ea580c', fillColor: '#f97316', textColor: 'text-orange-600', bgColor: 'bg-orange-100' };
                      return { color: '#16a34a', fillColor: '#22c55e', textColor: 'text-green-600', bgColor: 'bg-green-100' };
                    };

                    // Helper function to get category badge style
                    const getCategoryBadgeStyle = (category: string) => {
                      const colors = getThreatColor(category);
                      return `inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${colors.textColor} ${colors.bgColor}`;
                    };

                    return Object.entries(locationGroups).map(([locationKey, posts]) => {
                      const [lat, lng] = locationKey.split(',').map(Number);
                      
                      // Determine pin color based on highest threat level in the group
                      let highestThreatLevel = 0; // 0: low, 1: medium, 2: high
                      let pinColor = { color: '#16a34a', fillColor: '#22c55e' }; // Default green
                      
                      posts.forEach(post => {
                        const highThreat = ['cyclones', 'tsunamis', 'storm_surges', 'tidal_waves'];
                        const mediumThreat = ['rip_currents', 'sharks', 'water_pollution', 'sea_level_rise'];
                        
                        if (highThreat.includes(post.category)) {
                          highestThreatLevel = 2;
                          pinColor = { color: '#dc2626', fillColor: '#ef4444' };
                        } else if (mediumThreat.includes(post.category) && highestThreatLevel < 1) {
                          highestThreatLevel = 1;
                          pinColor = { color: '#ea580c', fillColor: '#f97316' };
                        }
                      });
                      
                      return (
                        <CircleMarker
                          key={locationKey}
                          center={[lat, lng] as LatLngExpression}
                          radius={posts.length > 1 ? Math.min(12, 8 + posts.length) : 8}
                          pathOptions={{ ...pinColor, fillOpacity: 0.7 }}
                        >
                          <Popup maxWidth={400} className="custom-popup">
                            <MapPostTranslator posts={posts}>
                              {(translatedPosts, isTranslating) => (
                                <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
                                  {isTranslating && (
                                    <div className="absolute top-2 right-2 z-10">
                                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                  )}
                                  <div className="flex items-center justify-between border-b pb-3">
                                    <h3 className="font-semibold text-lg">
                                      {translatedPosts[0]?.location_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
                                    </h3>
                                    <span className="text-sm text-muted-foreground">
                                      {translatedPosts.length} {translatedPosts.length === 1 ? t('report') : t('reports')}
                                    </span>
                                  </div>
                                  
                                  {translatedPosts.map((post, index) => (
                                    <div key={post.id} className={`p-4 rounded-lg border ${index < translatedPosts.length - 1 ? 'mb-3' : ''}`}>
                                      <div className="flex items-start justify-between gap-3 mb-3">
                                        <h4 className="font-medium text-sm line-clamp-2 flex-1">{post.title}</h4>
                                        <span className={getCategoryBadgeStyle(post.category)}>
                                          {t(CATEGORY_LABELS[post.category as keyof typeof CATEGORY_LABELS])}
                                        </span>
                                      </div>
                                      
                                      <div className="space-y-1 mb-2">
                                        <div className="text-xs text-muted-foreground">
                                          {post.formatted_date || formatDate(post.created_at, language)}
                                        </div>
                                        <div className="text-xs">
                                          <span className="text-muted-foreground">{t('Posted by')}: </span>
                                          <span className="font-medium text-foreground">
                                            {post.author_name || t('Anonymous User')}
                                          </span>
                                        </div>
                                      </div>
                                      
                                    </div>
                                  ))}
                                  
                                  {/* Send Alert Button for Admin and Disaster Manager */}
                                  {(() => {
                                    console.log('Button visibility check:', { isAdmin, userRole, shouldShow: isAdmin || userRole === 'disaster_manager' });
                                    return (isAdmin || userRole === 'disaster_manager');
                                  })() && (
                                    <div className="pt-3 border-t">
                                      <button
                                        onClick={() => {
                                          console.log('Send Alert button clicked');
                                          setSelectedLocationData({
                                            locationName: translatedPosts[0]?.location_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
                                            posts: translatedPosts
                                          });
                                          setSendAlertOpen(true);
                                        }}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium transition-colors"
                                      >
                                        <Send className="h-4 w-4" />
                                        {t('Send Emergency Alert')}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </MapPostTranslator>
                          </Popup>
                        </CircleMarker>
                      );
                    });
                  })()}
                </MapContainer>
              </CardContent>
            </Card>
          </div>

          {/* Threat Levels Legend */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  {t('Threat Levels')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-red-500" />
                    <span className="text-sm">High Threat (Cyclones, Tsunamis, Storm Surges)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-orange-500" />
                    <span className="text-sm">Medium Threat (Rip Currents, Sharks, Pollution)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-green-500" />
                    <span className="text-sm">Low Threat (Algal Blooms, Hypothermia)</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* All Posts Dialog - Popup Display */}
        <Dialog open={allPostsDialogOpen} onOpenChange={setAllPostsDialogOpen}>
          {allPostsDialogOpen && (
            <div 
              className="fixed inset-0 z-[9999] bg-black/60" 
              style={{
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)'
              }}
            />
          )}
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden z-[10000] bg-background/95 backdrop-blur-sm" style={{zIndex: 10000}}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                All Posts ({allPosts.length})
              </DialogTitle>
            </DialogHeader>
            <div className="overflow-y-auto max-h-[60vh] pr-2">
              <div className="grid gap-4">
                {allPosts.map((post) => (
                  <Card key={post.id} className="border-l-4 border-l-primary">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold">{post.title}</h3>
                        <Badge variant="secondary">
                          {CATEGORY_LABELS[post.category as keyof typeof CATEGORY_LABELS]}
                        </Badge>
                      </div>
                      {post.content && (
                        <p className="text-sm text-muted-foreground mb-2 line-clamp-3">
                          {post.content}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          By: {post.profiles?.first_name} {post.profiles?.last_name || 'Anonymous'}
                        </span>
                        <span>{new Date(post.created_at).toLocaleDateString()}</span>
                      </div>
                      {post.location_name && (
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3" />
                          <span className="text-xs text-muted-foreground">{post.location_name}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
        
        {/* Send Alert Dialog */}
        {selectedLocationData && (
          <SendAlertDialog
            open={sendAlertOpen}
            onOpenChange={setSendAlertOpen}
            locationName={selectedLocationData.locationName}
            posts={selectedLocationData.posts}
          />
        )}
      </div>
    </div>
  );
};

export default OceanMap;