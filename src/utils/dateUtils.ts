/**
 * Format date for display in posts
 * @param {string} dateString - ISO date string
 * @param {string} language - Current language code (en, ta, hi, ml, te)
 * @returns {string} - Formatted date string (localized)
 */
const LOCALES: Record<string, string> = {
  en: 'en-US',
  ta: 'ta-IN',
  hi: 'hi-IN',
  ml: 'ml-IN',
  te: 'te-IN',
};

export function formatDate(dateString: string, language: string = 'en'): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  // Less than a minute
  if (diffInSeconds < 60) {
    switch (language) {
      case 'ta': return 'இப்போது';
      case 'hi': return 'अभी';
      case 'ml': return 'ഇപ്പൊഴാണ്';
      case 'te': return 'ఇప్పుడే';
      default: return 'Just now';
    }
  }

  // Less than an hour
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    switch (language) {
      case 'ta': return `${minutes} நிமிடங்களுக்கு முன்`;
      case 'hi': return `${minutes} मिनट पहले`;
      case 'ml': return `${minutes} മിനിറ്റ് മുമ്പ്`;
      case 'te': return `${minutes} నిమిషాల క్రితం`;
      default: return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    }
  }

  // Less than a day
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    switch (language) {
      case 'ta': return `${hours} மணிநேரங்களுக்கு முன்`;
      case 'hi': return `${hours} घंटे पहले`;
      case 'ml': return `${hours} മണിക്കൂർ മുമ്പ്`;
      case 'te': return `${hours} గంటల క్రితం`;
      default: return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    }
  }

  // Less than a week
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    switch (language) {
      case 'ta': return `${days} நாட்களுக்கு முன்`;
      case 'hi': return `${days} दिन पहले`;
      case 'ml': return `${days} ദിവസം മുമ്പ്`;
      case 'te': return `${days} రోజుల క్రితం`;
      default: return `${days} day${days > 1 ? 's' : ''} ago`;
    }
  }

  // More than a week, show actual date
  const locale = LOCALES[language] || 'en-US';
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Format time for display
 * @param {Date} date - Date object
 * @returns {string} - Formatted time string
 */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}
