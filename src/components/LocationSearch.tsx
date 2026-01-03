import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Search, X, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface LocationSuggestion {
  id: string;
  name: string;
  description: string;
  coordinates?: [number, number];
}

interface LocationSearchProps {
  onLocationSelect: (location: LocationSuggestion) => void;
  placeholder?: string;
  value?: string;
}

// Nominatim API for real location search across India
const searchLocations = async (query: string): Promise<LocationSuggestion[]> => {
  if (query.length < 2) return [];
  
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(query)}&` +
      `countrycodes=in&` + // Restrict to India
      `format=json&` +
      `limit=8&` +
      `addressdetails=1&` +
      `extratags=1`
    );
    
    if (!response.ok) throw new Error('Search failed');
    
    const data = await response.json();
    
    return data.map((item: any, index: number) => ({
      id: item.place_id?.toString() || index.toString(),
      name: item.name || item.display_name.split(',')[0],
      description: item.display_name,
      coordinates: [parseFloat(item.lat), parseFloat(item.lon)]
    }));
  } catch (error) {
    console.error('Location search error:', error);
    return [];
  }
};

export const LocationSearch: React.FC<LocationSearchProps> = ({
  onLocationSelect,
  placeholder = "Search location...",
  value = ""
}) => {
  const [searchTerm, setSearchTerm] = useState(value);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (searchTerm.length >= 2) {
        setLoading(true);
        try {
          const results = await searchLocations(searchTerm);
          setSuggestions(results);
          setShowSuggestions(results.length > 0);
        } catch (error) {
          console.error('Search error:', error);
          setSuggestions([]);
          setShowSuggestions(false);
        } finally {
          setLoading(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
        setLoading(false);
      }
      setSelectedIndex(-1);
    }, 300); // Debounce search

    return () => clearTimeout(searchTimeout);
  }, [searchTerm]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleSuggestionClick = (location: LocationSuggestion) => {
    setSearchTerm(location.name);
    setShowSuggestions(false);
    onLocationSelect(location);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && suggestions[selectedIndex]) {
          handleSuggestionClick(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const currentLocation: LocationSuggestion = {
            id: 'current',
            name: 'Current Location',
            description: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            coordinates: [latitude, longitude]
          };
          onLocationSelect(currentLocation);
          setSearchTerm('Current Location');
          setShowSuggestions(false);
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  return (
    <div className="relative w-full">
      <div className="relative">
        {loading ? (
          <Loader2 className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
        ) : (
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        )}
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => searchTerm && setShowSuggestions(true)}
          className="pl-10 pr-20"
        />
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
          {searchTerm && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSearch}
              className="h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={getCurrentLocation}
            className="h-6 w-6 p-0"
            title="Use current location"
          >
            <MapPin className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <Card 
          ref={suggestionsRef}
          className="absolute top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto z-[9999] shadow-lg bg-background border"
        >
          {suggestions.map((location, index) => (
            <div
              key={location.id}
              className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-accent transition-colors ${
                index === selectedIndex ? 'bg-accent' : ''
              }`}
              onClick={() => handleSuggestionClick(location)}
            >
              <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">
                  {location.name}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {location.description}
                </div>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};
