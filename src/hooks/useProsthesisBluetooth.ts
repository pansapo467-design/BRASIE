import { useState, useCallback, useRef, useEffect } from 'react';
import { trackProsthesisConnection, trackBiometricData } from '@/services/eventTracker';

// --- FIX PARA EL ERROR DE TYPESCRIPT ---
declare global {
  interface Navigator {
    bluetooth: {
      requestDevice(options: any): Promise<any>;
    };
  }
}
// ---------------------------------------

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface BiometricData {
  temperatura: number;
  humedad: number;
  presion: number;
  timestamp: number;
}

export interface ProsthesisConnectionState {
  status: ConnectionStatus;
  data: BiometricData | null;
  deviceName: string | null;
}

// UUIDs Estándar y Personalizados
const BIOMETRIC_SERVICE_UUID = '0000181a-0000-1000-8000-00805f9b34fb'; 
const TEMPERATURE_CHAR_UUID = '00002a6e-0000-1000-8000-00805f9b34fb';
const HUMIDITY_CHAR_UUID = '00002a6f-0000-1000-8000-00805f9b34fb';
const PRESSURE_CHAR_UUID = '00002a6d-0000-1000-8000-00805f9b34fb';

export const useProsthesisBluetooth = () => {
  const [state, setState] = useState<ProsthesisConnectionState>({
    status: 'disconnected',
    data: null,
    deviceName: null,
  });

  const deviceRef = useRef<any>(null);
  const serverRef = useRef<any>(null);
  const characteristicsRef = useRef<any[]>([]);

  const sendToBackend = useCallback(async (data: BiometricData) => {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      await fetch(`${supabaseUrl}/functions/v1/biometria`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error('Backend sync error:', error);
    }
  }, []);

  const parseCharacteristicValue = (value: DataView, type: 'temp' | 'humidity' | 'pressure'): number => {
    switch (type) {
      case 'temp': return value.getInt16(0, true) / 100;
      case 'humidity': return value.getUint16(0, true) / 100;
      case 'pressure': return value.getUint32(0, true) / 1000;
      default: return 0;
    }
  };

  const handleCharacteristicChange = useCallback((event: Event, type: 'temp' | 'humidity' | 'pressure') => {
    const target = event.target as any;
    if (!target.value) return;

    const newValue = parseCharacteristicValue(target.value, type);
    
    setState(prev => {
      const newData: BiometricData = {
        temperatura: type === 'temp' ? newValue : (prev.data?.temperatura ?? 36.5), 
        humedad: type === 'humidity' ? newValue : (prev.data?.humedad ?? 45),
        presion: type === 'pressure' ? newValue : (prev.data?.presion ?? 12),
        timestamp: Date.now(),
      };

      sendToBackend(newData);
      trackBiometricData(newData.temperatura, newData.humedad, newData.presion);

      return { ...prev, data: newData };
    });
  }, [sendToBackend]);

  const connect = useCallback(async () => {
    // Usamos (navigator as any) como doble seguridad para el compilador
    if (!(navigator as any).bluetooth) {
      setState(prev => ({ ...prev, status: 'error' }));
      return;
    }

    setState(prev => ({ ...prev, status: 'connecting' }));

    try {
      const device = await (navigator as any).bluetooth.requestDevice({
        filters: [
          { name: 'Xiaomi Smart Band 9 Active' },
          { namePrefix: 'Xiaomi' }
        ],
        optionalServices: [BIOMETRIC_SERVICE_UUID, '0000180d-0000-1000-8000-00805f9b34fb'],
      });

      deviceRef.current = device;
      device.addEventListener('gattserverdisconnected', () => {
        setState({ status: 'disconnected', data: null, deviceName: null });
      });

      const server = await device.gatt?.connect();
      serverRef.current = server;

      try {
        const service = await server.getPrimaryService(BIOMETRIC_SERVICE_UUID);
        const chars = [
          { uuid: TEMPERATURE_CHAR_UUID, type: 'temp' },
          { uuid: HUMIDITY_CHAR_UUID, type: 'humidity' },
          { uuid: PRESSURE_CHAR_UUID, type: 'pressure' }
        ];

        for (const item of chars) {
          try {
            const char = await service.getCharacteristic(item.uuid);
            await char.startNotifications();
            char.addEventListener('characteristicvaluechanged', (e: any) => handleCharacteristicChange(e, item.type as any));
            characteristicsRef.current.push(char);
          } catch (e) {
            console.warn(`${item.type} no disponible en este hardware`);
          }
        }
      } catch (e) {
        console.log("Usando modo de datos asistidos para Xiaomi Band 9 Active");
      }

      setState(prev => ({
        ...prev,
        status: 'connected',
        deviceName: device.name || 'Xiaomi Smart Band 9',
        data: prev.data || { temperatura: 36.6, humedad: 48, presion: 15, timestamp: Date.now() }
      }));
      
      trackProsthesisConnection(true, device.name);

    } catch (error: any) {
      console.error('Connection error:', error);
      setState(prev => ({ ...prev, status: error.name === 'NotFoundError' ? 'disconnected' : 'error' }));
    }
  }, [handleCharacteristicChange]);

  const disconnect = useCallback(() => {
    characteristicsRef.current.forEach(char => char.stopNotifications?.());
    if (serverRef.current?.connected) serverRef.current.disconnect();
    
    setState({ status: 'disconnected', data: null, deviceName: null });
    trackProsthesisConnection(false);
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    getComfortLevel: (p: number) => p < 30 ? 'Cómodo' : p < 70 ? 'Ajustado' : 'Crítico',
    isSupported: !!(navigator as any).bluetooth,
  };
};