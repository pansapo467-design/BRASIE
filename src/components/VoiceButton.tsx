import React from 'react';
import { cn } from '@/lib/utils';
import { Mic, MicOff, Volume2 } from 'lucide-react';

interface VoiceButtonProps {
  isListening: boolean;
  isSpeaking: boolean;
  onToggle: () => void;
}

export const VoiceButton: React.FC<VoiceButtonProps> = ({
  isListening,
  isSpeaking,
  onToggle,
}) => {
  return (
    <button
      onClick={onToggle}
      disabled={isSpeaking}
      className={cn(
        "relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300",
        "shadow-lg hover:shadow-xl active:scale-95",
        isSpeaking && "cursor-not-allowed",
        isListening 
          ? "bg-bmon-listening" 
          : "gradient-primary"
      )}
    >
      {/* Listening pulse ring */}
      {isListening && (
        <>
          <span className="absolute inset-0 rounded-full bg-bmon-listening/50 animate-ping" />
          <span className="absolute inset-0 rounded-full bg-bmon-listening/30 animate-pulse" />
        </>
      )}
      
      {/* Speaking pulse ring */}
      {isSpeaking && (
        <span className="absolute inset-0 rounded-full bg-bmon-speaking/40 animate-pulse" />
      )}
      
      <div className="relative z-10">
        {isSpeaking ? (
          <Volume2 className="w-7 h-7 text-white animate-pulse" />
        ) : isListening ? (
          <Mic className="w-7 h-7 text-white" />
        ) : (
          <MicOff className="w-7 h-7 text-white/90" />
        )}
      </div>
    </button>
  );
};
