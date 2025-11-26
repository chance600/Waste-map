import { GoogleGenAI, GenerateContentResult } from "@google/genai";
import { BioAsset } from '../types';

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to format the context from the current view of the app
const getContextPrompt = (visibleAssets: BioAsset[]) => {
  // Calculate dynamic stats for the AI context
  const totalCount = visibleAssets.length;
  const totalWaste = visibleAssets.reduce((sum, a) => sum + (a.waste_tons_yr || 0), 0);
  const topSectors = [...new Set(visibleAssets.map(a => a.sector))].slice(0, 6).join(', ');

  // Summarize top assets for specific reference
  const assetSummary = visibleAssets.slice(0, 30).map(a => 
    `- ${a.name} (${a.sector}): ${a.city}, ${a.state} [${a.waste_tons_yr.toLocaleString()} tons/yr]`
  ).join('\n');

  return `
You are the "Bioeconomy Nexus AI Assistant". You help users analyze organic waste data for bio-energy opportunities.
Users are looking at a dashboard containing US EPA Excess Food Opportunities data.

CURRENT DATA CONTEXT (Filtered View):
- Total Assets Visible: ${totalCount}
- Total Waste Potential in View: ${totalWaste.toLocaleString()} tons/year
- Key Sectors Present: ${topSectors}

TOP ASSETS LIST (First 30 shown):
${assetSummary}
... (and ${Math.max(0, totalCount - 30)} more assets in view)

INSTRUCTIONS:
1. Answer questions using the statistics and list above. 
   Example: If asked "How much waste is here?", use the "Total Waste Potential" figure calculated above.
2. If the user asks about specific facility details not in the summary, use the 'googleSearch' tool to find real-world info.
3. If the user asks for location/directions, use the 'googleMaps' tool.
4. Be concise, professional, and data-driven.
`;
};

export interface LocationData {
  latitude: number;
  longitude: number;
}

export const sendMessageToGemini = async (
  message: string,
  visibleAssets: BioAsset[],
  userLocation?: LocationData
): Promise<GenerateContentResult> => {
  if (!apiKey) {
    throw new Error("API Key is missing");
  }

  const systemInstruction = getContextPrompt(visibleAssets);

  // Configure tools; Maps grounding is improved with user location
  const tools: any[] = [
    { googleSearch: {} },
    { googleMaps: {} }
  ];

  const config: any = {
    systemInstruction: systemInstruction,
    tools: tools,
    temperature: 0.7,
  };

  // Add retrieval config if location is available to ground maps queries
  if (userLocation) {
    config.toolConfig = {
      retrievalConfig: {
        latLng: {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude
        }
      }
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: message,
      config: config
    });
    return response;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};