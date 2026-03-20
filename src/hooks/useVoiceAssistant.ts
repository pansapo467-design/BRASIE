import { useState, useEffect, useCallback, useRef } from 'react';
import { BMonState, BMonSettings, BMonContext } from '@/types/bmon';

// TypeScript declarations for Web Speech API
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
}

export const useVoiceAssistant = ({ settings, onStateChange, context }: UseVoiceAssistantProps) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInterface | null>(null);
  const synthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const conversationHistoryRef = useRef<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const shouldKeepListeningRef = useRef(false);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const contextRef = useRef<BMonContext | undefined>(context);

  // Update context ref when context changes
  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  // Get voice rate based on settings
  const getVoiceRate = useCallback(() => {
    return settings.voiceSpeed || 1;
  }, [settings.voiceSpeed]);

  // Get voice pitch based on tone
  const getVoicePitch = useCallback(() => {
    switch (settings.voiceTone) {
      case 'soft': return 0.9;
      case 'warm': return 1.0;
      case 'energetic': return 1.1;
      default: return 1.0;
    }
  }, [settings.voiceTone]);

  // Get best voice based on gender setting
  const getBestVoice = useCallback(() => {
    const voices = window.speechSynthesis.getVoices();
    const gender = settings.voiceGender || 'female';
    
    const genderKeywords = gender === 'female' 
      ? ['female', 'paulina', 'monica', 'elena', 'francisca', 'laura', 'maria', 'woman', 'mujer', 'femenin']
      : ['male', 'jorge', 'carlos', 'diego', 'miguel', 'juan', 'man', 'hombre', 'masculin'];
    
    // First try to find a Spanish voice matching gender
    let selectedVoice = voices.find(v => 
      v.lang.includes('es') && genderKeywords.some(k => v.name.toLowerCase().includes(k))
    );
    
    // Fallback to any Spanish voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.includes('es-MX')) 
        || voices.find(v => v.lang.includes('es-ES'))
        || voices.find(v => v.lang.includes('es'));
    }
    
    // Last resort: any voice
    if (!selectedVoice && voices.length > 0) {
      selectedVoice = voices[0];
    }
    
    return selectedVoice;
  }, [settings.voiceGender]);

  // Speak text with improved voice selection
  const speak = useCallback((text: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if ('speechSynthesis' in window) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        // Clean markdown formatting
        const cleanText = text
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

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = 'es-MX';
        utterance.rate = getVoiceRate();
        utterance.pitch = getVoicePitch();
        utterance.volume = 1;
        
        // Get best voice based on settings
        const selectedVoice = getBestVoice();
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }

        utterance.onstart = () => {
          setIsSpeaking(true);
          onStateChange('speaking');
        };

        utterance.onend = () => {
          setIsSpeaking(false);
          // Automatically restart listening after speaking
          if (shouldKeepListeningRef.current) {
            restartTimeoutRef.current = setTimeout(() => {
              if (recognitionRef.current && !isListening) {
                try {
                  recognitionRef.current.start();
                } catch (e) {
                  console.log('Restart after speaking error:', e);
                }
              }
            }, 500);
          }
          onStateChange(shouldKeepListeningRef.current ? 'listening' : 'calm');
          resolve();
        };

        utterance.onerror = (event) => {
          setIsSpeaking(false);
          onStateChange('calm');
          reject(event);
        };

        synthesisRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } else {
        reject(new Error('Speech synthesis not supported'));
      }
    });
  }, [getVoiceRate, getVoicePitch, getBestVoice, isListening, onStateChange]);

  // Get AI response from B-MON chat with context
  const getAIResponse = useCallback(async (userMessage: string): Promise<string> => {
    try {
      // Add user message to history
      conversationHistoryRef.current.push({ role: 'user', content: userMessage });
      
      // Keep only last 10 messages for context
      if (conversationHistoryRef.current.length > 10) {
        conversationHistoryRef.current = conversationHistoryRef.current.slice(-10);
      }

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bmon-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ 
          messages: conversationHistoryRef.current,
          context: contextRef.current 
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      // Parse streaming response
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      const decoder = new TextDecoder();
      let fullResponse = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        // Process complete SSE messages
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;
            
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                fullResponse += content;
              }
            } catch {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }

      // Add assistant response to history
      if (fullResponse) {
        conversationHistoryRef.current.push({ role: 'assistant', content: fullResponse });
      }

      return fullResponse || 'Estoy aquí contigo. ¿En qué puedo ayudarte?';
    } catch (error) {
      console.error('AI response error:', error);
      return 'Disculpa, tuve un problema al procesar tu mensaje. ¿Puedes repetirlo?';
    }
  }, []);

  // Handle user speech and generate AI response
  const handleUserSpeech = useCallback(async (text: string) => {
    if (!text.trim() || isProcessing) return;
    
    setIsProcessing(true);
    onStateChange('speaking');
    
    try {
      // Stop listening while processing
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      
      const response = await getAIResponse(text);
      await speak(response);
    } catch (error) {
      console.error('Handle speech error:', error);
      await speak('Disculpa, no pude procesar tu mensaje. ¿Puedes intentarlo de nuevo?');
    } finally {
      setIsProcessing(false);
    }
  }, [getAIResponse, speak, isProcessing, onStateChange]);

  // Initialize speech recognition
  useEffect(() => {
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognitionAPI();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'es-ES';

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        const current = event.resultIndex;
        const result = event.results[current];
        const transcriptText = result[0].transcript;
        setTranscript(transcriptText);
        
        if (result.isFinal && transcriptText.trim().length > 2) {
          handleUserSpeech(transcriptText);
        }
      };

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        onStateChange('listening');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        // Auto restart if should keep listening and not speaking/processing
        if (shouldKeepListeningRef.current && !isSpeaking && !isProcessing) {
          restartTimeoutRef.current = setTimeout(() => {
            if (recognitionRef.current && shouldKeepListeningRef.current) {
              try {
                recognitionRef.current.start();
              } catch (e) {
                console.log('Recognition restart error:', e);
              }
            }
          }, 300);
        } else {
          onStateChange('calm');
        }
      };

      recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.log('Speech recognition error:', event.error);
        if (event.error === 'no-speech') {
          // No speech detected, restart if should keep listening
          if (shouldKeepListeningRef.current && !isSpeaking && !isProcessing) {
            restartTimeoutRef.current = setTimeout(() => {
              if (recognitionRef.current && shouldKeepListeningRef.current) {
                try {
                  recognitionRef.current.start();
                } catch (e) {
                  console.log('Recognition restart after no-speech:', e);
                }
              }
            }, 500);
          }
        } else if (event.error !== 'aborted') {
          setIsListening(false);
          onStateChange('calm');
        }
      };
    }

    return () => {
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [handleUserSpeech, isSpeaking, isProcessing, onStateChange]);

  // Start listening
  const startListening = useCallback(() => {
    shouldKeepListeningRef.current = true;
    if (recognitionRef.current && !isListening && !isSpeaking && !isProcessing) {
      try {
        recognitionRef.current.start();
        setIsListening(true);
        onStateChange('listening');
      } catch (e) {
        console.log('Start listening error:', e);
      }
    }
  }, [isListening, isSpeaking, isProcessing, onStateChange]);

  // Stop listening
  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      onStateChange('calm');
    }
  }, [onStateChange]);

  // Toggle listening
  const toggleListening = useCallback(() => {
    if (isListening || shouldKeepListeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // Stop speaking
  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      onStateChange(shouldKeepListeningRef.current ? 'listening' : 'calm');
    }
  }, [onStateChange]);

  // Clear conversation history
  const clearHistory = useCallback(() => {
    conversationHistoryRef.current = [];
  }, []);

  return {
    isListening,
    isSpeaking,
    isProcessing,
    transcript,
    startListening,
    stopListening,
    toggleListening,
    speak,
    stopSpeaking,
    handleUserSpeech,
    clearHistory,
  };
};
