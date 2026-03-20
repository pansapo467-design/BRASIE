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
  X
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
  
  // Track overheat duration
  const [overheatStart, setOverheatStart] = useState<Date | null>(null);
  const [overheatDuration, setOverheatDuration] = useState(0);

  // 🔥 SOBRECALENTAMIENTO - Track temp >= 38°C for 3 min
  useEffect(() => {
    const hasOverheat = prosthesisZones.some(z => z.temperature >= 38);
    
    if (hasOverheat) {
      if (!overheatStart) {
        setOverheatStart(new Date());
      }
    } else {
      setOverheatStart(null);
      setOverheatDuration(0);
    }
  }, [prosthesisZones]);

  // Update overheat duration
  useEffect(() => {
    if (overheatStart) {
      const interval = setInterval(() => {
        const duration = Math.floor((Date.now() - overheatStart.getTime()) / 1000);
        setOverheatDuration(duration);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [overheatStart]);

  // Generate alerts based on conditions
  const checkAlerts = useCallback(() => {
    const newAlerts: AlertEvent[] = [];
    
    // 🔥 SOBRECALENTAMIENTO (temp >= 38°C por 3 min = 180 segundos)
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
    
    // ⚠️ PRESIÓN ALTA / USO EXCESIVO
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
    
    // Uso prolongado (> 8 horas)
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
    
    // 🔧 MANTENIMIENTO (basado en uso acumulado)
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

  // Check and update alerts
  useEffect(() => {
    const newAlerts = checkAlerts();
    
    if (newAlerts.length > 0) {
      // Add to event history
      setEventHistory(prev => [...newAlerts, ...prev].slice(0, 50));
      setAlerts(newAlerts);
      
      // Track consecutive risks
      setConsecutiveRiskCount(prev => prev + 1);
      
      // 🚨 ALERTA AUTOMÁTICA - Show blocking alert for danger level
      const dangerAlert = newAlerts.find(a => a.severity === 'danger');
      if (dangerAlert && !showBlockingAlert) {
        setCurrentBlockingAlert(dangerAlert);
        setShowBlockingAlert(true);
        
        // Voice announcement
        onSpeak?.(`Alerta importante. ${dangerAlert.message}. ${dangerAlert.action}`);
      }
    } else {
      setAlerts([]);
    }
  }, [checkAlerts, onSpeak]);

  // 🩺 CONSULTAR MÉDICO - Check for repeated risks
  const shouldSuggestMedical = consecutiveRiskCount >= 3;

  // ⏸️ Timer for rest period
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
    <div className="space-y-4">
      {/* 🟢 Connection and Data Status */}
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
            Última actualización: {vitals.lastUpdated.toLocaleTimeString('es', { 
              hour: '2-digit', 
              minute: '2-digit', 
              second: '2-digit' 
            })}
          </span>
        </div>
      </div>

      {/* ⏸️ REST TIMER */}
      {restTimer !== null && restTimer > 0 && (
        <div className="glass-card rounded-xl p-4 bg-primary/10 border border-primary/30">
          <div className="flex items-center gap-3">
            <Timer className="w-6 h-6 text-primary animate-pulse" />
            <div className="flex-1">
              <p className="font-medium text-primary">Descanso recomendado</p>
              <p className="text-2xl font-bold">{formatTime(restTimer)}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRestTimer(null)}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Active Alerts List */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-display font-bold text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-warning" />
            Alertas Activas
          </h3>
          {alerts.map((alert) => (
            <div 
              key={alert.id}
              className={cn(
                "rounded-xl p-4 border",
                alert.severity === 'danger' 
                  ? "bg-destructive/10 border-destructive/30" 
                  : "bg-warning/10 border-warning/30"
              )}
            >
              <div className="flex items-start gap-3">
                {alert.type === 'overheat' && <Flame className="w-5 h-5 text-destructive mt-0.5" />}
                {alert.type === 'pressure' && <Hand className="w-5 h-5 text-warning mt-0.5" />}
                {alert.type === 'maintenance' && <Wrench className="w-5 h-5 text-muted-foreground mt-0.5" />}
                
                <div className="flex-1">
                  <p className="font-medium">{alert.message}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Acción: {alert.action}
                  </p>
                  <div className="flex gap-2 mt-3">
                    {alert.type === 'overheat' && (
                      <Button size="sm" variant="destructive" onClick={() => startRestTimer(15)}>
                        <Timer className="w-4 h-4 mr-1" />
                        Iniciar descanso 15 min
                      </Button>
                    )}
                    {alert.type === 'pressure' && (
                      <Button size="sm" variant="outline" onClick={() => startRestTimer(30)}>
                        <Timer className="w-4 h-4 mr-1" />
                        Descanso 30 min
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
        <div className="glass-card rounded-xl p-4 bg-bmon-rose/10 border border-bmon-rose/30">
          <div className="flex items-start gap-3">
            <Stethoscope className="w-6 h-6 text-bmon-rose mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-bmon-rose">🩺 Se recomienda revisión médica</p>
              <p className="text-sm text-muted-foreground mt-1">
                Se han detectado {consecutiveRiskCount} alertas recurrentes. 
                Es recomendable consultar con tu médico.
              </p>
              <Button 
                size="sm" 
                className="mt-3"
                variant="outline"
                onClick={onExportReport}
              >
                <FileText className="w-4 h-4 mr-1" />
                Exportar reporte para médico
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 🔧 MANTENIMIENTO */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center gap-3">
          <Wrench className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <p className="font-medium">Próximo mantenimiento</p>
            <p className={cn(
              "text-sm",
              maintenanceDays <= 7 ? "text-warning font-medium" : "text-muted-foreground"
            )}>
              En aproximadamente {maintenanceDays} días
            </p>
          </div>
          {maintenanceDays <= 7 && (
            <span className="px-2 py-1 text-xs font-medium bg-warning/20 text-warning rounded-full">
              Próximo
            </span>
          )}
        </div>
      </div>

      {/* Overheat tracking indicator */}
      {overheatStart && overheatDuration > 0 && overheatDuration < 180 && (
        <div className="glass-card rounded-xl p-4 bg-warning/10 border border-warning/30">
          <div className="flex items-center gap-3">
            <Flame className="w-5 h-5 text-warning animate-pulse" />
            <div className="flex-1">
              <p className="font-medium text-warning">Monitoreando temperatura elevada</p>
              <p className="text-sm text-muted-foreground">
                Tiempo: {formatTime(overheatDuration)} / 3:00 para alerta
              </p>
              <div className="h-2 bg-muted rounded-full mt-2 overflow-hidden">
                <div 
                  className="h-full bg-warning transition-all duration-1000"
                  style={{ width: `${(overheatDuration / 180) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🚨 BLOCKING ALERT MODAL */}
      {showBlockingAlert && currentBlockingAlert && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={cn(
            "w-full max-w-md rounded-3xl p-6 animate-scale-up",
            currentBlockingAlert.severity === 'danger' 
              ? "bg-destructive/20 border-2 border-destructive" 
              : "bg-warning/20 border-2 border-warning"
          )}>
            <div className="text-center">
              {currentBlockingAlert.type === 'overheat' ? (
                <Flame className="w-16 h-16 mx-auto text-destructive animate-pulse" />
              ) : (
                <AlertTriangle className="w-16 h-16 mx-auto text-warning animate-pulse" />
              )}
              
              <h2 className="font-display font-bold text-2xl mt-4">
                {currentBlockingAlert.severity === 'danger' ? '🔴 RIESGO' : '🟡 ATENCIÓN'}
              </h2>
              
              <p className="text-lg font-medium mt-3">
                {currentBlockingAlert.message}
              </p>
              
              <div className="bg-background/50 rounded-xl p-4 mt-4">
                <p className="text-sm font-medium">Acción inmediata:</p>
                <p className="text-lg font-bold text-primary mt-1">
                  {currentBlockingAlert.action}
                </p>
              </div>
              
              <div className="flex flex-col gap-3 mt-6">
                {currentBlockingAlert.type === 'overheat' && (
                  <Button 
                    size="lg" 
                    className="w-full gradient-primary"
                    onClick={() => startRestTimer(15)}
                  >
                    <Timer className="w-5 h-5 mr-2" />
                    Iniciar descanso de 15 minutos
                  </Button>
                )}
                {currentBlockingAlert.type === 'pressure' && (
                  <Button 
                    size="lg" 
                    className="w-full gradient-primary"
                    onClick={() => startRestTimer(30)}
                  >
                    <Timer className="w-5 h-5 mr-2" />
                    Iniciar descanso de 30 minutos
                  </Button>
                )}
                <Button 
                  size="lg" 
                  variant="outline"
                  className="w-full"
                  onClick={confirmAlert}
                >
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Confirmar y cerrar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};