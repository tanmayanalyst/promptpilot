import { GoogleGenAI } from '@google/genai';
import { getGenAIClient, generateWithFallback, formatApiError } from './geminiService';

export interface GenerateSchemaRequest {
  description: string;
  category?: string;
  apiKey?: string;
}

export interface GeneratedSchemaResponse {
  name: string;
  description: string;
  schema: Record<string, any>;
  typescriptDefinition: string;
  sampleJson: Record<string, any>;
}

export async function generateJsonSchema(
  description: string,
  apiKey: string
): Promise<GeneratedSchemaResponse> {
  const ai = getGenAIClient(apiKey);

  const prompt = `Generate a comprehensive JSON Schema and corresponding TypeScript Interface for the following requirements:

REQUIREMENTS:
"""
${description.trim()}
"""

You MUST respond with a single valid JSON object strictly conforming to this schema:
{
  "name": "SchemaName",
  "description": "Short summary of what this schema represents",
  "schema": {
    "type": "object",
    "properties": {
      "fieldName": { "type": "string", "description": "..." }
    },
    "required": ["fieldName"]
  },
  "typescriptDefinition": "export interface SchemaName {\\n  fieldName: string;\\n}",
  "sampleJson": {
    "fieldName": "example value"
  }
}`;

  const systemInstruction = `You are an expert JSON Schema and TypeScript type architect. Produce production-grade, strictly valid JSON Schema Draft-07 schemas. Output ONLY valid JSON.`;

  const result = await generateWithFallback(
    ai,
    {
      contents: prompt,
      systemInstruction,
      temperature: 0.1,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
    },
    ['gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.1-pro-preview']
  );

  const text = result.text.trim();
  try {
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    const cleanJson = text.slice(jsonStart, jsonEnd + 1);
    return JSON.parse(cleanJson);
  } catch (err: any) {
    throw new Error('Failed to parse generated JSON Schema structure.');
  }
}
