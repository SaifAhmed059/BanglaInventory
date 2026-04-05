import { GoogleGenAI, Type } from "@google/genai";

// Use VITE_ prefix for local development with Vite
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey });

export async function processVoiceCommand(input: { text?: string, audioBase64?: string, mimeType?: string }) {
  const prompt = `Analyze the following Bangladeshi voice/text and extract inventory management intent.
    
    The output must be a JSON object with:
    1. intent: "ADD_PRODUCT" | "SELL_PRODUCT" | "UNKNOWN"
    2. product_name: string (Standard Bangla name)
    3. quantity: number
    4. unit: string (e.g., "kg", "piece", "litre")
    5. dialect_detected: string (e.g., "Chattogram", "Sylhet", "Dhaka", "Noakhali", "Barishal", "Rangpur", "Rajshahi", "Mymensingh")
    6. standard_bangla: string (The text converted to standard Suddho Bangla)

    Example 1: "আঁরে দুই কেজি আলু দে" -> { intent: "SELL_PRODUCT", product_name: "আলু", quantity: 2, unit: "kg", dialect_detected: "Chattogram", standard_bangla: "আমাকে দুই কেজি আলু দিন" }
    Example 2: "পাঁচটা সাবান স্টকে ঢুকাও" -> { intent: "ADD_PRODUCT", product_name: "সাবান", quantity: 5, unit: "piece", dialect_detected: "Standard", standard_bangla: "পাঁচটি সাবান স্টকে যোগ করুন" }
    `;

  const parts: any[] = [{ text: prompt }];
  
  if (input.audioBase64) {
    parts.push({
      inlineData: {
        data: input.audioBase64,
        mimeType: input.mimeType || "audio/webm"
      }
    });
  } else if (input.text) {
    parts.push({ text: `Text input: "${input.text}"` });
  } else {
    return null;
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          intent: { type: Type.STRING },
          product_name: { type: Type.STRING },
          quantity: { type: Type.NUMBER },
          unit: { type: Type.STRING },
          dialect_detected: { type: Type.STRING },
          standard_bangla: { type: Type.STRING },
        },
        required: ["intent", "product_name", "quantity", "standard_bangla"],
      },
    },
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Failed to parse Gemini response", e);
    return null;
  }
}
