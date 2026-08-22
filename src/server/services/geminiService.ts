import { GoogleGenAI } from '@google/genai';
import { FALLBACK_MODELS } from '../config';

export function getGenAIClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'promptpilot-studio',
      },
    },
  });
}

export function mapToGeminiModel(requestedModel?: string): string[] {
  if (!requestedModel) return FALLBACK_MODELS;
  const normalized = requestedModel.toLowerCase().trim();

  if (
    normalized.includes('pro') ||
    normalized.includes('reason') ||
    normalized.includes('3.1') ||
    normalized.includes('opus')
  ) {
    return ['gemini-3.1-pro-preview', 'gemini-3.7-flash', 'gemini-3.6-flash'];
  }
  if (
    normalized.includes('lite') ||
    normalized.includes('fast') ||
    normalized.includes('speed')
  ) {
    return ['gemini-3.5-flash-lite', 'gemini-3.7-flash', 'gemini-3.6-flash'];
  }
  if (
    normalized.includes('flash') ||
    normalized.includes('3.7') ||
    normalized.includes('gpt') ||
    normalized.includes('claude') ||
    normalized.includes('deepseek')
  ) {
    return [
      'gemini-3.7-flash',
      'gemini-3.6-flash',
      'gemini-3.5-flash-lite',
      'gemini-3.1-pro-preview',
    ];
  }
  return FALLBACK_MODELS;
}

export function extractTextFromResponse(response: any): string {
  if (!response) return '';

  if (typeof response.text === 'string' && response.text.trim()) {
    return response.text.trim();
  }

  if (
    response.candidates &&
    Array.isArray(response.candidates) &&
    response.candidates.length > 0
  ) {
    const candidate = response.candidates[0];
    if (candidate.content?.parts && Array.isArray(candidate.content.parts)) {
      const textParts = candidate.content.parts
        .map((p: any) => (typeof p.text === 'string' ? p.text : ''))
        .filter((t: string) => t.trim().length > 0);

      if (textParts.length > 0) {
        return textParts.join('\n\n').trim();
      }

      const thoughtParts = candidate.content.parts
        .map((p: any) => (typeof p.thought === 'string' ? p.thought : ''))
        .filter((t: string) => t.trim().length > 0);

      if (thoughtParts.length > 0) {
        return thoughtParts.join('\n\n').trim();
      }
    }

    if (candidate.finishReason === 'SAFETY') {
      return 'Response was filtered by safety guidelines. Please modify the prompt constraints and retry.';
    }
    if (candidate.finishReason === 'RECITATION') {
      return 'Response was filtered by recitation policy. Please adjust specific phrasing in the prompt.';
    }
    if (candidate.finishReason === 'MAX_TOKENS') {
      return 'The model reached maximum output token limit. Please increase Max Output Tokens in Settings.';
    }
  }

  return '';
}

export async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: string | any[];
    systemInstruction?: string;
    temperature?: number;
    maxOutputTokens?: number;
    responseMimeType?: string;
  },
  preferredModels: string[] = FALLBACK_MODELS
): Promise<{ text: string; modelUsed: string; response: any }> {
  let lastError: any = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    for (const model of preferredModels) {
      try {
        const config: any = {};
        if (params.systemInstruction) config.systemInstruction = params.systemInstruction;
        if (params.temperature !== undefined) config.temperature = params.temperature;
        if (params.maxOutputTokens !== undefined) config.maxOutputTokens = params.maxOutputTokens;
        if (params.responseMimeType) config.responseMimeType = params.responseMimeType;

        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config,
        });

        const extractedText = extractTextFromResponse(response);

        if (extractedText) {
          return {
            text: extractedText,
            modelUsed: model,
            response,
          };
        }

        console.warn(`[Model Fallback] Model ${model} returned empty text parts. Trying next candidate...`);
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || '';
        const isAuthError =
          err?.status === 401 ||
          err?.status === 403 ||
          errMsg.includes('authentication') ||
          errMsg.includes('API_KEY');

        if (isAuthError) {
          throw err;
        }

        console.warn(
          `[Model Fallback] Model ${model} returned error (${err?.status || 'unknown'}): ${errMsg}. Trying next candidate...`
        );
      }
    }
    if (attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }

  throw lastError || new Error('Failed to generate content across available Gemini models.');
}

export function formatApiError(err: any): { message: string; status: number; code?: string } {
  let rawMsg = err?.message || String(err);
  let status = err?.status || 500;

  if (typeof rawMsg === 'string' && rawMsg.includes('{"error":')) {
    try {
      const jsonStart = rawMsg.indexOf('{"error":');
      const jsonStr = rawMsg.slice(jsonStart);
      const parsed = JSON.parse(jsonStr);
      if (parsed?.error) {
        if (parsed.error.code) status = parsed.error.code;
        const detailsReason = parsed.error.details?.[0]?.reason || '';

        if (
          parsed.error.status === 'UNAUTHENTICATED' ||
          status === 401 ||
          detailsReason.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
          detailsReason.includes('API_KEY') ||
          rawMsg.includes('UNAUTHENTICATED')
        ) {
          return {
            status: 401,
            code: 'UNAUTHENTICATED',
            message: 'Invalid API key or authentication credentials. Please verify your Gemini API key in Settings.',
          };
        }
        if (parsed.error.status === 'PERMISSION_DENIED' || status === 403) {
          return {
            status: 403,
            code: 'PERMISSION_DENIED',
            message: parsed.error.message || 'Permission denied for API request. Please verify your API key.',
          };
        }
        if (parsed.error.status === 'RESOURCE_EXHAUSTED' || status === 429) {
          return {
            status: 429,
            code: 'RATE_LIMITED',
            message: 'API quota exceeded or rate limited. Please try again shortly.',
          };
        }
        if (parsed.error.message) {
          rawMsg = parsed.error.message;
        }
      }
    } catch {
      // ignore JSON parse error
    }
  }

  if (
    rawMsg.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
    rawMsg.includes('invalid authentication credentials') ||
    rawMsg.includes('API_KEY_INVALID') ||
    rawMsg.includes('UNAUTHENTICATED')
  ) {
    return {
      status: 401,
      code: 'UNAUTHENTICATED',
      message: 'Invalid API key. Please check and provide a valid Gemini API key in Settings.',
    };
  }

  if (
    status === 429 ||
    rawMsg.toLowerCase().includes('rate limit') ||
    rawMsg.toLowerCase().includes('resource exhausted') ||
    rawMsg.toLowerCase().includes('quota')
  ) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'API quota exceeded or rate limited. Please try again shortly.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: status === 401 ? 'UNAUTHENTICATED' : status === 403 ? 'PERMISSION_DENIED' : undefined,
    message: rawMsg || 'Failed to communicate with AI provider.',
  };
}

/**
 * Deduplicates technique tags and cleans up duplicated words inside tags
 */
export function deduplicateTechniqueTags(tags: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const tag of tags) {
    if (typeof tag !== 'string' || !tag.trim()) continue;
    // Remove repeated consecutive words within the tag e.g. "Persona Persona Conditioning" -> "Persona Conditioning"
    const deDuplicatedWords = tag.replace(/\b(\w+)(?:\s+\1\b)+/gi, '$1').trim();
    const lower = deDuplicatedWords.toLowerCase();
    if (!seen.has(lower) && deDuplicatedWords.length > 0) {
      seen.add(lower);
      cleaned.push(deDuplicatedWords);
    }
  }

  return cleaned;
}
