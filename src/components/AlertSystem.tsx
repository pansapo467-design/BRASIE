import React, { useState, useEffect, useCallback } from 'react';
import { VitalSigns, ProsthesisStatus } from '@/types/bmon';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { 
  AlertTriangle, 
  Flame, 
  Hand, 
  Stethoscope, 
  Wrench, 
  Timer, 
  CheckCircle2,
  Wifi,
  WifiOff,
  FileText,
  X,
  History,
  Activity
} from 'lucide-react';

interface AlertEvent {
  id: string;
  type: 'overheat' | 'pressure' | 'medical' | 'maintenance';
  severity: 'warning' | 'danger';
  message: string;
  action: string;
  timestamp: Date;
  zone?: string;
}

interface AlertSystemProps {
  vitals: VitalSigns;
  prosthesisTemp: number;
  prosthesisZones: { name: string; temperature: number; pressure: 'low' | 'normal' | 'high' }[];
  usageToday: number;
  onSpeak?: (message: string) => void;
  onExportReport?: () => void;
  isConnected?: boolean;
  isSimulated?: boolean;
}

export const AlertSystem: React.FC<AlertSystemProps> = ({
  vitals,
  prosthesisTemp,
  prosthesisZones,
  usageToday,
  onSpeak,
  onExportReport,
  isConnected = true,
  isSimulated = true,
}) => {
  const [alerts, setAlerts] = useState<AlertEvent[]>([]);
  const [eventHistory, setEventHistory] = useState<AlertEvent[]>([]);
  const [showBlockingAlert, setShowBlockingAlert] = useState(false);
  const [currentBlockingAlert, setCurrentBlockingAlert] = useState<AlertEvent | null>(null);
  const [restTimer, setRestTimer] = useState<number | null>(null);
  const [consecutiveRiskCount, setConsecutiveRiskCount] = useState(0);
  const [maintenanceDays, setMaintenanceDays] = useState(45);
  
  const [overheatStart, setOverheatStart] = useState<Date | null>(null);
  const [overheatDuration, setOverheatDuration] = useState(0);

  useEffect(() => {
    const hasOverheat = prosthesisZones.some(z => z.temperature >= 38);
    if (hasOverheat) {
      if (!overheatStart) setOverheatStart(new Date());
    } else {
      setOverheatStart(null);
      setOverheatDuration(0);
    }
  }, [prosthesisZones]);

  useEffect(() => {
    if (overheatStart) {
      const interval = setInterval(() => {
        const duration = Math.floor((Date.now() - overheatStart.getTime()) / 1000);
        setOverheatDuration(duration);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [overheatStart]);

  const checkAlerts = useCallback(() => {
    const newAlerts: AlertEvent[] = [];
    const overheatZones = prosthesisZones.filter(z => z.temperature >= 38);
    if (overheatZones.length > 0 && overheatDuration >= 180) {
      overheatZones.forEach(zone => {
        newAlerts.push({
          id: `overheat-${zone.name}-${Date.now()}`,
          type: 'overheat',
          severity: 'danger',
          message: `🔥 Sobrecalentamiento detectado en zona ${zone.name}`,
          action: 'Retirar prótesis por 15 minutos',
          timestamp: new Date(),
          zone: zone.name,
        });
      });
    }
    
    const highPressureZones = prosthesisZones.filter(z => z.pressure === 'high');
    highPressureZones.forEach(zone => {
      newAlerts.push({
        id: `pressure-${zone.name}-${Date.now()}`,
        type: 'pressure',
        severity: 'warning',
        message: `⚠️ Presión excesiva en zona ${zone.name}`,
        action: 'Reducir uso por 30 minutos',
        timestamp: new Date(),
        zone: zone.name,
      });
    });
    
    if (usageToday > 8) {
      newAlerts.push({
        id: `usage-${Date.now()}`,
        type: 'pressure',
        severity: 'warning',
        message: '⚠️ Uso prolongado detectado',
        action: 'Considerar descanso de 30 minutos',
        timestamp: new Date(),
      });
    }
    
    if (maintenanceDays <= 7) {
      newAlerts.push({
        id: `maintenance-${Date.now()}`,
        type: 'maintenance',
        severity: maintenanceDays <= 3 ? 'danger' : 'warning',
        message: `🔧 Mantenimiento recomendado en ${maintenanceDays} días`,
        action: 'Agendar revisión técnica',
        timestamp: new Date(),
      });
    }
    return newAlerts;
  }, [prosthesisZones, overheatDuration, usageToday, maintenanceDays]);

  useEffect(() => {
    const newAlerts = checkAlerts();
    if (newAlerts.length > 0) {
      setEventHistory(prev => [...newAlerts, ...prev].slice(0, 5)); // Solo guardamos los últimos 5 para el mini-feed
      setAlerts(newAlerts);
      setConsecutiveRiskCount(prev => prev + 1);
      const dangerAlert = newAlerts.find(a => a.severity === 'danger');
      if (dangerAlert && !showBlockingAlert) {
        setCurrentBlockingAlert(dangerAlert);
        setShowBlockingAlert(true);
        onSpeak?.(`Alerta importante. ${dangerAlert.message}. ${dangerAlert.action}`);
      }
    } else {
      setAlerts([]);
    }
  }, [checkAlerts, onSpeak]);

  const shouldSuggestMedical = consecutiveRiskCount >= 3;

  useEffect(() => {
    if (restTimer !== null && restTimer > 0) {
      const interval = setInterval(() => {
        setRestTimer(prev => prev !== null ? prev - 1 : null);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [restTimer]);

  const startRestTimer = (minutes: number) => {
    setRestTimer(minutes * 60);
    setShowBlockingAlert(false);
    onSpeak?.(`Iniciando descanso recomendado de ${minutes} minutos`);
  };

  const confirmAlert = () => {
    setShowBlockingAlert(false);
    setCurrentBlockingAlert(null);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      {/* 🟢 Connection Status */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isConnected ? (
              <div className="flex items-center gap-2 text-success">
                <Wifi className="w-4 h-4" />
                <span className="text-sm font-medium">Conectado</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-destructive">
                <WifiOff className="w-4 h-4" />
                <span className="text-sm font-medium">Desconectado</span>
              </div>
            )}
            <div className="w-px h-4 bg-border" />
            <span className={cn(
              "text-xs px-2 py-1 rounded-full",
              isSimulated ? "bg-warning/20 text-warning" : "bg-success/20 text-success"
            )}>
              {isSimulated ? 'Datos simulados' : 'Datos reales'}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            {vitals.lastUpdated.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
      </div>

      {/* 🗺️ NUEVO: MAPA DE CALOR VISUAL (B-mon Exclusive) */}
      <div className="glass-card rounded-xl p-4 border border-border/50">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Estado Térmico y Presión</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {prosthesisZones.map((zone) => (
            <div 
              key={zone.name} 
              className={cn(
                "relative overflow-hidden rounded-lg p-3 border transition-all duration-500",
                zone.temperature >= 38 ? "bg-destructive/10 border-destructive/40 shadow-[0_0_10px_rgba(239,68,68,0.2)]" : 
                zone.pressure === 'high' ? "bg-warning/10 border-warning/40" : "bg-background/40 border-border"
              )}
            >
              <div className="relative z-10">
                <p className="text-[10px] uppercase font-bold text-muted-foreground">{zone.name}</p>
                <div className="flex items-end justify-between mt-1">
                  <p className={cn("text-lg font-display font-bold", zone.temperature >= 38 ? "text-destructive" : "text-foreground")}>
                    {zone.temperature}°C
                  </p>
                  <div className={cn(
                    "w-2 h-2 rounded-full animate-pulse",
                    zone.pressure === 'high' ? "bg-warning" : "bg-success"
                  )} />
                </div>
              </div>
              {/* Indicador visual de fondo para temperatura */}
              <div 
                className="absolute bottom-0 left-0 h-1 bg-current opacity-40 transition-all duration-1000"
                style={{ 
                  width: `${Math.min((zone.temperature / 45) * 100, 100)}%`,
                  color: zone.temperature >= 38 ? '#ef4444' : '#3b82f6'
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* ⏸️ REST TIMER */}
      {restTimer !== null && restTimer > 0 && (
        <div className="glass-card rounded-xl p-4 bg-primary/10 border border-primary/30 animate-pulse">
          <div className="flex items-center gap-3">
            <Timer className="w-6 h-6 text-primary" />
            <div className="flex-1">
              <p className="font-medium text-primary">Descanso recomendado</p>
              <p className="text-2xl font-bold font-display">{formatTime(restTimer)}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setRestTimer(null)}>Cancelar</Button>
          </div>
        </div>
      )}

      {/* Active Alerts List */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-display font-bold text-lg flex items-center gap-2 px-1">
            <AlertTriangle className="w-5 h-5 text-warning" />
            Alertas Activas
          </h3>
          {alerts.map((alert) => (
            <div 
              key={alert.id}
              className={cn(
                "rounded-xl p-4 border shadow-sm animate-in slide-in-from-right-4 duration-300",
                alert.severity === 'danger' ? "bg-destructive/10 border-destructive/30" : "bg-warning/10 border-warning/30"
              )}
            >
              <div className="flex items-start gap-3">
                {alert.type === 'overheat' && <Flame className="w-5 h-5 text-destructive mt-0.5" />}
                {alert.type === 'pressure' && <Hand className="w-5 h-5 text-warning mt-0.5" />}
                {alert.type === 'maintenance' && <Wrench className="w-5 h-5 text-muted-foreground mt-0.5" />}
                
                <div className="flex-1">
                  <p className="font-bold">{alert.message}</p>
                  <p className="text-sm text-muted-foreground mt-1">Acción: {alert.action}</p>
                  <div className="flex gap-2 mt-3">
                    {alert.type === 'overheat' && (
                      <Button size="sm" variant="destructive" onClick={() => startRestTimer(15)}>
                        <Timer className="w-4 h-4 mr-1" /> Iniciar 15 min
                      </Button>
                    )}
                    {alert.type === 'pressure' && (
                      <Button size="sm" variant="outline" className="border-warning/50 text-warning-foreground" onClick={() => startRestTimer(30)}>
                        <Timer className="w-4 h-4 mr-1" /> 30 min
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 🩺 CONSULTAR MÉDICO */}
      {shouldSuggestMedical && (
        <div className="glass-card rounded-xl p-4 bg-bmon-rose/10 border border-bmon-rose/30 border-dashed">
          <div className="flex items-start gap-3">
            <Stethoscope className="w-6 h-6 text-bmon-rose mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-bmon-rose">🩺 Se recomienda revisión médica</p>
              <p className="text-sm text-muted-foreground mt-1">
                Detectadas {consecutiveRiskCount} alertas recurrentes. Genera un reporte para tu especialista.
              </p>
              <Button size="sm" className="mt-3 bg-bmon-rose hover:bg-bmon-rose/90 text-white" onClick={onExportReport}>
                <FileText className="w-4 h-4 mr-1" /> Exportar reporte médico
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 🔧 MANTENIMIENTO */}
      <div className="glass-card rounded-xl p-4 bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-background rounded-lg border border-border">
            <Wrench className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-sm">Próximo mantenimiento</p>
            <p className={cn("text-xs", maintenanceDays <= 7 ? "text-warning font-bold" : "text-muted-foreground")}>
              En {maintenanceDays} días aprox.
            </p>
          </div>
          <div className="h-1.5 w-24 bg-background rounded-full overflow-hidden border border-border">
            <div className="h-full bg-primary" style={{ width: `${(maintenanceDays / 60) * 100}%` }} />
          </div>
        </div>
      </div>

      {/* 🕒 NUEVO: MINI HISTORIAL DE EVENTOS */}
      {eventHistory.length > 0 && (
        <div className="pt-2">
          <div className="flex items-center gap-2 px-1 mb-2">
            <History className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Actividad Reciente</span>
          </div>
          <div className="space-y-2 opacity-70">
            {eventHistory.map((event, idx) => (
              <div key={idx} className="flex items-center justify-between text-[11px] border-b border-border/50 pb-2">
                <span className="flex items-center gap-2">
                  <span className={cn("w-1.5 h-1.5 rounded-full", event.severity === 'danger' ? 'bg-destructive' : 'bg-warning')} />
                  {event.message}
                </span>
                <span className="text-muted-foreground font-mono">
                  {event.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overheat tracking indicator */}
      {overheatStart && overheatDuration > 0 && overheatDuration < 180 && (
        <div className="glass-card rounded-xl p-4 bg-warning/5 border border-warning/20">
          <div className="flex items-center gap-3">
            <Flame className="w-5 h-5 text-warning animate-pulse" />
            <div className="flex-1">
              <p className="text-xs font-bold text-warning uppercase">Analizando riesgo térmico</p>
              <div className="h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
                <div 
                  className="h-full bg-warning transition-all duration-1000"
                  style={{ width: `${(overheatDuration / 180) * 100}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 font-mono">
                {formatTime(overheatDuration)} / 3:00 para activación de protocolo
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 🚨 BLOCKING ALERT MODAL */}
      {showBlockingAlert && currentBlockingAlert && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-center justify-center p-4">
          <div className={cn(
            "w-full max-w-md rounded-[2.5rem] p-8 animate-scale-up shadow-2xl",
            currentBlockingAlert.severity === 'danger' ? "bg-destructive/10 border-2 border-destructive" : "bg-warning/10 border-2 border-warning"
          )}>
            <div className="text-center">
              <div className="relative inline-block">
                {currentBlockingAlert.type === 'overheat' ? (
                  <Flame className="w-20 h-20 mx-auto text-destructive animate-bounce" />
                ) : (
                  <AlertTriangle className="w-20 h-20 mx-auto text-warning animate-bounce" />
                )}
                <div className="absolute inset-0 bg-current opacity-20 blur-2xl rounded-full" />
              </div>
              
              <h2 className="font-display font-black text-3xl mt-6 tracking-tight">
                {currentBlockingAlert.severity === 'danger' ? 'ALERTA CRÍTICA' : 'AVISO DE SALUD'}
              </h2>
              
              <p className="text-xl font-medium mt-4 text-foreground/90 leading-tight">
                {currentBlockingAlert.message}
              </p>
              
              <div className="bg-background/80 backdrop-blur-md rounded-2xl p-5 mt-6 border border-border shadow-inner">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Protocolo sugerido:</p>
                <p className="text-xl font-bold text-primary mt-2">
                  {currentBlockingAlert.action}
                </p>
              </div>
              
              <div className="flex flex-col gap-3 mt-8">
                {currentBlockingAlert.type === 'overheat' && (
                  <Button size="lg" className="w-full h-14 rounded-xl text-lg font-bold gradient-primary shadow-lg" onClick={() => startRestTimer(15)}>
                    <Timer className="w-6 h-6 mr-2" /> Iniciar descanso (15m)
                  </Button>
                )}
                {currentBlockingAlert.type === 'pressure' && (
                  <Button size="lg" className="w-full h-14 rounded-xl text-lg font-bold gradient-primary shadow-lg" onClick={() => startRestTimer(30)}>
                    <Timer className="w-6 h-6 mr-2" /> Iniciar descanso (30m)
                  </Button>
                )}
                <Button size="lg" variant="ghost" className="w-full h-12 text-muted-foreground hover:text-foreground" onClick={confirmAlert}>
                  <CheckCircle2 className="w-5 h-5 mr-2" /> Entendido
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};