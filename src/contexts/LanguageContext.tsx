import React, { createContext, useContext, useState, ReactNode } from 'react';

interface LanguageContextType {
  language: string;
  setLanguage: (lang: string) => void;
  t: (key: string) => string;
  translatePost: (text: string) => string;
}

const translations: Record<string, Record<string, string>> = {
  en: {
    // Navigation & Headers
    'Ocean Hazard Reports': 'Ocean Hazard Reports',
    'Live Crowd-Source Map': 'Live Crowd-Source Map',
    'Community-driven ocean safety reporting': 'Community-driven ocean safety reporting',
    'Real-time visualization of ocean hazard reports': 'Real-time visualization of ocean hazard reports',
    'users online': 'users online',
    
    // Actions & Buttons
    'Create Report': 'Create Report',
    'Clear': 'Clear',
    'Reset': 'Reset',
    'Apply Filters': 'Apply Filters',
    'All Posts': 'All Posts',
    'My Posts Only': 'My Posts Only',
    'Resetting...': 'Resetting...',
    'Home': 'Home',
    'Map': 'Map',
    'Profile': 'Profile',
    'Log out': 'Log out',
    'Sign In': 'Sign In',
    
    // Categories
    'All Categories': 'All Categories',
    'Storm Surges': 'Storm Surges',
    'Cyclones': 'Cyclones',
    'Rip Currents': 'Rip Currents',
    'Tsunamis': 'Tsunamis',
    'Water Pollution': 'Water Pollution',
    'Algal Blooms': 'Algal Blooms',
    'Sharks': 'Sharks',
    'Jellyfish Stings': 'Jellyfish Stings',
    'Hypothermia': 'Hypothermia',
    'Coral Reef Damage': 'Coral Reef Damage',
    'Tidal Waves': 'Tidal Waves',
    'Sea Level Rise': 'Sea Level Rise',
    
    // Dashboard
    'Total Reports': 'Total Reports',
    'Total Posts': 'Total Posts',
    'Online Users': 'Online Users',
    'Active Users': 'Active Users',
    'Active Alerts': 'Active Alerts',
    'Hotspots': 'Hotspots',
    'Top Hotspots': 'Top Hotspots',
    'Threat Levels': 'Threat Levels',
    'High Risk Areas': 'High Risk Areas',
    'Recent Activity': 'Recent Activity',
    'Interactive Map': 'Interactive Map',
    
    // Filters
    'Filters': 'Filters',
    'Category': 'Category',
    'Location': 'Location',
    'From Date': 'From Date',
    'To Date': 'To Date',
    'Actions': 'Actions',
    'Filter by category': 'Filter by category',
    'Filter by user': 'Filter by user',
    'Search location...': 'Search location...',
    
    // Messages
    'No reports found': 'No reports found',
    'Try adjusting your filters or create a new report': 'Try adjusting your filters or create a new report',
    
    // Post Content
    'Ocean Reporter': 'Ocean Reporter',
    'Anonymous User': 'Anonymous User',
    'Posted by': 'Posted by',
    'Created': 'Created',
    'Description': 'Description',
    'Reported by': 'Reported by',
    'Loading posts...': 'Loading posts...',
    'report': 'report',
    'reports': 'reports',
    
    // Map specific
    'Send Emergency Alert': 'Send Emergency Alert',
    'Threat Level': 'Threat Level',
    'View All Reports': 'View All Reports',
    'Emergency Contacts': 'Emergency Contacts',
    
    // Time
    'Today': 'Today',
    'Yesterday': 'Yesterday',
    'days ago': 'days ago',
    'hours ago': 'hours ago',
    'minutes ago': 'minutes ago',
    'just now': 'just now',
    
    // Status
    'Active': 'Active',
    'Inactive': 'Inactive',
    'Pending': 'Pending',
    'Resolved': 'Resolved',
    'Critical': 'Critical',
    'Warning': 'Warning',
    'Safe': 'Safe',
    
    // Actions
    'Edit': 'Edit',
    'Delete': 'Delete',
    'Save': 'Save',
    'Cancel': 'Cancel',
    'Submit': 'Submit',
    'View': 'View',
    'Share': 'Share',
    'Report': 'Report',
    'Flag': 'Flag',
    
    // Forms
    'Title': 'Title',
    'Content': 'Content',
    'Select Category': 'Select Category',
    'Select Location': 'Select Location',
    'Upload Image': 'Upload Image',
    'Upload Video': 'Upload Video',
    'Required field': 'Required field',
    'Invalid input': 'Invalid input',
  },
  ta: {
    // Navigation & Headers
    'Ocean Hazard Reports': 'கடல் அபாய அறிக்கைகள்',
    'Live Crowd-Source Map': 'நேரடி மக்கள் மூல வரைபடம்',
    'Community-driven ocean safety reporting': 'சமூக அடிப்படையிலான கடல் பாதுகாப்பு அறிக்கையிடல்',
    'Real-time visualization of ocean hazard reports': 'கடல் அபாய அறிக்கைகளின் நேரடி காட்சிப்படுத்தல்',
    'users online': 'பயனர்கள் ஆன்லைனில்',
    
    // Actions & Buttons
    'Create Report': 'அறிக்கை உருவாக்கு',
    'Clear': 'அழிக்கவும்',
    'Reset': 'மீட்டமை',
    'Apply Filters': 'வடிகட்டிகளை பயன்படுத்து',
    'All Posts': 'அனைத்து இடுகைகள்',
    'My Posts Only': 'என் இடுகைகள் மட்டும்',
    'Resetting...': 'மீட்டமைக்கிறது...',
    'Home': 'வீடு',
    'Map': 'வரைபடம்',
    'Profile': 'சுவரிவரி',
    'Log out': 'வெளியேறு',
    'Sign In': 'உள்நுழை',
    
    // Categories
    'All Categories': 'அனைத்து வகைகள்',
    'Storm Surges': 'புயல் அலைகள்',
    'Cyclones': 'சூறாவளி',
    'Rip Currents': 'ரிப் நீரோட்டங்கள்',
    'Tsunamis': 'சுனாமி',
    'Water Pollution': 'நீர் மாசுபாடு',
    'Algal Blooms': 'பாசி பூக்கள்',
    'Sharks': 'சுறாக்கள்',
    'Jellyfish Stings': 'ஜெல்லிமீன் கொட்டுதல்',
    'Hypothermia': 'உடல்வெப்பநிலை குறைவு',
    'Coral Reef Damage': 'பவள பாறை சேதம்',
    'Tidal Waves': 'அலை அலைகள்',
    'Sea Level Rise': 'கடல் மட்ட உயர்வு',
    
    // Dashboard
    'Total Reports': 'மொத்த அறிக்கைகள்',
    'Total Posts': 'மொத்த இடுகைகள்',
    'Online Users': 'ஆன்லைன் பயனர்கள்',
    'Active Users': 'செயலில் உள்ள பயனர்கள்',
    'Active Alerts': 'செயலில் உள்ள எச்சரிக்கைகள்',
    'Hotspots': 'ஹாட்ஸ்பாட்கள்',
    'Top Hotspots': 'முதல் ஹாட்ஸ்பாட்கள்',
    'Threat Levels': 'அச்சுறுத்தல் நிலைகள்',
    'Recent Activity': 'சமீபத்திய செயல்பாடு',
    'Interactive Map': 'ஊடாடும் வரைபடம்',
    
    // Messages
    'No reports found': 'அறிக்கைகள் எதுவும் கிடைக்கவில்லை',
    'Try adjusting your filters or create a new report': 'வடிகட்டிகளை சரிசெய்யவும் அல்லது புதிய அறிக்கை உருவாக்கவும்',
    'Ocean Reporter': 'கடல் நிருபர்',
    'Anonymous User': 'அடையாள இல்லாத பயனர்',
    'Posted by': 'இடுகையிட்டவர்',
    'Created': 'உருவாக்கப்பட்டது',
    'Description': 'விளக்கம்',
    'Reported by': 'அறிக்கை செய்தவர்',
    'Loading posts...': 'இடுகைகள் ஏற்றப்படுகிறது...',
    'report': 'அறிக்கை',
    'reports': 'அறிக்கைகள்',
    
    // Map specific
    'Send Emergency Alert': 'அவசர எச்சரிக்கை அனுப்பு',
    'Threat Level': 'அச்சுறுத்தல் நிலை',
    'View All Reports': 'அனைத்து அறிக்கைகளையும் காண்க',
    'Emergency Contacts': 'அவசர தொடர்புகள்',
    
    // Time
    'Today': 'இன்று',
    'Yesterday': 'நேற்று',
    'days ago': 'நாட்களுக்கு முன்',
    'hours ago': 'மணிநேரங்களுக்கு முன்',
    'minutes ago': 'நிமிடங்களுக்கு முன்',
    'just now': 'இப்போது',
    
    // Status
    'Active': 'செயலில்',
    'Inactive': 'செயலற்ற',
    'Pending': 'நிலுவையில்',
    'Resolved': 'தீர்க்கப்பட்டது',
    'Critical': 'மிக முக்கியமான',
    'Warning': 'எச்சரிக்கை',
    'Safe': 'பாதுகாப்பான',
    
    // Actions
    'Edit': 'திருத்து',
    'Delete': 'நீக்கு',
    'Save': 'சேமி',
    'Cancel': 'ரத்து செய்',
    'Submit': 'சமர்ப்பி',
    'View': 'காண்க',
    'Share': 'பகிர்',
    'Report': 'புகார்',
    'Flag': 'கொடியிடு',
    
    // Forms
    'Title': 'தலைப்பு',
    'Content': 'உள்ளடக்கம்',
    'Select Category': 'வகையை தேர்ந்தெடு',
    'Select Location': 'இடத்தை தேர்ந்தெடு',
    'Upload Image': 'படம் பதிவேற்று',
    'Upload Video': 'வீடியோ பதிவேற்று',
    'Required field': 'தேவையான புலம்',
    'Invalid input': 'தவறான உள்ளீடு',
  },
  hi: {
    // Navigation & Headers
    'Ocean Hazard Reports': 'समुद्री खतरा रिपोर्ट',
    'Live Crowd-Source Map': 'लाइव क्राउड-सोर्स मैप',
    'Community-driven ocean safety reporting': 'समुदाय-संचालित समुद्री सुरक्षा रिपोर्टिंग',
    'Real-time visualization of ocean hazard reports': 'समुद्री खतरा रिपोर्ट का रियल-टाइम विज़ुअलाइज़ेशन',
    'users online': 'उपयोगकर्ता ऑनलाइन',
    
    // Actions & Buttons
    'Create Report': 'रिपोर्ट बनाएं',
    'Clear': 'साफ़ करें',
    'Reset': 'रीसेट',
    'Apply Filters': 'फ़िल्टर लागू करें',
    'All Posts': 'सभी पोस्ट',
    'My Posts Only': 'केवल मेरी पोस्ट',
    'Resetting...': 'रीसेट कर रहे हैं...',
    'Home': 'घर',
    'Map': 'मैप',
    'Profile': 'प्रोफाइल',
    'Log out': 'लॉग आउट',
    'Sign In': 'साइन इन',
    
    // Categories
    'All Categories': 'सभी श्रेणियां',
    'Storm Surges': 'तूफानी लहरें',
    'Cyclones': 'चक्रवात',
    'Rip Currents': 'रिप करंट',
    'Tsunamis': 'सुनामी',
    'Water Pollution': 'जल प्रदूषण',
    'Algal Blooms': 'शैवाल खिलना',
    'Sharks': 'शार्क',
    'Jellyfish Stings': 'जेलीफिश डंक',
    'Hypothermia': 'हाइपोथर्मिया',
    'Coral Reef Damage': 'कोरल रीफ क्षति',
    'Tidal Waves': 'ज्वारीय लहरें',
    'Sea Level Rise': 'समुद्री जल स्तर वृद्धि',
    
    // Dashboard
    'Total Reports': 'कुल रिपोर्ट',
    'Total Posts': 'कुल पोस्ट',
    'Online Users': 'ऑनलाइन उपयोगकर्ता',
    'Active Users': 'सक्रिय उपयोगकर्ता',
    'Active Alerts': 'सक्रिय अलर्ट',
    'Hotspots': 'हॉटस्पॉट',
    'Top Hotspots': 'शीर्ष हॉटस्पॉट',
    'Threat Levels': 'खतरा स्तर',
    'Filters': 'फ़िल्टर',
    
    // Messages
    'No reports found': 'कोई रिपोर्ट नहीं मिली',
    'Try adjusting your filters or create a new report': 'फ़िल्टर समायोजित करें या नई रिपोर्ट बनाएं',
    'Ocean Reporter': 'समुद्री रिपोर्टर',
    'Anonymous User': 'अज्ञात उपयोगकर्ता',
    'Posted by': 'द्वारा पोस्ट किया गया',
    'Created': 'बनाया गया',
    'Description': 'विवरण',
    'Reported by': 'रिपोर्ट करने वाला',
    'Loading posts...': 'पोस्ट लोड हो रही हैं...',
    'report': 'रिपोर्ट',
    'reports': 'रिपोर्ट्स',
    
    // Map specific
    'Send Emergency Alert': 'आपातकालीन चेतावनी भेजें',
    'High Risk Areas': 'उच्च जोखिम क्षेत्र',
    'Threat Level': 'खतरे का स्तर',
    'View All Reports': 'सभी रिपोर्ट देखें',
    'Emergency Contacts': 'आपातकालीन संपर्क',
    
    // Time
    'Today': 'आज',
    'Yesterday': 'कल',
    'days ago': 'दिन पहले',
    'hours ago': 'घंटे पहले',
    'minutes ago': 'मिनट पहले',
    'just now': 'अभी',
    
    // Status
    'Active': 'सक्रिय',
    'Inactive': 'निष्क्रिय',
    'Pending': 'लंबित',
    'Resolved': 'हल किया गया',
    'Critical': 'गंभीर',
    'Warning': 'चेतावनी',
    'Safe': 'सुरक्षित',
    
    // Actions
    'Edit': 'संपादित करें',
    'Delete': 'हटाएं',
    'Save': 'सहेजें',
    'Cancel': 'रद्द करें',
    'Submit': 'जमा करें',
    'View': 'देखें',
    'Share': 'साझा करें',
    'Report': 'रिपोर्ट',
    'Flag': 'फ्लैग',
    
    // Forms
    'Title': 'शीर्षक',
    'Content': 'सामग्री',
    'Select Category': 'श्रेणी चुनें',
    'Select Location': 'स्थान चुनें',
    'Upload Image': 'छवि अपलोड करें',
    'Upload Video': 'वीडियो अपलोड करें',
    'Required field': 'आवश्यक फ़ील्ड',
    'Invalid input': 'अमान्य इनपुट',
  },
  ml: {
    // Navigation & Headers
    'Ocean Hazard Reports': 'സമുദ്ര അപകട റിപ്പോർട്ടുകൾ',
    'Live Crowd-Source Map': 'ലൈവ് ക്രൗഡ്-സോഴ്സ് മാപ്പ്',
    'Community-driven ocean safety reporting': 'കമ്മ്യൂണിറ്റി-നയിക്കുന്ന സമുദ്ര സുരക്ഷാ റിപ്പോർട്ടിംഗ്',
    'Real-time visualization of ocean hazard reports': 'സമുദ്ര അപകട റിപ്പോർട്ടുകളുടെ തത്സമയ ദൃശ്യവൽക്കരണം',
    'users online': 'ഉപയോക്താക്കൾ ഓൺലൈനിൽ',
    
    // Actions & Buttons
    'Create Report': 'റിപ്പോർട്ട് സൃഷ്ടിക്കുക',
    'Clear': 'മായ്ക്കുക',
    'Reset': 'പുനഃസജ്ജമാക്കുക',
    'Apply Filters': 'ഫിൽട്ടറുകൾ പ്രയോഗിക്കുക',
    'All Posts': 'എല്ലാ പോസ്റ്റുകളും',
    'My Posts Only': 'എന്റെ പോസ്റ്റുകൾ മാത്രം',
    'Resetting...': 'പുനഃസജ്ജമാക്കുന്നു...',
    'Home': 'വീട്',
    'Map': 'മാപ്പ്',
    'Profile': 'പ്രോഫൈൽ',
    'Log out': 'ലോഗ് ആഉട്ട്',
    'Sign In': 'സൈൻ ഇൻ',
    
    // Categories
    'All Categories': 'എല്ലാ വിഭാഗങ്ങളും',
    'Storm Surges': 'കൊടുങ്കാറ്റ് തിരമാലകൾ',
    'Cyclones': 'ചുഴലിക്കാറ്റ്',
    'Rip Currents': 'റിപ്പ് കറന്റുകൾ',
    'Tsunamis': 'സുനാമി',
    'Water Pollution': 'ജല മലിനീകരണം',
    'Algal Blooms': 'ആൽഗൽ ബ്ലൂംസ്',
    'Sharks': 'സ്രാവുകൾ',
    'Jellyfish Stings': 'ജെല്ലിഫിഷ് കുത്തൽ',
    'Hypothermia': 'ഹൈപ്പോതെർമിയ',
    'Coral Reef Damage': 'പവിഴപ്പുറ്റ് നാശം',
    'Tidal Waves': 'വേലിയേറ്റ തിരമാലകൾ',
    'Sea Level Rise': 'സമുദ്രനിരപ്പ് വർദ്ധനവ്',
    
    // Dashboard
    'Total Reports': 'മൊത്തം റിപ്പോർട്ടുകൾ',
    'Total Posts': 'മൊത്തം പോസ്റ്റുകൾ',
    'Online Users': 'ഓൺലൈൻ ഉപയോക്താക്കൾ',
    'Active Users': 'സജീവ ഉപയോക്താക്കൾ',
    'Active Alerts': 'സജീവ മുന്നറിയിപ്പുകൾ',
    'Hotspots': 'ഹോട്ട്സ്പോട്ടുകൾ',
    'Top Hotspots': 'മുൻനിര ഹോട്ട്സ്പോട്ടുകൾ',
    'Threat Levels': 'ഭീഷണി നിലകൾ',
    'Filters': 'ഫിൽട്ടറുകൾ',
    
    // Messages
    'No reports found': 'റിപ്പോർട്ടുകളൊന്നും കണ്ടെത്തിയില്ല',
    'Try adjusting your filters or create a new report': 'ഫിൽട്ടറുകൾ ക്രമീകരിക്കുക അല്ലെങ്കിൽ പുതിയ റിപ്പോർട്ട് സൃഷ്ടിക്കുക',
    'Ocean Reporter': 'സമുദ്ര റിപ്പോർട്ടർ',
    'Anonymous User': 'അജ്ഞാത ഉപയോക്താവ്',
    'Posted by': 'പോസ്റ്റ് ചെയ്തത്',
    'Created': 'സൃഷ്ടിച്ചത്',
    'Description': 'വിവരണം',
    'Reported by': 'റിപ്പോർട്ട് ചെയ്തത്',
    'Loading posts...': 'പോസ്റ്റുകൾ ലോഡ് ചെയ്യുന്നു...',
    'report': 'റിപ്പോർട്ട്',
    'reports': 'റിപ്പോർട്ടുകൾ',
    
    // Map specific
    'Send Emergency Alert': 'അടിയന്തര മുന്നറിയിപ്പ് അയയ്ക്കുക',
    'High Risk Areas': 'ഉയർന്ന അപകട മേഖലകൾ',
    'Threat Level': 'ഭീഷണി നില',
    'View All Reports': 'എല്ലാ റിപ്പോർട്ടുകളും കാണുക',
    'Emergency Contacts': 'അടിയന്തര കോൺടാക്റ്റുകൾ',
    
    // Time
    'Today': 'ഇന്ന്',
    'Yesterday': 'ഇന്നലെ',
    'days ago': 'ദിവസങ്ങൾക്ക് മുമ്പ്',
    'hours ago': 'മണിക്കൂറുകൾക്ക് മുമ്പ്',
    'minutes ago': 'മിനിറ്റുകൾക്ക് മുമ്പ്',
    'just now': 'ഇപ്പോൾ',
    
    // Status
    'Active': 'സജീവം',
    'Inactive': 'നിഷ്ക്രിയം',
    'Pending': 'തീർപ്പാക്കാത്ത',
    'Resolved': 'പരിഹരിച്ചു',
    'Critical': 'നിർണായകം',
    'Warning': 'മുന്നറിയിപ്പ്',
    'Safe': 'സുരക്ഷിതം',
    
    // Actions
    'Edit': 'എഡിറ്റ്',
    'Delete': 'ഇല്ലാതാക്കുക',
    'Save': 'സേവ്',
    'Cancel': 'റദ്ദാക്കുക',
    'Submit': 'സമർപ്പിക്കുക',
    'View': 'കാണുക',
    'Share': 'പങ്കിടുക',
    'Report': 'റിപ്പോർട്ട്',
    'Flag': 'ഫ്ലാഗ്',
    
    // Forms
    'Title': 'ശീർഷകം',
    'Content': 'ഉള്ളടക്കം',
    'Select Category': 'വിഭാഗം തിരഞ്ഞെടുക്കുക',
    'Select Location': 'സ്ഥലം തിരഞ്ഞെടുക്കുക',
    'Upload Image': 'ചിത്രം അപ്‌ലോഡ് ചെയ്യുക',
    'Upload Video': 'വീഡിയോ അപ്‌ലോഡ് ചെയ്യുക',
    'Required field': 'ആവശ്യമായ ഫീൽഡ്',
    'Invalid input': 'അസാധുവായ ഇൻപുട്ട്',
  },
  te: {
    // Navigation & Headers
    'Ocean Hazard Reports': 'సముద్ర ప్రమాద నివేదికలు',
    'Live Crowd-Source Map': 'లైవ్ క్రౌడ్-సోర్స్ మ్యాప్',
    'Community-driven ocean safety reporting': 'కమ్యూనిటీ-నడిచే సముద్ర భద్రతా రిపోర్టింగ్',
    'Real-time visualization of ocean hazard reports': 'సముద్ర ప్రమాద నివేదికల రియల్-టైమ్ విజువలైజేషన్',
    'users online': 'వినియోగదారులు ఆన్‌లైన్‌లో',
    
    // Actions & Buttons
    'Create Report': 'నివేదిక సృష్టించండి',
    'Clear': 'క్లియర్',
    'Reset': 'రీసెట్',
    'Apply Filters': 'ఫిల్టర్లను వర్తింపజేయండి',
    'All Posts': 'అన్ని పోస్ట్‌లు',
    'My Posts Only': 'నా పోస్ట్‌లు మాత్రమే',
    'Resetting...': 'రీసెట్ చేస్తోంది...',
    'Home': 'ఇల్లు',
    'Map': 'మ్యాప్',
    'Profile': 'ప్రోఫైల్',
    'Log out': 'లాగ్ ఆఉట్',
    'Sign In': 'సైన్ ఇన్',
    
    // Categories
    'All Categories': 'అన్ని వర్గాలు',
    'Storm Surges': 'తుఫాను అలలు',
    'Cyclones': 'తుఫానులు',
    'Rip Currents': 'రిప్ కరెంట్లు',
    'Tsunamis': 'సునామీ',
    'Water Pollution': 'నీటి కాలుష్యం',
    'Algal Blooms': 'ఆల్గల్ బ్లూమ్స్',
    'Sharks': 'సొరచేపలు',
    'Jellyfish Stings': 'జెల్లీఫిష్ కుట్టడం',
    'Hypothermia': 'హైపోథర్మియా',
    'Coral Reef Damage': 'పగడపు దిబ్బల నష్టం',
    'Tidal Waves': 'అలల తరంగాలు',
    'Sea Level Rise': 'సముద్ర మట్టం పెరుగుట',
    
    // Dashboard
    'Total Reports': 'మొత్తం నివేదికలు',
    'Total Posts': 'మొత్తం పోస్ట్‌లు',
    'Online Users': 'ఆన్‌లైన్ వినియోగదారులు',
    'Active Users': 'క్రియాశీల వినియోగదారులు',
    'Active Alerts': 'క్రియాశీల హెచ్చరికలు',
    'Hotspots': 'హాట్‌స్పాట్‌లు',
    'Top Hotspots': 'అగ్ర హాట్‌స్పాట్‌లు',
    'Threat Levels': 'ముప్పు స్థాయిలు',
    'Filters': 'ఫిల్టర్లు',
    
    // Messages
    'No reports found': 'నివేదికలు కనుగొనబడలేదు',
    'Try adjusting your filters or create a new report': 'ఫిల్టర్లను సర్దుబాటు చేయండి లేదా కొత్త నివేదిక సృష్టించండి',
    'Ocean Reporter': 'సముద్ర రిపోర్టర్',
    'Anonymous User': 'అజ్ఞాత వినియోగదారు',
    'Posted by': 'పోస్ట్ చేసినవారు',
    'Created': 'సృష్టించబడింది',
    'Description': 'వివరణ',
    'Reported by': 'రిపోర్ట్ చేసినవారు',
    'Loading posts...': 'పోస్టులు లోడ్ అవుతున్నాయి...',
    'report': 'నివేదిక',
    'reports': 'నివేదికలు',
    
    // Map specific
    'Send Emergency Alert': 'అత్యవసర హెచ్చరిక పంపండి',
    'High Risk Areas': 'అధిక ప్రమాద ప్రాంతాలు',
    'Threat Level': 'ముప్పు స్థాయి',
    'View All Reports': 'అన్ని నివేదికలను చూడండి',
    'Emergency Contacts': 'అత్యవసర పరిచయాలు',
    
    // Time
    'Today': 'ఈరోజు',
    'Yesterday': 'నిన్న',
    'days ago': 'రోజుల క్రితం',
    'hours ago': 'గంటల క్రితం',
    'minutes ago': 'నిమిషాల క్రితం',
    'just now': 'ఇప్పుడే',
    
    // Status
    'Active': 'క్రియాశీల',
    'Inactive': 'నిష్క్రియ',
    'Pending': 'పెండింగ్',
    'Resolved': 'పరిష్కరించబడింది',
    'Critical': 'క్లిష్టమైన',
    'Warning': 'హెచ్చరిక',
    'Safe': 'సురక్షితం',
    
    // Actions
    'Edit': 'సవరించు',
    'Delete': 'తొలగించు',
    'Save': 'సేవ్',
    'Cancel': 'రద్దు',
    'Submit': 'సమర్పించు',
    'View': 'చూడండి',
    'Share': 'భాగస్వామ్యం',
    'Report': 'నివేదిక',
    'Flag': 'ఫ్లాగ్',
    
    // Forms
    'Title': 'శీర్షిక',
    'Content': 'కంటెంట్',
    'Select Category': 'వర్గాన్ని ఎంచుకోండి',
    'Select Location': 'స్థానాన్ని ఎంచుకోండి',
    'Upload Image': 'చిత్రాన్ని అప్‌లోడ్ చేయండి',
    'Upload Video': 'వీడియోను అప్‌లోడ్ చేయండి',
    'Required field': 'అవసరమైన ఫీల్డ్',
    'Invalid input': 'చెల్లని ఇన్‌పుట్',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState('en');

  const t = (key: string): string => {
    return translations[language]?.[key] || key;
  };

  const translatePost = (text: string): string => {
    // Simple post content translation
    if (language === 'en') return text;
    
    const commonTranslations: { [key: string]: { [lang: string]: string } } = {
      'Dangerous waves spotted': {
        ta: 'ஆபத்தான அலைகள் காணப்பட்டன',
        hi: 'खतरनाक लहरें देखी गईं',
        ml: 'അപകടകരമായ തിരമാലകൾ കണ്ടു',
        te: 'ప్రమాదకరమైన అలలు కనిపించాయి'
      },
      'High tide warning': {
        ta: 'அதிக அலை எச்சரிக்கை',
        hi: 'उच्च ज्वार चेतावनी',
        ml: 'ഉയർന്ന വേലിയേറ്റ മുന്നറിയിപ്പ്',
        te: 'అధిక అలల హెచ్చరిక'
      },
      'Storm approaching': {
        ta: 'புயல் நெருங்குகிறது',
        hi: 'तूफान आ रहा है',
        ml: 'കൊടുങ്കാറ്റ് അടുക്കുന്നു',
        te: 'తుఫాను దగ్గరపడుతోంది'
      }
    };

    // Check for common phrases
    for (const [english, translations] of Object.entries(commonTranslations)) {
      if (text.toLowerCase().includes(english.toLowerCase())) {
        return translations[language] || text;
      }
    }

    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, translatePost }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
