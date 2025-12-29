
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type, Modality } from "@google/genai";

// --- Utility Functions ---
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Localization Data ---
const STRINGS = {
  en: {
    appName: "Science Teacher",
    appSubtitle: "Primary Science Curriculum - Grade 4, 5, and 6",
    welcome: "Welcome, Little Scientist! 🚀",
    pickGrade: "Pick your grade to start our science adventure today!",
    grade: "Grade",
    primaryScience: "Primary Science",
    backToGrades: "Back to Grades",
    curriculum: "Curriculum",
    startQuiz: "Quizzes",
    quizLevel1: "Level 1: Basic Facts",
    quizLevel2: "Level 2: Apply & Explain",
    quizLevel3: "Level 3: Critical Thinking",
    explainSimply: "Explain",
    askQuestion: "Chat",
    listen: "🔊 Listen",
    regenerate: "🔄 Reset",
    simplify: "✨ Simplify",
    diagram: "🎨 Diagram",
    thinking: "Thinking...",
    creatingMagic: "Creating magic... ✨",
    preparingVisuals: "Preparing visuals...",
    takesTime: "This takes a bit...",
    mediaTabMsg: "Generate a science diagram!",
    goToMedia: "Go to Media",
    quizFinished: "Quiz Finished!",
    youGot: "You got",
    outOf: "correct!",
    backToLesson: "Back to Lesson",
    tryAgain: "Try Again",
    teacherGreeting: "Hello! Let's learn together.",
    typeQuestion: "Open the mic and ask the teacher...",
    homeworkMsg: "Upload a photo of your homework or type it here!",
    homeworkBtn: "Correct Homework",
    homeworkHint: "Correct your homework using the camera",
    homeworkTitle: "Homework Correction 📸",
    homeworkPlaceholder: "Type your answer here if you don't have a photo...",
    correctNow: "Check my work! ✨",
    uploadPhoto: "Upload Photo",
    stopAudio: "Stop Voice",
    changeGrade: "Change Grade",
    chooseLanguage: "Choose Language / اختر اللغة",
    statusReady: "Ready!",
    statusThinking: "Thinking...",
    statusTalking: "Explaining...",
    statusVisuals: "Drawing...",
    goBack: "Back",
    listening: "Listening...",
    micError: "Mic error",
    evaluating: "Checking...",
    startExplanation: "Welcome! Click 'Explain' to start.",
    imageExplanationTitle: "Diagram Explanation:",
    visualTitle: "Visual Aid",
  },
  ar: {
    appName: "المعلمة الخاصة",
    appSubtitle: "منهج العلوم للمرحلة الابتدائية - الصف الرابع والخامس والسادس",
    welcome: "أهلاً بك يا عالمي الصغير! 🚀",
    pickGrade: "اختر صفك الدراسي لنبدأ مغامرتنا العلمية اليوم!",
    grade: "الصف",
    primaryScience: "العلوم الابتدائية",
    backToGrades: "العودة للصفوف",
    curriculum: "المنهج الدراسي",
    startQuiz: "الاختبارات",
    quizLevel1: "مستوى 1: حقائق أساسية",
    quizLevel2: "مستوى 2: تطبيق وشرح",
    quizLevel3: "مستوى 3: تفكير ناقد وتحدي",
    explainSimply: "الشرح",
    askQuestion: "دردشة",
    listen: "🔊 اسمع",
    regenerate: "🔄 إعادة",
    simplify: "✨ بسطي",
    diagram: "🎨 صورة",
    thinking: "جاري التفكير...",
    creatingMagic: "جاري تحضير السحر... ✨",
    preparingVisuals: "أقوم بتقييم إجاباتك الآن...",
    takesTime: "يستغرق هذا بعض الوقت...",
    mediaTabMsg: "اضغط لتوليد رسم توضيحي علمي!",
    goToMedia: "الذهاب للوسائل",
    quizFinished: "انتهى الاختبار!",
    youGot: "لقد حصلت على",
    outOf: "من الإجابات الصحيحة!",
    backToLesson: "العودة للدرس",
    tryAgain: "إعادة المحاولة",
    teacherGreeting: "أهلاً بك! دعنا نتعلم معاً.",
    typeQuestion: "افتح الميكروفون واسأل المعلمة...",
    homeworkMsg: "ارفع صورة لواجبك أو اكتبه هنا لأقوم بتصحيحه!",
    homeworkBtn: "صحح الواجب",
    homeworkHint: "صححي واجبك باستخدام الكاميرا",
    homeworkTitle: "تصحيح الواجب المنزلي 📸",
    homeworkPlaceholder: "اكتب إجابتك هنا إذا لم يتوفر لديك صورة...",
    correctNow: "صححي لي يا معلمتي! ✨",
    uploadPhoto: "ارفع صورة الواجب",
    stopAudio: "إيقاف الصوت",
    changeGrade: "تغيير الصف",
    chooseLanguage: "اختر اللغة / Choose Language",
    statusReady: "جاهزة!",
    statusThinking: "أفكر الآن...",
    statusTalking: "أقوم بالشرح...",
    statusVisuals: "أرسم لك...",
    goBack: "رجوع",
    listening: "أسمعك الآن...",
    micError: "خطأ بالميكروفون",
    evaluating: "أقيم إجابتك...",
    startExplanation: "أهلاً بك! اضغط على 'الشرح' لنبدأ.",
    imageExplanationTitle: "شرح الصورة:",
    visualTitle: "الوسائل التوضيحية",
  }
};

