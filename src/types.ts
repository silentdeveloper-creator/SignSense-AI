export type Language = "English" | "Hindi" | "Hinglish";

export type ConfidenceLevel = "High" | "Medium" | "Low";

export interface DetectionSummary {
  signType: string;
  detectedText: string;
  confidence: ConfidenceLevel;
}

export interface AnalysisData {
  rawText: string;
  whatISee: string;
  meaning: string;
  simpleExplanation: string;
  importantRules: string[];
  signType: string;
  detectedText: string;
  confidence: ConfidenceLevel;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  imageUrl: string;
  thumbnail: string;
  language: Language;
  signType: string;
  simpleExplanation: string;
  confidence: ConfidenceLevel;
  fullData: AnalysisData;
}

export interface SampleSignPreset {
  id: string;
  title: string;
  category: "Parking" | "Road & Traffic" | "Transit" | "Public Notice";
  description: string;
  imageUrl: string;
  language?: Language;
}
