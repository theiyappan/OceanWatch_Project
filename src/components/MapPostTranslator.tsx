import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translateText } from '../api/translate';
import { formatDate } from '../utils/dateUtils';

interface MapPostTranslatorProps {
  posts: any[];
  children: (translatedPosts: any[], isTranslating: boolean) => React.ReactNode;
}

// Cache for translated map posts
const mapPostCache = new Map<string, any[]>();

export const MapPostTranslator: React.FC<MapPostTranslatorProps> = ({ posts, children }) => {
  const { language, t } = useLanguage();
  const [translatedPosts, setTranslatedPosts] = useState(posts);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const translateMapPosts = async () => {
      if (!posts || posts.length === 0 || language === 'en') {
        setTranslatedPosts(posts);
        return;
      }

      // Create cache key based on post IDs and language
      const postIds = posts.map(p => p.id).sort().join('_');
      const cacheKey = `${postIds}_${language}`;

      // Check cache
      if (mapPostCache.has(cacheKey)) {
        setTranslatedPosts(mapPostCache.get(cacheKey)!);
        return;
      }

      setIsTranslating(true);

      try {
        const translatedPostsArray = await Promise.all(
          posts.map(async (post) => {
            try {
              // Translate title
              const translatedTitle = post.title 
                ? await translateText(post.title, 'auto', language)
                : post.title;

              // Translate location name
              const translatedLocation = post.location_name
                ? await translateText(`Location: ${post.location_name}`, 'auto', language)
                : post.location_name;

              // Clean up location translation
              let cleanLocation = translatedLocation;
              if (cleanLocation && cleanLocation.startsWith('Location:')) {
                cleanLocation = cleanLocation.replace('Location:', '').trim();
              }

              // Translate author name (if needed)
              const translatedAuthor = post.author_name && post.author_name !== 'Anonymous User'
                ? post.author_name // Keep original names
                : t('Anonymous User');

              return {
                ...post,
                title: translatedTitle,
                location_name: cleanLocation,
                author_name: translatedAuthor,
                formatted_date: formatDate(post.created_at, language)
              };
            } catch (error) {
              console.warn('Failed to translate map post:', error);
              return post;
            }
          })
        );

        // Cache the results
        mapPostCache.set(cacheKey, translatedPostsArray);
        setTranslatedPosts(translatedPostsArray);
      } catch (error) {
        console.error('Map posts translation error:', error);
        setTranslatedPosts(posts);
      } finally {
        setIsTranslating(false);
      }
    };

    translateMapPosts();
  }, [posts, language, t]);

  return <>{children(translatedPosts, isTranslating)}</>;
};

// Clear cache function
export const clearMapPostCache = () => {
  mapPostCache.clear();
};

export default MapPostTranslator;
