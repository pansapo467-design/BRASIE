import { useState, useEffect, useCallback } from 'react';
import { VitalSigns, VitalHistory } from '@/types/bmon';

export type RiskLevel = 'low' | 'medium' | 'high';

export interface Prediction {
  id: string;
  message: string;
  riskLevel: RiskLevel;
  metric: string;
  timestamp: Date;
}

export interface VitalComparison {
  heartRate: { today: number; yesterday: number; trend: 'up' | 'down' | 'stable' };
  temperature: { today: number; yesterday: number; trend: 'up' | 'down' | 'stable' };
  bloodPressure: { today: number; yesterday: number; trend: 'up' | 'down' | 'stable' };
  oxygenSaturation: { today: number; yesterday: number; trend: 'up' | 'down' | 'stable' };
}

interface UsePredictionProps {
  vitals: VitalSigns;
  history: VitalHistory[];
}

export const usePrediction = ({ vitals, history }: UsePredictionProps) => {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [overallRisk, setOverallRisk] = useState<RiskLevel>('low');
  const [comparison, setComparison] = useState<VitalComparison | null>(null);

  // Calculate trend
  const calculateTrend = (today: number, yesterday: number): 'up' | 'down' | 'stable' => {
    const diff = today - yesterday;
    const threshold = Math.abs(yesterday * 0.05); // 5% threshold
    if (diff > threshold) return 'up';
    if (diff < -threshold) return 'down';
    return 'stable';
  };

  // Compare today vs yesterday
  useEffect(() => {
    if (history.length >= 2) {
      const today = history[history.length - 1];
      const yesterday = history[history.length - 2];

      setComparison({
        heartRate: {
          today: vitals.heartRate,
          yesterday: yesterday.heartRate,
          trend: calculateTrend(vitals.heartRate, yesterday.heartRate),
        },
        temperature: {
          today: vitals.temperature,
          yesterday: yesterday.temperature,
          trend: calculateTrend(vitals.temperature, yesterday.temperature),
        },
        bloodPressure: {
          today: vitals.bloodPressure.systolic,
          yesterday: yesterday.bloodPressureSystolic,
          trend: calculateTrend(vitals.bloodPressure.systolic, yesterday.bloodPressureSystolic),
        },
        oxygenSaturation: {
          today: vitals.oxygenSaturation,
          yesterday: yesterday.oxygenSaturation,
          trend: calculateTrend(vitals.oxygenSaturation, yesterday.oxygenSaturation),
        },
      });
    }
  }, [vitals, history]);

  // Generate predictions based on vitals
  const generatePredictions = useCallback(() => {
    const newPredictions: Prediction[] = [];
    const hour = new Date().getHours();

    // Temperature predictions
    if (vitals.temperature > 37.0 && vitals.temperature <= 37.5) {
      newPredictions.push({
        id: 'temp-rising',
        message: 'Tu temperatura está subiendo. En 24h podrías presentar fiebre leve.',
        riskLevel: 'medium',
        metric: 'temperature',
        timestamp: new Date(),
      });
    } else if (vitals.temperature > 37.5) {
      newPredictions.push({
        id: 'temp-high',
        message: 'Temperatura elevada detectada. Monitorea cada 2 horas.',
        riskLevel: 'high',
        metric: 'temperature',
        timestamp: new Date(),
      });
    }

    // Heart rate predictions
    const normalHRRange = hour >= 22 || hour <= 6 ? { min: 55, max: 75 } : { min: 65, max: 90 };
    if (vitals.heartRate > normalHRRange.max) {
      newPredictions.push({
        id: 'hr-unusual',
        message: `Tu ritmo cardíaco de ${vitals.heartRate}bpm es inusual para esta hora.`,
        riskLevel: vitals.heartRate > 100 ? 'high' : 'medium',
        metric: 'heartRate',
        timestamp: new Date(),
      });
    }

    // Blood pressure predictions
    if (vitals.bloodPressure.systolic > 130 && vitals.bloodPressure.systolic <= 140) {
      newPredictions.push({
        id: 'bp-rising',
        message: 'Presión arterial elevándose. Considera descansar.',
        riskLevel: 'medium',
        metric: 'bloodPressure',
        timestamp: new Date(),
      });
    } else if (vitals.bloodPressure.systolic > 140) {
      newPredictions.push({
        id: 'bp-high',
        message: 'Presión arterial alta. Contacta a tu médico si persiste.',
        riskLevel: 'high',
        metric: 'bloodPressure',
        timestamp: new Date(),
      });
    }

    // Oxygen saturation predictions
    if (vitals.oxygenSaturation < 97 && vitals.oxygenSaturation >= 95) {
      newPredictions.push({
        id: 'o2-low',
        message: 'Oxigenación ligeramente baja. Realiza ejercicios de respiración.',
        riskLevel: 'medium',
        metric: 'oxygenSaturation',
        timestamp: new Date(),
      });
    } else if (vitals.oxygenSaturation < 95) {
      newPredictions.push({
        id: 'o2-critical',
        message: 'Oxigenación baja. Busca atención médica pronto.',
        riskLevel: 'high',
        metric: 'oxygenSaturation',
        timestamp: new Date(),
      });
    }

    // Combined risk analysis
    if (vitals.temperature > 37.2 && vitals.bloodPressure.systolic > 130) {
      newPredictions.push({
        id: 'combined-risk',
        message: 'Temperatura y presión elevadas. Posible respuesta inflamatoria.',
        riskLevel: 'high',
        metric: 'combined',
        timestamp: new Date(),
      });
    }

    // Prosthesis-related prediction (simulated)
    if (vitals.temperature > 37.3) {
      newPredictions.push({
        id: 'prosthesis-irritation',
        message: 'En 24h podrías presentar irritación en zona de prótesis.',
        riskLevel: 'medium',
        metric: 'prosthesis',
        timestamp: new Date(),
      });
    }

    setPredictions(newPredictions);

    // Calculate overall risk
    const highRiskCount = newPredictions.filter(p => p.riskLevel === 'high').length;
    const mediumRiskCount = newPredictions.filter(p => p.riskLevel === 'medium').length;

    if (highRiskCount > 0) {
      setOverallRisk('high');
    } else if (mediumRiskCount > 0) {
      setOverallRisk('medium');
    } else {
      setOverallRisk('low');
    }
  }, [vitals]);

  useEffect(() => {
    generatePredictions();
  }, [generatePredictions]);

  return {
    predictions,
    overallRisk,
    comparison,
  };
};
