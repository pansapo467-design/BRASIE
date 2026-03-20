import React from 'react';
import { cn } from '@/lib/utils';
import { Mic } from 'lucide-react';

interface TranscriptDisplayProps {
  transcript: string;
  isListening: boolean;
}

export const TranscriptDisplay: React.FC<TranscriptDisplayProps> = ({
  transcript,
  isListening,
}) => {
  if (!isListening && !transcript) return null;

  return (
    <div className={cn(
      "fixed bottom-36 left-4 right-4 max-w-md mx-auto",
      "glass-card rounded-2xl p-4 animate-fade-in"
    )}>
      <div className="flex items-start gap-3">
        <div className={cn(
          "p-2 rounded-full shrink-0",
          isListening ? "bg-bmon-listening/20" : "bg-muted"
        )}>
          <Mic className={cn(
            "w-4 h-4",
            isListening ? "text-bmon-listening animate-pulse" : "text-muted-foreground"
          )} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground mb-1">
            {isListening ? "Escuchando..." : "Has dicho:"}
          </p>
          <p className="text-sm font-medium text-foreground">
            {transcript || (isListening ? "..." : "")}
          </p>
        </div>
      </div>
    </div>
  );
};
