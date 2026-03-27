export type UserRole = 'farmer' | 'officer' | 'rsk';

export interface User {
  id: string;
  name: string;
  nameTE: string;
  role: UserRole;
  mandal?: string;
}

// Demo credentials — used as local fallback if backend is unreachable
export const DEMO_CREDENTIALS: Record<UserRole, { id: string; password: string; user: User }> = {
  farmer: {
    id: '9999999999',
    password: 'farmer@123',
    user: { id: 'demo-farmer', name: 'Demo Farmer', nameTE: 'డెమో రైతు', role: 'farmer', mandal: 'Anantapur' },
  },
  officer: {
    id: 'officer001',
    password: 'officer@123',
    user: { id: 'demo-officer', name: 'Demo Officer', nameTE: 'డెమో అధికారి', role: 'officer', mandal: 'Anantapur' },
  },
  rsk: {
    id: 'rsk001',
    password: 'rsk@123',
    user: { id: 'demo-rsk', name: 'Demo RSK Operator', nameTE: 'డెమో RSK', role: 'rsk', mandal: 'Anantapur' },
  },
};

export type SeverityLevel = 'low' | 'moderate' | 'severe' | 'extreme';

export interface MandalData {
  id?: string;
  name: string;
  nameTE: string;
  district: string;
  dsi: number;
  severity: SeverityLevel;
  droughtProbability: number;
  soilMoisture: number;
  ndvi: number;
  rainfallDeficit: number;
  temperature: number;
  crops: CropAdvisory[];
  forecast: DayForecast[];
  // NEW ML FIELDS
  isAnomaly?: boolean;
  trend?: string;
  forecastTrends?: string[];
  parcelClass?: string;
  sentinelNdvi?: number;
  lat: number;
  lon: number;
}

export interface CropAdvisory {
  crop: string;
  cropTE: string;
  status: 'healthy' | 'stressed' | 'critical';
  advisory: string;
  advisoryTE: string;
  irrigationAdvice: string;
  irrigationAdviceTE: string;
}

export interface DayForecast {
  date: string;
  day: string;
  tempHigh: number;
  tempLow: number;
  humidity: number;
  rainfall: number;
  droughtProb: number;
  windSpeed: number;
}

// REAL-TIME SYSTEM: Hardcoded MOCK data removed. Data is now fetched from backend.
export const MANDALS: MandalData[] = [];

export interface AlertItem {
  id: string;
  mandal: string;
  mandalTE: string;
  severity: SeverityLevel;
  message: string;
  messageTE: string;
  timestamp: string;
  sent: boolean;
}

export const ALERTS: AlertItem[] = [];

export const GROUND_REPORTS: any[] = [];
