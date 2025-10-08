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
      content: "Hello! I'm SafetyAI, your intelligent workplace safety assistant. I can help with safety protocols, PPE requirements, emergency procedures, risk assessments, and all workplace safety topics in multiple languages.",
      timestamp: new Date(),
      category: "general",
      language: "en"
    },
  ]);

  const [inputMessage, setInputMessage] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState("en");
  const [speechError, setSpeechError] = useState("");
  const [apiStatus, setApiStatus] = useState("connected");
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const [avatarState, setAvatarState] = useState("idle");
  const [avatarExpression, setAvatarExpression] = useState("neutral");
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);

  // Groq Configuration (FREE)
  const GROQ_API_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
   const GROQ_MODEL = "gemini-2.5-flash"; // Fast and free
  const GROQ_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash";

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

  // Check for simple greetings
  const isSimpleGreeting = (message) => {
    const greetings = ['hello', 'hi', 'hey', 'hola', 'namaste', 'good morning', 'good afternoon', 'good evening'];
    return greetings.some(greeting => message.toLowerCase().includes(greeting));
  };

  // Get greeting response
  const getGreetingResponse = (message, language) => {
    const greetings = {
      en: "Hello! I'm SafetyAI, your workplace safety assistant. How can I help you with safety protocols, PPE, emergency procedures, or risk assessments today?",
      hi: "नमस्ते! मैं SafetyAI हूं, आपका कार्यस्थल सुरक्षा सहायक। मैं आज आपकी सुरक्षा प्रोटोकॉल, पीपीई, आपातकालीन प्रक्रियाओं, या जोखिम मूल्यांकन में कैसे मदद कर सकता हूं?",
      te: "హలో! నేను సేఫ్టీఏఐ, మీ వర్క్ప్లేస్ భద్రత సహాయకుడిని. భద్రతా ప్రోటోకాల్లు, పీపీఈ, ఎమర్జెన్సీ విధానాలు లేదా రిస్క్ అసెస్మెంట్లతో నేను ఈరోజు మీకు ఎలా సహాయపడగలను?",
      mr: "नमस्कार! मी सेफ्टीएआय आहे, तुमचा कार्यस्थळ सुरक्षा सहाय्यक. सुरक्षा प्रोटोकॉल, पीपीई, आपत्कालीन प्रक्रिया किंवा धोका मूल्यांकनासाठी मी तुम्हाला आज कशी मदत करू शकतो?"
    };
    return greetings[language] || greetings.en;
  };

  // Groq API call function
  const getGroqResponse = async (userMessage, languageName) => {
    try {
      const prompt = `As a workplace safety expert, respond to this question in ${languageName}: "${userMessage}". 
      Provide accurate, practical safety advice following OSHA standards and best practices. 
      Keep the response professional, helpful, and focused on workplace safety.`;
      
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            {
              role: "user",
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 1000
        })
      });

      if (!response.ok) {
        throw new Error(`Groq API request failed with status ${response.status}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || getEnhancedDynamicResponse(userMessage, currentLanguage, languageName);
    } catch (error) {
      console.error("Groq API error:", error);
      return getEnhancedDynamicResponse(userMessage, currentLanguage, languageName);
    }
  };

  // Enhanced dynamic safety responses as fallback
  const getEnhancedDynamicResponse = (question, language, languageName) => {
    const questionLower = question.toLowerCase().trim();
    
    // Comprehensive safety topics with specific responses
    const safetyTopics = {
      accident: {
        keywords: ['accident', 'incident', 'injured', 'hurt', 'emergency', 'first aid'],
        responses: {
          en: `For workplace accidents: 1. Ensure immediate safety - secure the area 2. Provide first aid if trained 3. Call emergency services if needed 4. Report to supervisor immediately 5. Document the incident 6. Investigate root causes 7. Implement corrective actions. Always prioritize employee safety and follow your organization's emergency response plan.`,
          hi: `कार्यस्थल दुर्घटनाओं के लिए: 1. तत्काल सुरक्षा सुनिश्चित करें - क्षेत्र सुरक्षित करें 2. यदि प्रशिक्षित हैं तो प्राथमिक चिकित्सा प्रदान करें 3. आवश्यकता होने पर आपातकालीन सेवाओं को कॉल करें 4. तुरंत पर्यवेक्षक को रिपोर्ट करें 5. घटना का दस्तावेजीकरण करें 6. मूल कारणों की जांच करें 7. सुधारात्मक कार्रवाई लागू करें। हमेशा कर्मचारी सुरक्षा को प्राथमिकता दें और अपने संगठन की आपातकालीन प्रतिक्रिया योजना का पालन करें।`,
          mr: `कार्यस्थळ अपघातांसाठी: 1. तात्काळ सुरक्षा खात्री करा - क्षेत्र सुरक्षित करा 2. प्रशिक्षित असल्यास प्रथमोपचार द्या 3. गरज असल्यास आपत्कालीन सेवांना कॉल करा 4. त्वरित पर्यवेक्षकांना कळवा 5. घटनेचे दस्तऐवजीकरण करा 6. मूळ कारणांची चौकशी करा 7. सुधारात्मक कारवाई लागू करा. नेहमी कर्मचारी सुरक्षेला प्राधान्य द्या आणि आपल्या संस्थेच्या आपत्कालीन प्रतिसाद योजनेचे अनुसरण करा.`,
          te: `వర్క్ప్లేస్ ప్రమాదాల కోసం: 1. తక్షణ భద్రతను నిర్ధారించండి - ప్రాంతాన్ని సురక్షితం చేయండి 2. శిక్షణ పొందినట్లయితే ఫస్ట్ ఎయిడ్ ఇవ్వండి 3. అవసరమైతే ఎమర్జెన్సీ సేవలను కాల్ చేయండి 4. తక్షణ సూపర్వైజర్కు రిపోర్ట్ చేయండి 5. సంఘటనను డాక్యుమెంట్ చేయండి 6. రూట్ కారణాలను విచారించండి 7. కరెక్టివ్ చర్యలను అమలు చేయండి. ఎల్లప్పుడూ ఉద్యోగి భద్రతకు ప్రాధాన్యత ఇవ్వండి మరియు మీ సంస్థ యొక్క ఎమర్జెన్సీ రెస్పాన్స్ ప్లాన్ను అనుసరించండి.`
        }
      },
      electrical: {
        keywords: ['electrical', 'short circuit', 'wiring', 'shock', 'voltage', 'circuit', 'cable', 'electric'],
        responses: {
          en: `For electrical safety regarding "${question}": 1. De-energize equipment before work 2. Use lockout/tagout procedures 3. Wear appropriate PPE (insulated gloves, safety glasses) 4. Test circuits before touching 5. Keep work areas dry 6. Use proper tools and equipment 7. Maintain safe distances from live parts. Only qualified electricians should perform electrical work.`,
          hi: `"${question}" के लिए विद्युत सुरक्षा: 1. काम से पहले उपकरणों को डी-एनर्जाइज करें 2. लॉकआउट/टैगआउट प्रक्रियाओं का उपयोग करें 3. उपयुक्त पीपीई पहनें (इंसुलेटेड दस्ताने, सुरक्षा चश्मा) 4. छूने से पहले सर्किट का परीक्षण करें 5. कार्य क्षेत्रों को सूखा रखें 6. उचित उपकरणों का उपयोग करें 7. लाइव पार्ट्स से सुरक्षित दूरी बनाए रखें। केवल योग्य इलेक्ट्रीशियन ही विद्युत कार्य करें।`,
          mr: `"${question}" साठी विद्युत सुरक्षा: 1. कामापूर्वी उपकरणे डी-एनर्जाइज करा 2. लॉकआउट/टॅगआउट प्रक्रिया वापरा 3. योग्य PPE घाला (इन्सुलेटेड हातमोजे, सुरक्षा चष्मे) 4. स्पर्श करण्यापूर्वी सर्किट चाचणी करा 5. कार्य क्षेत्र कोरडे ठेवा 6. योग्य साधने वापरा 7. लाइव्ह भागांपासून सुरक्षित अंतर राखा. फक्त पात्र इलेक्ट्रिशियननेच विद्युत कार्य करावे.`,
          te: `"${question}" కోసం ఎలక్ట్రికల్ భద్రత: 1. పనికి ముందు పరికరాలను డీ-ఎనర్జైజ్ చేయండి 2. లాక్అవుట్/ట్యాగ్అవుట్ విధానాలను ఉపయోగించండి 3. తగిన PPE ధరించండి (ఇన్సులేటెడ్ చేతి తొడుగులు, భద్రతా గాజులు) 4. తాకే ముందు సర్క్యూట్లను పరీక్షించండి 5. పని ప్రాంతాలను పొడిగా ఉంచండి 6. సరైన సాధనాలు మరియు పరికరాలను ఉపయోగించండి 7. లైవ్ భాగాల నుండి సురక్షిత దూరం పాటించండి. అర్హత పొందిన ఎలక్ట్రీషియన్లు మాత్రమే ఎలక్ట్రికల్ పనిని చేయాలి.`
        }
      },
      ppe: {
        keywords: ['ppe', 'equipment', 'protective', 'helmet', 'gloves', 'goggles', 'mask', 'vest', 'boots', 'safety glasses', 'ear protection'],
        responses: {
          en: `For workplace safety regarding "${question}": Proper Personal Protective Equipment (PPE) is essential. Always assess specific hazards and select appropriate PPE - including eye protection, hearing protection, respiratory gear, protective clothing, and safety footwear. Ensure proper fit, regular maintenance, and employee training on correct usage. Conduct regular equipment inspections and replace damaged items immediately.`,
          hi: `"${question}" के लिए कार्यस्थल सुरक्षा: उचित व्यक्तिगत सुरक्षा उपकरण (PPE) आवश्यक है। हमेशा विशिष्ट खतरों का आकलन करें और उपयुक्त PPE चुनें - जिसमें आंखों की सुरक्षा, श्रवण सुरक्षा, श्वसन उपकरण, सुरक्षात्मक कपड़े और सुरक्षा जूते शामिल हैं। उचित फिट, नियमित रखरखाव और सही उपयोग पर कर्मचारी प्रशिक्षण सुनिश्चित करें। नियमित उपकरण निरीक्षण करें और क्षतिग्रस्त वस्तुओं को तुरंत बदलें।`,
          mr: `"${question}" साठी कार्यस्थळ सुरक्षा: योग्य वैयक्तिक संरक्षण उपकरण (PPE) आवश्यक आहे. नेहमी विशिष्ट धोक्यांचे मूल्यांकन करा आणि योग्य PPE निवडा - यामध्ये डोळ्यांचे संरक्षण, श्रवण संरक्षण, श्वसन उपकरणे, संरक्षक कपडे आणि सुरक्षा पादत्राणे समाविष्ट आहेत. योग्य फिट, नियमित देखभाल आणि योग्य वापरावर कर्मचारी प्रशिक्षणाची खात्री करा. नियमित उपकरण तपासणी करा आणि क्षतिग्रस्त वस्तू त्वरित बदला.`,
          te: `"${question}" కోసం వర్క్ప్లేస్ భద్రత: సరైన వ్యక్తిగత రక్షణ పరికరాలు (PPE) అత్యవసరం. ఎల్లప్పుడూ నిర్దిష్ట ప్రమాదాలను అంచనా వేసి తగిన PPE ఎంచుకోండి - కళ్ల రక్షణ, వినికిడి రక్షణ, శ్వాసకోశ పరికరాలు, రక్షణ బట్టలు మరియు భద్రతా పాదరక్షలు ఇందులో ఉంటాయి. సరైన ఫిట్, రెగ్యులర్ నిర్వహణ మరియు సరైన ఉపయోగంపై ఉద్యోగి శిక్షణను నిర్ధారించండి. రెగ్యులర్ పరికరాల తనిఖీని నిర్వహించండి మరియు దెబ్బతిన్న వస్తువులను వెంటనే భర్తీ చేయండి.`
        }
      },
      emergency: {
        keywords: ['emergency', 'evacuation', 'fire', 'alarm', 'spill', 'accident', 'rescue', 'first aid', 'emergency exit', 'fire drill'],
        responses: {
          en: `Regarding emergency procedures for "${question}": Establish clear evacuation routes, designated assembly points, and emergency contacts. Conduct regular drills ensuring all employees know their responsibilities. Maintain emergency equipment like fire extinguishers, first aid kits, and emergency lighting. Immediate reporting and clear communication are vital during emergencies. Develop and practice emergency response plans regularly.`,
          hi: `"${question}" के लिए आपातकालीन प्रक्रियाओं के संबंध में: स्पष्ट निकासी मार्ग, निर्दिष्ट असेंबली पॉइंट और आपातकालीन संपर्क स्थापित करें। नियमित अभ्यास करें जिससे सभी कर्मचारी अपनी जिम्मेदारियों को जानते हों। अग्निशामक, प्राथमिक चिकित्सा किट और आपातकालीन प्रकाश जैसे आपातकालीन उपकरण बनाए रखें। आपात स्थिति के दौरान तत्काल रिपोर्टिंग और स्पष्ट संचार महत्वपूर्ण है। आपातकालीन प्रतिक्रिया योजनाओं को नियमित रूप से विकसित और अभ्यास करें।`,
          mr: `"${question}" साठी आपत्कालीन प्रक्रियांसंदर्भात: स्पष्ट निर्गमन मार्ग, नियुक्त संमेलन बिंदू आणि आपत्कालीन संपर्क स्थापित करा. नियमित सराव करा जेणेकरून सर्व कर्मचाऱ्यांना त्यांच्या जबाबदाऱ्यांची माहिती असेल. आग निर्मूलक, प्रथमोपचार किट आणि आपत्कालीन प्रकाश यासारख्या आपत्कालीन उपकरणांचे देखभाल ठेवा. आपत्कालीन परिस्थितीत त्वरित अहवाल आणि स्पष्ट संवाद महत्वाचे आहे. आपत्कालीन प्रतिसाद योजना नियमितपणे विकसित आणि सराव करा.`,
          te: `"${question}" కోసం ఎమర్జెన్సీ విధానాల గురించి: స్పష్టమైన ఎవ్యాక్యుయేషన్ మార్గాలు, నియమించబడిన అసెంబ్లీ పాయింట్లు మరియు ఎమర్జెన్సీ కాంటాక్ట్లను ఏర్పాటు చేయండి. అన్ని ఉద్యోగులు తమ బాధ్యతలను తెలుసుకున్నారని నిర్ధారించుకుని రెగ్యులర్ డ్రిల్లను నిర్వహించండి. అగ్ని నిరోధకాలు, ఫస్ట్ ఎయిడ్ కిట్లు మరియు ఎమర్జెన్సీ లైటింగ్ వంటి ఎమర్జెన్సీ పరికరాలను నిర్వహించండి. ఎమర్జెన్సీల సమయంలో తక్షణ రిపోర్టింగ్ మరియు స్పష్టమైన కమ్యూనికేషన్ ముఖ్యమైనవి. ఎమర్జెన్సీ రెస్పాన్స్ ప్లాన్లను రెగ్యులర్గా అభివృద్ధి చేయండి మరియు ప్రాక్టీస్ చేయండి.`
        }
      },
      general: {
        keywords: ['safety', 'risk', 'hazard', 'prevention', 'compliance', 'inspection', 'audit', 'protocol'],
        responses: {
          en: `Regarding workplace safety for "${question}": Conduct comprehensive risk assessments before work activities. Implement appropriate safety controls, use proper equipment, and follow established safety protocols. Maintain clear communication channels and report hazards immediately. Regular safety training, audits, and employee engagement are essential for maintaining a safe work environment. Always prioritize safety in all operations.`,
          hi: `कार्यस्थल सुरक्षा के संबंध में "${question}": कार्य गतिविधियों से पहले व्यापक जोखिम मूल्यांकन करें। उपयुक्त सुरक्षा नियंत्रण लागू करें, उचित उपकरणों का उपयोग करें और स्थापित सुरक्षा प्रोटोकॉल का पालन करें। स्पष्ट संचार चैनल बनाए रखें और खतरों की तुरंत रिपोर्ट करें। सुरक्षित कार्य वातावरण बनाए रखने के लिए नियमित सुरक्षा प्रशिक्षण, ऑडिट और कर्मचारी भागीदारी आवश्यक है। सभी कार्यों में सुरक्षा को प्राथमिकता दें।`,
          mr: `कार्यस्थळ सुरक्षेसंदर्भात "${question}": कार्य क्रियाकलापांपूर्वी सर्वसमावेशक धोका मूल्यांकन करा. योग्य सुरक्षा नियंत्रणे लागू करा, योग्य उपकरणे वापरा आणि स्थापित सुरक्षा प्रोटोकॉलचे अनुसरण करा. स्पष्ट संवाद चॅनेल राखा आणि धोक्यांची त्वरित नोंद करा. सुरक्षित कार्य वातावरण राखण्यासाठी नियमित सुरक्षा प्रशिक्षण, ऑडिट आणि कर्मचारी सहभाग आवश्यक आहे. सर्व ऑपरेशन्समध्ये सुरक्षतेला प्राधान्य द्या.`,
          te: `వర్క్ప్లేస్ భద్రతకు సంబంధించి "${question}": పని కార్యకలాపాలకు ముందు సమగ్ర రిస్క్ అసెస్మెంట్లను నిర్వహించండి. తగిన భద్రతా నియంత్రణలను అమలు చేయండి, సరైన పరికరాలను ఉపయోగించండి మరియు స్థాపించబడిన భద్రతా ప్రోటోకాల్లను పాటించండి. స్పష్టమైన కమ్యూనికేషన్ ఛానెల్లను నిర్వహించండి మరియు ప్రమాదాలను వెంటనే రిపోర్ట్ చేయండి. సురక్షితమైన పని వాతావరణాన్ని నిర్వహించడానికి నియమిత భద్రతా శిక్షణ, ఆడిట్లు మరియు ఉద్యోగి నిశ్చితార్థం అత్యవసరం. అన్ని ఆపరేషన్లలో ఎల్లప్పుడూ భద్రతకు ప్రాధాన్యత ఇవ్వండి.`
        }
      }
    };

    // Find the best matching topic
    let bestTopic = 'general';
    let maxScore = 0;

    Object.entries(safetyTopics).forEach(([topic, data]) => {
      const score = data.keywords.filter(keyword => 
        questionLower.includes(keyword)
      ).length;
      
      if (score > maxScore) {
        maxScore = score;
        bestTopic = topic;
      }
    });

    // Get response for the selected topic and language
    const topicResponses = safetyTopics[bestTopic].responses;
    return topicResponses[language] || topicResponses.en;
  };

  // Main AI response function using Groq API
  const getAIResponse = async (userMessage, language) => {
    const languageName = getLanguageName(language);

    if (isSimpleGreeting(userMessage)) {
      return getGreetingResponse(userMessage, language);
    }

    try {
      const groqResponse = await getGroqResponse(userMessage, languageName);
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

  const detectLanguage = (text) => {
    if (/[\u0900-\u097F]/.test(text)) return "hi";
    if (/[\u0C00-\u0C7F]/.test(text)) return "te";
    if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
    if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
    if (/[\u0980-\u09FF]/.test(text)) return "bn";
    if (/[\u0915-\u0945]/.test(text)) return "mr";
    return "en";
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
      console.log("Processing message:", message);
      const botResponse = await getAIResponse(message, detectedLanguage);
      console.log("Bot response received:", botResponse);
      
      let category = "general";
      const content = botResponse.toLowerCase();
      if (content.includes("emergency") || content.includes("evacuation") || content.includes("fire")) {
        category = "emergency";
        setAvatarExpression("alert");
      } else if (content.includes("ppe") || content.includes("equipment") || content.includes("protection")) {
        category = "safety";
        setAvatarExpression("concerned");
      } else if (content.includes("training") || content.includes("procedure")) {
        category = "training";
        setAvatarExpression("happy");
      } else {
        setAvatarExpression("neutral");
      }

      const botMessage = {
        id: (Date.now() + 1).toString(),
        type: "bot",
        content: botResponse,
        timestamp: new Date(),
        category,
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
        category: "general",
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
          <Badge variant="secondary" className="api-status">
            <Shield className="w-3 h-3" />
            Powered by Groq AI
          </Badge>
        </div>
      </div>
    );
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case "safety": return <Shield className="w-3 h-3" />;
      case "emergency": return <AlertTriangle className="w-3 h-3" />;
      case "training": return <CheckCircle className="w-3 h-3" />;
      default: return <Bot className="w-3 h-3" />;
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case "safety": return "category-safety";
      case "emergency": return "category-emergency";
      case "training": return "category-training";
      default: return "category-general";
    }
  };

  const startNewChat = () => {
    setMessages([{
      id: "1",
      type: "bot",
      content: "Hello! I'm SafetyAI, your intelligent workplace safety assistant. Ask me anything about workplace safety.",
      timestamp: new Date(),
      category: "general",
      language: "en"
    }]);
    setAvatarState("idle");
    setAvatarExpression("neutral");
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
            <p><strong>Ask anything about workplace safety:</strong> PPE, emergency procedures, risk assessments, safety protocols, and more.</p>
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
                      {message.type === "bot" && message.category && (
                        <span className={`category-badge ${getCategoryColor(message.category)}`}>
                          {getCategoryIcon(message.category)}
                          {message.category}
                        </span>
                      )}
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