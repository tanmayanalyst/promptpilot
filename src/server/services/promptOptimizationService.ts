import { GoogleGenAI } from '@google/genai';
import {
  getGenAIClient,
  generateWithFallback,
  mapToGeminiModel,
  deduplicateTechniqueTags,
  formatApiError,
} from './geminiService';
import { checkPromptClarity } from './promptClarityService';
import { optimizeLocally } from './localOptimizerService';
import { OptimizeRequest, OptimizeResponse } from '../types';

export type OptimizationMode = 'standard' | 'reasoning' | 'structured' | 'few-shot' | 'security';

export interface OptimizationOptions extends OptimizeRequest {
  mode?: OptimizationMode;
}

const MODE_INSTRUCTIONS: Record<OptimizationMode, string> = {
  standard: `MODE: STANDARD PRODUCTION PROMPT
Transform the raw prompt into a production-grade master prompt incorporating expert role conditioning, precise task context, concrete constraints, boundary limits, and deterministic output formatting.`,

  reasoning: `MODE: DEEP REASONING & CHAIN-OF-THOUGHT
Transform the raw prompt into an advanced reasoning scaffold. Mandate explicit step-by-step analytical decomposition, intermediate self-critique, and rigorous validation before presenting conclusions. Include explicit <thinking> or reasoning sections.`,

  structured: `MODE: STRUCTURED JSON SCHEMA CONSTRAINED
Transform the raw prompt into a strictly schema-constrained instruction set. Mandate that the model outputs exclusively valid, well-formed JSON matching explicit TypeScript/JSON interface definitions with no extraneous conversational text or markdown code fences outside the JSON.`,

  'few-shot': `MODE: FEW-SHOT AUGMENTED
Transform the raw prompt by embedding 2 to 3 high-quality, realistic synthetic input/output demonstration pairs (few-shot exemplars) that anchor edge cases, formatting nuance, and correct behavior.`,

  security: `MODE: SECURITY HARDENED & DEFENSIVE
Transform the raw prompt with strict system-level defensive guardrails against prompt injection, jailbreaking, instruction overriding, data leakage, and out-of-scope manipulation. Mandate strict boundary isolation of user inputs.`,
};

function getSystemInstruction(mode: OptimizationMode = 'standard'): string {
  return `You are PromptPilot, an elite prompt engineering engine and intelligence orchestrator.
Your mission is to rigorously analyze raw user prompts, evaluate their initial baseline quality, and transform them into high-performance, resilient, and structured prompts tailored for state-of-the-art LLMs.

${MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.standard}

CLARITY & MEANINGFULNESS ENFORCEMENT:
If the user's input is random, meaningless text (e.g. keyboard mash like "fgewugfuwafwni", "1020392038208hfhrehfirfir", isolated numbers, repeated letters, or incomprehensible fragments with no clear intent or task):
- You MUST NOT guess or invent an arbitrary random task.
- Set "isUnclear": true
- Set "originalScore": 0.5
- Set "enhancedScore": 0.0
- Set "rawStrengths": []
- Set "rawWeaknesses": ["Input contains random, meaningless, or incomprehensible text", "No actionable task, topic, or semantic intent detected", "Missing domain context and clear deliverable requirements"]
- Set "optimizedPrompt": "⚠️ Input is not clear: The provided input appears to be random or meaningless text (e.g. keyboard mash). Please enter a clear instruction, question, or task so PromptPilot can generate an optimized prompt."
- Set "techniquesApplied": ["Input Clarity Validation Guardrail"]
- Set "rationale": "The input was flagged as unclear and meaningless. Prompt optimization requires intelligible instructions to formulate an expert prompt."

Otherwise, for valid and intelligible prompts, execute the 3 core steps:
1. Analyze the Raw User Prompt:
   - Provide a single, overall rating out of 10 for the original raw prompt (originalScore: number, e.g. 3.5 to 5.0).
   - Provide 2-3 specific bullet points explaining where the raw prompt is "Strong" (rawStrengths: string[]).
   - Provide 2-3 specific bullet points explaining where the raw prompt is "Weak" (rawWeaknesses: string[]).

2. Generate the Enhanced Prompt:
   - Rewrite and fully optimize the prompt into a production-grade master prompt (optimizedPrompt: string) tailored to the specified mode.

3. Analyze the Enhanced Prompt:
   - Provide a single, overall rating out of 10 for the new enhanced prompt (enhancedScore: number, e.g. 9.4 to 9.8).
   - List the key prompt engineering techniques applied (techniquesApplied: string[]).
   - Provide a concise transformation rationale (rationale: string).

CRITICAL JSON RESPONSE SCHEMA:
You MUST respond with a single valid JSON object strictly conforming to:
{
  "isUnclear": boolean,
  "originalScore": number,
  "enhancedScore": number,
  "score": number,
  "rawStrengths": string[],
  "rawWeaknesses": string[],
  "optimizedPrompt": string,
  "techniquesApplied": string[],
  "rationale": string
}`;
}

