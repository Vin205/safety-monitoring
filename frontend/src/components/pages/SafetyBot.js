import { useState, useRef, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import VideoAvatar from '../VideoAvatar';
import { Avatar, AvatarFallback } from "../ui/avatar";
import { 
  Bot, Send, Mic, MicOff, Volume2, Shield, AlertTriangle, 
  CheckCircle, User, Zap, VolumeX, Video, VideoOff, Settings,
  MessageSquare, Headphones, Languages, Plus, RefreshCw
} from "lucide-react";
import "./Safety.css";

export default function SafetyBot() {
  const [messages, setMessages] = useState([
    {
      id: "1",
      type: "bot",
      content: "Hello! I'm SafetyAI, your workplace safety assistant. I can help with safety protocols, PPE, emergency procedures, and risk assessments in multiple languages.",
      timestamp: new Date(),
      language: "en"
    },
  ]);

  const [inputMessage, setInputMessage] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState("en");
  const [speechError, setSpeechError] = useState("");
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const [avatarState, setAvatarState] = useState("idle");
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);

  // Translation function with proper environment variable
  const translateText = async (text, targetLang) => {
    if (!text || targetLang === "en") return text;
    
    try {
      const apiKey = process.env.REACT_APP_TRANSLATE_API_KEY;
      if (!apiKey) {
        console.error("Translation API key not found");
        return text;
      }
      
      const url = `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`;
      
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          q: text, 
          target: targetLang,
          format: "text"
        })
      });

      if (!response.ok) {
        throw new Error(`Translation API error: ${response.status}`);
      }

      const data = await response.json();
      if (data.data?.translations?.[0]?.translatedText) {
        return data.data.translations[0].translatedText;
      }
      return text;
    } catch (error) {
      console.error("Translation error:", error);
      return text;
    }
  };

  // Gemini configuration
  const GROQ_API_KEY = process.env.REACT_APP_GEMINI_API_KEY;
  const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";
  const CONFIGURED_GEMINI_MODEL = (process.env.REACT_APP_GEMINI_MODEL || process.env.NEXT_PUBLIC_GEMINI_MODEL || "").trim();
  const GROQ_MODEL = CONFIGURED_GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const GEMINI_MODEL_CANDIDATES = Array.from(new Set([
    GROQ_MODEL,
    DEFAULT_GEMINI_MODEL,
    "gemini-2.0-flash"
  ]));
  const GROQ_API_URL_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

  const languageOptions = [
    { code: "en", name: "English", flag: "🇺🇸" },
    { code: "hi", name: "Hindi", flag: "🇮🇳" },
    { code: "te", name: "Telugu", flag: "🇮🇳" },
    { code: "ta", name: "Tamil", flag: "🇮🇳" },
    { code: "kn", name: "Kannada", flag: "🇮🇳" },
    { code: "mr", name: "Marathi", flag: "🇮🇳" },
    { code: "bn", name: "Bengali", flag: "🇮🇳" },
  ];

  const getLanguageName = (code) => {
    return languageOptions.find(lang => lang.code === code)?.name || "English";
  };

  // Enhanced language detection with better Marathi identification
  const detectLanguage = (text) => {
    const trimmedText = text.trim();
    
    // Specific Marathi patterns and words
    const marathiPatterns = [
      'मी', 'तू', 'तो', 'ती', 'आहे', 'आहोत', 'काय', 'कसे', 'कसा', 'कशी', 
      'कुठे', 'कोण', 'का', 'मराठी', 'महाराष्ट्र', 'झाला', 'झाले', 'झाली',
      'आम्ही', 'तुम्ही', 'त्यांनी', 'जातो', 'येतो', 'बघतो', 'करतो', 'असतो',
      'ठिकाणी', 'खबरदाऱ्या', 'घ्याव्यात', 'अपघात', 'टाळण्यासाठी', 'कामाच्या',
      'वाटेत', 'माहिती', 'सांगा', 'मुलांना', 'घरी', 'बाहेर', 'आत', 'फार',
      'चांगले', 'वाईट', 'लहान', 'मोठे', 'जुनं', 'नवीन', 'जेवण', 'झोप'
    ];
    
    const hindiPatterns = [
      'मैं', 'तुम', 'वह', 'यह', 'है', 'हैं', 'क्या', 'कैसे', 'कहाँ', 'कौन',
      'हिंदी', 'भारत', 'जाता', 'आता', 'देखता', 'करता', 'होता', 'था', 'थी',
      'कार्यस्थल', 'दुर्घटना', 'बचने', 'नियमों', 'पालन', 'उपकरण', 'सुरक्षा',
      'कर्मचारी', 'प्रशिक्षण', 'आपातकाल', 'अग्निशामक', 'प्राथमिक', 'चिकित्सा'
    ];

    // Count matches for each language
    let marathiScore = 0;
    let hindiScore = 0;

    marathiPatterns.forEach(pattern => {
      if (trimmedText.includes(pattern)) marathiScore++;
    });

    hindiPatterns.forEach(pattern => {
      if (trimmedText.includes(pattern)) hindiScore++;
    });

    console.log(`Language detection - Marathi: ${marathiScore}, Hindi: ${hindiScore}, Text: ${trimmedText}`);

    // If clear Marathi patterns detected, return Marathi
    if (marathiScore > hindiScore && marathiScore > 0) {
      return "mr";
    }

    // If equal scores but has Marathi-specific words, prefer Marathi
    if (marathiScore === hindiScore && marathiScore > 0) {
      if (/(आहोत|कसा|कशी|मराठी|ठिकाण|खबरदार|घ्याव|टाळण)/.test(trimmedText)) {
        return "mr";
      }
    }

    // Devanagari script detection
    if (/[\u0915-\u0945\u0950-\u097F]/.test(text)) {
      // Additional Marathi-specific character and word checks
      if (/(ळ|क्ष|ज्ञ|श्र|झाल|आहोत|कसा|कशी|कोणती|मराठी|ठिकाण|खबरदार|घ्याव|टाळण)/.test(text)) {
        return "mr";
      }
      // If no clear distinction but has Marathi words, return Marathi
      if (marathiScore > 0) return "mr";
      return "hi";
    }
    
    if (/[\u0C00-\u0C7F]/.test(text)) return "te";
    if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
    if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
    if (/[\u0980-\u09FF]/.test(text)) return "bn";
    return "en";
  };

  // Detect completely unrelated questions
  const isCompletelyUnrelated = (question) => {
    const questionLower = question.toLowerCase();
    
    const unrelatedTopics = [
      // Entertainment
      'dance', 'dancing', 'sing', 'singing', 'music', 'movie', 'film', 'song',
      'entertainment', 'party', 'celebrity', 'actor', 'actress', 'bollywood',
      'नृत्य', 'नाच', 'गाना', 'गायन', 'संगीत', 'फिल्म', 'मूवी', 'गीत',
      'मनोरंजन', 'पार्टी', 'सितारा', 'अभिनेता', 'अभिनेत्री',
      
      // Sports
      'cricket', 'football', 'soccer', 'game', 'sports', 'player', 'team',
      'match', 'tournament', 'olympics', 'world cup',
      'क्रिकेट', 'फुटबॉल', 'खेल', 'खिलाड़ी', 'टीम', 'मैच', 'टूर्नामेंट',
      
      // Personal/Relationships
      'love', 'marriage', 'dating', 'relationship', 'girlfriend', 'boyfriend',
      'romance', 'breakup', 'family', 'personal',
      'प्यार', 'शादी', 'डेटिंग', 'रिश्ता', 'प्रेमिका', 'प्रेमी',
      'रोमांस', 'ब्रेकअप', 'परिवार', 'व्यक्तिगत',
      
      // Food/Cooking
      'recipe', 'cooking', 'food', 'restaurant', 'cook', 'meal', 'dish',
      'खाना', 'पकाना', 'भोजन', 'रेस्तरां', 'व्यंजन', 'भोज',
      
      // Shopping/Fashion
      'shopping', 'fashion', 'clothes', 'dress', 'shoes', 'buy', 'purchase',
      'खरीदारी', 'फैशन', 'कपड़े', 'पोशाक', 'जूते', 'खरीद', 'क्रय',
      
      // Politics/Religion
      'politics', 'religion', 'god', 'prayer', 'worship', 'government',
      'राजनीति', 'धर्म', 'भगवान', 'प्रार्थना', 'पूजा', 'सरकार'
    ];

    return unrelatedTopics.some(topic => questionLower.includes(topic));
  };

  const isSimpleGreeting = (message) => {
    const greetings = [
      'hello', 'hi', 'hey', 'hola', 'namaste', 'good morning', 'good afternoon', 'good evening',
      'नमस्ते', 'हैलो', 'हेलो', 'नमस्कार', 'सुप्रभात', 'शुभ संध्या'
    ];
    return greetings.some(greeting => message.toLowerCase().includes(greeting));
  };

  const getGreetingResponse = async (language) => {
    const response = "Hello! I'm SafetyAI. Ask me about workplace safety - PPE, emergency procedures, risk assessments, or safety protocols.";
    if (language === "en") return response;
    return await translateText(response, language);
  };

  // Get concise non-safety response
  const getNonSafetyResponse = async (language) => {
    const response = "I specialize in workplace safety topics like PPE, emergency procedures, and risk assessments. Please ask about worker safety, equipment, or safety protocols.";
    if (language === "en") return response;
    return await translateText(response, language);
  };

  // Improved Groq API call with strict language enforcement
  const getGroqResponse = async (userMessage, languageName, languageCode) => {
    try {
      const prompt = `As a workplace safety expert, provide a concise response (max 80 words) in ${languageName} to this workplace safety question: "${userMessage}".

CRITICAL LANGUAGE INSTRUCTIONS:
- You MUST respond in ${languageName} language ONLY
- Do NOT mix languages or use English
- Use proper ${languageName} grammar and vocabulary
- Keep response under 80 words
- Focus on practical workplace safety advice
- Provide actionable safety guidance
- Follow OSHA standards and best practices

Provide direct safety advice in ${languageName}:`;

      if (!GROQ_API_KEY) {
        throw new Error("Missing Gemini API key.");
      }

      const payload = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 150,
          topP: 0.8
        }
      };

      let lastError = null;

      for (const modelId of GEMINI_MODEL_CANDIDATES) {
        const targetModel = modelId.trim();
        if (!targetModel) continue;

        const isGoogleApiKey = GROQ_API_KEY.startsWith("AIza");
        const requestUrl = `${GROQ_API_URL_BASE}/${targetModel}:generateContent${
          isGoogleApiKey ? `?key=${GROQ_API_KEY}` : ""
        }`;

        const headers = { "Content-Type": "application/json" };
        if (!isGoogleApiKey) headers["Authorization"] = `Bearer ${GROQ_API_KEY}`;

        try {
          const response = await fetch(requestUrl, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
            mode: "cors"
          });

          if (!response.ok) {
            const errorPayload = await response.json().catch(() => null);
            const apiErrorMessage = errorPayload?.error?.message;
            const composed = `Gemini request to ${targetModel} failed (${response.status}${
              apiErrorMessage ? `: ${apiErrorMessage}` : ""
            })`;
            lastError = new Error(composed);
            if (response.status === 404) continue;
            throw lastError;
          }

          const data = await response.json();
          const parts = data?.candidates?.[0]?.content?.parts || [];
          let text = parts
            .map(p => p.text || (p.inlineData?.data ? atob(p.inlineData.data) : ""))
            .filter(Boolean)
            .join("\n");

          if (!text) {
            lastError = new Error(`Gemini response from ${targetModel} had no text content`);
            continue;
          }

          return text.trim();
        } catch (err) {
          lastError = err;
          console.error("Gemini call error", err);
          continue;
        }
      }

      throw lastError || new Error("All Gemini model attempts failed");
    } catch (error) {
      console.error("Groq API error:", error);
      return getEnhancedDynamicResponse(userMessage, languageCode);
    }
  };

  // Simplified dynamic safety responses - only English, translation API handles the rest
  const getEnhancedDynamicResponse = async (question, language) => {
    const questionLower = question.toLowerCase().trim();
    
    const safetyTopics = {
      accident: {
        keywords: ['accident', 'incident', 'injured', 'hurt', 'emergency', 'first aid'],
        response: `For workplace accidents: Secure area, provide first aid if trained, call emergency services, report to supervisor, document incident. Prioritize safety and follow emergency plans.`
      },
      ppe: {
        keywords: ['ppe', 'equipment', 'protective', 'helmet', 'gloves', 'goggles', 'mask'],
        response: `PPE essentials: Assess hazards first. Use appropriate protection - eye, hearing, respiratory, clothing, footwear. Ensure proper fit and maintenance. Train employees on correct usage.`
      },
      emergency: {
        keywords: ['emergency', 'evacuation', 'fire', 'alarm', 'spill', 'rescue'],
        response: `Emergency procedures: Know evacuation routes and assembly points. Maintain emergency equipment. Conduct regular drills. Immediate reporting and clear communication are vital.`
      },
      general: {
        keywords: ['safety', 'risk', 'hazard', 'prevention', 'protocol'],
        response: `Workplace safety: Conduct risk assessments before work. Implement safety controls, use proper equipment, follow protocols. Report hazards immediately. Regular training ensures safe environment.`
      }
    };

    // Find the best matching topic
    let bestTopic = 'general';
    let maxScore = 0;

    Object.entries(safetyTopics).forEach(([topic, data]) => {
      const score = data.keywords.filter(keyword => 
        questionLower.includes(keyword.toLowerCase())
      ).length;
      
      if (score > maxScore) {
        maxScore = score;
        bestTopic = topic;
      }
    });

    const response = safetyTopics[bestTopic].response;
    
    // Translate if needed
    if (language === "en") return response;
    return await translateText(response, language);
  };

  // Main AI response function - BALANCED APPROACH
  const getAIResponse = async (userMessage, language) => {
    if (isSimpleGreeting(userMessage)) {
      return await getGreetingResponse(language);
    }

    // Check if question is completely unrelated to workplace safety
    if (isCompletelyUnrelated(userMessage)) {
      return await getNonSafetyResponse(language);
    }

    // For safety-related questions, let Gemini handle them directly
    try {
      const languageName = getLanguageName(language);
      const groqResponse = await getGroqResponse(userMessage, languageName, language);
      if (groqResponse && groqResponse.length > 10) {
        return groqResponse;
      }
    } catch (error) {
      console.error("Groq API error:", error);
    }

    return await getEnhancedDynamicResponse(userMessage, language);
  };

  // Speech synthesis with avatar
  const speakWithAvatar = (text, language) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      console.warn("Speech synthesis not supported");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const languageMap = {
      en: "en-US", hi: "hi-IN", te: "te-IN", ta: "ta-IN", 
      kn: "kn-IN", mr: "mr-IN", bn: "bn-IN"
    };

    utterance.lang = languageMap[language] || "en-US";
    utterance.rate = 0.9;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const targetLang = languageMap[language] || "en-US";
    const selectedVoice = voices.find(voice => 
      voice.lang.startsWith(targetLang.split('-')[0])
    );

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsAvatarSpeaking(true);
      setAvatarState("speaking");
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsAvatarSpeaking(false);
      setAvatarState("idle");
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsAvatarSpeaking(false);
      setAvatarState("idle");
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsAvatarSpeaking(false);
      setAvatarState("idle");
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const checkMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      setSpeechError("Microphone access is blocked. Please allow microphone permissions.");
      return false;
    }
  };

  const toggleSpeechRecognition = async () => {
    if (!recognitionRef.current) {
      setSpeechError("Speech recognition not available");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      setAvatarState("idle");
      setSpeechError("");
    } else {
      const hasPermission = await checkMicrophonePermission();
      if (!hasPermission) return;

      setSpeechError("");
      const recognitionLangMap = {
        en: "en-US", hi: "hi-IN", te: "te-IN", ta: "ta-IN", 
        kn: "kn-IN", mr: "mr-IN", bn: "bn-IN"
      };
      
      recognitionRef.current.lang = recognitionLangMap[currentLanguage] || "en-US";
      try {
        recognitionRef.current.start();
        setIsListening(true);
        setAvatarState("listening");
      } catch (error) {
        console.error("Recognition start error:", error);
        setSpeechError("Could not start microphone. Please try again.");
      }
    }
  };

  const handleSendMessage = async (message = inputMessage) => {
    if (!message.trim()) return;

    const detectedLanguage = detectLanguage(message);
    console.log("Detected language:", detectedLanguage, "for message:", message);
    console.log("Current language state:", currentLanguage);
    
    setCurrentLanguage(detectedLanguage);

    const userMessage = {
      id: Date.now().toString(),
      type: "user",
      content: message,
      timestamp: new Date(),
      language: detectedLanguage
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsTyping(true);
    setAvatarState("thinking");

    try {
      console.log("Processing message in language:", detectedLanguage);
      const botResponse = await getAIResponse(message, detectedLanguage);
      console.log("Bot response received:", botResponse);

      const botMessage = {
        id: (Date.now() + 1).toString(),
        type: "bot",
        content: botResponse,
        timestamp: new Date(),
        language: detectedLanguage
      };

      setMessages((prev) => [...prev, botMessage]);
      setIsTyping(false);
      
      speakWithAvatar(botResponse, detectedLanguage);
    } catch (error) {
      console.error("Error handling message:", error);
      setIsTyping(false);
      setAvatarState("idle");
      
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        type: "bot",
        content: `I understand you're asking about workplace safety. Please try rephrasing your question in ${getLanguageName(detectedLanguage)}.`,
        timestamp: new Date(),
        language: detectedLanguage
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
  };

  const HumanAvatar = () => {
    return (
      <div className="avatar-section">
        <VideoAvatar isSpeaking={isAvatarSpeaking} />
        <div className="avatar-status">
          <Badge variant="secondary" className="status-badge">
            <div className={`status-dot ${isAvatarSpeaking ? 'speaking' : isListening ? 'listening' : 'idle'}`}></div>
            {isAvatarSpeaking ? 'Speaking' : isListening ? 'Listening' : 'Ready'}
          </Badge>
        </div>
      </div>
    );
  };

  const startNewChat = () => {
    setMessages([{
      id: "1",
      type: "bot",
      content: "Hello! I'm SafetyAI, your workplace safety assistant. Ask me about PPE, emergency procedures, risk assessments, or safety protocols.",
      timestamp: new Date(),
      language: "en"
    }]);
    setAvatarState("idle");
    stopSpeaking();
  };

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setSpeechError("Speech recognition not supported. Use Chrome or Edge for best experience.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();

    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;
    recognitionRef.current.maxAlternatives = 1;

    recognitionRef.current.onstart = () => {
      console.log("Speech recognition started");
      setIsListening(true);
      setAvatarState("listening");
      setSpeechError("");
    };

    recognitionRef.current.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log("Speech recognized:", transcript);
      setInputMessage(transcript);
      handleSendMessage(transcript);
    };

    recognitionRef.current.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      
      if (event.error === 'no-speech') {
        setSpeechError("No speech detected. Please speak clearly after clicking the microphone.");
      } else if (event.error === 'not-allowed') {
        setSpeechError("Microphone permission denied. Please allow microphone access.");
      } else {
        setSpeechError(`Voice input error: ${event.error}. Please try again.`);
      }
      setIsListening(false);
      setAvatarState("idle");
    };

    recognitionRef.current.onend = () => {
      console.log("Speech recognition ended");
      setIsListening(false);
      setAvatarState("idle");
    };

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="chatgpt-like-app">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <Button onClick={startNewChat} className="new-chat-btn">
            <Plus className="w-4 h-4" />
            New chat
          </Button>
        </div>
        
        <div className="sidebar-content">
          <HumanAvatar />

          <div className="language-section">
            <label className="section-label">
              <Languages className="w-4 h-4" />
              Response Language
            </label>
            <select 
              value={currentLanguage} 
              onChange={(e) => setCurrentLanguage(e.target.value)}
              className="language-select"
            >
              {languageOptions.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>
          </div>

          <div className="voice-section">
            <label className="section-label">
              <Mic className="w-4 h-4" />
              Voice Controls
              {isListening && (
                <span className="listening-indicator">
                  <div className="pulse-animation"></div>
                  Listening...
                </span>
              )}
            </label>
            
            <div className="voice-buttons">
              <Button
                onClick={toggleSpeechRecognition}
                className={`voice-btn ${isListening ? 'listening' : ''}`}
                variant={isListening ? "destructive" : "default"}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    Stop Listening
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    Start Voice Input
                  </>
                )}
              </Button>
              <Button
                onClick={stopSpeaking}
                variant="outline"
                className="stop-btn"
                disabled={!isSpeaking}
              >
                <VolumeX className="w-4 h-4" />
                Stop Speaking
              </Button>
            </div>
            
            {speechError && (
              <div className="error-message">
                <AlertTriangle className="w-4 h-4" />
                <span>{speechError}</span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setSpeechError("")}
                  className="ml-2"
                >
                  ×
                </Button>
              </div>
            )}
          </div>

          <div className="safety-tip">
            <Shield className="w-4 h-4" />
            <p><strong>Ask about workplace safety:</strong> PPE, emergency procedures, risk assessments, safety protocols.</p>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="main-content">
        <header className="chat-header">
          <div className="header-left">
            <div className="avatar-container">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-green-100">
                  <Shield className="w-4 h-4 text-green-600" />
                </AvatarFallback>
              </Avatar>
            </div>
            <div>
              <h1>SafetyAI Assistant</h1>
              <p>Workplace Safety Expert • {getLanguageName(currentLanguage)}</p>
            </div>
          </div>
          <div className="header-right">
            <Badge variant="secondary" className="online-badge">
              <div className={`online-dot ${avatarState === 'idle' ? 'online' : 'busy'}`}></div>
              {avatarState === 'idle' ? 'Online' : 'Busy'}
            </Badge>
          </div>
        </header>

        <div className="messages-container">
          <div className="messages-wrapper">
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.type}`}>
                <div className="message-avatar">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className={message.type === "user" ? "bg-blue-100" : "bg-green-100"}>
                      {message.type === "user" ? 
                        <User className="w-4 h-4 text-blue-600" /> : 
                        <Shield className="w-4 h-4 text-green-600" />
                      }
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="message-content">
                  <div className="message-bubble">
                    <p>{message.content}</p>
                    <div className="message-footer">
                      <span className="timestamp">
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="message bot typing">
                <div className="message-avatar">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-green-100">
                      <Shield className="w-4 h-4 text-green-600" />
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <div className="typing-dots">
                      <div className="dot"></div>
                      <div className="dot"></div>
                      <div className="dot"></div>
                    </div>
                    <span>Analyzing your safety question...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="input-container">
          <div className="input-wrapper">
            <div className="input-box">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={`Ask any workplace safety question in ${getLanguageName(currentLanguage)}...`}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                className="message-input"
              />
              <div className="input-actions">
                <Button
                  onClick={toggleSpeechRecognition}
                  variant="ghost"
                  size="icon"
                  className={`voice-btn ${isListening ? 'listening' : ''}`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </Button>
                <Button 
                  onClick={() => handleSendMessage()} 
                  disabled={!inputMessage.trim()}
                  className="send-btn"
                  size="icon"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="input-footer">
              <p className="disclaimer">
                <Shield className="w-3 h-3 inline mr-1" />
                Ask me anything about workplace safety for expert guidance.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}