import React from 'react';
import { cn } from '@/lib/utils';
import { ProsthesisStatus } from '@/types/bmon';

interface ProsthesisVisualProps {
  status: ProsthesisStatus;
  usageToday?: number; // hours
  usageYesterday?: number; // hours
}

interface Zone {
  id: string;
  name: string;
  temperature: number;
  pressure: 'low' | 'normal' | 'high';
}

export const ProsthesisVisual: React.FC<ProsthesisVisualProps> = ({ 
  status, 
  usageToday = 6.5, 
  usageYesterday = 5.2 
}) => {
  // Simulated zones data
  const zones: Zone[] = [
    { id: 'top', name: 'Superior', temperature: status.temperature - 0.5, pressure: 'normal' },
    { id: 'middle', name: 'Central', temperature: status.temperature, pressure: 'normal' },
    { id: 'bottom', name: 'Inferior', temperature: status.temperature + 0.3, pressure: 'low' },
    { id: 'left', name: 'Lateral Izq.', temperature: status.temperature - 0.2, pressure: 'normal' },
    { id: 'right', name: 'Lateral Der.', temperature: status.temperature + 0.1, pressure: 'high' },
  ];

  const getZoneColor = (temp: number, pressure: string) => {
    // Temperature-based color
    if (temp >= 38.5) return 'from-destructive/80 to-destructive/60';
    if (temp >= 37.5) return 'from-warning/80 to-warning/60';
    if (temp >= 36.5) return 'from-success/60 to-success/40';
    return 'from-bmon-calm/60 to-bmon-calm/40';
  };

  const getPressureIcon = (pressure: string) => {
    switch (pressure) {
      case 'high': return '⚠️';
      case 'low': return '↓';
      default: return '✓';
    }
  };

  const usageDiff = usageToday - usageYesterday;
  const usageTrend = usageDiff > 0 ? 'más' : usageDiff < 0 ? 'menos' : 'igual';

  return (
    <div className="glass-card rounded-2xl p-5">
      <h3 className="font-display font-bold text-lg mb-4">Gemelo Digital - Prótesis</h3>
      
      {/* Visual representation */}
      <div className="relative w-full max-w-[200px] mx-auto mb-6">
        {/* Main prosthesis shape */}
        <div className="relative">
          {/* Top zone */}
          <div 
            className={cn(
              "w-24 h-16 mx-auto rounded-t-full bg-gradient-to-b transition-all duration-500",
              getZoneColor(zones[0].temperature, zones[0].pressure)
            )}
            title={`${zones[0].name}: ${zones[0].temperature.toFixed(1)}°C`}
          />
          
          {/* Middle section with left and right */}
          <div className="flex justify-center -mt-1">
            {/* Left zone */}
            <div 
              className={cn(
                "w-8 h-20 rounded-l-2xl bg-gradient-to-r transition-all duration-500",
                getZoneColor(zones[3].temperature, zones[3].pressure)
              )}
              title={`${zones[3].name}: ${zones[3].temperature.toFixed(1)}°C`}
            />
            
            {/* Center zone */}
            <div 
              className={cn(
                "w-16 h-20 bg-gradient-to-b transition-all duration-500",
                getZoneColor(zones[1].temperature, zones[1].pressure)
              )}
              title={`${zones[1].name}: ${zones[1].temperature.toFixed(1)}°C`}
            />
            
            {/* Right zone */}
            <div 
              className={cn(
                "w-8 h-20 rounded-r-2xl bg-gradient-to-l transition-all duration-500",
                getZoneColor(zones[4].temperature, zones[4].pressure),
                zones[4].pressure === 'high' && "animate-pulse"
              )}
              title={`${zones[4].name}: ${zones[4].temperature.toFixed(1)}°C`}
            />
          </div>
          
          {/* Bottom zone */}
          <div 
            className={cn(
              "w-24 h-12 mx-auto rounded-b-2xl bg-gradient-to-b -mt-1 transition-all duration-500",
              getZoneColor(zones[2].temperature, zones[2].pressure)
            )}
            title={`${zones[2].name}: ${zones[2].temperature.toFixed(1)}°C`}
          />
          
          {/* Temperature overlay icon */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <span className="text-3xl opacity-30">🦾</span>
          </div>
        </div>
      </div>

      {/* Zone details */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {zones.map((zone) => (
          <div 
            key={zone.id}
            className={cn(
              "p-2 rounded-lg text-xs flex items-center justify-between",
              zone.temperature >= 38 ? "bg-destructive/10" :
              zone.temperature >= 37.5 ? "bg-warning/10" : "bg-muted/50"
            )}
          >
            <span className="font-medium">{zone.name}</span>
            <div className="flex items-center gap-1">
              <span>{zone.temperature.toFixed(1)}°</span>
              <span>{getPressureIcon(zone.pressure)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Usage stats */}
      <div className="bg-muted/50 rounded-xl p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Uso hoy</span>
          <span className="font-bold text-lg">{usageToday.toFixed(1)}h</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-bmon-rose to-bmon-coral transition-all duration-500"
            style={{ width: `${Math.min(100, (usageToday / 12) * 100)}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          {usageDiff > 0 
            ? `${Math.abs(usageDiff).toFixed(1)}h más que ayer` 
            : usageDiff < 0 
              ? `${Math.abs(usageDiff).toFixed(1)}h menos que ayer`
              : 'Igual que ayer'
          }
        </p>
      </div>

      {/* Alerts */}
      {zones.some(z => z.temperature >= 38 || z.pressure === 'high') && (
        <div className="mt-3 p-3 rounded-xl bg-warning/10 border border-warning/30">
          <p className="text-sm font-medium text-warning">⚠️ Alertas activas:</p>
          <ul className="text-xs text-muted-foreground mt-1 space-y-1">
            {zones.filter(z => z.temperature >= 38).map(z => (
              <li key={z.id}>• Sobrecalentamiento en zona {z.name}</li>
            ))}
            {zones.filter(z => z.pressure === 'high').map(z => (
              <li key={z.id}>• Presión excesiva en zona {z.name}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
