import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface VitalCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  unit: string;
  status: 'normal' | 'warning' | 'danger';
  trend?: 'up' | 'down' | 'stable';
  animateHeartbeat?: boolean;
}

const statusColors = {
  normal: {
    bg: 'bg-success/10',
    border: 'border-success/30',
    text: 'text-success',
    icon: 'text-success',
  },
  warning: {
    bg: 'bg-warning/10',
    border: 'border-warning/30',
    text: 'text-warning',
    icon: 'text-warning',
  },
  danger: {
    bg: 'bg-destructive/10',
    border: 'border-destructive/30',
    text: 'text-destructive',
    icon: 'text-destructive',
  },
};

export const VitalCard: React.FC<VitalCardProps> = ({
  icon: Icon,
  label,
  value,
  unit,
  status,
  animateHeartbeat = false,
}) => {
  const colors = statusColors[status];

  return (
    <div className={cn(
      "glass-card rounded-2xl p-4 transition-all duration-300 hover:scale-[1.02]",
      colors.bg,
      "border",
      colors.border
    )}>
      <div className="flex items-start justify-between mb-3">
        <div className={cn(
          "p-2 rounded-xl",
          colors.bg
        )}>
          <Icon className={cn(
            "w-5 h-5",
            colors.icon,
            animateHeartbeat && "animate-heart-beat"
          )} />
        </div>
        <div className={cn(
          "w-2 h-2 rounded-full",
          status === 'normal' && "bg-success",
          status === 'warning' && "bg-warning animate-pulse",
          status === 'danger' && "bg-destructive animate-pulse"
        )} />
      </div>
      
      <p className="text-sm text-muted-foreground mb-1">{label}</p>
      
      <div className="flex items-baseline gap-1">
        <span className={cn(
          "text-2xl font-bold font-display",
          colors.text
        )}>
          {value}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
};
