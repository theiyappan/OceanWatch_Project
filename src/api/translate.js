// Translation API integration for OceanWatch
// Multiple translation providers for better reliability
const TRANSLATION_PROVIDERS = {
  libretranslate: {
    url: "https://libretranslate.de/translate",
    active: true
  },
  mymemory: {
    url: "https://api.mymemory.translated.net/get",
    active: true
  }
};

// Cache for translations to avoid repeated API calls
const translationCache = new Map();

// Language code mapping
const LANGUAGE_CODES = {
  'en': 'en',
  'hi': 'hi',
  'ta': 'ta',
  'ml': 'ml',
  'te': 'te'
};

// MyMemory language code mapping (uses ISO 639-1)
const MYMEMORY_CODES = {
  'en': 'en',
  'hi': 'hi',
  'ta': 'ta',
  'ml': 'ml',
  'te': 'te'
};

/**
 * Translate text using LibreTranslate API
 * @param {string} text - Text to translate
 * @param {string} sourceLang - Source language code
 * @param {string} targetLang - Target language code
 * @returns {Promise<string>} - Translated text
 */
async function translateWithLibreTranslate(text, sourceLang, targetLang) {
  const requestBody = {
    q: text,
    source: sourceLang === 'auto' ? 'auto' : (LANGUAGE_CODES[sourceLang] || 'en'),
    target: LANGUAGE_CODES[targetLang] || 'en',
    format: 'text'
  };
  
  const response = await fetch(TRANSLATION_PROVIDERS.libretranslate.url, {
    method: "POST",
    body: JSON.stringify(requestBody),
    headers: { 
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest"
    },
  });

  if (!response.ok) {
    throw new Error(`LibreTranslate HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.translatedText || text;
}

/**
 * Translate text using MyMemory API
 * @param {string} text - Text to translate
 * @param {string} sourceLang - Source language code
 * @param {string} targetLang - Target language code
 * @returns {Promise<string>} - Translated text
 */
async function translateWithMyMemory(text, sourceLang, targetLang) {
  const source = sourceLang === 'auto' ? 'en' : (MYMEMORY_CODES[sourceLang] || 'en');
  const target = MYMEMORY_CODES[targetLang] || 'en';
  
  const params = new URLSearchParams({
    q: text,
    langpair: `${source}|${target}`,
    de: 'oceanwatch@example.com' // Email for better rate limits
  });
  
  const response = await fetch(`${TRANSLATION_PROVIDERS.mymemory.url}?${params}`);
  
  if (!response.ok) {
    throw new Error(`MyMemory HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.responseData?.translatedText || text;
}

/**
 * Main translation function with fallback providers
 * @param {string} text - Text to translate
 * @param {string} sourceLang - Source language code
 * @param {string} targetLang - Target language code
 * @returns {Promise<string>} - Translated text
 */
export async function translateText(text, sourceLang = 'auto', targetLang = 'en') {
  console.log('translateText called:', { text: text?.substring(0, 50), sourceLang, targetLang });
  
  // Return original text if same language or no translation needed
  if (!text || !text.trim() || targetLang === 'en' || (sourceLang === targetLang && sourceLang !== 'auto')) {
    console.log('No translation needed, returning original text');
    return text;
  }

  // Create cache key
  const cacheKey = `${text}_${sourceLang}_${targetLang}`;
  
  // Check cache first
  if (translationCache.has(cacheKey)) {
    console.log('Found in cache');
    return translationCache.get(cacheKey);
  }

  // Try LibreTranslate first
  if (TRANSLATION_PROVIDERS.libretranslate.active) {
    try {
      console.log('Trying LibreTranslate...');
      const translatedText = await translateWithLibreTranslate(text, sourceLang, targetLang);
      
      // Only cache if we got a meaningful translation
      if (translatedText && translatedText !== text) {
        translationCache.set(cacheKey, translatedText);
        console.log('LibreTranslate successful:', translatedText?.substring(0, 50));
        return translatedText;
      }
    } catch (error) {
      console.warn('LibreTranslate failed:', error.message);
    }
  }

  // Fallback to MyMemory
  if (TRANSLATION_PROVIDERS.mymemory.active) {
    try {
      console.log('Trying MyMemory...');
      const translatedText = await translateWithMyMemory(text, sourceLang, targetLang);
      
      // Only cache if we got a meaningful translation
      if (translatedText && translatedText !== text) {
        translationCache.set(cacheKey, translatedText);
        console.log('MyMemory successful:', translatedText?.substring(0, 50));
        return translatedText;
      }
    } catch (error) {
      console.warn('MyMemory failed:', error.message);
    }
  }

  // If all providers fail, try local dictionary as last resort
  const localTranslation = getLocalTranslation(text, targetLang);
  if (localTranslation && localTranslation !== text) {
    translationCache.set(cacheKey, localTranslation);
    console.log('Using local translation:', localTranslation?.substring(0, 50));
    return localTranslation;
  }

  console.log('All translation methods failed, returning original text');
  return text;
}

/**
 * Translate multiple texts in batch
 * @param {string[]} texts - Array of texts to translate
 * @param {string} sourceLang - Source language code
 * @param {string} targetLang - Target language code
 * @returns {Promise<string[]>} - Array of translated texts
 */
export async function translateBatch(texts, sourceLang = 'en', targetLang = 'en') {
  if (sourceLang === targetLang || targetLang === 'en') {
    return texts;
  }

  try {
    const translations = await Promise.all(
      texts.map(text => translateText(text, sourceLang, targetLang))
    );
    return translations;
  } catch (error) {
    console.error("Batch translation error:", error);
    return texts; // Return original texts if translation fails
  }
}

/**
 * Clear translation cache (useful for memory management)
 */
export function clearTranslationCache() {
  translationCache.clear();
}

/**
 * Get cache size for debugging
 */
export function getCacheSize() {
  return translationCache.size;
}

/**
 * Local translation dictionary for common ocean-related terms
 */
function getLocalTranslation(text, targetLang) {
  const localDictionary = {
    // Common ocean hazard terms
    'dangerous': { hi: 'खतरनाक', ta: 'ஆபத்தான', ml: 'അപകടകരമായ', te: 'ప్రమాదకరమైన' },
    'warning': { hi: 'चेतावनी', ta: 'எச்சரிக்கை', ml: 'മുന്നറിയിപ്പ്', te: 'హెచ్చరిక' },
    'alert': { hi: 'अलर्ट', ta: 'எச்சரிக்கை', ml: 'അലേർട്ട്', te: 'అలర్ట్' },
    'emergency': { hi: 'आपातकाल', ta: 'அவசரநிலை', ml: 'അടിയന്തരാവസ്ഥ', te: 'అత్యవసర' },
    'safe': { hi: 'सुरक्षित', ta: 'பாதுகாப்பான', ml: 'സുരക്ഷിത', te: 'సురక్షిత' },
    'unsafe': { hi: 'असुरक्षित', ta: 'பாதுகாப்பற்ற', ml: 'സുരക്ഷിതമല്ലാത്ത', te: 'అసురక్షిత' },
    'high tide': { hi: 'उच्च ज्वार', ta: 'அதிக அலை', ml: 'ഉയർന്ന വേലിയേറ്റം', te: 'అధిక అలలు' },
    'low tide': { hi: 'कम ज्वार', ta: 'குறைந்த அலை', ml: 'താഴ്ന്ന വേലിയേറ്റം', te: 'తక్కువ అలలు' },
    'waves': { hi: 'लहरें', ta: 'அலைகள்', ml: 'തിരമാലകൾ', te: 'అలలు' },
    'storm': { hi: 'तूफान', ta: 'புயல்', ml: 'കൊടുങ്കാറ്റ്', te: 'తుఫాను' },
    'cyclone': { hi: 'चक्रवात', ta: 'சூறாவளி', ml: 'ചുഴലിക്കാറ്റ്', te: 'తుఫాను' },
    'tsunami': { hi: 'सुनामी', ta: 'சுனாமி', ml: 'സുനാമി', te: 'సునామీ' },
    'beach': { hi: 'समुद्र तट', ta: 'கடற்கரை', ml: 'കടൽത്തീരം', te: 'సముద్ర తీరం' },
    'coast': { hi: 'तट', ta: 'கடற்கரை', ml: 'തീരം', te: 'తీరం' },
    'ocean': { hi: 'महासागर', ta: 'கடல்', ml: 'സമുദ്രം', te: 'సముద్రం' },
    'sea': { hi: 'समुद्र', ta: 'கடல்', ml: 'കടൽ', te: 'సముద్రం' },
    'water': { hi: 'पानी', ta: 'நீர்', ml: 'വെള്ളം', te: 'నీరు' },
    'pollution': { hi: 'प्रदूषण', ta: 'மாசுபாடு', ml: 'മലിനീകരണം', te: 'కాలుష్యం' },
    'shark': { hi: 'शार्क', ta: 'சுறா', ml: 'സ്രാവ്', te: 'సొరచేప' },
    'jellyfish': { hi: 'जेलीफ़िश', ta: 'ஜெல்லிமீன்', ml: 'ജെല്ലിഫിഷ്', te: 'జెల్లీఫిష్' },
    'current': { hi: 'धारा', ta: 'நீரோட்டம்', ml: 'പ്രവാഹം', te: 'ప్రవాహం' },
    'rip current': { hi: 'रिप करंट', ta: 'ரிப் நீரோட்டம்', ml: 'റിപ്പ് കറന്റ്', te: 'రిప్ కరెంట్' },
    'high risk': { hi: 'उच्च जोखिम', ta: 'அதிக ஆபத்து', ml: 'ഉയർന്ന അപകടസാധ്യത', te: 'అధిక ప్రమాదం' },
    'low risk': { hi: 'कम जोखिम', ta: 'குறைந்த ஆபத்து', ml: 'കുറഞ്ഞ അപകടസാധ്യത', te: 'తక్కువ ప్రమాదం' },
    'moderate': { hi: 'मध्यम', ta: 'மிதமான', ml: 'മിതമായ', te: 'మధ్యస్థ' },
    'severe': { hi: 'गंभीर', ta: 'கடுமையான', ml: 'കഠിനമായ', te: 'తీవ్రమైన' },
    'critical': { hi: 'गंभीर', ta: 'முக்கியமான', ml: 'നിർണായക', te: 'క్లిష్టమైన' },
    'spotted': { hi: 'देखा गया', ta: 'காணப்பட்டது', ml: 'കണ്ടു', te: 'కనిపించింది' },
    'reported': { hi: 'रिपोर्ट किया गया', ta: 'அறிக்கை செய்யப்பட்டது', ml: 'റിപ്പോർട്ട് ചെയ്തു', te: 'నివేదించబడింది' },
    'observed': { hi: 'देखा गया', ta: 'கவனிக்கப்பட்டது', ml: 'നിരീക്ഷിച്ചു', te: 'గమనించబడింది' },
    'near': { hi: 'पास', ta: 'அருகில்', ml: 'അടുത്ത്', te: 'దగ్గర' },
    'approaching': { hi: 'आ रहा है', ta: 'நெருங்குகிறது', ml: 'അടുക്കുന്നു', te: 'దగ్గరపడుతోంది' },
    'avoid': { hi: 'बचें', ta: 'தவிர்க்கவும்', ml: 'ഒഴിവാക്കുക', te: 'నివారించండి' },
    'caution': { hi: 'सावधानी', ta: 'எச்சரிக்கை', ml: 'ജാഗ്രത', te: 'జాగ్రత్త' },
    'stay away': { hi: 'दूर रहें', ta: 'விலகி இருங்கள்', ml: 'അകന്നു നിൽക്കുക', te: 'దూరంగా ఉండండి' },
    'evacuate': { hi: 'खाली करें', ta: 'வெளியேறு', ml: 'ഒഴിഞ്ഞുപോകുക', te: 'ఖాళీ చేయండి' },
    'rescue': { hi: 'बचाव', ta: 'மீட்பு', ml: 'രക്ഷാപ്രവർത്തനം', te: 'రక్షణ' },
    'help': { hi: 'मदद', ta: 'உதவி', ml: 'സഹായം', te: 'సహాయం' },
    'today': { hi: 'आज', ta: 'இன்று', ml: 'ഇന്ന്', te: 'ఈరోజు' },
    'yesterday': { hi: 'कल', ta: 'நேற்று', ml: 'ഇന്നലെ', te: 'నిన్న' },
    'tomorrow': { hi: 'कल', ta: 'நாளை', ml: 'നാളെ', te: 'రేపు' },
    'now': { hi: 'अभी', ta: 'இப்போது', ml: 'ഇപ്പോൾ', te: 'ఇప్పుడు' },
    'urgent': { hi: 'तत्काल', ta: 'அவசர', ml: 'അടിയന്തര', te: 'అత్యవసర' },
    'immediately': { hi: 'तुरंत', ta: 'உடனடியாக', ml: 'ഉടനെ', te: 'వెంటనే' },
    'please': { hi: 'कृपया', ta: 'தயவுசெய்து', ml: 'ദയവായി', te: 'దయచేసి' },
    'thank you': { hi: 'धन्यवाद', ta: 'நன்றி', ml: 'നന്ദി', te: 'ధన్యవాదాలు' }
  };

  // Try exact match first
  const lowerText = text.toLowerCase().trim();
  if (localDictionary[lowerText] && localDictionary[lowerText][targetLang]) {
    return localDictionary[lowerText][targetLang];
  }

  // Try to find and replace known terms in the text
  let translatedText = text;
  let hasTranslation = false;
  
  for (const [english, translations] of Object.entries(localDictionary)) {
    if (translations[targetLang] && translatedText.toLowerCase().includes(english)) {
      const regex = new RegExp(`\\b${english}\\b`, 'gi');
      translatedText = translatedText.replace(regex, translations[targetLang]);
      hasTranslation = true;
    }
  }

  return hasTranslation ? translatedText : text;
}
