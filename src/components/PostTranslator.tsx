import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translateText, translateBatch } from '../api/translate';

interface PostTranslatorProps {
  post: any;
  children: (translatedPost: any, isTranslating: boolean) => React.ReactNode;
}

// Cache for translated posts to avoid re-translating
const postTranslationCache = new Map<string, any>();

export const PostTranslator: React.FC<PostTranslatorProps> = ({ post, children }) => {
  const { language } = useLanguage();
  const [translatedPost, setTranslatedPost] = useState(post);
  const [isTranslating, setIsTranslating] = useState(false);
  const translationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Clear any pending translation timeout
    if (translationTimeoutRef.current) {
      clearTimeout(translationTimeoutRef.current);
    }

    const translatePost = async () => {
      console.log('PostTranslator: Starting translation for language:', language);
      
      if (!post || language === 'en') {
        console.log('PostTranslator: No translation needed, setting original post');
        setTranslatedPost(post);
        postTranslationCache.clear(); // Clear cache when switching to English
        return;
      }

      // Check cache first
      const cacheKey = `${post.id}_${language}`;
      if (postTranslationCache.has(cacheKey)) {
        console.log('PostTranslator: Using cached translation');
        setTranslatedPost(postTranslationCache.get(cacheKey));
        return;
      }

      setIsTranslating(true);
      console.log('PostTranslator: Translating post:', post.title?.substring(0, 50));

      try {
        const fieldsToTranslate: { [key: string]: string } = {};

        // Collect all translatable fields - expanded list
        const translatableFields = [
          'title',
          'content',
          'description',
          'location_name',
          'location',
          'author_name',
          'category_description',
          'severity_description',
          'additional_info',
          'instructions',
          'warning_message'
        ];

        // Collect fields that exist in the post
        translatableFields.forEach(field => {
          if (post[field] && typeof post[field] === 'string' && post[field].trim()) {
            fieldsToTranslate[field] = post[field];
          }
        });

        console.log('PostTranslator: Fields to translate:', Object.keys(fieldsToTranslate));

        if (Object.keys(fieldsToTranslate).length === 0) {
          setTranslatedPost(post);
          setIsTranslating(false);
          return;
        }

        // Batch translate all fields
        const translationPromises = Object.entries(fieldsToTranslate).map(
          async ([key, text]) => {
            try {
              // Add context hints for better translation
              let contextualText = text;
              if (key === 'location_name' || key === 'location') {
                contextualText = `Location: ${text}`;
              } else if (key === 'author_name') {
                contextualText = `Person name: ${text}`;
              } else if (key === 'category_description') {
                contextualText = `Ocean hazard category: ${text}`;
              }

              const translated = await translateText(contextualText, 'auto', language);
              
              // Remove context prefix if it was added
              if (translated.startsWith('Location:') || 
                  translated.startsWith('Person name:') || 
                  translated.startsWith('Ocean hazard category:')) {
                return translated.split(':').slice(1).join(':').trim();
              }
              
              return translated;
            } catch (error) {
              console.warn(`Failed to translate ${key}:`, error);
              return text; // Return original on error
            }
          }
        );

        const translatedValues = await Promise.all(translationPromises);

        // Reconstruct post with translated content
        const newPost = { ...post };
        Object.keys(fieldsToTranslate).forEach((key, index) => {
          newPost[key] = translatedValues[index];
        });

        // Special handling for category labels
        if (post.category) {
          const categoryLabels: { [key: string]: { [lang: string]: string } } = {
            'storm_surges': { hi: 'तूफानी लहरें', ta: 'புயல் அலைகள்', ml: 'കൊടുങ്കാറ്റ് തിരമാലകൾ', te: 'తుఫాను అలలు' },
            'cyclones': { hi: 'चक्रवात', ta: 'சூறாவளி', ml: 'ചുഴലിക്കാറ്റ്', te: 'తుఫానులు' },
            'rip_currents': { hi: 'रिप करंट', ta: 'ரிப் நீரோட்டங்கள்', ml: 'റിപ്പ് കറന്റുകൾ', te: 'రిప్ కరెంట్లు' },
            'tsunamis': { hi: 'सुनामी', ta: 'சுனாமி', ml: 'സുനാമി', te: 'సునామీ' },
            'water_pollution': { hi: 'जल प्रदूषण', ta: 'நீர் மாசுபாடு', ml: 'ജല മലിനീകരണം', te: 'నీటి కాలుష్యం' },
            'algal_blooms': { hi: 'शैवाल खिलना', ta: 'பாசி பூக்கள்', ml: 'ആൽഗൽ ബ്ലൂംസ്', te: 'ఆల్గల్ బ్లూమ్స్' },
            'sharks': { hi: 'शार्क', ta: 'சுறாக்கள்', ml: 'സ്രാവുകൾ', te: 'సొరచేపలు' },
            'jellyfish_stings': { hi: 'जेलीफिश डंक', ta: 'ஜெல்லிமீன் கொட்டுதல்', ml: 'ജെല്ലിഫിഷ് കുത്തൽ', te: 'జెల్లీఫిష్ కుట్టడం' },
            'hypothermia': { hi: 'हाइपोथर्मिया', ta: 'உடல்வெப்பநிலை குறைவு', ml: 'ഹൈപ്പോതെർമിയ', te: 'హైపోథర్మియా' },
            'coral_reef_damage': { hi: 'कोरल रीफ क्षति', ta: 'பவள பாறை சேதம்', ml: 'പവിഴപ്പുറ്റ് നാശം', te: 'పగడపు దిబ్బల నష్టం' },
            'tidal_waves': { hi: 'ज्वारीय लहरें', ta: 'அலை அலைகள்', ml: 'വേലിയേറ്റ തിരമാലകൾ', te: 'అలల తరంగాలు' },
            'sea_level_rise': { hi: 'समुद्री जल स्तर वृद्धि', ta: 'கடல் மட்ட உயர்வு', ml: 'സമുദ്രനിരപ്പ് വർദ്ധനവ്', te: 'సముద్ర మట్టం పెరుగుట' }
          };

          if (categoryLabels[post.category] && categoryLabels[post.category][language]) {
            newPost.category_label = categoryLabels[post.category][language];
          }
        }

        console.log('PostTranslator: Final translated post:', newPost);
        
        // Cache the translation
        postTranslationCache.set(cacheKey, newPost);
        
        setTranslatedPost(newPost);
      } catch (error) {
        console.error('PostTranslator: Translation error:', error);
        setTranslatedPost(post); // Fallback to original
      } finally {
        setIsTranslating(false);
      }
    };

    // Add a small delay to batch multiple rapid language changes
    translationTimeoutRef.current = setTimeout(() => {
      translatePost();
    }, 100);

    // Cleanup function
    return () => {
      if (translationTimeoutRef.current) {
        clearTimeout(translationTimeoutRef.current);
      }
    };
  }, [post, language]);

  return <>{children(translatedPost, isTranslating)}</>;
};

// Export function to clear cache when needed
export const clearPostTranslationCache = () => {
  postTranslationCache.clear();
};

export default PostTranslator;
