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

  // Enhanced language detection with better accuracy
  const detectLanguage = (text) => {
    const trimmedText = text.trim();
    
    // Marathi detection - specific patterns
    if (/(मी|तू|तो|ती|आहे|आहोत|काय|कसे|कुठे|कोण|का|मराठी|महाराष्ट्र)/.test(trimmedText) || 
        /[\u0915-\u0945\u0950-\u097F]/.test(text)) {
      // Additional check to distinguish from Hindi
      if (/(मी|आहोत|कसा|कशी|कोणती|मराठी)/.test(trimmedText)) {
        return "mr";
      }
      return "hi";
    }
    if (/[\u0C00-\u0C7F]/.test(text)) return "te";
    if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
    if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
    if (/[\u0980-\u09FF]/.test(text)) return "bn";
    return "en";
  };

  // Enhanced safety keyword detection for Indian languages
  const isSafetyRelatedQuestion = (question) => {
    const safetyKeywords = {
      en: [
        'safety', 'ppe', 'helmet', 'gloves', 'goggles', 'mask', 'boots', 'vest',
        'emergency', 'evacuation', 'fire', 'accident', 'incident', 'first aid',
        'risk', 'hazard', 'protection', 'equipment', 'procedure', 'protocol',
        'training', 'inspection', 'audit', 'compliance', 'osha', 'standard',
        'chemical', 'electrical', 'machine', 'tool', 'worksite', 'construction',
        'factory', 'warehouse', 'industrial', 'worker', 'employee', 'staff',
        'health', 'security', 'prevention', 'safety glasses', 'harness'
      ],
      hi: [
        'सुरक्षा', 'पीपीई', 'हेल्मेट', 'दस्ताने', 'गोगल्स', 'मास्क', 'बूट', 'वेस्ट',
        'आपातकाल', 'अग्निशामक', 'दुर्घटना', 'प्राथमिक चिकित्सा', 'जोखिम', 'खतरा',
        'संरक्षण', 'उपकरण', 'प्रक्रिया', 'प्रोटोकॉल', 'प्रशिक्षण', 'निरीक्षण',
        'रासायनिक', 'विद्युत', 'मशीन', 'उपकरण', 'कार्यस्थल', 'निर्माण', 'कारखाना',
        'कर्मचारी', 'स्वास्थ्य', 'सुरक्षा', 'रोकथाम', 'सुरक्षा चश्मा'
      ],
      mr: [
        'सुरक्षा', 'पीपीई', 'हेल्मेट', 'हातमोजे', 'चष्मे', 'मास्क', 'बूट', 'वेस्ट',
        'आपत्काल', 'अग्निशामक', 'अपघात', 'प्रथमोपचार', 'धोका', 'संरक्षण',
        'उपकरण', 'प्रक्रिया', 'प्रोटोकॉल', 'प्रशिक्षण', 'निरीक्षण', 'तपासणी',
        'रासायनिक', 'विद्युत', 'यंत्र', 'साधन', 'कार्यस्थळ', 'बांधकाम', 'कारखाना',
        'कर्मचारी', 'आरोग्य', 'सुरक्षा', 'प्रतिबंध', 'सुरक्षा चष्मे', 'मदत'
      ]
    };

    const questionLower = question.toLowerCase();
    
    // Check all language keywords
    for (const lang of ['en', 'hi', 'mr']) {
      if (safetyKeywords[lang].some(keyword => questionLower.includes(keyword.toLowerCase()))) {
        return true;
      }
    }

    // If no safety keywords found, check if it's a general question that might be safety-related
    const generalIndicators = [
      'काय', 'कसे', 'कसा', 'कशी', 'कोणता', 'कोणती', 'what', 'how', 'which', 'when', 'where'
    ];
    
    return generalIndicators.some(indicator => questionLower.includes(indicator));
  };

  // Get concise non-safety response
  const getNonSafetyResponse = (language) => {
    const responses = {
      en: "I specialize in workplace safety topics like PPE, emergency procedures, and risk assessments. Please ask about worker safety, equipment, or safety protocols.",
      hi: "मैं कार्यस्थल सुरक्षा विषयों में विशेषज्ञ हूं जैसे पीपीई, आपातकालीन प्रक्रियाएं, और जोखिम आकलन। कृपया कर्मचारी सुरक्षा, उपकरण, या सुरक्षा प्रोटोकॉल के बारे में पूछें।",
      mr: "मी कार्यस्थळ सुरक्षा विषयांमध्ये तज्ज्ञ आहे जसे की पीपीई, आपत्कालीन प्रक्रिया आणि धोका मूल्यांकन. कृपया कर्मचारी सुरक्षा, उपकरणे किंवा सुरक्षा प्रोटोकॉल विषयी विचारा.",
      te: "నేను వర్క్ప్లేస్ భద్రతా విషయాలలో నిపుణుడిని జైకే PPE, ఎమర్జెన్సీ విధానాలు, మరియు రిస్క్ అసెస్మెంట్లు. దయచేసి వర్కర్ భద్రత, పరికరాలు, లేదా భద్రతా ప్రోటోకాల్ల గురించి అడగండి."
    };
    return responses[language] || responses.en;
  };

  const isSimpleGreeting = (message) => {
    const greetings = [
      'hello', 'hi', 'hey', 'hola', 'namaste', 'good morning', 'good afternoon', 'good evening',
      'नमस्ते', 'हैलो', 'हेलो', 'नमस्कार', 'सुप्रभात', 'शुभ संध्या'
    ];
    return greetings.some(greeting => message.toLowerCase().includes(greeting));
  };

  const getGreetingResponse = (message, language) => {
    const greetings = {
      en: "Hello! I'm SafetyAI. Ask me about workplace safety - PPE, emergency procedures, risk assessments, or safety protocols.",
      hi: "नमस्ते! मैं SafetyAI हूं। मुझसे कार्यस्थल सुरक्षा के बारे में पूछें - पीपीई, आपातकालीन प्रक्रियाएं, जोखिम आकलन, या सुरक्षा प्रोटोकॉल।",
      te: "హలో! నేను సేఫ్టీఏఐ. నన్ను వర్క్ప్లేస్ భద్రత గురించి అడగండి - PPE, ఎమర్జెన్సీ విధానాలు, రిస్క్ అసెస్మెంట్లు, లేదా భద్రతా ప్రోటోకాల్లు.",
      mr: "नमस्कार! मी सेफ्टीएआय आहे. मला कार्यस्थळ सुरक्षेबद्दल विचारा - पीपीई, आपत्कालीन प्रक्रिया, धोका मूल्यांकन, किंवा सुरक्षा प्रोटोकॉल."
    };
    return greetings[language] || greetings.en;
  };

  // Improved Groq API call with better language handling
  const getGroqResponse = async (userMessage, languageName, languageCode) => {
    try {
      const prompt = `As a workplace safety expert, provide a concise response (max 80 words) in ${languageName} to this workplace safety question: "${userMessage}".
      
Important instructions:
- Respond in ${languageName} language only
- Keep response under 80 words
- Focus on practical workplace safety advice
- Do NOT repeat the question
- Provide actionable safety guidance
- Follow OSHA standards and best practices

Provide direct safety advice:`;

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
      return getEnhancedDynamicResponse(userMessage, languageCode, languageName);
    }
  };

  // Enhanced dynamic safety responses for Indian languages
  const getEnhancedDynamicResponse = (question, language, languageName) => {
    const questionLower = question.toLowerCase().trim();
    
    const safetyTopics = {
      accident: {
        keywords: {
          en: ['accident', 'incident', 'injured', 'hurt', 'emergency', 'first aid'],
          hi: ['दुर्घटना', 'घटना', 'चोट', 'आपातकाल', 'प्राथमिक चिकित्सा'],
          mr: ['अपघात', 'घटना', 'जखम', 'आपत्काल', 'प्रथमोपचार']
        },
        responses: {
          en: `For workplace accidents: Secure area, provide first aid if trained, call emergency services, report to supervisor, document incident. Prioritize safety and follow emergency plans.`,
          hi: `कार्यस्थल दुर्घटनाओं के लिए: क्षेत्र सुरक्षित करें, प्रशिक्षित होने पर प्राथमिक चिकित्सा दें, आपातकालीन सेवाओं को कॉल करें, पर्यवेक्षक को रिपोर्ट करें, घटना दर्ज करें। सुरक्षा को प्राथमिकता दें।`,
          mr: `कार्यस्थळ अपघातांसाठी: क्षेत्र सुरक्षित करा, प्रशिक्षित असल्यास प्रथमोपचार द्या, आपत्कालीन सेवांना कॉल करा, पर्यवेक्षकांना कळवा, घटना नोंदवा. सुरक्षतेला प्राधान्य द्या.`
        }
      },
      ppe: {
        keywords: {
          en: ['ppe', 'equipment', 'protective', 'helmet', 'gloves', 'goggles', 'mask'],
          hi: ['पीपीई', 'उपकरण', 'सुरक्षात्मक', 'हेल्मेट', 'दस्ताने', 'गोगल्स', 'मास्क'],
          mr: ['पीपीई', 'उपकरण', 'संरक्षक', 'हेल्मेट', 'हातमोजे', 'चष्मे', 'मास्क']
        },
        responses: {
          en: `PPE essentials: Assess hazards first. Use appropriate protection - eye, hearing, respiratory, clothing, footwear. Ensure proper fit and maintenance. Train employees on correct usage.`,
          hi: `पीपीई आवश्यकताएं: पहले खतरों का आकलन करें। उपयुक्त सुरक्षा का उपयोग करें - आंख, श्रवण, श्वसन, कपड़े, जूते। उचित फिट और रखरखाव सुनिश्चित करें।`,
          mr: `पीपीई आवश्यकता: प्रथम धोक्यांचे मूल्यांकन करा. योग्य संरक्षण वापरा - डोळे, श्रवण, श्वसन, कपडे, पादत्राणे. योग्य फिट आणि देखभाल खात्री करा.`
        }
      },
      emergency: {
        keywords: {
          en: ['emergency', 'evacuation', 'fire', 'alarm', 'spill', 'rescue'],
          hi: ['आपातकाल', 'निकासी', 'आग', 'अलार्म', 'रिसाव', 'बचाव'],
          mr: ['आपत्काल', 'निर्गमन', 'आग', 'अलार्म', 'गळती', 'बचाव']
        },
        responses: {
          en: `Emergency procedures: Know evacuation routes and assembly points. Maintain emergency equipment. Conduct regular drills. Immediate reporting and clear communication are vital.`,
          hi: `आपातकालीन प्रक्रियाएं: निकासी मार्ग और असेंबली पॉइंट जानें। आपातकालीन उपकरण बनाए रखें। नियमित अभ्यास करें। तत्काल रिपोर्टिंग महत्वपूर्ण है।`,
          mr: `आपत्कालीन प्रक्रिया: निर्गमन मार्ग आणि संमेलन बिंदू जाणून घ्या. आपत्कालीन उपकरणे देखभाल ठेवा. नियमित सराव करा. त्वरित अहवाल महत्वाचे आहे.`
        }
      },
      general: {
        keywords: {
          en: ['safety', 'risk', 'hazard', 'prevention', 'protocol'],
          hi: ['सुरक्षा', 'जोखिम', 'खतरा', 'रोकथाम', 'प्रोटोकॉल'],
          mr: ['सुरक्षा', 'धोका', 'प्रतिबंध', 'प्रोटोकॉल']
        },
        responses: {
          en: `Workplace safety: Conduct risk assessments before work. Implement safety controls, use proper equipment, follow protocols. Report hazards immediately. Regular training ensures safe environment.`,
          hi: `कार्यस्थल सुरक्षा: कार्य से पहले जोखिम मूल्यांकन करें। सुरक्षा नियंत्रण लागू करें, उचित उपकरणों का उपयोग करें, प्रोटोकॉल का पालन करें। खतरों की तुरंत रिपोर्ट करें।`,
          mr: `कार्यस्थळ सुरक्षा: कार्यापूर्वी धोका मूल्यांकन करा. सुरक्षा नियंत्रणे लागू करा, योग्य उपकरणे वापरा, प्रोटोकॉलचे पालन करा. धोक्यांची त्वरित नोंद करा.`
        }
      }
    };

    // Find the best matching topic using language-specific keywords
    let bestTopic = 'general';
    let maxScore = 0;

    Object.entries(safetyTopics).forEach(([topic, data]) => {
      const langKeywords = data.keywords[language] || data.keywords.en;
      const score = langKeywords.filter(keyword => 
        questionLower.includes(keyword.toLowerCase())
      ).length;
      
      if (score > maxScore) {
        maxScore = score;
        bestTopic = topic;
      }
    });

    const topicResponses = safetyTopics[bestTopic].responses;
    return topicResponses[language] || topicResponses.en;
  };

  // Main AI response function
  const getAIResponse = async (userMessage, language) => {
    const languageName = getLanguageName(language);

    if (isSimpleGreeting(userMessage)) {
      return getGreetingResponse(userMessage, language);
    }

    // Check if question is safety-related with improved detection
    if (!isSafetyRelatedQuestion(userMessage)) {
      return getNonSafetyResponse(language);
    }

    try {
      const groqResponse = await getGroqResponse(userMessage, languageName, language);
      if (groqResponse && groqResponse.length > 10) {
        return groqResponse;
      }
    } catch (error) {
      console.error("Groq API error:", error);
    }

    return getEnhancedDynamicResponse(userMessage, language, languageName);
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