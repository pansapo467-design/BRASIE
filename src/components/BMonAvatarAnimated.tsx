import React from 'react';
import { cn } from '@/lib/utils';

type AvatarState = 'calm' | 'speaking' | 'listening' | 'thinking' | 'alert' | 'emergency';

interface BMonAvatarAnimatedProps {
  state: AvatarState;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
}

const stateConfig: Record<AvatarState, { 
  color: string; 
  bgColor: string; 
  label: string; 
  eyeAnimation: string;
  mouthType: 'smile' | 'talk' | 'listen' | 'think' | 'alert';
}> = {
  calm: {
    color: 'text-bmon-calm',
    bgColor: 'bg-bmon-calm/20',
    label: 'Tranquila',
    eyeAnimation: '',
    mouthType: 'smile',
  },
  speaking: {
    color: 'text-bmon-speaking',
    bgColor: 'bg-bmon-speaking/20',
    label: 'Hablando',
    eyeAnimation: 'animate-pulse-soft',
    mouthType: 'talk',
  },
  listening: {
    color: 'text-bmon-listening',
    bgColor: 'bg-bmon-listening/20',
    label: 'Escuchando',
    eyeAnimation: '',
    mouthType: 'listen',
  },
  thinking: {
    color: 'text-primary',
    bgColor: 'bg-primary/20',
    label: 'Pensando',
    eyeAnimation: 'animate-pulse',
    mouthType: 'think',
  },
  alert: {
    color: 'text-bmon-alert',
    bgColor: 'bg-bmon-alert/20',
    label: 'Alerta',
    eyeAnimation: 'animate-pulse',
    mouthType: 'alert',
  },
  emergency: {
    color: 'text-bmon-emergency',
    bgColor: 'bg-bmon-emergency/20',
    label: 'Emergencia',
    eyeAnimation: 'animate-ping',
    mouthType: 'alert',
  },
};

const sizeConfig = {
  sm: { container: 'w-10 h-10', face: 'w-8 h-8', eye: 'w-1.5 h-1.5', text: 'text-xs' },
  md: { container: 'w-16 h-16', face: 'w-12 h-12', eye: 'w-2 h-2', text: 'text-sm' },
  lg: { container: 'w-24 h-24', face: 'w-18 h-18', eye: 'w-2.5 h-2.5', text: 'text-base' },
  xl: { container: 'w-32 h-32', face: 'w-24 h-24', eye: 'w-3 h-3', text: 'text-lg' },
};

export const BMonAvatarAnimated: React.FC<BMonAvatarAnimatedProps> = ({ 
  state, 
  size = 'md',
  showLabel = false 
}) => {
  const config = stateConfig[state];
  const sizeStyles = sizeConfig[size];

  const renderMouth = () => {
    switch (config.mouthType) {
      case 'smile':
        return (
          <svg viewBox="0 0 24 12" className="w-4 h-2">
            <path
              d="M2 2 Q12 12 22 2"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        );
      case 'talk':
        return (
          <div className="w-3 h-3 rounded-full border-2 border-current animate-pulse" />
        );
      case 'listen':
        return (
          <div className="w-4 h-0.5 rounded-full bg-current" />
        );
      case 'think':
        return (
          <svg viewBox="0 0 24 8" className="w-4 h-2">
            <path
              d="M2 4 Q6 2 12 4 Q18 6 22 4"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              className="animate-pulse"
            />
          </svg>
        );
      case 'alert':
        return (
          <div className="w-3 h-3 rounded-full border-2 border-current" />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn(
        "relative flex items-center justify-center rounded-full",
        sizeStyles.container
      )}>
        {/* Outer glow */}
        <div className={cn(
          "absolute inset-0 rounded-full opacity-40",
          config.bgColor,
          state === 'speaking' && "animate-pulse-soft",
          state === 'listening' && "animate-pulse",
          state === 'emergency' && "animate-ping"
        )} />
        
        {/* Secondary ring */}
        <div className={cn(
          "absolute inset-1 rounded-full opacity-60",
          config.bgColor,
          state !== 'calm' && "animate-breathe"
        )} />
        
        {/* Face */}
        <div className={cn(
          "relative z-10 flex items-center justify-center rounded-full bg-card border-2 shadow-lg",
          sizeStyles.face,
          config.color,
          "border-current"
        )}>
          <div className="flex flex-col items-center gap-1">
            {/* Eyes */}
            <div className="flex gap-2">
              <div className={cn(
                "rounded-full bg-current",
                sizeStyles.eye,
                config.eyeAnimation,
                state === 'thinking' && "animate-bounce"
              )} 
              style={{ 
                animationDelay: '0ms',
                transform: state === 'listening' ? 'scaleY(0.6)' : 'scaleY(1)'
              }}
              />
              <div className={cn(
                "rounded-full bg-current",
                sizeStyles.eye,
                config.eyeAnimation,
                state === 'thinking' && "animate-bounce"
              )}
              style={{ 
                animationDelay: '100ms',
                transform: state === 'listening' ? 'scaleY(0.6)' : 'scaleY(1)'
              }}
              />
            </div>
            
            {/* Mouth */}
            <div className={cn("flex items-center justify-center", config.color)}>
              {renderMouth()}
            </div>
          </div>
        </div>
      </div>
      
      {showLabel && (
        <div className={cn(
          "flex items-center gap-1.5 px-2 py-0.5 rounded-full",
          config.bgColor
        )}>
          <span className={cn(
            "w-1.5 h-1.5 rounded-full bg-current",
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
