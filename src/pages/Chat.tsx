import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { Send, ArrowLeft, Mic, MicOff, Volume2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BMonAvatarAnimated } from '@/components/BMonAvatarAnimated';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useVitalsSimulation } from '@/hooks/useVitalsSimulation';
import { usePrediction } from '@/hooks/usePrediction';
import { BMonContext, ProsthesisStatus, MedicalAppointment } from '@/types/bmon';
import { trackMessage, trackPageView, trackVoiceCommand } from '@/services/eventTracker';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const Chat = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [avatarState, setAvatarState] = useState<'calm' | 'speaking' | 'listening' | 'thinking'>('calm');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Get real-time vitals and predictions
  const { vitals } = useVitalsSimulation();
  const { overallRisk } = usePrediction({ vitals, history: [] });

  // Mock prosthesis data
  const prosthesisStatus: ProsthesisStatus = useMemo(() => ({
    battery: 85,
    temperature: 36.8,
    lastMaintenance: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    nextMaintenance: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'optimal',
  }), []);

  // Mock appointments
  const appointments: MedicalAppointment[] = useMemo(() => [
    {
      id: '1',
      title: 'Consulta de seguimiento',
      date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      doctor: 'Dra. María García',
      type: 'checkup',
      location: 'Hospital General, Consultorio 205',
    },
    {
      id: '2',
      title: 'Sesión de quimioterapia',
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      doctor: 'Dr. Carlos Rodríguez',
      type: 'treatment',
      location: 'Centro Oncológico, Sala 3',
    },
  ], []);

  // Build AI context
  const aiContext: BMonContext = useMemo(() => ({
    vitals: {
      heartRate: vitals.heartRate,
      temperature: vitals.temperature,
      bloodPressure: {
        systolic: vitals.bloodPressure.systolic,
        diastolic: vitals.bloodPressure.diastolic,
      },
      oxygenSaturation: vitals.oxygenSaturation,
      lastUpdated: vitals.lastUpdated.toISOString(),
    },
    prosthesis: {
      status: prosthesisStatus.status,
      temperature: prosthesisStatus.temperature,
      battery: prosthesisStatus.battery,
      lastMaintenance: prosthesisStatus.lastMaintenance.toISOString(),
      nextMaintenance: prosthesisStatus.nextMaintenance.toISOString(),
    },
    appointments: appointments.map(apt => ({
      title: apt.title,
      date: apt.date.toISOString(),
      doctor: apt.doctor,
      location: apt.location,
      type: apt.type,
    })),
    overallRisk,
    userName: user?.email?.split('@')[0] || 'Usuaria',
    usageToday: 6.5,
  }), [vitals, prosthesisStatus, appointments, overallRisk, user]);

  useEffect(() => {
    // Track page view
    trackPageView('chat');
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize speech recognition with better audio settings
  useEffect(() => {
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognitionAPI();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'es-MX';
      recognitionRef.current.maxAlternatives = 3;

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }
        
        if (finalTranscript) {
          setInput(prev => prev + finalTranscript);
        }
      };

      recognitionRef.current.onend = () => {
        if (isListening) {
          try {
            recognitionRef.current?.start();
          } catch (e) {
            console.log('Reiniciando reconocimiento...');
          }
        } else {
          setAvatarState('calm');
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.log('Error de reconocimiento:', event.error);
        if (event.error === 'not-allowed') {
          toast({
            title: 'Permiso de micrófono requerido',
            description: 'Por favor, permite el acceso al micrófono para usar el asistente de voz.',
            variant: 'destructive',
          });
        }
        setIsListening(false);
        setAvatarState('calm');
      };
    }
  }, [isListening, toast]);

  const requestMicrophonePermission = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
        } 
      });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      console.error('Error al solicitar permiso de micrófono:', error);
      toast({
        title: 'Permiso de micrófono requerido',
        description: 'Por favor, permite el acceso al micrófono en la configuración de tu navegador o dispositivo.',
        variant: 'destructive',
      });
      return false;
    }
  };

  const toggleListening = async () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setAvatarState('calm');
    } else {
      const hasPermission = await requestMicrophonePermission();
      if (hasPermission && recognitionRef.current) {
        setInput('');
        recognitionRef.current.start();
        setIsListening(true);
        setAvatarState('listening');
        toast({
          title: '🎤 Escuchando...',
          description: 'Habla claramente cerca del micrófono.',
        });
      }
    }
  };

  // Clean markdown formatting from text for speech
  const cleanTextForSpeech = (text: string): string => {
    return text
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      .replace(/#+\s/g, '')
      .replace(/```[^`]*```/g, '')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[•\-]\s/g, '')
      .replace(/\n{2,}/g, '. ')
      .replace(/\n/g, ' ')
      .replace(/[📊🩺📅📈👤💙💊🧘🏥📋✅⚠️❌🟢🟡🔴🎤]/g, '')
      .trim();
  };

  // Clean markdown for display
  const cleanTextForDisplay = (text: string): string => {
    return text
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      .replace(/#+\s/g, '')
      .replace(/```[^`]*```/g, '')
      .replace(/`([^`]+)`/g, '$1');
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const cleanText = cleanTextForSpeech(text);
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'es-MX';
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      utterance.volume = 1;

      const voices = window.speechSynthesis.getVoices();
      const spanishVoice = voices.find(v => 
        v.lang.includes('es') && (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('paulina') || v.name.toLowerCase().includes('monica'))
      ) || voices.find(v => v.lang.includes('es-MX')) 
        || voices.find(v => v.lang.includes('es')) 
        || voices[0];
      
      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        setAvatarState('speaking');
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setAvatarState('calm');
      };

      window.speechSynthesis.speak(utterance);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setAvatarState('thinking');
    
    // Track user message
    trackMessage('user', userMessage.content.length);

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bmon-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ 
          messages: [...messages, userMessage],
          context: aiContext
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al enviar mensaje');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);
      setAvatarState('speaking');

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6).trim();
            if (jsonStr === '[DONE]') continue;
            
            try {
              const parsed = JSON.parse(jsonStr);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                assistantContent += content;
                setMessages(prev => {
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1] = { role: 'assistant', content: assistantContent };
                  return newMessages;
                });
              }
            } catch {
              // Ignore parsing errors for incomplete chunks
            }
          }
        }
      }

      // Speak the response and track
      if (assistantContent) {
        trackMessage('assistant', assistantContent.length);
        speakText(assistantContent);
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No pude procesar tu mensaje',
        variant: 'destructive',
      });
      setAvatarState('calm');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Quick question suggestions
  const quickQuestions = [
    "¿Cómo están mis signos vitales?",
    "¿Cuándo es mi próxima cita?",
    "¿Cómo está mi prótesis?",
    "¿Cuál es mi nivel de riesgo?",
  ];

  const handleQuickQuestion = (question: string) => {
    setInput(question);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="container flex items-center gap-4 h-16 px-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-3 flex-1">
            <BMonAvatarAnimated state={avatarState} size="sm" />
            <div>
              <h1 className="font-display font-bold">Chat con B-MON</h1>
              <p className="text-xs text-muted-foreground">
                {avatarState === 'thinking' ? '✨ Pensando...' : 
                 avatarState === 'speaking' ? '🗣️ Hablando...' :
                 avatarState === 'listening' ? '🎤 Escuchando...' : '💙 En línea - Acceso a tus datos'}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full py-8 text-center">
            <BMonAvatarAnimated state="calm" size="lg" />
            <h2 className="mt-6 font-display font-bold text-xl">Hola, estoy aquí para ti</h2>
            <p className="mt-2 text-muted-foreground max-w-xs">
              Puedo responder sobre tus signos vitales, tu prótesis, tus citas y mucho más. ¡Pregúntame lo que necesites!
            </p>
            
            {/* Quick questions */}
            <div className="mt-6 flex flex-wrap gap-2 justify-center max-w-sm">
              {quickQuestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickQuestion(question)}
                  className="px-3 py-2 text-xs rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={cn(
              "flex gap-3 max-w-[85%] animate-fade-in",
              msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
            )}
          >
            {msg.role === 'assistant' && (
              <div className="shrink-0">
                <BMonAvatarAnimated state="calm" size="sm" showLabel={false} />
              </div>
            )}
            <div
              className={cn(
                "rounded-2xl px-4 py-3",
                msg.role === 'user' 
                  ? "gradient-primary text-white" 
                  : "bg-muted"
              )}
            >
              <p className="text-sm whitespace-pre-wrap">{cleanTextForDisplay(msg.content)}</p>
            </div>
            {msg.role === 'assistant' && msg.content && (
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 self-end"
                onClick={() => speakText(msg.content)}
              >
                <Volume2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex gap-3 max-w-[85%]">
            <div className="shrink-0">
              <BMonAvatarAnimated state="thinking" size="sm" showLabel={false} />
            </div>
            <div className="bg-muted rounded-2xl px-4 py-3">
              <div className="flex gap-1 items-center">
                <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                <span className="text-sm text-muted-foreground">Consultando tus datos...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* Input */}
      <div className="sticky bottom-0 bg-background/80 backdrop-blur-lg border-t border-border/50 p-4">
        <div className="container flex items-center gap-2">
          <Button
            variant={isListening ? "default" : "outline"}
            size="icon"
            onClick={toggleListening}
            className={cn(
              "shrink-0 rounded-full",
              isListening && "bg-bmon-listening"
            )}
          >
            {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>
          
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Pregúntame sobre tus signos vitales, citas..."
            className="flex-1 rounded-full bg-muted border-0"
            disabled={isLoading}
          />
          
          <Button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            size="icon"
            className="shrink-0 rounded-full gradient-primary"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Chat;
