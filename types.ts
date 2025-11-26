export interface BioAsset {
  id: string;
  name: string;
  sector: string;
  sub_sector: string;
  city: string;
  state: string;
  zip_code: string;
  lat: number;
  lng: number;
  waste_tons_yr: number;
  search_index: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isThinking?: boolean;
  groundingMetadata?: GroundingMetadata;
}

// Simplified Grounding Metadata types based on API response structure
export interface GroundingMetadata {
  groundingChunks?: GroundingChunk[];
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
        reviewSnippets?: unknown[];
    };
  };
}

export enum SectorColor {
  "Food Manufacturers/Processors" = "#3b82f6", // Blue
  "Food Wholesale/Retail" = "#10b981", // Emerald
  "Farm" = "#eab308", // Yellow
  "Educational Institutions" = "#a855f7", // Purple
  "Hospitality" = "#f43f5e", // Rose
  "Correctional Facilities" = "#64748b", // Slate
  "Healthcare" = "#06b6d4" // Cyan
}
