import { GoogleGenAI, Type } from "@google/genai";
import { VitalSign, VisualObservation, AiAnalysisResult, RiskLevel } from "../types";

const SYSTEM_INSTRUCTION = `
You are an expert Clinical Decision Support AI with a sub-specialty in Dermatology and Critical Care.
Your goal is to detect early onset sepsis.
You must analyze real-time vital signs AND visual skin images to identify pathology.

For Image Analysis:
Act as a dermatologist. Look for specific signs of hypoperfusion or infection:
1. **Mottling (Livedo Reticularis)**: Patchy, reticulated vascular pattern (sign of septic shock).
2. **Cyanosis**: Bluish discoloration of skin/nails (hypoxia).
3. **Erythema/Cellulitis**: localized redness, swelling, spreading red streaks.
4. **Petechiae/Purpura**: Non-blanching red/purple spots (sign of DIC/meningococcemia).
5. **Pallor**: Extreme paleness (anemia/shock).

Output must be a strict JSON object.
`;

export const analyzePatientData = async (
  currentVitals: VitalSign,
  history: VitalSign[],
  observations: VisualObservation[]
): Promise<AiAnalysisResult> => {
  // Use environment variable or the provided fallback key
  const apiKey = process.env.API_KEY || "BIoya98LOoSWO10RzqYIq27WqDnDfEa6ns_eqGLw0-KwVbrYQkOfUmHihD7w3ZIp5qrW1_I1ro2KKjOjwcJPOKM";
  
  if (!apiKey) {
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey });

  // Downsample history to last 10 points to save context window and focus on recent trends
  const recentHistory = history.slice(-10);

  const textPrompt = `
    Analyze this patient data for Sepsis Risk.
    
    Current Vitals:
    - HR: ${currentVitals.heartRate} bpm
    - BP: ${currentVitals.systolicBP}/${currentVitals.diastolicBP} mmHg
    - Temp: ${currentVitals.temperature} C
    - Resp: ${currentVitals.respiratoryRate} /min
    - SpO2: ${currentVitals.spO2}%

    Recent Vital Trends (Last 10 measurements):
    ${JSON.stringify(recentHistory.map(h => ({
      t: new Date(h.timestamp).toLocaleTimeString(),
      hr: h.heartRate,
      temp: h.temperature,
      map: (h.systolicBP + 2 * h.diastolicBP) / 3
    })))}

    Visual Observations Log:
    ${observations.length > 0 ? observations.map(o => `- ${o.description} (${new Date(o.timestamp).toLocaleTimeString()})`).join('\n') : "No manual text observations."}

    TASK:
    1. Calculate Sepsis Risk Score (0-100).
    2. Analyze any provided images for the specific skin conditions listed in system instructions.
    3. If an image shows mottling, redness, or cyanosis, explicitly list it in 'detectedConditions'.
    4. Provide a 'visualAnalysis' summary separate from general reasoning.
  `;

  // Prepare contents with potentially multiple parts (Text + Images)
  const parts: any[] = [{ text: textPrompt }];

  observations.forEach(obs => {
    if (obs.imageData) {
      // Remove data URL prefix if present (e.g., "data:image/jpeg;base64,")
      const base64Data = obs.imageData.split(',')[1] || obs.imageData;
      
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Data
        }
      });
    }
  });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskScore: { type: Type.NUMBER, description: "0 to 100 probability score" },
            riskLevel: { type: Type.STRING, enum: ["NORMAL", "ELEVATED", "HIGH", "CRITICAL"] },
            reasoning: { type: Type.STRING, description: "General clinical reasoning based on vitals and history." },
            visualAnalysis: { type: Type.STRING, description: "Specific analysis of the skin image. State clearly if skin looks normal or pathological." },
            detectedConditions: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of specific conditions found (e.g., 'Livedo Reticularis', 'Cellulitis', 'Cyanosis', 'Normal Skin')." 
            },
            recommendedActions: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "3 actionable clinical steps."
            }
          },
          required: ["riskScore", "riskLevel", "reasoning", "recommendedActions"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    
    // Map string enum back to TypeScript enum safely
    let mappedLevel = RiskLevel.NORMAL;
    switch(result.riskLevel) {
      case 'ELEVATED': mappedLevel = RiskLevel.ELEVATED; break;
      case 'HIGH': mappedLevel = RiskLevel.HIGH; break;
      case 'CRITICAL': mappedLevel = RiskLevel.CRITICAL; break;
      default: mappedLevel = RiskLevel.NORMAL;
    }

    return {
      riskScore: result.riskScore || 0,
      riskLevel: mappedLevel,
      reasoning: result.reasoning || "Insufficient data.",
      visualAnalysis: result.visualAnalysis,
      detectedConditions: result.detectedConditions || [],
      recommendedActions: result.recommendedActions || ["Continue monitoring."],
      lastUpdated: Date.now()
    };

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      riskScore: 0,
      riskLevel: RiskLevel.NORMAL,
      reasoning: "AI Service unavailable. Defaulting to standard monitoring.",
      recommendedActions: ["Check connection", "Follow standard protocol"],
      lastUpdated: Date.now()
    };
  }
};