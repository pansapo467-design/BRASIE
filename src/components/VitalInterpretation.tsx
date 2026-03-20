import React from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, Wifi, WifiOff } from 'lucide-react';
import { VitalComparison } from '@/hooks/usePrediction';

interface VitalInterpretationProps {
  comparison: VitalComparison | null;
  isConnected?: boolean;
  lastUpdate: Date;
  isSimulated?: boolean;
}

const trendIcons = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
};

const interpretations = {
  heartRate: {
    normal: 'Tu corazón late con ritmo saludable',
    high: 'Ritmo cardíaco elevado. Descansa un momento',
    low: 'Ritmo cardíaco bajo. ¿Te sientes cansada?',
  },
  temperature: {
    normal: 'Temperatura corporal óptima',
    high: 'Temperatura ligeramente elevada',
    low: 'Temperatura por debajo de lo normal',
  },
  bloodPressure: {
    normal: 'Presión arterial en rango ideal',
    high: 'Presión elevada. Evita el estrés',
    low: 'Presión baja. Hidrátate bien',
  },
  oxygenSaturation: {
    normal: 'Tu oxigenación es excelente',
    high: 'Oxigenación perfecta',
    low: 'Oxigenación baja. Respira profundo',
  },
};

export const VitalInterpretation: React.FC<VitalInterpretationProps> = ({
  comparison,
  isConnected = true,
  lastUpdate,
  isSimulated = true,
}) => {
  const getInterpretation = (
    metric: keyof typeof interpretations,
    value: number
  ): string => {
    const thresholds: Record<string, { low: number; high: number }> = {
      heartRate: { low: 60, high: 100 },
      temperature: { low: 36, high: 37.5 },
      bloodPressure: { low: 90, high: 140 },
      oxygenSaturation: { low: 95, high: 101 },
    };

    const t = thresholds[metric];
    if (value < t.low) return interpretations[metric].low;
    if (value > t.high) return interpretations[metric].high;
    return interpretations[metric].normal;
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('es', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="glass-card rounded-2xl p-5">
      {/* Connection status */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-lg">Interpretación</h3>
        <div className="flex items-center gap-2">
          {isSimulated && (
            <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
              Simulado
            </span>
          )}
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-xs",
            isConnected ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}>
            {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {isConnected ? "Conectado" : "Sin conexión"}
          </div>
        </div>
      </div>

      {/* Last update */}
      <p className="text-xs text-muted-foreground mb-4">
        Última actualización: {formatTime(lastUpdate)}
      </p>

      {comparison ? (
        <div className="space-y-3">
          {/* Heart Rate */}
          <div className="p-3 rounded-xl bg-bmon-soft-pink/50">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">❤️ Corazón</span>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                {React.createElement(trendIcons[comparison.heartRate.trend], { className: "w-3 h-3" })}
                <span>vs ayer: {comparison.heartRate.yesterday}bpm</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {getInterpretation('heartRate', comparison.heartRate.today)}
            </p>
          </div>

          {/* Temperature */}
          <div className="p-3 rounded-xl bg-bmon-peach/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">🌡️ Temperatura</span>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                {React.createElement(trendIcons[comparison.temperature.trend], { className: "w-3 h-3" })}
                <span>vs ayer: {comparison.temperature.yesterday.toFixed(1)}°C</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {getInterpretation('temperature', comparison.temperature.today)}
            </p>
          </div>

          {/* Blood Pressure */}
          <div className="p-3 rounded-xl bg-bmon-lavender/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">💉 Presión</span>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                {React.createElement(trendIcons[comparison.bloodPressure.trend], { className: "w-3 h-3" })}
                <span>vs ayer: {comparison.bloodPressure.yesterday}mmHg</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {getInterpretation('bloodPressure', comparison.bloodPressure.today)}
            </p>
          </div>

          {/* Oxygen */}
          <div className="p-3 rounded-xl bg-bmon-mint/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">💨 Oxígeno</span>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                {React.createElement(trendIcons[comparison.oxygenSaturation.trend], { className: "w-3 h-3" })}
                <span>vs ayer: {comparison.oxygenSaturation.yesterday}%</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {getInterpretation('oxygenSaturation', comparison.oxygenSaturation.today)}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-center text-muted-foreground py-4">
          Recopilando datos para comparación...
        </p>
      )}
    </div>
  );
};
