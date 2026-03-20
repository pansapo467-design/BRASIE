export type BMonState = 'calm' | 'speaking' | 'listening' | 'alert' | 'emergency';

export interface VitalSigns {
  temperature: number;
  heartRate: number;
  bloodPressure: {
    systolic: number;
    diastolic: number;
  };
  oxygenSaturation: number;
  lastUpdated: Date;
}

export interface ProsthesisStatus {
  battery: number;
  temperature: number;
  lastMaintenance: Date;
  nextMaintenance: Date;
  status: 'optimal' | 'warning' | 'needs-attention';
}

export interface MedicalAppointment {
  id: string;
  title: string;
  date: Date;
  doctor: string;
  type: 'checkup' | 'treatment' | 'therapy' | 'surgery' | 'other';
  location: string;
  notes?: string;
}

export interface VitalHistory {
  date: Date;
  temperature: number;
  heartRate: number;
  bloodPressureSystolic: number;
  bloodPressureDiastolic: number;
  oxygenSaturation: number;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  isPrimary: boolean;
}

export interface BMonSettings {
  theme: 'light' | 'dark' | 'system';
  voiceTone: 'soft' | 'warm' | 'energetic';
  voiceSpeed: number;
  voiceGender: 'female' | 'male';
  notifications: boolean;
  emergencyAlerts: boolean;
  familySharing: boolean;
}

// Context for AI assistant
export interface BMonContext {
  vitals?: {
    heartRate?: number;
    temperature?: number;
    bloodPressure?: { systolic?: number; diastolic?: number };
    oxygenSaturation?: number;
    lastUpdated?: string;
  };
  prosthesis?: {
    status?: string;
    temperature?: number;
    battery?: number;
    lastMaintenance?: string;
    nextMaintenance?: string;
  };
  appointments?: Array<{
    title: string;
    date: string;
    doctor: string;
    location: string;
    type: string;
  }>;
  overallRisk?: string;
  userName?: string;
  usageToday?: number;
}
