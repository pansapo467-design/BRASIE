import { useState, useEffect, useCallback, useRef } from 'react';
import { BMonState, BMonSettings, BMonContext } from '@/types/bmon';

// --- TUS INTERFACES ORIGINALES (SIN CAMBIOS) ---
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionInterface extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognitionInterface, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInterface, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognitionInterface, ev: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((this: SpeechRecognitionInterface, ev: SpeechRecognitionEvent) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInterface;
    webkitSpeechRecognition: new () => SpeechRecognitionInterface;
  }
}

interface UseVoiceAssistantProps {
  settings: BMonSettings;
  onStateChange: (state: BMonState) => void;
  context?: BMonContext;
  // INTEGRACIÓN: Acciones para control de UI
  actions?: {
    onNavigate?: (tab: string) => void;
    onEmergency?: () => void;
  };
}

export const useVoiceAssistant = ({ settings, onStateChange, context, actions }: UseVoiceAssistantProps) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInterface | null>(null);
  const synthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const conversationHistoryRef = useRef<Array<{ role: 'user' | 'assistant' | 'system'; content: string }>>([]);
  const shouldKeepListeningRef = useRef(false);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const contextRef = useRef<BMonContext | undefined>(context);

  // INTEGRACIÓN: Definición del comportamiento médico y comandos de acción
  const SYSTEM_PROMPT = `Eres BRASIE, asistente de salud B-MON. 
  1. Solo hablas de salud y la prótesis.
  2. Datos: ${JSON.stringify(context?.vitals)}. 
  3. Comandos: Usa [ACCION:NAV_PROTESIS], [ACCION:NAV_AGENDA] o [ACCION:EMERGENCIA] al final de tu respuesta para navegar.`;

  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  const getVoiceRate = useCallback(() => settings.voiceSpeed || 1, [settings.voiceSpeed]);

  const getVoicePitch = useCallback(() => {
    switch (settings.voiceTone) {
      case 'soft': return 0.9;
      case 'warm': return 1.0;
      case 'energetic': return 1.1;
      default: return 1.0;
    }
  }, [settings.voiceTone]);

  const getBestVoice = useCallback(() => {
    const voices = window.speechSynthesis.getVoices();
    const gender = settings.voiceGender || 'female';
    const keywords = gender === 'female' ? ['female', 'paulina', 'maria'] : ['male', 'jorge', 'juan'];
    let selected = voices.find(v => v.lang.includes('es') && keywords.some(k => v.name.toLowerCase().includes(k)));
    return selected || voices.find(v => v.lang.includes('es')) || voices[0];
  }, [settings.voiceGender]);

  const speak = useCallback((text: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();

        // INTEGRACIÓN: Ejecución de comandos antes de limpiar el texto
        if (text.includes('[ACCION:NAV_PROTESIS]')) actions?.onNavigate?.('protesis');
        if (text.includes('[ACCION:NAV_AGENDA]')) actions?.onNavigate?.('agenda');
        if (text.includes('[ACCION:EMERGENCIA]')) actions?.onEmergency?.();

        const cleanText = text
          .replace(/\[ACCION:[^\]]+\]/g, '') // INTEGRACIÓN: Ocultar comandos a la voz
          .replace(/\*\*([^*]+)\*\*/g, '$1')
          .replace(/[📊🩺📅📈👤💙💊🧘🏥📋✅⚠️❌🟢🟡🔴🎤]/g, '')
          .trim();

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = 'es-MX';
        utterance.rate = getVoiceRate();
        utterance.pitch = getVoicePitch();
        const voice = getBestVoice();
        if (voice) utterance.voice = voice;

        utterance.onstart = () => { setIsSpeaking(true); onStateChange('speaking'); };
        utterance.onend = () => {
          setIsSpeaking(false);
          if (shouldKeepListeningRef.current) {
            restartTimeoutRef.current = setTimeout(() => {
              if (recognitionRef.current && !isListening) {
                try { recognitionRef.current.start(); } catch (e) {}
              }
            }, 500);
          }
          onStateChange(shouldKeepListeningRef.current ? 'listening' : 'calm');
          resolve();
        };
        utterance.onerror = (e) => { setIsSpeaking(false); onStateChange('calm'); reject(e); };
        window.speechSynthesis.speak(utterance);
      }
    });
  }, [getVoiceRate, getVoicePitch, getBestVoice, isListening, onStateChange, actions]);

  // --- TU LÓGICA DE STREAMING ORIGINAL (SIN CAMBIOS) ---
  const getAIResponse = useCallback(async (userMessage: string): Promise<string> => {
    try {
      if (conversationHistoryRef.current.length === 0) {
        conversationHistoryRef.current.push({ role: 'system', content: SYSTEM_PROMPT });
      }
      conversationHistoryRef.current.push({ role: 'user', content: userMessage });
      
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bmon-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: conversationHistoryRef.current, context: contextRef.current }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader');
      const decoder = new TextDecoder();
      let fullResponse = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;
            try {
              const content = JSON.parse(data).choices?.[0]?.delta?.content;
              if (content) fullResponse += content;
            } catch {}
          }
        }
      }
      conversationHistoryRef.current.push({ role: 'assistant', content: fullResponse });
      return fullResponse;
    } catch (error) { return 'Error de conexión.'; }
  }, []);

  const handleUserSpeech = useCallback(async (text: string) => {
    if (!text.trim() || isProcessing) return;
    setIsProcessing(true);
    onStateChange('speaking');
    try {
      if (recognitionRef.current) recognitionRef.current.stop();
      const response = await getAIResponse(text);
      await speak(response);
    } finally { setIsProcessing(false); }
  }, [getAIResponse, speak, isProcessing, onStateChange]);

  useEffect(() => {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognitionAPI) {
      recognitionRef.current = new SpeechRecognitionAPI();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'es-ES';
      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        const text = event.results[event.resultIndex][0].transcript;
        setTranscript(text);
        if (event.results[event.resultIndex].isFinal) handleUserSpeech(text);
      };
      recognitionRef.current.onstart = () => { setIsListening(true); onStateChange('listening'); };
      recognitionRef.current.onend = () => {
        setIsListening(false);
        if (shouldKeepListeningRef.current && !isSpeaking && !isProcessing) {
          restartTimeoutRef.current = setTimeout(() => {
            try { recognitionRef.current?.start(); } catch (e) {}
          }, 300);
        } else { onStateChange('calm'); }
      };
    }
  }, [handleUserSpeech, isSpeaking, isProcessing, onStateChange]);

  const startListening = useCallback(() => {
    shouldKeepListeningRef.current = true;
    try { recognitionRef.current?.start(); } catch (e) {}
  }, []);

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;
    recognitionRef.current?.stop();
  }, []);

  return {
    isListening, isSpeaking, isProcessing, transcript,
    startListening, stopListening, toggleListening: () => isListening ? stopListening() : startListening(),
    speak, stopSpeaking: () => window.speechSynthesis.cancel(), handleUserSpeech, clearHistory: () => { conversationHistoryRef.current = []; }
  };
};