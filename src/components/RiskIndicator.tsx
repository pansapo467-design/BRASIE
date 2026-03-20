import React from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';
import { RiskLevel, Prediction } from '@/hooks/usePrediction';

interface RiskIndicatorProps {
  overallRisk: RiskLevel;
  predictions: Prediction[];
}

const riskConfig = {
  low: {
    icon: CheckCircle,
    label: 'Normal',
    color: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/30',
    emoji: '🟢',
  },
  medium: {
    icon: AlertCircle,
    label: 'Atención',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30',
    emoji: '🟡',
  },
  high: {
    icon: AlertTriangle,
    label: 'Riesgo',
    color: 'text-destructive',
    bg: 'bg-destructive/10',
    border: 'border-destructive/30',
    emoji: '🔴',
  },
};

export const RiskIndicator: React.FC<RiskIndicatorProps> = ({ overallRisk, predictions }) => {
  const config = riskConfig[overallRisk];
  const Icon = config.icon;

  return (
    <div className={cn(
      "glass-card rounded-2xl p-5 transition-all duration-300",
      config.bg,
      "border",
      config.border
    )}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-lg">Estado de Riesgo</h3>
        <div className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-full",
          config.bg
        )}>
          <span className="text-xl">{config.emoji}</span>
          <Icon className={cn("w-5 h-5", config.color)} />
          <span className={cn("font-bold", config.color)}>{config.label}</span>
        </div>
      </div>

      {predictions.length > 0 ? (
        <div className="space-y-3">
          {predictions.slice(0, 3).map((prediction) => (
            <div
              key={prediction.id}
              className={cn(
                "p-3 rounded-xl flex items-start gap-3",
                riskConfig[prediction.riskLevel].bg
              )}
            >
              <span className="text-lg mt-0.5">
                {riskConfig[prediction.riskLevel].emoji}
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium">{prediction.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {prediction.timestamp.toLocaleTimeString('es', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-success font-medium">✨ Todo está en orden</p>
          <p className="text-sm text-muted-foreground mt-1">
            Tus signos vitales están dentro de los rangos normales
          </p>
        </div>
      )}
    </div>
  );
};
