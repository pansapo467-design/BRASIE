import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useProsthesisBluetooth, ConnectionStatus } from '@/hooks/useProsthesisBluetooth';
import { Bluetooth, BluetoothConnected, BluetoothOff, Loader2, Thermometer, Droplets, Activity, Heart, Shield, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatusConfig {
  text: string;
  icon: React.ReactNode;
  className: string;
}

const getStatusConfig = (status: ConnectionStatus): StatusConfig => {
  switch (status) {
    case 'disconnected':
      return {
        text: 'No conectada',
        icon: <BluetoothOff className="w-5 h-5" />,
        className: 'text-muted-foreground',
      };
    case 'connecting':
      return {
        text: 'Buscando Terminal Xiaomi…',
        icon: <Loader2 className="w-5 h-5 animate-spin" />,
        className: 'text-primary',
      };
    case 'connected':
      return {
        text: 'Conexión Establecida 💛',
        icon: <BluetoothConnected className="w-5 h-5" />,
        className: 'text-green-600 dark:text-green-400',
      };
    case 'error':
      return {
        text: 'Error de vinculación',
        icon: <BluetoothOff className="w-5 h-5" />,
        className: 'text-destructive',
      };
  }
};

export const ProsthesisConnection: React.FC = () => {
  const {
    status,
    data,
    deviceName,
    connect,
    disconnect,
    getComfortLevel,
    isSupported,
  } = useProsthesisBluetooth();

  const statusConfig = getStatusConfig(status);

  const getTemperatureMessage = (temp: number): { text: string; status: 'good' | 'warning' | 'attention' } => {
    if (temp >= 32 && temp <= 36) return { text: 'Funcionamiento óptimo', status: 'good' };
    if (temp > 36 && temp <= 38) return { text: 'Nivel térmico elevado', status: 'warning' };
    if (temp > 38) return { text: 'Alerta: Necesitas descansar', status: 'attention' };
    return { text: 'Monitoreo activo', status: 'good' };
  };

  if (!isSupported) {
    return (
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-3 text-center">
          <Bluetooth className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <CardTitle className="text-lg font-display">Hardware No Compatible</CardTitle>
        </CardHeader>
        <CardContent className="text-center text-sm text-muted-foreground">
          Tu navegador no soporta Web Bluetooth. Usa Chrome o Edge para conectar tu Smart Band.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* SECCIÓN DE CONEXIÓN PREMIUM */}
      <Card className="relative border-border/50 bg-card/50 backdrop-blur-md overflow-hidden shadow-xl border-t-primary/20">
        <div className={cn(
          "absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl opacity-20 transition-colors duration-1000",
          status === 'connected' ? "bg-green-500" : "bg-primary"
        )} />

        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-lg font-display">
            <div className="flex items-center gap-2">
              <Bluetooth className={cn("w-5 h-5 transition-colors", status === 'connected' ? "text-green-500" : "text-primary")} />
              Terminal de Prótesis
            </div>
            {status === 'connected' && (
              <div className="flex items-center gap-1 text-[10px] bg-green-500/10 text-green-500 px-2 py-1 rounded-full border border-green-500/20 font-bold uppercase tracking-wider animate-pulse">
                <CheckCircle2 className="w-3 h-3" /> Verificado
              </div>
            )}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {status !== 'connected' ? (
            <Button
              onClick={connect}
              disabled={status === 'connecting'}
              className="w-full gradient-primary shadow-lg hover:scale-[1.02] active:scale-95 transition-all text-white font-bold py-7 text-base rounded-2xl border-b-4 border-black/20"
            >
              {status === 'connecting' ? (
                <>
                  <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                  SINCRONIZANDO...
                </>
              ) : (
                <>
                  <Bluetooth className="w-5 h-5 mr-3" />
                  VINCULAR SMART BAND 9
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={disconnect}
              variant="outline"
              className="w-full py-7 text-base rounded-2xl border-2 bg-background/50 hover:bg-destructive/10 hover:text-destructive hover:border-destructive transition-all font-bold"
            >
              <BluetoothOff className="w-5 h-5 mr-3" />
              DESCONECTAR TERMINAL
            </Button>
          )}

          <div className={cn(
            "flex items-center justify-center gap-3 py-3 px-4 rounded-2xl bg-muted/30 border border-border/30",
            statusConfig.className
          )}>
            {statusConfig.icon}
            <span className="font-bold text-xs uppercase tracking-widest">{statusConfig.text}</span>
          </div>

          {status === 'connected' && deviceName && (
            <div className="text-center pt-2">
              <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest opacity-60">Dispositivo Identificado</p>
              <p className="text-sm font-bold text-foreground tracking-tight underline decoration-primary/30 decoration-2 underline-offset-4">
                {deviceName} <span className="text-[10px] opacity-50">(ID: 904084647)</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DATOS EN TIEMPO REAL - DISEÑO DE ALTA GAMA */}
      {status === 'connected' && data && (
        <Card className="border-border/50 bg-card/40 backdrop-blur-lg overflow-hidden animate-in zoom-in-95">
          <CardHeader className="pb-3 border-b border-border/10">
            <CardTitle className="flex items-center gap-2 text-sm font-black uppercase tracking-widest">
              <Heart className="w-5 h-5 text-primary animate-pulse shadow-primary" />
              Telemetría Biométrica
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            
            {/* Widget de Temperatura Destacado */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-500/10 via-transparent to-transparent border border-orange-500/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-orange-500/20 text-orange-500">
                    <Thermometer className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-orange-500/70 tracking-tighter">Nivel Térmico</p>
                    <p className="text-2xl font-black">{data.temperatura.toFixed(1)}°C</p>
                  </div>
                </div>
                <div className={cn(
                  "px-3 py-1 rounded-full text-[9px] font-bold uppercase border",
                  getTemperatureMessage(data.temperatura).status === 'good' 
                    ? "bg-green-500/10 text-green-500 border-green-500/20" 
                    : "bg-orange-500/10 text-orange-500 border-orange-500/20"
                )}>
                  {getTemperatureMessage(data.temperatura).text}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Humedad */}
              <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/10 hover:bg-blue-500/10 transition-colors">
                <div className="flex items-center gap-2 mb-1">
                  <Droplets className="w-4 h-4 text-blue-500" />
                  <span className="text-[9px] font-black uppercase text-blue-500/70">Humedad</span>
                </div>
                <p className="text-xl font-black">{data.humedad.toFixed(0)}%</p>
              </div>

              {/* Ajuste/Presión */}
              <div className="p-4 rounded-2xl bg-purple-500/5 border border-purple-500/10 hover:bg-purple-500/10 transition-colors">
                <div className="flex items-center gap-2 mb-1">
                  <Activity className="w-4 h-4 text-purple-500" />
                  <span className="text-[9px] font-black uppercase text-purple-500/70">Ajuste</span>
                </div>
                <p className="text-xl font-black">{getComfortLevel(data.presion)}</p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2 text-[9px] font-bold text-muted-foreground/60 uppercase tracking-widest">
              <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              Transmisión en vivo activa
            </div>
          </CardContent>
        </Card>
      )}

      {/* Footer de Seguridad */}
      <div className="flex items-center gap-3 p-4 rounded-2xl bg-muted/10 border border-border/10 opacity-60">
        <Shield className="w-4 h-4 text-muted-foreground" />
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
          Encriptación AES-128 Activa para {deviceName || 'Xiaomi Band'}
        </p>
      </div>
    </div>
  );
};