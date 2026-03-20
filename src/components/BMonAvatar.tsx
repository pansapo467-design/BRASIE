import React from 'react';
import { BMonState } from '@/types/bmon';
import { cn } from '@/lib/utils';
import { Heart, Mic, Volume2, AlertTriangle, ShieldAlert } from 'lucide-react';

interface BMonAvatarProps {
  state: BMonState;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
}

const stateConfig: Record<BMonState, { color: string; bgColor: string; icon: React.ReactNode; label: string; animation: string }> = {
  calm: {
    color: 'text-bmon-calm',
    bgColor: 'bg-bmon-calm/20',
    icon: <Heart className="w-6 h-6" />,
    label: 'Tranquila',
    animation: 'animate-breathe',
  },
  speaking: {
    color: 'text-bmon-speaking',
    bgColor: 'bg-bmon-speaking/20',
    icon: <Volume2 className="w-6 h-6" />,
    label: 'Hablando',
    animation: 'animate-pulse-soft',
  },
  listening: {
    color: 'text-bmon-listening',
    bgColor: 'bg-bmon-listening/20',
    icon: <Mic className="w-6 h-6" />,
    label: 'Escuchando',
    animation: 'animate-pulse',
  },
  alert: {
    color: 'text-bmon-alert',
    bgColor: 'bg-bmon-alert/20',
    icon: <AlertTriangle className="w-6 h-6" />,
    label: 'Alerta',
    animation: 'animate-pulse',
  },
  emergency: {
    color: 'text-bmon-emergency',
    bgColor: 'bg-bmon-emergency/20',
    icon: <ShieldAlert className="w-6 h-6" />,
    label: 'Emergencia',
    animation: 'animate-ping',
  },
};

const sizeConfig = {
  sm: { container: 'w-16 h-16', face: 'w-12 h-12', text: 'text-xs' },
  md: { container: 'w-24 h-24', face: 'w-18 h-18', text: 'text-sm' },
  lg: { container: 'w-32 h-32', face: 'w-24 h-24', text: 'text-base' },
  xl: { container: 'w-40 h-40', face: 'w-32 h-32', text: 'text-lg' },
};

export const BMonAvatar: React.FC<BMonAvatarProps> = ({ 
  state, 
  size = 'lg',
  showLabel = true 
}) => {
  const config = stateConfig[state];
  const sizeStyles = sizeConfig[size];

  return (
    <div className="flex flex-col items-center gap-3">
      <div className={cn(
        "relative flex items-center justify-center rounded-full",
        sizeStyles.container
      )}>
        {/* Outer glow ring */}
        <div className={cn(
          "absolute inset-0 rounded-full opacity-30",
          config.bgColor,
          state === 'emergency' ? 'animate-ping' : 'animate-pulse-soft'
        )} />
        
        {/* Secondary ring */}
        <div className={cn(
          "absolute inset-2 rounded-full opacity-50",
          config.bgColor,
          config.animation
        )} />
        
        {/* Main avatar face */}
        <div className={cn(
          "relative z-10 flex items-center justify-center rounded-full bg-card border-2 shadow-lg",
          sizeStyles.face,
          config.color,
          "border-current"
        )}>
          {/* Face elements */}
          <div className="flex flex-col items-center">
            {/* Eyes */}
            <div className="flex gap-3 mb-2">
              <div className={cn(
                "w-2 h-2 rounded-full bg-current",
                state === 'speaking' && "animate-pulse"
              )} />
              <div className={cn(
                "w-2 h-2 rounded-full bg-current",
                state === 'speaking' && "animate-pulse"
              )} />
            </div>
            
            {/* Mouth based on state */}
            {state === 'calm' && (
              <div className="w-4 h-1.5 rounded-full bg-current opacity-60" />
            )}
            {state === 'speaking' && (
              <div className="w-3 h-3 rounded-full border-2 border-current animate-pulse" />
            )}
            {state === 'listening' && (
              <div className="w-5 h-0.5 rounded-full bg-current" />
            )}
            {(state === 'alert' || state === 'emergency') && (
              <div className="w-3 h-3 rounded-full border-2 border-current" />
            )}
          </div>
        </div>
        
        {/* State indicator icon */}
        <div className={cn(
          "absolute -bottom-1 -right-1 p-1.5 rounded-full bg-card shadow-md",
          config.color
        )}>
          {config.icon}
        </div>
      </div>
      
      {showLabel && (
        <div className={cn(
          "flex items-center gap-2 px-3 py-1 rounded-full",
          config.bgColor
        )}>
          <span className={cn(
            "w-2 h-2 rounded-full bg-current",
            config.color,
            state !== 'calm' && "animate-pulse"
          )} />
          <span className={cn("font-medium", sizeStyles.text, config.color)}>
            {config.label}
          </span>
        </div>
      )}
    </div>
  );
};