const CURRICULUM_DATA = {
  4: {
    en: {
      title: "Grade 4 - Term 1",
      units: [
        { 
          id: "u1", 
          name: "Theme 1: Systems | Unit 1: Living Systems", 
          concepts: [
            { id: "c1", name: "Concept 1.1: Adaptation and Survival", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5"] },
            { id: "c2", name: "Concept 2.1: How do Senses Work?", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] },
            { id: "c3", name: "Concept 3.1: Light and Sense of Sight", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] }
          ] 
        },
        { 
          id: "u2", 
          name: "Theme 2: Matter & Energy | Unit 2: Motion", 
          concepts: [
            { id: "c4", name: "Concept 1.2: Motion and Stopping", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] },
            { id: "c5", name: "Concept 2.2: Energy and Motion", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] },
            { id: "c6", name: "Concept 3.2: Energy and Collision", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] }
          ] 
        }
      ]
    },
    ar: {
      title: "الصف الرابع - الترم الأول",
      units: [
        { 
          id: "u1", 
          name: "المحور الأول: الأنظمة | الوحدة الأولى: الأنظمة الحية", 
          concepts: [
            { id: "c1", name: "المفهوم 1.1 التكيف والبقاء", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس"] },
            { id: "c2", name: "المفهوم 2.1 كيف تعمل الحواس؟", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] },
            { id: "c3", name: "المفهوم 3.1 الضوء وحاسة البصر", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] }
          ] 
        },
        { 
          id: "u2", 
          name: "المحور الثاني: المادة والطاقة | الوحدة الثانية: الحركة", 
          concepts: [
            { id: "c4", name: "المفهوم 1.2 الحركة والتوقف", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] },
            { id: "c5", name: "المفهوم 2.2 الطاقة والحركة", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] },
            { id: "c6", name: "المفهوم 3.2 الطاقة والتصادم", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] }
          ] 
        }
      ]
    }
  },
  5: {
    en: {
      title: "Grade 5 - Term 1",
      units: [
        { 
          id: "u1", 
          name: "Theme 1: Systems | Unit 1: Feeding Relationships between Living Organisms", 
          concepts: [
            { id: "c1", name: "Concept 1.1: Plant Needs", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5"] },
            { id: "c2", name: "Concept 2.1: Energy Transfer in the Ecosystem", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] },
            { id: "c3", name: "Concept 3.1: Changes in Food Webs", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] }
          ] 
        },
        { 
          id: "u2", 
          name: "Theme 2: Matter & Energy | Unit 2: Particle Motion", 
          concepts: [
            { id: "c4", name: "Concept 1.2: Matter in the World Around Us", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5"] },
            { id: "c5", name: "Concept 2.2: Description and Measurement of Matter", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"] },
            { id: "c6", name: "Concept 3.2: Comparing Changes in Matter", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5"] }
          ] 
        }
      ]
    },
    ar: {
      title: "الصف الخامس - الترم الأول",
      units: [
        { 
          id: "u1", 
          name: "المحور الأول: الأنظمة | الوحدة الأولى: العلاقات الغذائية بين الكائنات الحية", 
          concepts: [
            { id: "c1", name: "المفهوم 1.1 احتياجات النبات", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس"] },
            { id: "c2", name: "المفهوم 2.1 انتقال الطاقة في النظام البيئي", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] },
            { id: "c3", name: "المفهوم 3.1 التغييرات في الشبكات الغذائية", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] }
          ] 
        },
        { 
          id: "u2", 
          name: "المحور الثاني: المادة والطاقة | الوحدة الثانية: حركة الجسيمات", 
          concepts: [
            { id: "c4", name: "المفهوم 1.2 المادة في العالم من حولنا", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس"] },
            { id: "c5", name: "المفهوم 2.2 وصف وقياس المادة", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع"] },
            { id: "c6", name: "المفهوم 3.2 مقارنة التغيرات في المادة", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس"] }
          ] 
        }
      ]
    }
  },
  6: {
    en: {
      title: "Grade 6 - Term 1",
      units: [
        { 
          id: "u1", 
          name: "Theme 1: Systems | Unit 1: What is a System?", 
          concepts: [
            { id: "c1", name: "Concept 1.1: The Cell as a System", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5", "Lesson 6"] },
            { id: "c2", name: "Concept 2.1: The Body as a System", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5", "Lesson 6"] },
            { id: "c3", name: "Concept 3.1: Energy as a System", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5", "Lesson 6"] }
          ] 
        },
        { 
          id: "u2", 
          name: "Theme 2: Matter & Energy | Unit 2: Obtaining Energy", 
          concepts: [
            { id: "c4", name: "Concept 1.2: Thermal Energy and States of Matter", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5", "Lesson 6"] },
            { id: "c5", name: "Concept 2.2: Heat Transfer", lessons: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5", "Lesson 6"] }
          ] 
        }
      ]
    },
    ar: {
      title: "الصف السادس - الترم الأول",
      units: [
        { 
          id: "u1", 
          name: "المحور الأول: الأنظمة | الوحدة الأولى: ما النظام؟", 
          concepts: [
            { id: "c1", name: "المفهوم 1.1 الخلية كنظام", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس", "الدرس السادس"] },
            { id: "c2", name: "المفهوم 2.1 الجسم كنظام", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس", "الدرس السادس"] },
            { id: "c3", name: "المفهوم 3.1 الطاقة كنظام", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس", "الدرس السادس"] }
          ] 
        },
        { 
          id: "u2", 
          name: "المحور الثاني: المادة والطاقة | الوحدة الثانية: الحصول على الطاقة", 
          concepts: [
            { id: "c4", name: "المفهوم 1.2 الطاقة الحرارية وحالات المادة", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس", "الدرس السادس"] },
            { id: "c5", name: "المفهوم 2.2 انتقال الحرارة", lessons: ["الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس", "الدرس السادس"] }
          ] 
        }
      ]
    }
  }
};

// --- Teacher Avatar Component ---
const TeacherAvatar = ({ isSpeaking, statusText, isRTL, size = "small" }: { isSpeaking: boolean, statusText?: string, isRTL?: boolean, size?: "small" | "large" }) => {
  const isLarge = size === "large";
  return (
    <div className={`flex flex-col items-center shrink-0 ${isLarge ? 'animate-in fade-in zoom-in duration-700' : ''}`}>
      <div className={`relative ${isLarge ? 'w-48 h-48 md:w-64 md:h-64 mb-4' : 'w-12 h-12 md:w-16 md:h-16'}`}>
        <div className={`w-full h-full bg-blue-50 rounded-full border-2 md:border-4 border-yellow-400 shadow-lg flex items-center justify-center overflow-hidden transition-all duration-500 ${isLarge ? 'ring-8 ring-blue-100' : ''}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <defs>
              <linearGradient id="faceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{stopColor: '#FFF1E0', stopOpacity: 1}} />
                <stop offset="100%" style={{stopColor: '#FFE0BD', stopOpacity: 1}} />
              </linearGradient>
            </defs>
            <rect x="40" y="80" width="20" height="20" fill="#FFE0BD" />
            <path d="M20 90 Q50 100 80 90 L85 100 L15 100 Z" fill="#2E7D32" />
            <path d="M35 90 L50 100 L65 90 Z" fill="#FFFFFF" />
            <path d="M30 40 Q30 80 50 85 Q70 80 70 40 Q70 15 50 15 Q30 15 30 40" fill="url(#faceGrad)" />
            <path d="M30 40 Q25 20 50 15 Q75 20 70 40 Q70 30 60 25 Q50 20 40 25 Q30 30 30 40" fill="#3E2723" />
            <circle cx="50" cy="15" r="8" fill="#3E2723" />
            <g>
              <ellipse cx="40" cy="45" rx="4" ry="2.5" fill="white" />
              <circle cx="40" cy="45" r="1.5" fill="#333" />
              <ellipse cx="60" cy="45" rx="4" ry="2.5" fill="white" />
              <circle cx="60" cy="45" r="1.5" fill="#333" />
            </g>
            <path d="M36 40 Q40 38 44 40" fill="none" stroke="#3E2723" strokeWidth="1" strokeLinecap="round" />
            <path d="M56 40 Q60 38 64 40" fill="none" stroke="#3E2723" strokeWidth="1" strokeLinecap="round" />
            <path d="M48 55 Q50 57 52 55" fill="none" stroke="#D7B19D" strokeWidth="0.8" />
            <ellipse 
              cx="50" 
              cy="68" 
              rx="6" 
              ry={isSpeaking ? "4" : "1.2"} 
              fill="#D81B60" 
              className={isSpeaking ? "mouth-animate" : ""}
              style={{ transformOrigin: 'center 68px' }}
            />
          </svg>
        </div>
        {isSpeaking && (
           <div className="absolute top-0 right-0 bg-green-500 w-3 h-3 md:w-4 md:h-4 rounded-full border-2 border-white animate-pulse shadow-md"></div>
        )}
      </div>
      {statusText && (
        <div className={`mt-1 bg-white/95 backdrop-blur px-3 py-1 rounded-full shadow-sm border border-yellow-200 max-w-[120px]`}>
          <p className={`text-[8px] md:text-[10px] font-bold text-green-800 text-center truncate ${isRTL ? 'font-arabic' : ''}`}>
            {statusText}
          </p>
        </div>
      )}
    </div>
  );
};

// --- Main App Component ---
const App = () => {
  const [language, setLanguage] = useState<'en' | 'ar' | null>(null);
  const [grade, setGrade] = useState<number | null>(null);
  const [currentLesson, setCurrentLesson] = useState<string | null>(null);
  const [currentConcept, setCurrentConcept] = useState<string | null>(null);
  const [view, setView] = useState<'home' | 'lesson' | 'quiz' | 'homework'>('home');
  const [explanation, setExplanation] = useState<string>('');
  const [imageExplanation, setImageExplanation] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [audioLoading, setAudioLoading] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [quizData, setQuizData] = useState<any[]>([]);
  const [quizScore, setQuizScore] = useState<{correct: number, total: number} | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [quizLevel, setQuizLevel] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'explain' | 'chat'>('explain');
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  
  const [homeworkText, setHomeworkText] = useState('');
  const [homeworkImage, setHomeworkImage] = useState<string | null>(null);
  const [homeworkResult, setHomeworkResult] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const t = language ? STRINGS[language] : STRINGS.en;
  const isRTL = language === 'ar';

  useEffect(() => {
    if (!language) return;
    setStatusText(STRINGS[language].statusReady);

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language === 'ar' ? 'ar-EG' : 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setUserInput(transcript);
        setIsListening(false);
        handleChat(transcript);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
        setStatusText(t.micError);
        setTimeout(() => setStatusText(t.statusReady), 2000);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [language]);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, activeTab]);

  const TEACHER_SYSTEM_INSTRUCTION = `You are a very kind and patient Science Teacher for primary school children (Ages 9-12). 
Subject: Science (العلوم). 
Grade: ${grade}. 
Current Concept context: ${currentConcept}. 
Focus on scientific facts only. 
PEDAGOGICAL STYLE: Use very simple language, short sentences, and avoid complex jargon. Explain concepts like a friendly story. Break information into small chunks.
MANDATORY: Respond strictly in ${language === 'ar' ? 'Arabic (اللغة العربية)' : 'English'}. Use a warm and encouraging tone for kids.`;

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const stopAudio = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current = null;
      } catch (e) {}
    }
    setIsSpeaking(false);
    if (language) setStatusText(STRINGS[language].statusReady);
  };

  const handleLessonSelect = (lesson: string, conceptName: string) => {
    setCurrentLesson(lesson);
    setCurrentConcept(conceptName);
    setView('lesson');
    setActiveTab('explain');
    setExplanation('');
    setImageExplanation('');
    setGeneratedImage(null);
    setChatHistory([]);
  };

  const generateExplanation = async (lesson: string, concept: string, style: 'normal' | 'extra_simple' = 'normal') => {
    setLoading(true);
    setStatusText(t.statusThinking);
    try {
      const prompt = style === 'extra_simple' 
        ? `Explain the Science lesson "${lesson}" within the concept "${concept}" for Grade ${grade} in EXTREMELY simple terms using words a 7-year-old would know. Subject: Science (العلوم). Output language: ${language === 'ar' ? 'Arabic' : 'English'}.`
        : `Explain the Science lesson "${lesson}" from Concept "${concept}" for Grade ${grade} based on the Egyptian Primary Science curriculum. Use simple bullet points and clear, easy words. Output language: ${language === 'ar' ? 'Arabic' : 'English'}.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { systemInstruction: TEACHER_SYSTEM_INSTRUCTION }
      });
      const newText = response.text || '';
      setExplanation(newText);
      setStatusText(t.statusReady);
      return newText;
    } catch (error) {
      console.error(error);
      const errText = language === 'ar' ? "يا إلهي، واجهت بعض الصعوبة في تجهيز الدرس. لنحاول مرة أخرى!" : "Oh dear, I had a little trouble getting the lesson ready. Let's try again!";
      setExplanation(errText);
      setStatusText(t.statusReady);
      return errText;
    } finally {
      setLoading(false);
    }
  };

  const handleListen = async (textToSpeak?: string) => {
    const text = textToSpeak || explanation;
    if (!text) return;

    if (audioSourceRef.current) {
      try { audioSourceRef.current.stop(); } catch (e) {}
    }

    setAudioLoading(true);
    setStatusText(t.statusThinking);
    try {
      // Prompt adjusted to request slow and clear speech from the model itself
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Speak VERY SLOWLY and CLEARLY, like a patient teacher reading a story to a 9-year-old. Use a warm, happy tone. Text: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        
        // Physically slowing down the playback slightly (10% slower) to ensure clarity for kids
        source.playbackRate.value = 0.92;
        
        audioSourceRef.current = source;

        source.onended = () => {
          setIsSpeaking(false);
          setStatusText(t.statusReady);
        };

        setIsSpeaking(true);
        setStatusText(t.statusTalking);
        source.start();
      }
    } catch (error) {
      console.error(error);
      setStatusText(t.statusReady);
    }
    setAudioLoading(false);
  };

  const handleRegenerate = async () => {
    const newExp = await generateExplanation(currentLesson!, currentConcept!, 'normal');
    if (newExp) handleListen(newExp);
  };

  const handleSimplify = async () => {
    const newExp = await generateExplanation(currentLesson!, currentConcept!, 'extra_simple');
    if (newExp) handleListen(newExp);
  };

  const generateDiagram = async () => {
    setLoading(true);
    setGeneratedImage(null);
    setImageExplanation('');
    setStatusText(t.statusVisuals);
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `A clear science diagram for Grade ${grade} about: ${currentConcept} - ${currentLesson}. CRITICAL: All labels, text, and titles on the drawing MUST be written in ENGLISH ONLY. No Arabic text on the image. Professional educational style.` }]
        },
        config: { imageConfig: { aspectRatio: "1:1" } }
      });
      
      const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
      if (part?.inlineData) {
        setGeneratedImage(`data:image/png;base64,${part.inlineData.data}`);
        
        setStatusText(t.statusThinking);
        const explanationResponse = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `Explain this Science diagram for a Grade ${grade} student about "${currentLesson}". Tell the student what this picture shows in simple ${language === 'ar' ? 'Arabic' : 'English'}. Keep it to 2-3 sentences.`,
          config: { systemInstruction: TEACHER_SYSTEM_INSTRUCTION }
        });
        
        const text = explanationResponse.text || '';
        setImageExplanation(text);
        if (text) {
          handleListen(text);
        }
      }
      setStatusText(t.statusReady);
    } catch (error) {
      console.error(error);
      setStatusText(t.statusReady);
    }
    setLoading(false);
  };

  const handleChat = async (voiceText?: string) => {
    const textToSubmit = voiceText || userInput;
    if (typeof textToSubmit !== 'string' || !textToSubmit.trim()) return;
    
    const userTurn = { role: 'user' as const, text: textToSubmit };
    const newHistory = [...chatHistory, userTurn];
    setChatHistory(newHistory);
    setUserInput('');
    setLoading(true);
    setStatusText(t.statusThinking);

    try {
      const apiContents = newHistory.map(h => ({
        role: h.role,
        parts: [{ text: h.text }]
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: apiContents,
        config: { systemInstruction: TEACHER_SYSTEM_INSTRUCTION }
      });
      
      const modelResponseText = response.text || '';
      setChatHistory([...newHistory, { role: 'model', text: modelResponseText }]);
      setLoading(false);

      if (modelResponseText) {
        handleListen(modelResponseText);
      } else {
        setStatusText(t.statusReady);
      }
    } catch (error) {
      console.error(error);
      setLoading(false);
      setStatusText(t.statusReady);
    }
  };

  const startVoiceInput = () => {
    if (recognitionRef.current) {
      setIsListening(true);
      setStatusText(t.listening);
      recognitionRef.current.start();
    } else {
      alert("Voice recognition is not supported in this browser.");
    }
  };

  const handleHomeworkImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHomeworkImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleHomeworkSubmit = async () => {
    if (!homeworkText.trim() && !homeworkImage) return;

    setLoading(true);
    setStatusText(t.evaluating);
    setHomeworkResult(null);

    try {
      let parts: any[] = [
        { text: `Grade ${grade} Science homework check. Concept: ${currentConcept}. Lesson: ${currentLesson}. Correction in ${language === 'ar' ? 'Arabic' : 'English'}.` }
      ];

      if (homeworkImage) {
        const base64Data = homeworkImage.split(',')[1];
        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: 'image/jpeg'
          }
        });
      }

      if (homeworkText.trim()) {
        parts.push({ text: `Student's typed answer: ${homeworkText}` });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts },
        config: { systemInstruction: TEACHER_SYSTEM_INSTRUCTION }
      });

      const result = response.text || '';
      setHomeworkResult(result);
      handleListen(result);
      setStatusText(t.statusReady);
    } catch (error) {
      console.error(error);
      setStatusText(t.statusReady);
    }
    setLoading(false);
  };

  const startQuiz = async (level: number) => {
    setQuizLevel(level);
    setView('quiz');
    setLoading(true);
    setStatusText(t.statusThinking);
    setQuizScore(null);
    setQuizFeedback(null);

    const difficultyFocus = level === 1 
      ? "Direct Recall: Basic Science facts, definitions, and simple observations for Grade " + grade + ". Source: Egyptian Science Curriculum."
      : level === 2 
      ? "Understanding & Application: Explaining scientific processes and phenomena for Grade " + grade + " in concept " + currentConcept + "."
      : "High-Level Science Reasoning: Solving problems, analyzing experimental results, and complex relationships in " + currentConcept + " for Grade " + grade + ".";

    try {
      const prompt = `Task: Create a 5-question multiple choice Science quiz (Subject: العلوم).
      Student Grade: ${grade}. 
      Topic: Lesson "${currentLesson}" from Concept "${currentConcept}". 
      Curriculum: Egyptian Discovery Science.
      Difficulty: Level ${level} of 3. Pedagogical style: ${difficultyFocus}.
      
      IMPORTANT LANGUAGE RULE: 
      - The quiz MUST be entirely in ${language === 'ar' ? 'Arabic (اللغة العربية)' : 'English'}.
      - DO NOT use English if the chosen language is Arabic.
      - DO NOT ask questions about "Arabic Language" as a school subject (grammar, etc.). Focus only on SCIENCE.
      
      Format: Return ONLY a JSON array of objects with keys: 'question', 'options' (array of 4), and 'answer' (index).`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                answer: { type: Type.INTEGER }
              },
              required: ["question", "options", "answer"]
            }
          }
        }
      });
      const data = JSON.parse(response.text);
      setQuizData(data);
      setStatusText(t.statusReady);
    } catch (error) {
      console.error(error);
      setStatusText(t.statusReady);
    }
    setLoading(false);
  };

  const generateQuizFeedback = async (score: number, total: number, answers: number[], data: any[]) => {
    setLoading(true);
    setStatusText(t.evaluating);
    try {
      const prompt = `Science Teacher feedback for Grade ${grade}. Topic: ${currentConcept}. Score: ${score}/${total}. Feedback MUST be in ${language === 'ar' ? 'Arabic' : 'English'}. Explain errors scientifically and encourage the student.`;
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { systemInstruction: TEACHER_SYSTEM_INSTRUCTION }
      });
      const feedback = response.text || '';
      setQuizFeedback(feedback);
      handleListen(feedback);
      setStatusText(t.statusReady);
    } catch (error) {
      console.error(error);
      setStatusText(t.statusReady);
    }
    setLoading(false);
  };

  // --- Views ---

  const LanguageSelection = () => (
    <div className="flex flex-col md:flex-row items-center justify-center h-full p-6 gap-8 md:gap-16 max-w-6xl mx-auto overflow-y-auto">
      <div className="flex-1 text-center md:text-right flex flex-col items-center md:items-end order-2 md:order-1">
        <div className="mb-8 space-y-4">
          <h2 className="text-2xl md:text-4xl font-bold text-green-700 font-varela leading-tight">
            منهج العلوم للمرحلة الابتدائية
            <br />
            <span className="text-blue-600 text-lg md:text-2xl font-medium">الصف الرابع والخامس والسادس</span>
          </h2>
          <p className="text-base text-gray-500 font-medium font-varela">
            Primary Science Curriculum - Grade 4, 5, and 6
          </p>
        </div>
        
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6 font-varela">{STRINGS.en.chooseLanguage}</h1>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-md">
          <button onClick={() => setLanguage('en')} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all border-4 border-transparent hover:border-blue-400 group">
             <span className="text-4xl block mb-2 group-hover:scale-110 transition-transform">🇬🇧</span>
             <span className="text-xl font-bold text-blue-700">English</span>
          </button>
          <button onClick={() => setLanguage('ar')} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all border-4 border-transparent hover:border-green-400 group">
             <span className="text-4xl block mb-2 group-hover:scale-110 transition-transform">🇪🇬</span>
             <span className="text-xl font-bold text-green-700 font-arabic">العربية</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center order-1 md:order-2 shrink-0 md:mb-0 mb-4">
        <TeacherAvatar isSpeaking={false} statusText="جاهزة لمساعدتك" isRTL={true} size="large" />
      </div>
    </div>
  );

  const GradeSelection = () => (
    <div className="flex flex-col items-center justify-center h-full p-6 text-center overflow-y-auto">
      <div className="w-full max-w-4xl flex justify-start mb-6">
        <button onClick={() => setLanguage(null)} className="bg-white border shadow-sm p-3 rounded-full text-blue-500 hover:bg-blue-50 transition-all">
          {isRTL ? '➡️' : '⬅️'}
        </button>
      </div>
      <h1 className="text-3xl md:text-4xl font-bold text-blue-600 mb-4 font-varela">{t.welcome}</h1>
      <p className="text-gray-600 mb-8 max-w-md">{t.pickGrade}</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
        {[4, 5, 6].map(g => (
          <button
            key={g}
            onClick={() => {setGrade(g); setView('home');}}
            className="group relative bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all border-4 border-transparent hover:border-yellow-400 flex flex-col items-center"
          >
            <div className="text-6xl mb-4 group-hover:scale-110 transition-transform">
              {g === 4 ? '🐢' : g === 5 ? '🧪' : '🌍'}
            </div>
            <span className="text-2xl font-bold text-blue-700">{t.grade} {g}</span>
            <span className="text-sm text-blue-400">{t.primaryScience}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const CurriculumView = () => {
    if (!grade || !language) return null;
    const data = CURRICULUM_DATA[grade as keyof typeof CURRICULUM_DATA][language];
    return (
      <div className="p-6 max-w-5xl mx-auto h-full overflow-y-auto" dir={isRTL ? 'rtl' : 'ltr'}>
        <button onClick={() => setGrade(null)} className="bg-white border shadow-sm p-3 rounded-full text-blue-500 mb-6 flex items-center justify-center hover:bg-blue-50 transition-all w-12 h-12">
          {isRTL ? '➡️' : '⬅️'}
        </button>
        <h2 className="text-2xl md:text-3xl font-bold text-blue-800 mb-8 font-varela">{data.title} - {t.curriculum}</h2>
        <div className="space-y-8">
          {data.units.map(unit => (
            <div key={unit.id} className="bg-white rounded-2xl p-6 shadow-sm border border-blue-100">
              <h3 className="text-xl font-bold text-green-600 mb-4 pb-2 border-b border-green-50">{unit.name}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {unit.concepts.map(concept => (
                  <div key={concept.id} className="space-y-2">
                    <h4 className="font-semibold text-blue-600 uppercase text-xs tracking-wider">{concept.name}</h4>
                    <ul className="space-y-2">
                      {concept.lessons.map(lesson => (
                        <li key={lesson}>
                          <button
                            onClick={() => handleLessonSelect(lesson, concept.name)}
                            className="w-full text-left p-3 rounded-xl hover:bg-blue-50 text-gray-700 hover:text-blue-700 transition-colors flex justify-between items-center group"
                          >
                            <span>{lesson}</span>
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity">📖</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const LessonView = () => (
    <div className="flex flex-col h-full overflow-hidden" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="bg-white p-2 md:p-3 border-b flex flex-wrap justify-between items-center shrink-0 gap-2 md:gap-3 z-40">
        <div className="flex items-center gap-2">
          <button onClick={() => setView('home')} className="bg-gray-50 p-2 hover:bg-gray-100 rounded-full border shadow-sm text-lg active:scale-90 transition-transform" title={t.goBack}>
            {isRTL ? '➡️' : '⬅️'}
          </button>
          <div className="max-w-[100px] md:max-w-none">
            <h3 className="font-bold text-blue-800 text-[10px] md:text-sm leading-tight truncate">{currentLesson}</h3>
            <p className="text-[8px] text-gray-400 uppercase tracking-tighter">{t.grade} {grade}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
           <button 
             onClick={() => setActiveTab('explain')} 
             className={`px-3 md:px-4 py-2 md:py-1.5 rounded-xl font-bold text-[11px] md:text-xs transition-all shadow-sm active:scale-95 ${activeTab === 'explain' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600 border border-blue-200'}`}
           >
             {t.explainSimply}
           </button>
           <div className="w-[1px] h-4 bg-gray-200 mx-0.5"></div>
           <button onClick={handleRegenerate} disabled={loading} className="bg-blue-50 text-blue-700 px-3 py-2 md:py-1.5 rounded-xl font-bold text-[11px] md:text-xs shadow-sm border border-blue-200 disabled:opacity-50 active:scale-95">
             {t.regenerate}
           </button>
           <button onClick={handleSimplify} disabled={loading} className="bg-yellow-50 text-yellow-700 px-3 py-2 md:py-1.5 rounded-xl font-bold text-[11px] md:text-xs shadow-sm border border-yellow-200 disabled:opacity-50 active:scale-95">
             {t.simplify}
           </button>
           <button onClick={() => handleListen()} disabled={audioLoading || !explanation} className="bg-purple-100 text-purple-700 px-3 py-2 md:py-1.5 rounded-xl font-bold text-[11px] md:text-xs shadow-sm border border-purple-200 disabled:opacity-50 active:scale-95">
             {t.listen}
           </button>
           <button onClick={generateDiagram} className={`px-3 py-2 md:py-1.5 rounded-xl font-bold text-[11px] md:text-xs transition-all shadow-sm bg-orange-50 text-orange-700 border border-orange-200 active:scale-95`}>
             {t.diagram}
           </button>
           
           <button 
             onClick={() => setActiveTab('chat')} 
             className={`px-3 md:px-4 py-2 md:py-1.5 rounded-xl font-bold text-[11px] md:text-xs transition-all shadow-sm active:scale-95 ${activeTab === 'chat' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600 border border-blue-200'}`}
           >
             {t.askQuestion}
           </button>

           <div className="flex items-center bg-green-50 rounded-xl border border-green-200 p-0.5">
             <span className="px-1 text-[10px] font-bold text-green-700 hidden lg:inline">{t.startQuiz}:</span>
             <button onClick={() => startQuiz(1)} title={t.quizLevel1} className="w-8 h-8 md:w-6 md:h-6 rounded bg-green-500 text-white font-bold text-[11px] hover:bg-green-600 transition-colors m-0.5 active:scale-95">1</button>
             <button onClick={() => startQuiz(2)} title={t.quizLevel2} className="w-8 h-8 md:w-6 md:h-6 rounded bg-green-600 text-white font-bold text-[11px] hover:bg-green-700 transition-colors m-0.5 active:scale-95">2</button>
             <button onClick={() => startQuiz(3)} title={t.quizLevel3} className="w-8 h-8 md:w-6 md:h-6 rounded bg-green-800 text-white font-bold text-[11px] hover:bg-green-900 transition-colors m-0.5 active:scale-95">3</button>
           </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden bg-blue-50/20">
        <div className="w-full md:flex-1 h-auto md:h-full flex flex-col p-3 md:p-4 border-b md:border-b-0 md:border-r border-blue-100">
          {activeTab === 'explain' ? (
            <div className="bg-white rounded-2xl shadow-sm border border-blue-100 flex-1 flex flex-col min-h-[300px] md:min-h-0 overflow-hidden">
               <div className="flex-1 overflow-y-auto p-5 md:p-6 hide-scrollbar">
                {loading && !explanation ? (
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-100 rounded w-3/4 shimmer"></div>
                    <div className="h-4 bg-gray-100 rounded w-full shimmer"></div>
                    <div className="h-4 bg-gray-100 rounded w-5/6 shimmer"></div>
                  </div>
                ) : explanation ? (
                  <div className="whitespace-pre-wrap text-gray-700 leading-relaxed text-sm md:text-base prose prose-blue">{explanation}</div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6">
                    <div className="text-7xl animate-bounce">👋</div>
                    <div className="max-w-md space-y-3">
                      <h4 className="text-xl md:text-2xl font-bold text-blue-800">{t.startExplanation}</h4>
                      <p className="text-gray-500 text-sm">{isRTL ? 'أنا بانتظارك لنستكشف أسرار العلوم سوياً!' : 'I am waiting for you to explore science secrets together!'}</p>
                    </div>
                    <button 
                      onClick={() => handleRegenerate()} 
                      className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-bold shadow-xl hover:bg-blue-700 transition-all active:scale-95 flex items-center gap-2"
                    >
                      <span className="text-xl">✨</span> {t.explainSimply}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-blue-100 flex-1 flex flex-col min-h-[400px] md:min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-3 hide-scrollbar">
                {chatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none shadow-sm' : 'bg-gray-100 text-gray-800 rounded-tl-none border shadow-sm'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {loading && <div className="text-blue-400 text-[10px] animate-pulse italic px-2">{t.thinking}</div>}
                <div ref={chatEndRef} />
              </div>
              
              <div className="p-3 bg-white border-t flex gap-2 items-center">
                <input 
                  type="text" 
                  value={userInput} 
                  onChange={e => setUserInput(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleChat()} 
                  placeholder={t.typeQuestion} 
                  className="flex-1 border-2 border-blue-50 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all text-gray-800" 
                />
                <button 
                  onClick={startVoiceInput} 
                  className={`p-2.5 rounded-xl transition-all shadow-md active:scale-95 ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                >
                  <span className="text-xl">🎤</span>
                </button>
                <button 
                  onClick={() => handleChat()} 
                  className="bg-blue-600 text-white p-2.5 rounded-xl transition-all shadow-md hover:bg-blue-700 active:scale-95 flex items-center justify-center"
                >
                  <span className="text-xl">{isRTL ? '⬅️' : '➡️'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="w-full md:w-1/3 h-auto md:h-full p-3 md:p-4 bg-white/50 flex flex-col shrink-0 overflow-visible md:overflow-y-auto hide-scrollbar">
          <div className="flex items-center gap-2 mb-4 px-2">
            <span className="text-xl">🖼️</span>
            <h4 className="font-bold text-blue-800 text-sm">{t.visualTitle}</h4>
          </div>
          
          <div className="bg-white rounded-2xl p-4 shadow-sm border-2 border-dashed border-blue-100 flex flex-col items-center min-h-[300px] justify-center text-center">
            {generatedImage ? (
              <div className="w-full space-y-4 animate-in fade-in duration-700">
                <div className="w-full aspect-square relative rounded-xl overflow-hidden shadow-md border border-gray-100 bg-gray-50">
                   <img src={generatedImage} className="w-full h-full object-contain" alt="Science Diagram" />
                </div>
                
                {imageExplanation && (
                  <div className="w-full bg-orange-50 rounded-xl p-4 border-l-4 border-orange-400 text-left">
                     <h5 className="text-[10px] font-black text-orange-800 mb-1 uppercase tracking-wider flex items-center gap-1">
                        👩‍🏫 {t.imageExplanationTitle}
                     </h5>
                     <p className="text-gray-700 text-xs leading-relaxed italic">
                        {imageExplanation}
                     </p>
                  </div>
                )}
                <button 
                    onClick={generateDiagram}
                    disabled={loading}
                    className="w-full bg-orange-100 text-orange-700 py-2 rounded-xl text-[10px] font-bold hover:bg-orange-200 transition-all border border-orange-200 active:scale-95"
                >
                    {t.regenerate}
                </button>
              </div>
            ) : (
              <div className="space-y-4 py-8">
                <div className="text-5xl opacity-40">🎨</div>
                <div className="max-w-[200px] mx-auto">
                  <h5 className="font-bold text-gray-400 text-sm mb-1">{t.mediaTabMsg}</h5>
                  <p className="text-gray-400 text-[10px]">{isRTL ? 'اضغط لتجهيز رسم توضيحي للدرس' : 'Click to prepare a lesson illustration'}</p>
                </div>
                <button 
                    onClick={generateDiagram}
                    disabled={loading}
                    className="bg-orange-500 text-white px-8 py-3 rounded-full font-bold shadow-md hover:bg-orange-600 transition-all active:scale-95 text-xs"
                >
                    {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : t.diagram}
                </button>
              </div>
            )}
            
            {loading && !generatedImage && (
              <div className="flex flex-col items-center justify-center p-4">
                  <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                  <p className="text-[10px] font-bold text-orange-600">{t.preparingVisuals}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const HomeworkView = () => (
    <div className="max-w-3xl mx-auto p-4 md:p-8 h-full overflow-y-auto space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="flex items-center gap-4">
        <button onClick={() => setView('lesson')} className="bg-white border p-3 rounded-xl shadow-sm hover:bg-gray-50 transition-all">
          {isRTL ? '➡️' : '⬅️'}
        </button>
        <h2 className="text-2xl font-bold text-blue-800">{t.homeworkTitle}</h2>
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-blue-100 space-y-6">
        <p className="text-gray-600 font-medium">{t.homeworkMsg}</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col items-center justify-center border-4 border-dashed border-blue-50 rounded-2xl p-6 hover:bg-blue-50 cursor-pointer transition-all group relative overflow-hidden h-40">
             {homeworkImage ? (
                <img src={homeworkImage} className="absolute inset-0 w-full h-full object-cover opacity-30" />
             ) : null}
             <span className="text-3xl mb-2 group-hover:scale-125 transition-transform">📷</span>
             <span className="font-bold text-blue-600 text-sm">{t.uploadPhoto}</span>
             <input type="file" accept="image/*" onChange={handleHomeworkImageChange} className="hidden" />
          </label>
          
          <textarea 
            value={homeworkText}
            onChange={(e) => setHomeworkText(e.target.value)}
            placeholder={t.homeworkPlaceholder}
            className="flex-1 border-4 border-blue-50 rounded-2xl p-4 text-sm outline-none focus:border-blue-200 transition-all resize-none h-40 text-gray-800"
          ></textarea>
        </div>

        <button 
          onClick={handleHomeworkSubmit}
          disabled={loading || (!homeworkText && !homeworkImage)}
          className="w-full bg-green-500 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-green-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-95"
        >
          {loading ? (
             <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <><span>✨</span> {t.correctNow}</>
          )}
        </button>
      </div>

      {homeworkResult && (
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border-4 border-yellow-200 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-start gap-4">
             <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center text-2xl shrink-0">👩‍🏫</div>
             <div className="whitespace-pre-wrap text-gray-700 leading-relaxed prose prose-blue flex-1 text-sm md:text-base">
                {homeworkResult}
             </div>
          </div>
        </div>
      )}
    </div>
  );

  const QuizView = () => {
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<number[]>([]);
    const [finished, setFinished] = useState(false);

    const handleAnswer = (idx: number) => {
      const newAnswers = [...answers, idx];
      if (currentQuestion < quizData.length - 1) {
        setAnswers(newAnswers);
        setCurrentQuestion(currentQuestion + 1);
      } else {
        setAnswers(newAnswers);
        setFinished(true);
        const correctCount = newAnswers.reduce((acc, ans, i) => (ans === quizData[i].answer ? acc + 1 : acc), 0);
        setQuizScore({ correct: correctCount, total: quizData.length });
        generateQuizFeedback(correctCount, quizData.length, newAnswers, quizData);
      }
    };

    if (loading && !finished) return (
      <div className="flex flex-col items-center justify-center h-full text-blue-600 font-bold space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p>{t.thinking}</p>
      </div>
    );

    if (finished && quizScore) {
      return (
        <div className="max-w-3xl mx-auto p-4 md:p-8 h-full overflow-y-auto" dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="bg-white rounded-3xl shadow-xl p-8 border-4 border-yellow-200 text-center space-y-6">
            <div className="text-6xl">{quizScore.correct === quizScore.total ? '🏆' : '🌟'}</div>
            <div>
              <h2 className="text-2xl font-bold text-blue-800 mb-2">{t.quizFinished} (Level {quizLevel})</h2>
              <p className="text-xl text-gray-600">{t.youGot} <span className="text-blue-600 font-extrabold text-3xl">{quizScore.correct}</span> {t.outOf}</p>
            </div>
            
            <div className="bg-blue-50 rounded-2xl p-6 text-left border border-blue-100 shadow-inner min-h-[100px] flex flex-col justify-center">
              {loading ? (
                <div className="flex flex-col items-center gap-2">
                   <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                   <p className="text-xs font-bold text-blue-500">{t.evaluating}</p>
                </div>
              ) : (
                <div className="whitespace-pre-wrap text-gray-700 leading-relaxed text-sm italic prose prose-blue">
                   {quizFeedback}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button onClick={() => setView('lesson')} className="flex-1 bg-blue-600 text-white py-3 rounded-2xl font-bold shadow-lg hover:bg-blue-700 transition-all active:scale-95">{t.backToLesson}</button>
              <button onClick={() => startQuiz(quizLevel)} className="flex-1 bg-green-500 text-white py-3 rounded-2xl font-bold shadow-lg hover:bg-green-600 transition-all active:scale-95">{t.tryAgain}</button>
            </div>
          </div>
        </div>
      );
    }

    const q = quizData[currentQuestion];
    if (!q) return null;

    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 h-full flex flex-col justify-center" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="mb-4 flex items-center">
           <button onClick={() => setView('lesson')} className="bg-white border p-2 rounded-xl mr-3 shadow-sm hover:bg-gray-50 transition-all active:scale-90">
             {isRTL ? '➡️' : '⬅️'}
           </button>
           <div className="flex-1">
              <div className="mb-1 flex justify-between items-center text-[10px] font-black uppercase text-blue-400 tracking-widest">
                <span>{isRTL ? 'السؤال' : 'Question'} {currentQuestion + 1} / {quizData.length}</span>
                <span className="text-green-600 font-bold ml-2">Level {quizLevel}</span>
              </div>
              <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 transition-all duration-500" style={{width: `${((currentQuestion + 1) / quizData.length) * 100}%`}}></div>
              </div>
           </div>
        </div>
        <div className="bg-white rounded-3xl p-6 md:p-10 shadow-lg border border-blue-50 overflow-y-auto max-h-[70vh]">
          <h2 className="text-lg md:text-xl font-bold text-gray-800 mb-6 leading-snug">{q.question}</h2>
          <div className="grid grid-cols-1 gap-3">
            {q.options.map((opt: string, i: number) => (
              <button 
                key={i} 
                onClick={() => handleAnswer(i)} 
                className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md border-2 border-transparent hover:border-blue-500 hover:bg-white transition-all text-left font-semibold text-gray-700 active:scale-[0.98] flex items-center"
              >
                <span className="inline-block w-7 h-7 bg-blue-100 text-blue-600 rounded-lg text-center leading-7 mr-3 font-bold shrink-0">{String.fromCharCode(65 + i)}</span>
                <span className="text-sm">{opt}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-[#f0f9ff] overflow-hidden">
      <nav className="bg-white shadow-sm border-b px-4 md:px-6 py-2 flex justify-between items-center shrink-0 z-50" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => {setGrade(null); setView('home'); setLanguage(null)}}>
            <div className="w-8 h-8 md:w-9 md:h-9 bg-green-600 rounded-lg flex items-center justify-center text-white text-lg md:text-xl shadow-md group-hover:rotate-12 transition-transform">🎓</div>
            <h1 className="text-base md:text-lg font-black text-green-700 font-varela hidden sm:block tracking-tight">{t.appName}</h1>
          </div>
          {grade && (
            <div className="flex items-center gap-2">
              <span className="bg-blue-600 text-white px-2 py-0.5 rounded-full text-[8px] md:text-[9px] font-black uppercase tracking-widest shadow-sm shrink-0">{t.grade} {grade}</span>
              <button onClick={() => setView('homework')} className="bg-yellow-400 text-white px-3 py-1.5 md:px-2 md:py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest shadow hover:bg-yellow-500 flex items-center gap-1 transition-transform hover:scale-105 shrink-0 active:scale-95">
                  <span>📸</span> <span className="inline">{t.homeworkBtn}</span>
              </button>
            </div>
          )}
        </div>

        {language && (
           <TeacherAvatar isSpeaking={isSpeaking} statusText={statusText} isRTL={isRTL} />
        )}

        <div className="flex items-center gap-2">
          {isSpeaking && (
            <button onClick={stopAudio} className="bg-red-50 text-red-600 p-2 rounded-lg border border-red-100 shadow-sm hover:bg-red-100 transition-all flex items-center gap-1 active:scale-90" title={t.stopAudio}>
              <span className="text-xs">🔇</span>
              <span className="text-[9px] font-bold uppercase hidden md:inline">{t.stopAudio}</span>
            </button>
          )}
          {language && (
            <button onClick={() => setLanguage(null)} className="bg-gray-100 px-2 py-1 rounded-lg text-gray-500 hover:text-blue-500 hover:bg-blue-50 font-bold text-[9px] md:text-[10px] transition-all border active:scale-90">
              🌐 {language.toUpperCase()}
            </button>
          )}
        </div>
      </nav>

      <main className="flex-1 overflow-hidden">
        {!language ? <LanguageSelection /> : !grade ? <GradeSelection /> : view === 'home' ? <CurriculumView /> : view === 'lesson' ? <LessonView /> : view === 'quiz' ? <QuizView /> : view === 'homework' ? <HomeworkView /> : null}
      </main>
    </div>
  );
};

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(<App />);
