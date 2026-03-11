import { GoogleGenAI } from "@google/genai";

export async function callAI(messages: any[], system: string) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: messages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      })),
      config: {
        systemInstruction: system,
      }
    });
    return response.text || "";
  } catch (error) {
    console.error("AI Error:", error);
    return "⚠️ AI unavailable. Please try again.";
  }
}
