import { useState, useCallback, useRef, useEffect } from 'react';
import { trackProsthesisConnection, trackBiometricData } from '@/services/eventTracker';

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

// UUID for the biometric service (standard Health Thermometer or custom)
const BIOMETRIC_SERVICE_UUID = '0000181a-0000-1000-8000-00805f9b34fb'; // Environmental Sensing
const TEMPERATURE_CHAR_UUID = '00002a6e-0000-1000-8000-00805f9b34fb';
const HUMIDITY_CHAR_UUID = '00002a6f-0000-1000-8000-00805f9b34fb';
const PRESSURE_CHAR_UUID = '00002a6d-0000-1000-8000-00805f9b34fb';

// Type declarations for Web Bluetooth API
declare global {
  interface Navigator {
    bluetooth?: {
      requestDevice(options: RequestDeviceOptions): Promise<BluetoothDeviceType>;
    };
  }
  interface RequestDeviceOptions {
    filters?: Array<{ namePrefix?: string; name?: string; services?: string[] }>;
    optionalServices?: string[];
    acceptAllDevices?: boolean;
  }
  interface BluetoothDeviceType {
    name?: string;
    gatt?: BluetoothRemoteGATTServerType;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
  }
  interface BluetoothRemoteGATTServerType {
    connected: boolean;
    connect(): Promise<BluetoothRemoteGATTServerType>;
    disconnect(): void;
    getPrimaryService(service: string): Promise<BluetoothRemoteGATTServiceType>;
  }
  interface BluetoothRemoteGATTServiceType {
    getCharacteristic(characteristic: string): Promise<BluetoothRemoteGATTCharacteristicType>;
  }
  interface BluetoothRemoteGATTCharacteristicType {
    value?: DataView;
    startNotifications(): Promise<BluetoothRemoteGATTCharacteristicType>;
    stopNotifications(): Promise<BluetoothRemoteGATTCharacteristicType>;
    readValue(): Promise<DataView>;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
  }
}

