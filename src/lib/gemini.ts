import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const model = "gemini-3-flash-preview";

export const structureAgent = async (figmaJson: any) => {
  const prompt = `
    You are Agent 1: Structure Parser for a Figma-to-Kotlin tool.
    Analyze the provided Figma JSON structure.
    Identify the main visual components that should be generated as separate Kotlin functions.
    Look for Frames, Groups, or specific Nodes that represent UI units (e.g., buttons, cards, headers, list items).
    Return a list of component summaries, including their Node ID and Name.

    Figma JSON:
    ${JSON.stringify(figmaJson).substring(0, 50000)} // Truncate if too large
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
        responseMimeType: "application/json"
    }
  });

  return JSON.parse(response.text || "[]");
};

export const detailAgent = async (nodeJson: any) => {
  const prompt = `
    You are Agent 2: Detail Fetcher.
    Analyze this specific Figma Node and its properties (styles, dimensions, typography, colors).
    Interpret the intent of this component (e.g., "This is a Primary Button with rounded corners and a shadow").
    Provide a concise technical summary of properties in a format easy for a coder to use.

    Node JSON:
    ${JSON.stringify(nodeJson)}
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  return response.text;
};

export const kotlinAgent = async (componentDetails: string, context?: string) => {
  const prompt = `
    You are Agent 3: Kotlin Expert.
    Using the following component analysis, write clean, production-ready Kotlin code using Jetpack Compose.
    Follow best practices for modern Android development.
    Use the provided system context if available.

    Component Analysis:
    ${componentDetails}

    ${context ? `System Context:\n${context}` : ""}

    Generate ONLY the Kotlin code block.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview", // Use pro for better coding
    contents: prompt,
  });

  return response.text;
};
