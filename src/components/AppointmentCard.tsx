import React from 'react';
import { MedicalAppointment } from '@/types/bmon';
import { cn } from '@/lib/utils';
import { Calendar, Clock, MapPin, Stethoscope, Pill, Heart, Scissors, HelpCircle } from 'lucide-react';

interface AppointmentCardProps {
  appointment: MedicalAppointment;
  isNext?: boolean;
}

const typeIcons = {
  checkup: Stethoscope,
  treatment: Pill,
  therapy: Heart,
  surgery: Scissors,
  other: HelpCircle,
};

const typeColors = {
  checkup: 'bg-bmon-mint text-emerald-700',
  treatment: 'bg-bmon-lavender text-purple-700',
  therapy: 'bg-bmon-rose-light text-rose-700',
  surgery: 'bg-bmon-peach text-orange-700',
  other: 'bg-muted text-muted-foreground',
};

export const AppointmentCard: React.FC<AppointmentCardProps> = ({ 
  appointment, 
  isNext = false 
}) => {
  const Icon = typeIcons[appointment.type];
  
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('es', { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'long' 
    }).format(date);
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('es', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }).format(date);
  };

  const getDaysUntil = (date: Date) => {
    const now = new Date();
    const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Hoy';
    if (diff === 1) return 'Mañana';
    if (diff < 0) return 'Pasada';
    return `En ${diff} días`;
  };

  return (
    <div className={cn(
      "glass-card rounded-2xl p-4 transition-all duration-300",
      isNext && "border-2 border-primary shadow-glow"
    )}>
      <div className="flex items-start gap-4">
        <div className={cn(
          "p-3 rounded-xl",
          typeColors[appointment.type]
        )}>
          <Icon className="w-6 h-6" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-display font-bold truncate">{appointment.title}</h4>
            {isNext && (
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-medium">
                Próxima
              </span>
            )}
          </div>
          
          <p className="text-sm text-muted-foreground mt-1">
            {appointment.doctor}
          </p>
          
          <div className="flex flex-wrap gap-3 mt-3 text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span className="capitalize">{formatDate(appointment.date)}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>{formatTime(appointment.date)}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4" />
            <span className="truncate">{appointment.location}</span>
          </div>
          
          <div className="mt-3">
            <span className={cn(
              "inline-block px-2.5 py-1 rounded-full text-xs font-medium",
              getDaysUntil(appointment.date) === 'Hoy' && "bg-primary/20 text-primary",
              getDaysUntil(appointment.date) === 'Mañana' && "bg-warning/20 text-warning",
              getDaysUntil(appointment.date) !== 'Hoy' && getDaysUntil(appointment.date) !== 'Mañana' && "bg-muted text-muted-foreground"
            )}>
              {getDaysUntil(appointment.date)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
