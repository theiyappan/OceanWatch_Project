import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translateText } from '../api/translate';

interface TranslatedTextProps {
  children: string;
  className?: string;
  fallback?: string;
}

export const TranslatedText: React.FC<TranslatedTextProps> = ({ 
  children, 
  className = '', 
  fallback 
}) => {
  const { language } = useLanguage();
  const [translatedText, setTranslatedText] = useState(children);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const translateContent = async () => {
      if (!children || language === 'en') {
        setTranslatedText(children);
        return;
      }

      setIsTranslating(true);
      try {
        const translated = await translateText(children, 'en', language);
        setTranslatedText(translated);
      } catch (error) {
        console.error('Translation error:', error);
        setTranslatedText(fallback || children);
      } finally {
        setIsTranslating(false);
      }
    };

    translateContent();
  }, [children, language, fallback]);

  return (
    <span className={className}>
      {isTranslating && (
        <span className="inline-block w-2 h-2 bg-blue-500 rounded-full animate-pulse mr-1"></span>
      )}
      {translatedText}
    </span>
  );
};

// Hook for translating text in components
export const useTranslatedText = (text: string) => {
  const { language } = useLanguage();
  const [translatedText, setTranslatedText] = useState(text);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const translateContent = async () => {
      if (!text || language === 'en') {
        setTranslatedText(text);
        return;
      }

      setIsTranslating(true);
      try {
        const translated = await translateText(text, 'en', language);
        setTranslatedText(translated);
      } catch (error) {
        console.error('Translation error:', error);
        setTranslatedText(text);
      } finally {
        setIsTranslating(false);
      }
    };

    translateContent();
  }, [text, language]);

  return { translatedText, isTranslating };
};

export default TranslatedText;
