import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useProsthesisBluetooth, ConnectionStatus } from '@/hooks/useProsthesisBluetooth';
import { Bluetooth, BluetoothConnected, BluetoothOff, Loader2, Thermometer, Droplets, Activity, Heart, Shield } from 'lucide-react';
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
        text: 'Buscando tu prótesis…',
        icon: <Loader2 className="w-5 h-5 animate-spin" />,
        className: 'text-primary',
      };
    case 'connected':
      return {
        text: 'Prótesis conectada correctamente 💛',
        icon: <BluetoothConnected className="w-5 h-5" />,
        className: 'text-green-600 dark:text-green-400',
      };
    case 'error':
      return {
        text: 'No se pudo conectar. Inténtalo de nuevo.',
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

  // Get temperature status message
  const getTemperatureMessage = (temp: number): { text: string; status: 'good' | 'warning' | 'attention' } => {
    if (temp >= 32 && temp <= 36) {
      return { text: 'Tu prótesis está funcionando correctamente', status: 'good' };
    } else if (temp > 36 && temp <= 38) {
      return { text: 'Tu cuerpo puede necesitar un pequeño descanso', status: 'warning' };
    } else if (temp > 38) {
      return { text: 'Te recomendamos descansar un momento', status: 'attention' };
    }
    return { text: 'Todo se ve bien por ahora', status: 'good' };
  };

  // Get humidity message
  const getHumidityMessage = (humidity: number): string => {
    if (humidity < 40) return 'Ambiente seco - mantente hidratada';
    if (humidity <= 70) return 'Nivel de humedad ideal';
    return 'Humedad alta - considera ventilar';
  };

  if (!isSupported) {
    return (
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-display">
            <Bluetooth className="w-5 h-5 text-primary" />
            Conectar mi prótesis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Tu navegador no soporta la conexión con tu prótesis. 
            Te recomendamos usar Chrome o Edge para esta función.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Connection Section */}
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-display">
            <Bluetooth className="w-5 h-5 text-primary" />
            Conectar mi prótesis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Connection Button */}
          {status !== 'connected' ? (
            <Button
              onClick={connect}
              disabled={status === 'connecting'}
              className="w-full gradient-primary shadow-button text-white font-medium py-6 text-base rounded-xl"
            >
              {status === 'connecting' ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Buscando…
                </>
              ) : (
                <>
                  <Bluetooth className="w-5 h-5 mr-2" />
                  Conectar mi prótesis
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={disconnect}
              variant="outline"
              className="w-full py-6 text-base rounded-xl border-2"
            >
              <BluetoothOff className="w-5 h-5 mr-2" />
              Desconectar prótesis
            </Button>
          )}

          {/* Status Text */}
          <div className={cn(
            "flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-muted/50",
            statusConfig.className
          )}>
            {statusConfig.icon}
            <span className="font-medium">Estado: {statusConfig.text}</span>
          </div>

          {/* Device Name */}
          {status === 'connected' && deviceName && (
            <p className="text-center text-sm text-muted-foreground">
              Conectada a: <span className="font-medium text-foreground">{deviceName}</span>
            </p>
          )}
        </CardContent>
      </Card>

      {/* Real-time Data Section - Only show when connected */}
      {status === 'connected' && data && (
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg font-display">
              <Heart className="w-5 h-5 text-primary animate-pulse" />
              Estado de mi prótesis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Temperature */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30 border border-orange-200/50 dark:border-orange-800/30">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-full bg-orange-100 dark:bg-orange-900/50">
                  <Thermometer className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Temperatura actual</p>
                  <p className="text-2xl font-bold text-foreground">
                    {data.temperatura.toFixed(1)} °C
                  </p>
                </div>
              </div>
              <p className={cn(
                "text-sm font-medium",
                getTemperatureMessage(data.temperatura).status === 'good' && "text-green-600 dark:text-green-400",
                getTemperatureMessage(data.temperatura).status === 'warning' && "text-amber-600 dark:text-amber-400",
                getTemperatureMessage(data.temperatura).status === 'attention' && "text-orange-600 dark:text-orange-400",
              )}>
                {getTemperatureMessage(data.temperatura).text}
              </p>
            </div>

            {/* Humidity */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 border border-blue-200/50 dark:border-blue-800/30">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-full bg-blue-100 dark:bg-blue-900/50">
                  <Droplets className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Humedad</p>
                  <p className="text-2xl font-bold text-foreground">
                    {data.humedad.toFixed(0)} %
                  </p>
                </div>
              </div>
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                {getHumidityMessage(data.humedad)}
              </p>
            </div>

            {/* Comfort Level (Pressure) */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border border-purple-200/50 dark:border-purple-800/30">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-full bg-purple-100 dark:bg-purple-900/50">
                  <Activity className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Ajuste de la prótesis</p>
                  <p className="text-2xl font-bold text-foreground">
                    {getComfortLevel(data.presion)}
                  </p>
                </div>
              </div>
              {getComfortLevel(data.presion) === 'Cómodo' && (
                <p className="text-sm font-medium text-green-600 dark:text-green-400">
                  Todo se ve bien por ahora ✨
                </p>
              )}
              {getComfortLevel(data.presion) === 'Un poco ajustado' && (
                <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                  Considera hacer un pequeño ajuste
                </p>
              )}
              {getComfortLevel(data.presion) === 'Necesita ajuste' && (
                <p className="text-sm font-medium text-orange-600 dark:text-orange-400">
                  Te recomendamos revisar el ajuste de tu prótesis
                </p>
              )}
            </div>

            {/* Last Update */}
            <p className="text-center text-xs text-muted-foreground">
              Última actualización: {new Date(data.timestamp).toLocaleTimeString('es', { 
                hour: '2-digit', 
                minute: '2-digit', 
                second: '2-digit' 
              })}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Privacy Notice */}
      <div className="flex items-start gap-2 p-4 rounded-xl bg-muted/30 border border-border/30">
        <Shield className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Tus datos son privados y solo se usan para mejorar tu comodidad. 
          Puedes desconectarte cuando quieras.
        </p>
      </div>
    </div>
  );
};
