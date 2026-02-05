export interface InsightData {
  summary: {
    tldr: string;
    sentimentScore: number; // 0-100
    sentimentLabel: 'Positive' | 'Neutral' | 'Negative' | 'Controversial' | '正面' | '中立' | '负面' | '争议';
  };
  deepDive: {
    what: string;
    why: string;
    how: string;
  };
  analysis: {
    pros: string[];
    cons: string[];
  };
  stats: {
    interestOverTime: { name: string; value: number }[];
    relatedKeywords: string[];
  };
}

export interface GroundingSource {
  title: string;
  uri: string;
  sourceType?: 'General' | 'Social' | 'Technical';
}

export interface AnalysisResult {
  data: InsightData | null;
  sources: GroundingSource[];
  rawText?: string;
}

export interface Attachment {
  inlineData: {
    data: string;
    mimeType: string;
  };
}

export enum LoadingState {
  IDLE = 'IDLE',
  SEARCHING = 'SEARCHING',
  SYNTHESIZING = 'SYNTHESIZING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}