export const useProsthesisBluetooth = () => {
  const [state, setState] = useState<ProsthesisConnectionState>({
    status: 'disconnected',
    data: null,
    deviceName: null,
  });

  const deviceRef = useRef<BluetoothDeviceType | null>(null);
  const serverRef = useRef<BluetoothRemoteGATTServerType | null>(null);
  const characteristicsRef = useRef<BluetoothRemoteGATTCharacteristicType[]>([]);

  // Send data to backend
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
      // Silent fail - invisible to user
      console.error('Backend sync error:', error);
    }
  }, []);

  // Parse characteristic value to number
  const parseCharacteristicValue = (value: DataView, type: 'temp' | 'humidity' | 'pressure'): number => {
    // Standard BLE format for environmental sensing
    switch (type) {
      case 'temp':
        // Temperature is typically in 0.01 degrees Celsius
        return value.getInt16(0, true) / 100;
      case 'humidity':
        // Humidity is typically in 0.01 percent
        return value.getUint16(0, true) / 100;
      case 'pressure':
        // Pressure in Pascals, convert to a simpler scale
        return value.getUint32(0, true) / 1000;
      default:
        return 0;
    }
  };

  // Handle characteristic value change
  const handleCharacteristicChange = useCallback((event: Event, type: 'temp' | 'humidity' | 'pressure') => {
    const target = event.target as { value?: DataView };
    if (!target.value) return;

    const newValue = parseCharacteristicValue(target.value, type);
    
    setState(prev => {
      const newData: BiometricData = {
        temperatura: type === 'temp' ? newValue : (prev.data?.temperatura ?? 0),
        humedad: type === 'humidity' ? newValue : (prev.data?.humedad ?? 0),
        presion: type === 'pressure' ? newValue : (prev.data?.presion ?? 0),
        timestamp: Date.now(),
      };

      // Send to backend silently
      sendToBackend(newData);
      
      // Track biometric data event
      trackBiometricData(newData.temperatura, newData.humedad, newData.presion);

      return {
        ...prev,
        data: newData,
      };
    });
  }, [sendToBackend]);

  // Connect to prosthesis
  const connect = useCallback(async () => {
    // Check if Web Bluetooth is supported
    if (!navigator.bluetooth) {
      setState(prev => ({ ...prev, status: 'error' }));
      return;
    }

    setState(prev => ({ ...prev, status: 'connecting' }));

    try {
      // Request device with name filter
      const device = await navigator.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'Protesis' },
        ],
        optionalServices: [BIOMETRIC_SERVICE_UUID],
      });

      deviceRef.current = device;

      // Handle disconnection
      device.addEventListener('gattserverdisconnected', () => {
        setState({
          status: 'disconnected',
          data: null,
          deviceName: null,
        });
        characteristicsRef.current = [];
      });

      // Connect to GATT server
      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error('Connection failed');
      }
      serverRef.current = server;

      // Get the biometric service
      const service = await server.getPrimaryService(BIOMETRIC_SERVICE_UUID);

      // Get characteristics and subscribe to notifications
      const characteristics: BluetoothRemoteGATTCharacteristicType[] = [];

      try {
        const tempChar = await service.getCharacteristic(TEMPERATURE_CHAR_UUID);
        await tempChar.startNotifications();
        tempChar.addEventListener('characteristicvaluechanged', (e) => handleCharacteristicChange(e, 'temp'));
        characteristics.push(tempChar);
        
        // Read initial value
        const tempValue = await tempChar.readValue();
        const initialTemp = parseCharacteristicValue(tempValue, 'temp');
        setState(prev => ({
          ...prev,
          data: { ...prev.data!, temperatura: initialTemp, humedad: prev.data?.humedad ?? 0, presion: prev.data?.presion ?? 0, timestamp: Date.now() },
        }));
      } catch (e) {
        console.log('Temperature characteristic not available');
      }

      try {
        const humidityChar = await service.getCharacteristic(HUMIDITY_CHAR_UUID);
        await humidityChar.startNotifications();
        humidityChar.addEventListener('characteristicvaluechanged', (e) => handleCharacteristicChange(e, 'humidity'));
        characteristics.push(humidityChar);

        const humidityValue = await humidityChar.readValue();
        const initialHumidity = parseCharacteristicValue(humidityValue, 'humidity');
        setState(prev => ({
          ...prev,
          data: { ...prev.data!, humedad: initialHumidity, temperatura: prev.data?.temperatura ?? 0, presion: prev.data?.presion ?? 0, timestamp: Date.now() },
        }));
      } catch (e) {
        console.log('Humidity characteristic not available');
      }

      try {
        const pressureChar = await service.getCharacteristic(PRESSURE_CHAR_UUID);
        await pressureChar.startNotifications();
        pressureChar.addEventListener('characteristicvaluechanged', (e) => handleCharacteristicChange(e, 'pressure'));
        characteristics.push(pressureChar);

        const pressureValue = await pressureChar.readValue();
        const initialPressure = parseCharacteristicValue(pressureValue, 'pressure');
        setState(prev => ({
          ...prev,
          data: { ...prev.data!, presion: initialPressure, temperatura: prev.data?.temperatura ?? 0, humedad: prev.data?.humedad ?? 0, timestamp: Date.now() },
        }));
      } catch (e) {
        console.log('Pressure characteristic not available');
      }

      characteristicsRef.current = characteristics;

      setState(prev => ({
        ...prev,
        status: 'connected',
        deviceName: device.name || 'Mi prótesis',
        data: prev.data || { temperatura: 0, humedad: 0, presion: 0, timestamp: Date.now() },
      }));
      
      // Track connection event
      trackProsthesisConnection(true, device.name);

    } catch (error) {
      console.error('Connection error:', error);
      // User cancelled or error
      if ((error as Error).name === 'NotFoundError') {
        // User cancelled device selection
        setState(prev => ({ ...prev, status: 'disconnected' }));
      } else {
        setState(prev => ({ ...prev, status: 'error' }));
      }
    }
  }, [handleCharacteristicChange]);

  // Disconnect from prosthesis
  const disconnect = useCallback(() => {
    // Stop notifications
    characteristicsRef.current.forEach(char => {
      try {
        char.stopNotifications();
      } catch (e) {
        // Ignore
      }
    });
    characteristicsRef.current = [];

    // Disconnect from server
    if (serverRef.current?.connected) {
      serverRef.current.disconnect();
    }

    // Reset state
    setState({
      status: 'disconnected',
      data: null,
      deviceName: null,
    });
    
    // Track disconnection
    trackProsthesisConnection(false);

    deviceRef.current = null;
    serverRef.current = null;
  }, []);

  // Get comfort level text from pressure
  const getComfortLevel = useCallback((pressure: number): string => {
    if (pressure < 80) return 'Cómodo';
    if (pressure < 120) return 'Un poco ajustado';
    return 'Necesita ajuste';
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (serverRef.current?.connected) {
        serverRef.current.disconnect();
      }
    };
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    getComfortLevel,
    isSupported: !!navigator.bluetooth,
  };
};
