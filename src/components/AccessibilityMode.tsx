import React from 'react';
import { cn } from '@/lib/utils';
import { 
  Volume2, 
  Eye, 
  Hand, 
  MessageCircle,
  Mic,
  Heart,
  Thermometer
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VitalSigns } from '@/types/bmon';
import { RiskLevel } from '@/hooks/usePrediction';

interface AccessibilityModeProps {
  vitals: VitalSigns;
  overallRisk: RiskLevel;
  onSpeak: (text: string) => void;
  onStartVoiceCommand: () => void;
  isListening: boolean;
}

export const AccessibilityMode: React.FC<AccessibilityModeProps> = ({
  vitals,
  overallRisk,
  onSpeak,
  onStartVoiceCommand,
  isListening,
}) => {
  const speakStatus = () => {
    let status = '';
    
    if (overallRisk === 'low') {
      status = 'Todo está en orden. ';
    } else if (overallRisk === 'medium') {
      status = 'Hay algunas alertas que revisar. ';
    } else {
      status = 'Atención, hay alertas importantes. ';
    }

    status += `Tu temperatura es ${vitals.temperature.toFixed(1)} grados. `;
    status += `Tu ritmo cardíaco es ${vitals.heartRate} latidos por minuto. `;
    status += `Tu presión arterial es ${vitals.bloodPressure.systolic} sobre ${vitals.bloodPressure.diastolic}. `;
    status += `Tu oxigenación es ${vitals.oxygenSaturation} por ciento.`;

    onSpeak(status);
  };

  const speakProsthesisStatus = () => {
    onSpeak('Tu prótesis está en estado óptimo. La batería está al 85 por ciento. La temperatura es normal. El próximo mantenimiento es en 60 días.');
  };

  const riskColors = {
    low: 'bg-success',
    medium: 'bg-warning',
    high: 'bg-destructive',
  };

  const riskLabels = {
    low: 'Todo bien',
    medium: 'Atención',
    high: 'Alerta',
  };

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      {/* Large status indicator */}
      <div className={cn(
        "w-full p-8 rounded-3xl text-center",
        riskColors[overallRisk]
      )}>
        <p className="text-4xl font-bold text-white mb-2">
          {overallRisk === 'low' ? '🟢' : overallRisk === 'medium' ? '🟡' : '🔴'}
        </p>
        <p className="text-2xl font-bold text-white">
          {riskLabels[overallRisk]}
        </p>
      </div>

      {/* Large voice command button */}
      <Button
        onClick={onStartVoiceCommand}
        className={cn(
          "w-full h-32 text-2xl rounded-3xl",
          isListening 
            ? "bg-bmon-listening text-white animate-pulse" 
            : "gradient-primary text-white"
        )}
      >
        <Mic className="w-12 h-12 mr-4" />
        {isListening ? 'Escuchando...' : 'Hablar con B-MON'}
      </Button>

      {/* Large quick action buttons */}
      <div className="grid grid-cols-1 gap-4">
        <Button
          onClick={speakStatus}
          className="h-24 text-xl rounded-2xl bg-bmon-rose text-white hover:bg-bmon-rose/90"
        >
          <Heart className="w-8 h-8 mr-3" />
          ¿Cómo estoy hoy?
        </Button>

        <Button
          onClick={speakProsthesisStatus}
          className="h-24 text-xl rounded-2xl bg-bmon-coral text-white hover:bg-bmon-coral/90"
        >
          <Hand className="w-8 h-8 mr-3" />
          Estado de prótesis
        </Button>

        <Button
          onClick={() => onSpeak('Estoy aquí contigo. Todo está bajo control. Vamos bien hoy.')}
          className="h-24 text-xl rounded-2xl bg-bmon-calm text-white hover:bg-bmon-calm/90"
        >
          <MessageCircle className="w-8 h-8 mr-3" />
          Escuchar a B-MON
        </Button>
      </div>

      {/* Large vital displays */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-6 rounded-2xl bg-card border-2 border-border text-center">
          <Heart className="w-10 h-10 mx-auto mb-2 text-bmon-rose" />
          <p className="text-4xl font-bold">{vitals.heartRate}</p>
          <p className="text-lg text-muted-foreground">latidos</p>
        </div>

        <div className="p-6 rounded-2xl bg-card border-2 border-border text-center">
          <Thermometer className="w-10 h-10 mx-auto mb-2 text-bmon-coral" />
          <p className="text-4xl font-bold">{vitals.temperature.toFixed(1)}°</p>
          <p className="text-lg text-muted-foreground">temperatura</p>
        </div>
      </div>

      {/* Accessibility note */}
      <div className="text-center p-4 bg-muted/50 rounded-2xl">
        <Eye className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Modo accesibilidad activo. Usa comandos de voz o toca los botones grandes.
        </p>
      </div>
    </div>
  );
};
