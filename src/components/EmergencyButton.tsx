import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { ShieldAlert, Phone, User, Stethoscope, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackEmergency, trackButtonClick } from '@/services/eventTracker';

interface EmergencyButtonProps {
  onActivate: () => void;
  onDeactivate: () => void;
  isActive: boolean;
}

export const EmergencyButton: React.FC<EmergencyButtonProps> = ({
  onActivate,
  onDeactivate,
  isActive,
}) => {
  const [showOptions, setShowOptions] = useState(false);

  const handleMainClick = () => {
    if (isActive) {
      onDeactivate();
      setShowOptions(false);
    } else {
      onActivate();
      setShowOptions(true);
      trackEmergency();
    }
  };

  const handleCall911 = () => {
    trackButtonClick('call_911');
    alert('Llamando al 911...');
  };

  const handleContactDoctor = () => {
    trackButtonClick('contact_doctor');
    alert('Contactando a tu médico...');
  };

  const handleContactFamily = () => {
    trackButtonClick('contact_family');
    alert('Notificando a familiares...');
  };

  return (
    <div className="relative">
      {/* Emergency options panel */}
      {isActive && showOptions && (
        <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 w-72 glass-card rounded-2xl p-4 animate-scale-in">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-destructive flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              Modo Emergencia Activo
            </h3>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setShowOptions(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <p className="text-sm text-muted-foreground mb-4">
            B-MON está monitoreando tus signos vitales de cerca. ¿Necesitas ayuda?
          </p>
          
          <div className="space-y-2">
            <Button
              variant="destructive"
              className="w-full justify-start gap-3"
              onClick={handleCall911}
            >
              <Phone className="w-4 h-4" />
              Llamar al 911
            </Button>
            
            <Button
              variant="outline"
              className="w-full justify-start gap-3 border-primary text-primary hover:bg-primary/10"
              onClick={handleContactDoctor}
            >
              <Stethoscope className="w-4 h-4" />
              Contactar Médico
            </Button>
            
            <Button
              variant="outline"
              className="w-full justify-start gap-3"
              onClick={handleContactFamily}
            >
              <User className="w-4 h-4" />
              Avisar a Familia
            </Button>
          </div>
        </div>
      )}

      {/* Main emergency button */}
      <button
        onClick={handleMainClick}
        className={cn(
          "relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300",
          "shadow-lg hover:shadow-xl active:scale-95",
          isActive 
            ? "bg-destructive animate-pulse" 
            : "bg-gradient-to-br from-destructive to-destructive/80 hover:from-destructive/90 hover:to-destructive/70"
        )}
      >
        {/* Outer pulse ring when active */}
        {isActive && (
          <>
            <span className="absolute inset-0 rounded-full bg-destructive/50 animate-ping" />
            <span className="absolute inset-0 rounded-full bg-destructive/30 animate-pulse" />
          </>
        )}
        
        <div className="relative z-10 flex flex-col items-center">
          <ShieldAlert className="w-8 h-8 text-white" />
          <span className="text-[10px] font-bold text-white mt-1">
            {isActive ? 'ACTIVO' : 'ALERTA'}
          </span>
        </div>
      </button>
    </div>
  );
};