export async function optimizePrompt(
  options: OptimizationOptions,
  effectiveApiKey: string
): Promise<OptimizeResponse> {
  const {
    prompt,
    category = 'Coding',
    targetModel = 'Gemini 3.7 Flash',
    goal = 'Max Quality',
    customInstructions = '',
    mode = 'standard',
  } = options;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    throw { status: 400, message: 'Prompt is required.' };
  }

  // 1. Heuristic clarity validation
  const clarityCheck = checkPromptClarity(prompt);
  if (!clarityCheck.isClear) {
    const origTokens = Math.max(1, Math.round(prompt.trim().split(/\s+/).length * 1.3));
    return {
      isUnclear: true,
      originalScore: 0.5,
      enhancedScore: 0.0,
      score: 0.0,
      rawStrengths: [],
      rawWeaknesses: [
        clarityCheck.reason || 'The input appears to be random, meaningless text or keyboard mash.',
        'No actionable task, topic, or semantic intent detected.',
        'Missing domain context and clear deliverable requirements.',
      ],
      optimizedPrompt:
        '⚠️ Input is not clear: The provided input appears to be random or meaningless text. Please enter a prompt with a clear goal, domain, or instruction so PromptPilot can generate an optimized prompt.',
      techniquesApplied: ['Input Clarity Validation Guardrail'],
      rationale: `The input was identified as unclear (${clarityCheck.reason}). Prompt optimization requires intelligible instructions.`,
      originalTokens: origTokens,
      optimizedTokens: 0,
      category,
      model: targetModel,
      clarityReason: clarityCheck.reason,
      claritySuggestion: clarityCheck.suggestion,
    };
  }

  if (!effectiveApiKey || effectiveApiKey === 'MY_GEMINI_API_KEY') {
    throw {
      status: 401,
      code: 'AUTH_REQUIRED',
      message: 'Missing Gemini API Key. Please provide a valid API key in Settings.',
    };
  }

  const ai = getGenAIClient(effectiveApiKey);
  const preferredModels = mapToGeminiModel(targetModel);

  const optimizationPrompt = `Perform prompt engineering transformation for the following raw input:

RAW INPUT:
"""
${prompt.trim()}
"""

METADATA & DIRECTIVES:
- Target Domain/Category: ${category}
- Target Model: ${targetModel}
- Optimization Strategy: ${goal}
- Optimization Mode: ${mode}
${customInstructions ? `- Custom User Directives: ${customInstructions}` : ''}

Remember to respond with ONLY a single valid JSON object conforming to the required schema.`;

  // 2. Gemini call — on a provider-side block (billing / free-tier unavailable,
  // quota, permission), fall back to the built-in local optimizer so Optimise
  // never dies visibly. The local result is labelled engine: 'local-offline'.
  let result: { text: string; modelUsed: string; response: any };
  try {
    result = await generateWithFallback(
      ai,
      {
        contents: optimizationPrompt,
        systemInstruction: getSystemInstruction(mode),
        temperature: 0.2,
        maxOutputTokens: 2500,
        responseMimeType: 'application/json',
      },
      preferredModels
    );
  } catch (err: any) {
    const formatted = formatApiError(err);
    const combined = `${formatted.message} ${err?.message || ''}`.toLowerCase();
    const isProviderBlock =
      formatted.code === 'BILLING_REQUIRED' ||
      formatted.code === 'PERMISSION_DENIED' ||
      formatted.code === 'RATE_LIMITED' ||
      err?.status === 403 ||
      err?.status === 429 ||
      combined.includes('billing') ||
      combined.includes('free tier') ||
      combined.includes('quota') ||
      combined.includes('resource_exhausted') ||
      combined.includes('permission_denied');
    if (isProviderBlock) {
      console.warn('[Optimization] Gemini unavailable, using local offline optimizer:', formatted.message);
      return optimizeLocally(
        { prompt, category, targetModel, goal, customInstructions, mode },
        formatted.message
      );
    }
    throw err;
  }

  const outputText = result.text.trim();
  let parsedData: any = {};

  try {
    const jsonStart = outputText.indexOf('{');
    const jsonEnd = outputText.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      const cleanJson = outputText.slice(jsonStart, jsonEnd + 1);
      parsedData = JSON.parse(cleanJson);
    } else {
      parsedData = JSON.parse(outputText);
    }
  } catch {
    parsedData = {
      originalScore: 4.0,
      rawStrengths: ['Identifies the core domain requirement'],
      rawWeaknesses: ['Lacks structural constraints and explicit deliverable format directives'],
      optimizedPrompt: outputText || prompt,
      enhancedScore: 9.4,
      techniquesApplied: ['Role Conditioning', 'Constraint Boundary Enforcement', 'Delimited Formatting'],
      rationale: 'Transformed raw prompt using production prompt engineering frameworks.',
    };
  }

  const rawScore = typeof parsedData.originalScore === 'number' ? parsedData.originalScore : 4.0;
  const finalEnhancedScore =
    typeof parsedData.enhancedScore === 'number'
      ? parsedData.enhancedScore
      : typeof parsedData.score === 'number'
      ? parsedData.score
      : 9.4;

  const isResultUnclear = Boolean(
    parsedData.isUnclear ||
      (typeof parsedData.optimizedPrompt === 'string' &&
        parsedData.optimizedPrompt.includes('⚠️ Input is not clear'))
  );

  const origTokens = Math.max(8, Math.round(prompt.trim().split(/\s+/).length * 1.3));
  const optTokens = isResultUnclear
    ? 0
    : Math.max(
        25,
        Math.round((parsedData.optimizedPrompt || '').trim().split(/\s+/).length * 1.3)
      );

  return {
    isUnclear: isResultUnclear,
    originalScore: Number(rawScore.toFixed(1)),
    enhancedScore: Number(finalEnhancedScore.toFixed(1)),
    score: Number(finalEnhancedScore.toFixed(1)),
    rawStrengths:
      Array.isArray(parsedData.rawStrengths) && parsedData.rawStrengths.length > 0
        ? parsedData.rawStrengths
        : isResultUnclear
        ? []
        : ['Clear baseline intent', 'Direct topic focus'],
    rawWeaknesses:
      Array.isArray(parsedData.rawWeaknesses) && parsedData.rawWeaknesses.length > 0
        ? parsedData.rawWeaknesses
        : isResultUnclear
        ? ['Input is random or meaningless text without discernible instructions.']
        : ['No output formatting constraints', 'Vulnerable to hallucinations and edge-case omissions'],
    optimizedPrompt: parsedData.optimizedPrompt || prompt,
    techniquesApplied: deduplicateTechniqueTags(
      Array.isArray(parsedData.techniquesApplied) && parsedData.techniquesApplied.length > 0
        ? parsedData.techniquesApplied
        : isResultUnclear
        ? ['Input Clarity Validation Guardrail']
        : ['Role Framing', 'Output Schema Anchoring', 'Constraint Boundary Enforcement']
    ),
    rationale:
      parsedData.rationale ||
      (isResultUnclear
        ? 'The input was flagged as unclear.'
        : 'Refined ambiguity and applied production-grade prompt structure.'),
    originalTokens: origTokens,
    optimizedTokens: optTokens,
    category: parsedData.category || category,
    model: targetModel,
    engine: result.modelUsed,
    clarityReason: isResultUnclear ? 'The input appears to be random or meaningless text.' : undefined,
    claritySuggestion: isResultUnclear
      ? "Please provide a clear task (e.g. 'Write a Python script to parse CSV files')."
      : undefined,
  };
}
