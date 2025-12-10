export enum RiskLevel {
  NORMAL = 'NORMAL',
  ELEVATED = 'ELEVATED',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface VitalSign {
  timestamp: number;
  heartRate: number; // bpm
  systolicBP: number; // mmHg
  diastolicBP: number; // mmHg
  temperature: number; // Celsius
  respiratoryRate: number; // breaths/min
  spO2: number; // %
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  admissionDate: string;
  diagnosis: string;
}

export interface AiAnalysisResult {
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  reasoning: string;
  recommendedActions: string[];
  lastUpdated: number;
  visualAnalysis?: string; // Specific findings from image
  detectedConditions?: string[]; // List of potential conditions identified (e.g., "Mottling", "Cyanosis")
}

export interface VisualObservation {
  id: string;
  timestamp: number;
  description: string; // e.g., "Mottling on knees", "Pale skin"
  source: 'USER' | 'CAMERA_AI' | 'UPLOAD';
  imageData?: string; // Base64 string of the captured image
}