import { useState, useEffect, useCallback } from 'react';
import { translateText, translateBatch } from '../api/translate';
import { useLanguage } from '@/contexts/LanguageContext';

/**
 * Custom hook for real-time translation
 * @param {string|string[]} text - Text or array of texts to translate
 * @param {string} sourceLang - Source language (default: 'en')
 * @returns {object} - Translation state and functions
 */
export function useTranslation(text, sourceLang = 'en') {
  const { language } = useLanguage();
  const [translatedText, setTranslatedText] = useState(text);
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState(null);

  const translate = useCallback(async () => {
    console.log('Translation called:', { text, sourceLang, language });
    
    if (!text || language === sourceLang || language === 'en') {
      setTranslatedText(text);
      return;
    }

    setIsTranslating(true);
    setError(null);

    try {
      let result;
      if (Array.isArray(text)) {
        result = await translateBatch(text, sourceLang, language);
      } else {
        result = await translateText(text, sourceLang, language);
      }
      console.log('Translation result:', result);
      setTranslatedText(result);
    } catch (err) {
      console.error('Translation error:', err);
      setError(err.message);
      setTranslatedText(text); // Fallback to original text
    } finally {
      setIsTranslating(false);
    }
  }, [text, sourceLang, language]);

  useEffect(() => {
    translate();
  }, [translate]);

  return {
    translatedText,
    isTranslating,
    error,
    retranslate: translate
  };
}

/**
 * Hook for translating post content specifically
 * @param {object} post - Post object with title, content, etc.
 * @returns {object} - Translated post object
 */
export function usePostTranslation(post) {
  const { language } = useLanguage();
  const [translatedPost, setTranslatedPost] = useState(post);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    console.log('usePostTranslation called:', { post: post?.title, language });
    
    if (!post || language === 'en') {
      setTranslatedPost(post);
      return;
    }

    const translatePost = async () => {
      setIsTranslating(true);
      
      try {
        const textsToTranslate = [];
        const keys = [];

        // Collect all translatable fields
        if (post.title) {
          textsToTranslate.push(post.title);
          keys.push('title');
        }
        if (post.content) {
          textsToTranslate.push(post.content);
          keys.push('content');
        }
        if (post.location_name) {
          textsToTranslate.push(post.location_name);
          keys.push('location_name');
        }

        console.log('Texts to translate:', textsToTranslate);

        if (textsToTranslate.length === 0) {
          setTranslatedPost(post);
          return;
        }

        // Translate all texts in batch
        const translatedTexts = await translateBatch(textsToTranslate, 'en', language);
        console.log('Translated texts:', translatedTexts);
        
        // Reconstruct post with translated content
        const newPost = { ...post };
        keys.forEach((key, index) => {
          newPost[key] = translatedTexts[index];
        });

        console.log('Final translated post:', newPost);
        setTranslatedPost(newPost);
      } catch (error) {
        console.error('Post translation error:', error);
        setTranslatedPost(post); // Fallback to original
      } finally {
        setIsTranslating(false);
      }
    };

    translatePost();
  }, [post, language]);

  return {
    translatedPost,
    isTranslating
  };
}
