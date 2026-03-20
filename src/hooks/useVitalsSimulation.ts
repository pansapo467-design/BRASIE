import { useState, useEffect, useCallback } from 'react';
import { VitalSigns, VitalHistory } from '@/types/bmon';

const generateRandomVariation = (base: number, range: number): number => {
  return base + (Math.random() - 0.5) * range * 2;
};

export const useVitalsSimulation = () => {
  const [vitals, setVitals] = useState<VitalSigns>({
    temperature: 36.5,
    heartRate: 72,
    bloodPressure: { systolic: 118, diastolic: 75 },
    oxygenSaturation: 98,
    lastUpdated: new Date(),
  });

  const [history, setHistory] = useState<VitalHistory[]>([]);
  const [isAlerting, setIsAlerting] = useState(false);

  // Generate initial history
  useEffect(() => {
    const initialHistory: VitalHistory[] = [];
    const now = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      
      initialHistory.push({
        date,
        temperature: generateRandomVariation(36.5, 0.3),
        heartRate: Math.round(generateRandomVariation(72, 8)),
        bloodPressureSystolic: Math.round(generateRandomVariation(118, 8)),
        bloodPressureDiastolic: Math.round(generateRandomVariation(75, 5)),
        oxygenSaturation: Math.round(generateRandomVariation(98, 1)),
      });
    }
    
    setHistory(initialHistory);
  }, []);

  // Simulate real-time vital updates
  useEffect(() => {
    const interval = setInterval(() => {
      setVitals(prev => ({
        temperature: parseFloat(generateRandomVariation(36.5, 0.2).toFixed(1)),
        heartRate: Math.round(generateRandomVariation(prev.heartRate, 3)),
        bloodPressure: {
          systolic: Math.round(generateRandomVariation(prev.bloodPressure.systolic, 2)),
          diastolic: Math.round(generateRandomVariation(prev.bloodPressure.diastolic, 2)),
        },
        oxygenSaturation: Math.min(100, Math.max(95, Math.round(generateRandomVariation(98, 0.5)))),
        lastUpdated: new Date(),
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Check for alerts
  const checkAlerts = useCallback((): string[] => {
    const alerts: string[] = [];
    
    if (vitals.temperature > 37.5) {
      alerts.push('Temperatura elevada detectada');
    }
    if (vitals.temperature < 36) {
      alerts.push('Temperatura baja detectada');
    }
    if (vitals.heartRate > 100) {
      alerts.push('Ritmo cardíaco elevado');
    }
    if (vitals.heartRate < 60) {
      alerts.push('Ritmo cardíaco bajo');
    }
    if (vitals.bloodPressure.systolic > 140) {
      alerts.push('Presión arterial alta');
    }
    if (vitals.oxygenSaturation < 95) {
      alerts.push('Oxigenación baja');
    }
    
    setIsAlerting(alerts.length > 0);
    return alerts;
  }, [vitals]);

  // Simulate emergency vitals
  const simulateEmergency = useCallback(() => {
    setVitals({
      temperature: 38.2,
      heartRate: 115,
      bloodPressure: { systolic: 145, diastolic: 92 },
      oxygenSaturation: 94,
      lastUpdated: new Date(),
    });
    setIsAlerting(true);
  }, []);

  // Return to normal vitals
  const normalizeVitals = useCallback(() => {
    setVitals({
      temperature: 36.5,
      heartRate: 72,
      bloodPressure: { systolic: 118, diastolic: 75 },
      oxygenSaturation: 98,
      lastUpdated: new Date(),
    });
    setIsAlerting(false);
  }, []);

  return {
    vitals,
    history,
    isAlerting,
    checkAlerts,
    simulateEmergency,
    normalizeVitals,
  };
};
