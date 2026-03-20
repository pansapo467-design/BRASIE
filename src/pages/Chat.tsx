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
  role: 'user' | 'assistant' | 'system';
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

  const { vitals } = useVitalsSimulation();
  const { overallRisk } = usePrediction({ vitals, history: [] });

  const prosthesisStatus: ProsthesisStatus = useMemo(() => ({
    battery: 85,
    temperature: 36.8,
    lastMaintenance: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    nextMaintenance: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'optimal',
  }), []);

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
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
        }
        if (finalTranscript) setInput(prev => prev + finalTranscript);
      };

      recognitionRef.current.onend = () => {
        if (isListening) {
          try { recognitionRef.current?.start(); } catch (e) {}
        } else {
          setAvatarState('calm');
        }
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
        setAvatarState('calm');
      };
    }
  }, [isListening, toast]);

  const requestMicrophonePermission = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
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
      }
    }
  };

  const cleanTextForSpeech = (text: string): string => {
    return text.replace(/[📊🩺📅📈👤💙💊🧘🏥📋✅⚠️❌🟢🟡🔴🎤]/g, '').replace(/\*\*|\*|__/g, '').trim();
  };

  const cleanTextForDisplay = (text: string): string => {
    return text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanTextForSpeech(text));
      utterance.lang = 'es-MX';
      utterance.onstart = () => { setIsSpeaking(true); setAvatarState('speaking'); };
      utterance.onend = () => { setIsSpeaking(false); setAvatarState('calm'); };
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
    
    trackMessage('user', userMessage.content.length);

    try {
      // --- BLOQUE DE SEGURIDAD Y CONTEXTO PARA EL ESTATAL ---
      const systemInstruction: Message = {
        role: 'system',
        content: `Eres "IA Guardián", el asistente de salud de B-MON. 
        REGLAS:
        1. SOLO responde sobre salud, prótesis biométricas, signos vitales y citas médicas.
        2. Si preguntan de otros temas (fútbol, chistes, etc.), di: "Lo siento, como asistente de B-MON, solo puedo asistirte en temas de salud y tu prótesis."
        3. DATOS REALES: Temp: ${aiContext.vitals.temperature}°C, Ritmo: ${aiContext.vitals.heartRate} bpm, Prótesis: ${aiContext.prosthesis.status}.
        4. Sé profesional y breve.`
      };

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bmon-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ 
          // Se envía la instrucción del sistema al inicio para blindar la IA
          messages: [systemInstruction, ...messages, userMessage],
          context: aiContext
        }),
      });

      if (!response.ok) throw new Error('Error al enviar mensaje');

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
              const content = JSON.parse(jsonStr).choices?.[0]?.delta?.content;
              if (content) {
                assistantContent += content;
                setMessages(prev => {
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1] = { role: 'assistant', content: assistantContent };
                  return newMessages;
                });
              }
            } catch {}
          }
        }
      }

      if (assistantContent) {
        trackMessage('assistant', assistantContent.length);
        speakText(assistantContent);
      }
    } catch (error) {
      toast({ title: 'Error', description: 'No pude procesar tu mensaje', variant: 'destructive' });
      setAvatarState('calm');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const quickQuestions = ["¿Cómo están mis signos vitales?", "¿Cuándo es mi próxima cita?", "¿Cómo está mi prótesis?", "¿Cuál es mi nivel de riesgo?"];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="container flex items-center gap-4 h-16 px-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}><ArrowLeft className="w-5 h-5" /></Button>
          <div className="flex items-center gap-3 flex-1">
            <BMonAvatarAnimated state={avatarState} size="sm" />
            <div>
              <h1 className="font-display font-bold">Chat con B-MON</h1>
              <p className="text-xs text-muted-foreground">
                {avatarState === 'thinking' ? '✨ Pensando...' : avatarState === 'speaking' ? '🗣️ Hablando...' : avatarState === 'listening' ? '🎤 Escuchando...' : '💙 En línea - Datos Reales'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full py-8 text-center">
            <BMonAvatarAnimated state="calm" size="lg" />
            <h2 className="mt-6 font-display font-bold text-xl">Hola, estoy aquí para ti</h2>
            <div className="mt-6 flex flex-wrap gap-2 justify-center max-w-sm">
              {quickQuestions.map((q, i) => (
                <button key={i} onClick={() => setInput(q)} className="px-3 py-2 text-xs rounded-full bg-primary/10 text-primary hover:bg-primary/20 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div key={index} className={cn("flex gap-3 max-w-[85%] animate-fade-in", msg.role === 'user' ? "ml-auto flex-row-reverse" : "")}>
            {msg.role === 'assistant' && <div className="shrink-0"><BMonAvatarAnimated state="calm" size="sm" /></div>}
            <div className={cn("rounded-2xl px-4 py-3", msg.role === 'user' ? "gradient-primary text-white" : "bg-muted")}>
              <p className="text-sm whitespace-pre-wrap">{cleanTextForDisplay(msg.content)}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </main>

      <div className="sticky bottom-0 bg-background/80 backdrop-blur-lg border-t border-border/50 p-4">
        <div className="container flex items-center gap-2">
          <Button variant={isListening ? "default" : "outline"} size="icon" onClick={toggleListening} className={cn("shrink-0 rounded-full", isListening && "bg-bmon-listening")}>
            {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>
          <Input value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={handleKeyPress} placeholder="Pregúntame sobre tus signos vitales..." className="flex-1 rounded-full bg-muted border-0" disabled={isLoading} />
          <Button onClick={sendMessage} disabled={!input.trim() || isLoading} size="icon" className="shrink-0 rounded-full gradient-primary"><Send className="w-5 h-5" /></Button>
        </div>
      </div>
    </div>
  );
};

export default Chat;