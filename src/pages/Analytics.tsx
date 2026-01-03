import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, AlertTriangle, MapPin, BarChart3, PieChart as PieChartIcon, Users, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePresence } from "@/hooks/usePresence";
import { usePageRefresh } from "@/hooks/usePageRefresh";
import { isCurrentUserAdmin } from "@/utils/adminUtils";

interface HotspotData {
  location: string;
  count: number;
  categories: { [key: string]: number };
  severity: 'low' | 'medium' | 'high';
  lat: number;
  lng: number;
}

interface AnalyticsData {
  reportsByType: { name: string; value: number; color: string }[];
  reportsByThreatLevel: { name: string; value: number; color: string }[];
  totalReports: number;
  hotspots: HotspotData[];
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

// Define threat levels for categories
const THREAT_LEVELS = {
  high: ['cyclones', 'tsunamis', 'storm_surges', 'tidal_waves'],
  medium: ['rip_currents', 'sharks', 'water_pollution', 'sea_level_rise'],
  low: ['algal_blooms', 'jellyfish_stings', 'hypothermia', 'coral_reef_damage']
};

// Colors for charts
const CHART_COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#ff00ff',
  '#00ffff', '#ff0000', '#0000ff', '#ffff00', '#ff8080', '#8080ff'
];

const THREAT_COLORS = {
  high: '#ef4444',
  medium: '#f97316', 
  low: '#22c55e'
};

const Analytics = () => {
  const { t } = useLanguage();
  const { activeUsers } = usePresence();
  usePageRefresh();
  
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [userRole, setUserRole] = useState<string>('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    reportsByType: [],
    reportsByThreatLevel: [],
    totalReports: 0,
    hotspots: []
  });

  useEffect(() => {
    fetchUserRole();
    fetchAnalyticsData();
    
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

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

  const fetchAnalyticsData = async () => {
    try {
      // Fetch all posts
      const { data: posts, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!posts || posts.length === 0) {
        setLoading(false);
        return;
      }

      // Process reports by type
      const typeCount: { [key: string]: number } = {};
      posts.forEach(post => {
        typeCount[post.category] = (typeCount[post.category] || 0) + 1;
      });

      const reportsByType = Object.entries(typeCount).map(([category, count], index) => ({
        name: CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] || category,
        value: count,
        color: CHART_COLORS[index % CHART_COLORS.length]
      }));

      // Process reports by threat level
      const threatCount = { high: 0, medium: 0, low: 0 };
      posts.forEach(post => {
        if (THREAT_LEVELS.high.includes(post.category)) {
          threatCount.high++;
        } else if (THREAT_LEVELS.medium.includes(post.category)) {
          threatCount.medium++;
        } else {
          threatCount.low++;
        }
      });

      const reportsByThreatLevel = [
        { name: 'High Threat', value: threatCount.high, color: THREAT_COLORS.high },
        { name: 'Medium Threat', value: threatCount.medium, color: THREAT_COLORS.medium },
        { name: 'Low Threat', value: threatCount.low, color: THREAT_COLORS.low }
      ].filter(item => item.value > 0);

      // Process hotspots (from posts with location data)
      const postsWithLocation = posts.filter(post => post.latitude && post.longitude);
      const locationGroups: { [key: string]: any[] } = {};
      
      postsWithLocation.forEach(post => {
        const key = post.location_name || `${post.latitude},${post.longitude}`;
        if (!locationGroups[key]) {
          locationGroups[key] = [];
        }
        locationGroups[key].push(post);
      });

      const hotspots: HotspotData[] = Object.entries(locationGroups)
        .map(([locationKey, locationPosts]) => {
          const categoryCount: { [key: string]: number } = {};
          locationPosts.forEach(post => {
            categoryCount[post.category] = (categoryCount[post.category] || 0) + 1;
          });

          const totalCount = locationPosts.length;
          let severity: 'low' | 'medium' | 'high' = 'low';
          
          if (totalCount >= 10) severity = 'high';
          else if (totalCount >= 5) severity = 'medium';

          return {
            location: locationPosts[0].location_name || 'Unknown Location',
            count: totalCount,
            categories: categoryCount,
            severity,
            lat: locationPosts[0].latitude,
            lng: locationPosts[0].longitude,
          };
        })
        .sort((a, b) => b.count - a.count);

      setAnalyticsData({
        reportsByType,
        reportsByThreatLevel,
        totalReports: posts.length,
        hotspots
      });

    } catch (error) {
      console.error('Error fetching analytics data:', error);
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

  // Check if user has access to analytics
  if (userRole !== 'disaster_manager' && userRole !== 'volunteer' && !isAdmin) {
    return (
      <div className="min-h-screen">
        <Header currentTime={currentTime} />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <AlertTriangle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground mb-2">Access Restricted</h1>
            <p className="text-muted-foreground">
              Analytics page is only available to disaster managers, volunteers, and administrators.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header currentTime={currentTime} />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">Loading analytics...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header currentTime={currentTime} />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">{t('Analytics Dashboard')}</h1>
          <p className="text-muted-foreground">{t('Comprehensive analysis of ocean hazard reports')}</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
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

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                  <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('Total Reports')}</p>
                  <p className="text-2xl font-bold">{analyticsData.totalReports}</p>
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
                  <p className="text-sm text-muted-foreground">{t('High Threat Reports')}</p>
                  <p className="text-2xl font-bold">
                    {analyticsData.reportsByThreatLevel.find(item => item.name === 'High Threat')?.value || 0}
                  </p>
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
                  <p className="text-2xl font-bold">{analyticsData.hotspots.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid gap-8 lg:grid-cols-2 mb-8">
          {/* Pie Chart - Reports by Type */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChartIcon className="h-5 w-5" />
                {t('Reports by Type')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analyticsData.reportsByType}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {analyticsData.reportsByType.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Bar Chart - Reports by Threat Level */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                {t('Reports by Threat Level')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsData.reportsByThreatLevel}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#8884d8">
                      {analyticsData.reportsByThreatLevel.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Hotspots Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              {t('Top Hotspots')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {analyticsData.hotspots.length === 0 ? (
                <div className="col-span-full text-center py-8">
                  <p className="text-muted-foreground text-lg">No hotspots detected</p>
                </div>
              ) : (
                analyticsData.hotspots.slice(0, 12).map((hotspot, index) => (
                  <div key={index} className="flex items-start gap-3 p-4 rounded-lg border">
                    <div className={`w-3 h-3 rounded-full ${getSeverityColor(hotspot.severity)} mt-1`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-sm truncate">{hotspot.location}</h4>
                        <Badge variant={getSeverityBadgeVariant(hotspot.severity)} className="ml-2">
                          {hotspot.count} reports
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(hotspot.categories).map(([category, count]) => (
                          <span key={category} className="text-xs bg-muted px-2 py-1 rounded">
                            {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS]} ({count})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Analytics;
