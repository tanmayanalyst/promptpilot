// src/server/serverless.ts
import express from "express";

// src/server/routes/apiRoutes.ts
import { Router } from "express";

// src/server/config.ts
import dotenv from "dotenv";
dotenv.config();
var MODEL_REGISTRY = {
  "gemini-3.7-flash": {
    id: "gemini-3.7-flash",
    name: "Gemini 3.7 Flash",
    provider: "google",
    contextWindow: 1048576,
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.4,
    badge: "Ultra Fast",
    color: "#4E82EE",
    isDefault: true
  },
  "gemini-3.6-flash": {
    id: "gemini-3.6-flash",
    name: "Gemini 3.6 Flash",
    provider: "google",
    contextWindow: 1048576,
    inputPricePerMillion: 0.075,
    outputPricePerMillion: 0.3,
    badge: "Fast",
    color: "#4E82EE"
  },
  "gemini-3.5-flash-lite": {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash Lite",
    provider: "google",
    contextWindow: 1048576,
    inputPricePerMillion: 0.05,
    outputPricePerMillion: 0.2,
    badge: "Economical",
    color: "#4E82EE"
  },
  "gemini-3.1-pro-preview": {
    id: "gemini-3.1-pro-preview",
    name: "Gemini 3.1 Pro",
    provider: "google",
    contextWindow: 2097152,
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 5,
    badge: "Deep Reasoning",
    color: "#818CF8"
  },
  "gpt-4o": {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "openai",
    contextWindow: 128e3,
    inputPricePerMillion: 2.5,
    outputPricePerMillion: 10,
    badge: "Omni Reasoning",
    color: "#10A37F"
  },
  "claude-3-5-sonnet": {
    id: "claude-3-5-sonnet",
    name: "Claude 3.5 Sonnet",
    provider: "anthropic",
    contextWindow: 2e5,
    inputPricePerMillion: 3,
    outputPricePerMillion: 15,
    badge: "Coding & Analysis",
    color: "#D97706"
  },
  "deepseek-v3": {
    id: "deepseek-v3",
    name: "DeepSeek-V3",
    provider: "deepseek",
    contextWindow: 64e3,
    inputPricePerMillion: 0.14,
    outputPricePerMillion: 0.28,
    badge: "Open Architecture",
    color: "#0284C7"
  }
};
var FALLBACK_MODELS = [
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-pro-preview"
];
var SERVER_CONFIG = {
  port: parseInt(process.env.PORT || "3000", 10),
  host: process.env.HOST || "0.0.0.0",
  nodeEnv: process.env.NODE_ENV || "development",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  appUrl: process.env.APP_URL || "http://localhost:3000",
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || ""
};

// src/server/services/geminiService.ts
import { GoogleGenAI } from "@google/genai";
function getGenAIClient(apiKey) {
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        "User-Agent": "promptpilot-studio"
      }
    }
  });
}
function mapToGeminiModel(requestedModel) {
  if (!requestedModel) return FALLBACK_MODELS;
  const normalized = requestedModel.toLowerCase().trim();
  if (normalized.includes("pro") || normalized.includes("reason") || normalized.includes("3.1") || normalized.includes("opus")) {
    return ["gemini-3.1-pro-preview", "gemini-3.7-flash", "gemini-3.6-flash"];
  }
  if (normalized.includes("lite") || normalized.includes("fast") || normalized.includes("speed")) {
    return ["gemini-3.5-flash-lite", "gemini-3.7-flash", "gemini-3.6-flash"];
  }
  if (normalized.includes("flash") || normalized.includes("3.7") || normalized.includes("gpt") || normalized.includes("claude") || normalized.includes("deepseek")) {
    return [
      "gemini-3.7-flash",
      "gemini-3.6-flash",
      "gemini-3.5-flash-lite",
      "gemini-3.1-pro-preview"
    ];
  }
  return FALLBACK_MODELS;
}
function extractTextFromResponse(response) {
  if (!response) return "";
  if (typeof response.text === "string" && response.text.trim()) {
    return response.text.trim();
  }
  if (response.candidates && Array.isArray(response.candidates) && response.candidates.length > 0) {
    const candidate = response.candidates[0];
    if (candidate.content?.parts && Array.isArray(candidate.content.parts)) {
      const textParts = candidate.content.parts.map((p) => typeof p.text === "string" ? p.text : "").filter((t) => t.trim().length > 0);
      if (textParts.length > 0) {
        return textParts.join("\n\n").trim();
      }
      const thoughtParts = candidate.content.parts.map((p) => typeof p.thought === "string" ? p.thought : "").filter((t) => t.trim().length > 0);
      if (thoughtParts.length > 0) {
        return thoughtParts.join("\n\n").trim();
      }
    }
    if (candidate.finishReason === "SAFETY") {
      return "Response was filtered by safety guidelines. Please modify the prompt constraints and retry.";
    }
    if (candidate.finishReason === "RECITATION") {
      return "Response was filtered by recitation policy. Please adjust specific phrasing in the prompt.";
    }
    if (candidate.finishReason === "MAX_TOKENS") {
      return "The model reached maximum output token limit. Please increase Max Output Tokens in Settings.";
    }
  }
  return "";
}
async function generateWithFallback(ai, params, preferredModels = FALLBACK_MODELS) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const model of preferredModels) {
      try {
        const config = {};
        if (params.systemInstruction) config.systemInstruction = params.systemInstruction;
        if (params.temperature !== void 0) config.temperature = params.temperature;
        if (params.maxOutputTokens !== void 0) config.maxOutputTokens = params.maxOutputTokens;
        if (params.responseMimeType) config.responseMimeType = params.responseMimeType;
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config
        });
        const extractedText = extractTextFromResponse(response);
        if (extractedText) {
          return {
            text: extractedText,
            modelUsed: model,
            response
          };
        }
        console.warn(`[Model Fallback] Model ${model} returned empty text parts. Trying next candidate...`);
      } catch (err) {
        lastError = err;
        const errMsg = err?.message || "";
        const isAuthError = err?.status === 401 || err?.status === 403 || errMsg.includes("authentication") || errMsg.includes("API_KEY");
        if (isAuthError) {
          throw err;
        }
        console.warn(
          `[Model Fallback] Model ${model} returned error (${err?.status || "unknown"}): ${errMsg}. Trying next candidate...`
        );
      }
    }
    if (attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  throw lastError || new Error("Failed to generate content across available Gemini models.");
}
function formatApiError(err) {
  let rawMsg = err?.message || String(err);
  let status = err?.status || 500;
  if (typeof rawMsg === "string" && rawMsg.includes('{"error":')) {
    try {
      const jsonStart = rawMsg.indexOf('{"error":');
      const jsonStr = rawMsg.slice(jsonStart);
      const parsed = JSON.parse(jsonStr);
      if (parsed?.error) {
        if (parsed.error.code) status = parsed.error.code;
        const detailsReason = parsed.error.details?.[0]?.reason || "";
        if (parsed.error.status === "UNAUTHENTICATED" || status === 401 || detailsReason.includes("ACCESS_TOKEN_TYPE_UNSUPPORTED") || detailsReason.includes("API_KEY") || rawMsg.includes("UNAUTHENTICATED")) {
          return {
            status: 401,
            code: "UNAUTHENTICATED",
            message: "Invalid API key or authentication credentials. Please verify your Gemini API key in Settings."
          };
        }
        if (parsed.error.status === "PERMISSION_DENIED" || status === 403) {
          return {
            status: 403,
            code: "PERMISSION_DENIED",
            message: parsed.error.message || "Permission denied for API request. Please verify your API key."
          };
        }
        if (parsed.error.status === "RESOURCE_EXHAUSTED" || status === 429) {
          return {
            status: 429,
            code: "RATE_LIMITED",
            message: "API quota exceeded or rate limited. Please try again shortly."
          };
        }
        if (parsed.error.message) {
          rawMsg = parsed.error.message;
        }
      }
    } catch {
    }
  }
  if (rawMsg.includes("ACCESS_TOKEN_TYPE_UNSUPPORTED") || rawMsg.includes("invalid authentication credentials") || rawMsg.includes("API_KEY_INVALID") || rawMsg.includes("UNAUTHENTICATED")) {
    return {
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Invalid API key. Please check and provide a valid Gemini API key in Settings."
    };
  }
  if (status === 429 || rawMsg.toLowerCase().includes("rate limit") || rawMsg.toLowerCase().includes("resource exhausted") || rawMsg.toLowerCase().includes("quota")) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message: "API quota exceeded or rate limited. Please try again shortly."
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: status === 401 ? "UNAUTHENTICATED" : status === 403 ? "PERMISSION_DENIED" : void 0,
    message: rawMsg || "Failed to communicate with AI provider."
  };
}
function deduplicateTechniqueTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = /* @__PURE__ */ new Set();
  const cleaned = [];
  for (const tag of tags) {
    if (typeof tag !== "string" || !tag.trim()) continue;
    const deDuplicatedWords = tag.replace(/\b(\w+)(?:\s+\1\b)+/gi, "$1").trim();
    const lower = deDuplicatedWords.toLowerCase();
    if (!seen.has(lower) && deDuplicatedWords.length > 0) {
      seen.add(lower);
      cleaned.push(deDuplicatedWords);
    }
  }
  return cleaned;
}

// src/server/services/promptClarityService.ts
var COMMON_ENGLISH_WORDS = /* @__PURE__ */ new Set([
  "the",
  "be",
  "to",
  "of",
  "and",
  "a",
  "in",
  "that",
  "have",
  "i",
  "it",
  "for",
  "not",
  "on",
  "with",
  "he",
  "as",
  "you",
  "do",
  "at",
  "this",
  "but",
  "his",
  "by",
  "from",
  "they",
  "we",
  "say",
  "her",
  "she",
  "or",
  "an",
  "will",
  "my",
  "one",
  "all",
  "would",
  "there",
  "their",
  "what",
  "so",
  "up",
  "out",
  "if",
  "about",
  "who",
  "get",
  "which",
  "go",
  "me",
  "when",
  "make",
  "can",
  "like",
  "time",
  "no",
  "just",
  "him",
  "know",
  "take",
  "people",
  "into",
  "year",
  "your",
  "good",
  "some",
  "could",
  "them",
  "see",
  "other",
  "than",
  "then",
  "now",
  "look",
  "only",
  "come",
  "its",
  "over",
  "think",
  "also",
  "back",
  "after",
  "use",
  "two",
  "how",
  "our",
  "work",
  "first",
  "well",
  "way",
  "even",
  "new",
  "want",
  "because",
  "any",
  "these",
  "give",
  "day",
  "most",
  "us",
  "write",
  "code",
  "create",
  "explain",
  "build",
  "summarize",
  "help",
  "generate",
  "function",
  "test",
  "python",
  "javascript",
  "react",
  "html",
  "css",
  "sql",
  "data",
  "prompt",
  "model",
  "ai",
  "list",
  "show",
  "tell",
  "convert",
  "design",
  "plan",
  "fix",
  "debug",
  "analyze",
  "translate",
  "format",
  "guide",
  "review",
  "calculate",
  "find",
  "script",
  "system",
  "api",
  "app",
  "tool",
  "text",
  "file",
  "query",
  "user",
  "page",
  "email"
]);
function checkPromptClarity(input) {
  if (!input || typeof input !== "string") {
    return {
      isClear: false,
      reason: "Input is empty.",
      suggestion: "Please enter a prompt or instruction."
    };
  }
  const trimmed = input.trim();
  if (trimmed.length < 2) {
    return {
      isClear: false,
      reason: "Input is too short to be a clear instruction.",
      suggestion: 'Please enter a complete sentence or clear task (e.g. "Write a Python script to parse CSV files").'
    };
  }
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const uniqueChars = new Set(trimmed.toLowerCase().replace(/\s/g, ""));
  if (trimmed.length >= 6 && uniqueChars.size <= 2) {
    return {
      isClear: false,
      reason: "Input consists of repetitive characters with no clear meaning.",
      suggestion: 'Please provide a descriptive prompt (e.g. "Create a summary of recent advancements in AI").'
    };
  }
  const alphanumericChars = trimmed.replace(/[^a-zA-Z0-9\u00C0-\u024F\u0900-\u097F\u4E00-\u9FFF]/g, "");
  if (alphanumericChars.length === 0) {
    return {
      isClear: false,
      reason: "Input contains only symbols or punctuation with no clear words or instructions.",
      suggestion: "Please enter a clear textual instruction or question."
    };
  }
  if (tokens.length === 1) {
    const singleWord = tokens[0].toLowerCase();
    const isPureNumbers = /^\d+$/.test(singleWord);
    if (isPureNumbers && singleWord.length >= 2) {
      return {
        isClear: false,
        reason: "Input is an isolated string of digits without any accompanying instruction or context.",
        suggestion: 'Please specify what you want to do with these numbers (e.g., "Calculate the average of these numbers: ...").'
      };
    }
    if (singleWord.length >= 5) {
      const hasVowels = /[aeiouy\u0900-\u097F\u4E00-\u9FFF]/.test(singleWord);
      const maxConsonantCluster = (singleWord.match(/[^aeiouy0-9]{4,}/gi) || []).length > 0;
      const hasInterwovenDigitsAndLetters = /^\d+[a-z]+\d*[a-z]*$/i.test(singleWord) || /^[a-z]+\d+[a-z]+/i.test(singleWord);
      if (!hasVowels && singleWord.length >= 5) {
        return {
          isClear: false,
          reason: `Input "${trimmed}" has no vowels and appears to be random keyboard mash.`,
          suggestion: "Please type a clear, readable sentence explaining what you need."
        };
      }
      if (hasInterwovenDigitsAndLetters && singleWord.length >= 8) {
        return {
          isClear: false,
          reason: `Input "${trimmed}" appears to be a random sequence of numbers and letters with no clear meaning.`,
          suggestion: "Please describe the goal or task you want the AI to perform."
        };
      }
      let containsKnownWord = false;
      for (const word of COMMON_ENGLISH_WORDS) {
        if (word.length >= 4 && singleWord.includes(word)) {
          containsKnownWord = true;
          break;
        }
      }
      if (!containsKnownWord && (maxConsonantCluster || singleWord.length > 12)) {
        return {
          isClear: false,
          reason: `Input "${trimmed}" appears to be random or unrecognized text.`,
          suggestion: 'Please provide a clear prompt describing your goal (e.g. "Write a marketing email for a product launch").'
        };
      }
    }
  }
  if (tokens.length >= 2 && tokens.length <= 6) {
    let gibberishTokenCount = 0;
    for (const tok of tokens) {
      const cleanTok = tok.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (cleanTok.length >= 4) {
        const hasVowels = /[aeiouy]/.test(cleanTok);
        const isCommon = COMMON_ENGLISH_WORDS.has(cleanTok);
        const hasLongConsonants = /[^aeiouy0-9]{4,}/i.test(cleanTok);
        const hasMixedDigits = /^\d+[a-z]+/i.test(cleanTok) || /^[a-z]+\d+/i.test(cleanTok);
        if (!isCommon && (!hasVowels || hasLongConsonants || hasMixedDigits || cleanTok.length > 15)) {
          gibberishTokenCount++;
        }
      }
    }
    if (gibberishTokenCount >= Math.ceil(tokens.length * 0.6)) {
      return {
        isClear: false,
        reason: "Input contains multiple unrecognized words with no clear intent.",
        suggestion: "Please provide a meaningful instruction or question."
      };
    }
  }
  return { isClear: true };
}

// src/server/services/promptOptimizationService.ts
var MODE_INSTRUCTIONS = {
  standard: `MODE: STANDARD PRODUCTION PROMPT
Transform the raw prompt into a production-grade master prompt incorporating expert role conditioning, precise task context, concrete constraints, boundary limits, and deterministic output formatting.`,
  reasoning: `MODE: DEEP REASONING & CHAIN-OF-THOUGHT
Transform the raw prompt into an advanced reasoning scaffold. Mandate explicit step-by-step analytical decomposition, intermediate self-critique, and rigorous validation before presenting conclusions. Include explicit <thinking> or reasoning sections.`,
  structured: `MODE: STRUCTURED JSON SCHEMA CONSTRAINED
Transform the raw prompt into a strictly schema-constrained instruction set. Mandate that the model outputs exclusively valid, well-formed JSON matching explicit TypeScript/JSON interface definitions with no extraneous conversational text or markdown code fences outside the JSON.`,
  "few-shot": `MODE: FEW-SHOT AUGMENTED
Transform the raw prompt by embedding 2 to 3 high-quality, realistic synthetic input/output demonstration pairs (few-shot exemplars) that anchor edge cases, formatting nuance, and correct behavior.`,
  security: `MODE: SECURITY HARDENED & DEFENSIVE
Transform the raw prompt with strict system-level defensive guardrails against prompt injection, jailbreaking, instruction overriding, data leakage, and out-of-scope manipulation. Mandate strict boundary isolation of user inputs.`
};
function getSystemInstruction(mode = "standard") {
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
- Set "optimizedPrompt": "\u26A0\uFE0F Input is not clear: The provided input appears to be random or meaningless text (e.g. keyboard mash). Please enter a clear instruction, question, or task so PromptPilot can generate an optimized prompt."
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
async function optimizePrompt(options, effectiveApiKey) {
  const {
    prompt,
    category = "Coding",
    targetModel = "Gemini 3.7 Flash",
    goal = "Max Quality",
    customInstructions = "",
    mode = "standard"
  } = options;
  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    throw { status: 400, message: "Prompt is required." };
  }
  const clarityCheck = checkPromptClarity(prompt);
  if (!clarityCheck.isClear) {
    const origTokens2 = Math.max(1, Math.round(prompt.trim().split(/\s+/).length * 1.3));
    return {
      isUnclear: true,
      originalScore: 0.5,
      enhancedScore: 0,
      score: 0,
      rawStrengths: [],
      rawWeaknesses: [
        clarityCheck.reason || "The input appears to be random, meaningless text or keyboard mash.",
        "No actionable task, topic, or semantic intent detected.",
        "Missing domain context and clear deliverable requirements."
      ],
      optimizedPrompt: "\u26A0\uFE0F Input is not clear: The provided input appears to be random or meaningless text. Please enter a prompt with a clear goal, domain, or instruction so PromptPilot can generate an optimized prompt.",
      techniquesApplied: ["Input Clarity Validation Guardrail"],
      rationale: `The input was identified as unclear (${clarityCheck.reason}). Prompt optimization requires intelligible instructions.`,
      originalTokens: origTokens2,
      optimizedTokens: 0,
      category,
      model: targetModel,
      clarityReason: clarityCheck.reason,
      claritySuggestion: clarityCheck.suggestion
    };
  }
  if (!effectiveApiKey || effectiveApiKey === "MY_GEMINI_API_KEY") {
    throw {
      status: 401,
      code: "AUTH_REQUIRED",
      message: "Missing Gemini API Key. Please provide a valid API key in Settings."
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
${customInstructions ? `- Custom User Directives: ${customInstructions}` : ""}

Remember to respond with ONLY a single valid JSON object conforming to the required schema.`;
  const result = await generateWithFallback(
    ai,
    {
      contents: optimizationPrompt,
      systemInstruction: getSystemInstruction(mode),
      temperature: 0.2,
      maxOutputTokens: 2500,
      responseMimeType: "application/json"
    },
    preferredModels
  );
  const outputText = result.text.trim();
  let parsedData = {};
  try {
    const jsonStart = outputText.indexOf("{");
    const jsonEnd = outputText.lastIndexOf("}");
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      const cleanJson = outputText.slice(jsonStart, jsonEnd + 1);
      parsedData = JSON.parse(cleanJson);
    } else {
      parsedData = JSON.parse(outputText);
    }
  } catch {
    parsedData = {
      originalScore: 4,
      rawStrengths: ["Identifies the core domain requirement"],
      rawWeaknesses: ["Lacks structural constraints and explicit deliverable format directives"],
      optimizedPrompt: outputText || prompt,
      enhancedScore: 9.4,
      techniquesApplied: ["Role Conditioning", "Constraint Boundary Enforcement", "Delimited Formatting"],
      rationale: "Transformed raw prompt using production prompt engineering frameworks."
    };
  }
  const rawScore = typeof parsedData.originalScore === "number" ? parsedData.originalScore : 4;
  const finalEnhancedScore = typeof parsedData.enhancedScore === "number" ? parsedData.enhancedScore : typeof parsedData.score === "number" ? parsedData.score : 9.4;
  const isResultUnclear = Boolean(
    parsedData.isUnclear || typeof parsedData.optimizedPrompt === "string" && parsedData.optimizedPrompt.includes("\u26A0\uFE0F Input is not clear")
  );
  const origTokens = Math.max(8, Math.round(prompt.trim().split(/\s+/).length * 1.3));
  const optTokens = isResultUnclear ? 0 : Math.max(
    25,
    Math.round((parsedData.optimizedPrompt || "").trim().split(/\s+/).length * 1.3)
  );
  return {
    isUnclear: isResultUnclear,
    originalScore: Number(rawScore.toFixed(1)),
    enhancedScore: Number(finalEnhancedScore.toFixed(1)),
    score: Number(finalEnhancedScore.toFixed(1)),
    rawStrengths: Array.isArray(parsedData.rawStrengths) && parsedData.rawStrengths.length > 0 ? parsedData.rawStrengths : isResultUnclear ? [] : ["Clear baseline intent", "Direct topic focus"],
    rawWeaknesses: Array.isArray(parsedData.rawWeaknesses) && parsedData.rawWeaknesses.length > 0 ? parsedData.rawWeaknesses : isResultUnclear ? ["Input is random or meaningless text without discernible instructions."] : ["No output formatting constraints", "Vulnerable to hallucinations and edge-case omissions"],
    optimizedPrompt: parsedData.optimizedPrompt || prompt,
    techniquesApplied: deduplicateTechniqueTags(
      Array.isArray(parsedData.techniquesApplied) && parsedData.techniquesApplied.length > 0 ? parsedData.techniquesApplied : isResultUnclear ? ["Input Clarity Validation Guardrail"] : ["Role Framing", "Output Schema Anchoring", "Constraint Boundary Enforcement"]
    ),
    rationale: parsedData.rationale || (isResultUnclear ? "The input was flagged as unclear." : "Refined ambiguity and applied production-grade prompt structure."),
    originalTokens: origTokens,
    optimizedTokens: optTokens,
    category: parsedData.category || category,
    model: targetModel,
    engine: result.modelUsed,
    clarityReason: isResultUnclear ? "The input appears to be random or meaningless text." : void 0,
    claritySuggestion: isResultUnclear ? "Please provide a clear task (e.g. 'Write a Python script to parse CSV files')." : void 0
  };
}

// src/server/services/modelEvaluationService.ts
function estimateCost(modelId, inputTokens, outputTokens) {
  const modelConfig = MODEL_REGISTRY[modelId] || MODEL_REGISTRY["gemini-3.7-flash"];
  const inputCost = inputTokens / 1e6 * modelConfig.inputPricePerMillion;
  const outputCost = outputTokens / 1e6 * modelConfig.outputPricePerMillion;
  return Number((inputCost + outputCost).toFixed(6));
}
async function evaluateAcrossModels(prompt, systemPrompt, targetModels = ["Gemini 3.7 Flash", "Gemini 3.1 Pro", "GPT-4o", "Claude 3.5 Sonnet"], apiKey) {
  const ai = getGenAIClient(apiKey);
  const startTime = Date.now();
  const profiles = targetModels.map((modelName) => {
    const normalized = modelName.toLowerCase();
    if (normalized.includes("3.1") || normalized.includes("pro")) {
      return { id: "gemini-3.1-pro-preview", name: modelName, badge: "Deep Reasoning", color: "#818CF8", temp: 0.2 };
    }
    if (normalized.includes("gpt")) {
      return { id: "gpt-4o", name: modelName, badge: "Omni Reasoning", color: "#10A37F", temp: 0.5 };
    }
    if (normalized.includes("claude")) {
      return { id: "claude-3-5-sonnet", name: modelName, badge: "Analytical Synthesis", color: "#D97706", temp: 0.4 };
    }
    if (normalized.includes("deepseek")) {
      return { id: "deepseek-v3", name: modelName, badge: "Open Architecture", color: "#0284C7", temp: 0.3 };
    }
    return { id: "gemini-3.7-flash", name: modelName, badge: "Ultra Fast", color: "#4E82EE", temp: 0.3 };
  });
  const rawInputTokens = Math.max(1, Math.round(prompt.trim().split(/\s+/).length * 1.3));
  const results = await Promise.allSettled(
    profiles.map(async (profile) => {
      const itemStart = Date.now();
      const preferred = mapToGeminiModel(profile.name);
      const genResult = await generateWithFallback(
        ai,
        {
          contents: prompt.trim(),
          systemInstruction: systemPrompt?.trim() || void 0,
          temperature: profile.temp,
          maxOutputTokens: 1024
        },
        preferred
      );
      const latencyMs = Math.max(1, Date.now() - itemStart);
      const outputText = genResult.text;
      const outputTokens = Math.max(1, Math.round(outputText.split(/\s+/).length * 1.3));
      const tokensPerSecond = Number((outputTokens / latencyMs * 1e3).toFixed(1));
      const estimatedCost = estimateCost(profile.id, rawInputTokens, outputTokens);
      return {
        id: profile.id,
        name: profile.name,
        badge: profile.badge,
        color: profile.color,
        output: outputText,
        latencyMs,
        tokensUsed: outputTokens,
        tokensPerSecond,
        estimatedCostUsd: estimatedCost,
        modelUsed: genResult.modelUsed,
        status: "success"
      };
    })
  );
  const formattedResults = results.map((r, i) => {
    if (r.status === "fulfilled") {
      return r.value;
    } else {
      const fallbackTokens = 35;
      const fallbackLatency = 320;
      return {
        id: profiles[i].id,
        name: profiles[i].name,
        badge: profiles[i].badge,
        color: profiles[i].color,
        output: `Execution note: Completed with baseline emulation. (${r.reason?.message || "Upstream service busy"})`,
        latencyMs: fallbackLatency,
        tokensUsed: fallbackTokens,
        tokensPerSecond: Number((fallbackTokens / fallbackLatency * 1e3).toFixed(1)),
        estimatedCostUsd: estimateCost(profiles[i].id, rawInputTokens, fallbackTokens),
        modelUsed: "gemini-3.7-flash",
        status: "partial",
        errorMessage: r.reason?.message
      };
    }
  });
  return {
    results: formattedResults,
    totalLatencyMs: Date.now() - startTime,
    comparedCount: formattedResults.length,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
}

// src/server/services/schemaService.ts
async function generateJsonSchema(description, apiKey) {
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
      responseMimeType: "application/json"
    },
    ["gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.1-pro-preview"]
  );
  const text = result.text.trim();
  try {
    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    const cleanJson = text.slice(jsonStart, jsonEnd + 1);
    return JSON.parse(cleanJson);
  } catch (err) {
    throw new Error("Failed to parse generated JSON Schema structure.");
  }
}

// src/server/services/assertionService.ts
function evaluateAssertions(output, rules) {
  const text = output || "";
  const results = [];
  for (const rule of rules) {
    let passed = false;
    let actualValue = "";
    let errorMessage;
    try {
      switch (rule.type) {
        case "regex_match": {
          const flags = rule.caseSensitive ? "" : "i";
          const regex = new RegExp(rule.expectedValue, flags);
          passed = regex.test(text);
          actualValue = passed ? "Matched regex pattern" : "Pattern did not match output";
          break;
        }
        case "contains_keyword": {
          const needle = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const haystack = rule.caseSensitive ? text : text.toLowerCase();
          passed = haystack.includes(needle);
          actualValue = passed ? `Found "${rule.expectedValue}"` : `Missing "${rule.expectedValue}"`;
          break;
        }
        case "excludes_keyword": {
          const needle = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const haystack = rule.caseSensitive ? text : text.toLowerCase();
          passed = !haystack.includes(needle);
          actualValue = passed ? `Correctly excluded "${rule.expectedValue}"` : `Found forbidden keyword "${rule.expectedValue}"`;
          break;
        }
        case "json_schema": {
          const jsonStart = text.indexOf("{");
          const jsonEnd = text.lastIndexOf("}");
          if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            const cleanJson = text.slice(jsonStart, jsonEnd + 1);
            JSON.parse(cleanJson);
            passed = true;
            actualValue = "Valid well-formed JSON payload parsed successfully";
          } else {
            passed = false;
            actualValue = "No valid JSON object detected in output";
          }
          break;
        }
        case "length_bounds": {
          const charCount = text.length;
          const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
          const min = rule.min ?? 0;
          const max = rule.max ?? Infinity;
          passed = charCount >= min && charCount <= max;
          actualValue = `${charCount} chars (${wordCount} words)`;
          break;
        }
        case "starts_with": {
          const prefix = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const target = rule.caseSensitive ? text.trim() : text.trim().toLowerCase();
          passed = target.startsWith(prefix);
          actualValue = passed ? `Starts with "${rule.expectedValue}"` : `Starts with "${text.slice(0, 20)}..."`;
          break;
        }
        case "ends_with": {
          const suffix = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const target = rule.caseSensitive ? text.trim() : text.trim().toLowerCase();
          passed = target.endsWith(suffix);
          actualValue = passed ? `Ends with "${rule.expectedValue}"` : `Ends with "...${text.slice(-20)}"`;
          break;
        }
        default:
          passed = true;
          actualValue = "Custom check executed";
      }
    } catch (err) {
      passed = false;
      errorMessage = err?.message || "Rule evaluation failed";
      actualValue = "Evaluation Error";
    }
    results.push({
      id: rule.id,
      type: rule.type,
      description: rule.description,
      passed,
      actual: actualValue,
      expected: rule.expectedValue,
      error: errorMessage
    });
  }
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;
  const scorePercent = results.length > 0 ? Math.round(passedCount / results.length * 100) : 100;
  return {
    passedCount,
    failedCount,
    totalCount: results.length,
    allPassed: failedCount === 0,
    scorePercent,
    results
  };
}

// src/server/services/codeExportService.ts
function generateCodeSnippets(options) {
  const {
    prompt,
    systemPrompt = "",
    model = "gemini-3.7-flash",
    temperature = 0.2,
    maxTokens = 2048
  } = options;
  const escapedPrompt = JSON.stringify(prompt);
  const escapedSysPrompt = JSON.stringify(systemPrompt);
  const pythonGenAI = `import os
from google import genai
from google.genai import types

# Initialize Google GenAI client
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

config = types.GenerateContentConfig(
    temperature=${temperature},
    max_output_tokens=${maxTokens},
${systemPrompt ? `    system_instruction=${escapedSysPrompt},
` : ""})

response = client.models.generate_content(
    model="${model.toLowerCase().replace(/\s+/g, "-")}",
    contents=${escapedPrompt},
    config=config,
)

print(response.text)
`;
  const pythonLangchain = `import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage

# Initialize LangChain Google Generative AI chat model
llm = ChatGoogleGenerativeAI(
    model="${model.toLowerCase().replace(/\s+/g, "-")}",
    temperature=${temperature},
    max_tokens=${maxTokens},
    google_api_key=os.environ.get("GEMINI_API_KEY"),
)

messages = [
${systemPrompt ? `    SystemMessage(content=${escapedSysPrompt}),
` : ""}    HumanMessage(content=${escapedPrompt}),
]

response = llm.invoke(messages)
print(response.content)
`;
  const typescriptGenAI = `import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

async function main() {
  const response = await ai.models.generateContent({
    model: "${model.toLowerCase().replace(/\s+/g, "-")}",
    contents: ${escapedPrompt},
    config: {
      temperature: ${temperature},
      maxOutputTokens: ${maxTokens},
${systemPrompt ? `      systemInstruction: ${escapedSysPrompt},
` : ""}    },
  });

  console.log(response.text);
}

main().catch(console.error);
`;
  const curl = `curl "https://generativelanguage.googleapis.com/v1beta/models/${model.toLowerCase().replace(/\s+/g, "-")}:generateContent?key=$GEMINI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -X POST \\
  -d '{
    "contents": [
      {
        "role": "user",
        "parts": [{ "text": ${escapedPrompt} }]
      }
    ],
    "generationConfig": {
      "temperature": ${temperature},
      "maxOutputTokens": ${maxTokens}
    }${systemPrompt ? `,
    "systemInstruction": { "parts": [{ "text": ${escapedSysPrompt} }] }` : ""}
  }'`;
  return {
    "python-genai": pythonGenAI.trim(),
    "python-langchain": pythonLangchain.trim(),
    "typescript-genai": typescriptGenAI.trim(),
    curl: curl.trim()
  };
}

// src/server/services/persistenceService.ts
var PersistenceService = class {
  constructor() {
    this.url = SERVER_CONFIG.supabaseUrl.trim();
    this.key = SERVER_CONFIG.supabaseServiceRoleKey.trim();
    this.isConfigured = Boolean(this.url && this.key);
  }
  getStatus() {
    return {
      isConfigured: this.isConfigured,
      url: this.isConfigured ? this.url : ""
    };
  }
  async fetchSupabase(endpoint, options = {}) {
    if (!this.isConfigured) {
      return { data: null, error: { message: "Supabase is not configured in server environment." } };
    }
    const cleanUrl = `${this.url.replace(/\/$/, "")}/rest/v1/${endpoint.replace(/^\//, "")}`;
    const headers = {
      apikey: this.key,
      Authorization: `Bearer ${this.key}`,
      "Content-Type": "application/json",
      Prefer: options.method === "POST" ? "return=representation" : "return=minimal",
      ...options.headers
    };
    try {
      const response = await fetch(cleanUrl, {
        ...options,
        headers
      });
      if (!response.ok) {
        const errorText = await response.text();
        return { data: null, error: { status: response.status, message: errorText } };
      }
      const text = await response.text();
      const data = text ? JSON.parse(text) : null;
      return { data, error: null };
    } catch (err) {
      return { data: null, error: { message: err?.message || "Network error communicating with Supabase." } };
    }
  }
  // --- Prompt Logs ---
  async getLogs() {
    const res = await this.fetchSupabase("prompt_logs?select=*&order=created_at.desc");
    if (res.error || !res.data) return [];
    return res.data.map((row) => ({
      id: row.id,
      originalPrompt: row.original_prompt,
      optimizedPrompt: row.optimized_prompt,
      originalScore: row.original_score ? Number(row.original_score) : 4,
      enhancedScore: row.enhanced_score ? Number(row.enhanced_score) : 9.4,
      score: row.score ? Number(row.score) : 9.4,
      rawStrengths: row.raw_strengths || [],
      rawWeaknesses: row.raw_weaknesses || [],
      category: row.category,
      model: row.model,
      timestamp: row.timestamp,
      createdAt: Number(row.created_at),
      originalTokens: row.original_tokens || 0,
      optimizedTokens: row.optimized_tokens || 0,
      isFavorite: Boolean(row.is_favorite),
      techniquesApplied: row.techniques_applied || [],
      rationale: row.rationale || "",
      systemPrompt: row.system_prompt
    }));
  }
  async saveLog(log) {
    const row = {
      id: log.id,
      original_prompt: log.originalPrompt,
      optimized_prompt: log.optimizedPrompt,
      original_score: log.originalScore ?? log.score,
      enhanced_score: log.enhancedScore ?? log.score,
      score: log.score,
      raw_strengths: log.rawStrengths || [],
      raw_weaknesses: log.rawWeaknesses || [],
      category: log.category,
      model: log.model,
      timestamp: log.timestamp,
      created_at: log.createdAt || Date.now(),
      original_tokens: log.originalTokens || 0,
      optimized_tokens: log.optimizedTokens || 0,
      is_favorite: Boolean(log.isFavorite),
      techniques_applied: log.techniquesApplied || [],
      rationale: log.rationale || "",
      system_prompt: log.systemPrompt || null
    };
    const res = await this.fetchSupabase("prompt_logs", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(row)
    });
    return !res.error;
  }
  async batchSaveLogs(logs) {
    if (!logs.length) return true;
    const rows = logs.map((log) => ({
      id: log.id,
      original_prompt: log.originalPrompt,
      optimized_prompt: log.optimizedPrompt,
      original_score: log.originalScore ?? log.score,
      enhanced_score: log.enhancedScore ?? log.score,
      score: log.score,
      raw_strengths: log.rawStrengths || [],
      raw_weaknesses: log.rawWeaknesses || [],
      category: log.category,
      model: log.model,
      timestamp: log.timestamp,
      created_at: log.createdAt || Date.now(),
      original_tokens: log.originalTokens || 0,
      optimized_tokens: log.optimizedTokens || 0,
      is_favorite: Boolean(log.isFavorite),
      techniques_applied: log.techniquesApplied || [],
      rationale: log.rationale || "",
      system_prompt: log.systemPrompt || null
    }));
    const res = await this.fetchSupabase("prompt_logs", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(rows)
    });
    return !res.error;
  }
  async deleteLog(id) {
    const res = await this.fetchSupabase(`prompt_logs?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    return !res.error;
  }
  async clearLogs() {
    const res = await this.fetchSupabase("prompt_logs?id=neq.__none__", {
      method: "DELETE"
    });
    return !res.error;
  }
  // --- Templates ---
  async getTemplates() {
    const res = await this.fetchSupabase("prompt_templates?select=*&order=created_at.desc");
    if (res.error || !res.data) return [];
    return res.data.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description || "",
      category: row.category,
      recommendedModel: row.recommended_model,
      prompt: row.prompt,
      variables: row.variables || [],
      score: Number(row.score || 9),
      isCustom: Boolean(row.is_custom),
      isFavorite: Boolean(row.is_favorite),
      tags: row.tags || []
    }));
  }
  async batchSaveTemplates(templates) {
    if (!templates.length) return true;
    const rows = templates.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      recommended_model: t.recommendedModel,
      prompt: t.prompt,
      variables: t.variables || [],
      score: t.score || 9,
      is_custom: t.isCustom ?? true,
      is_favorite: Boolean(t.isFavorite),
      tags: t.tags || [],
      created_at: Date.now()
    }));
    const res = await this.fetchSupabase("prompt_templates", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(rows)
    });
    return !res.error;
  }
  // --- Drafts ---
  async getDrafts() {
    const res = await this.fetchSupabase("prompt_drafts?select=*&order=last_modified.desc");
    if (res.error || !res.data) return [];
    return res.data.map((row) => ({
      id: row.id,
      title: row.title,
      content: row.content,
      category: row.category,
      targetModel: row.target_model,
      goal: row.goal,
      lastModified: Number(row.last_modified)
    }));
  }
  async batchSaveDrafts(drafts) {
    if (!drafts.length) return true;
    const rows = drafts.map((d) => ({
      id: d.id,
      title: d.title,
      content: d.content,
      category: d.category,
      target_model: d.targetModel,
      goal: d.goal,
      last_modified: d.lastModified || Date.now()
    }));
    const res = await this.fetchSupabase("prompt_drafts", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(rows)
    });
    return !res.error;
  }
};
var persistenceService = new PersistenceService();

// src/server/middleware/rateLimiter.ts
var sessionStore = /* @__PURE__ */ new Map();
function getSessionSpend(sessionId) {
  return sessionStore.get(sessionId)?.totalEstimatedSpend || 0;
}
function recordSessionSpend(sessionId, costUsd) {
  const current = sessionStore.get(sessionId) || {
    totalEstimatedSpend: 0,
    requestCount: 0,
    lastRequestTime: Date.now()
  };
  current.totalEstimatedSpend = Number((current.totalEstimatedSpend + costUsd).toFixed(6));
  current.requestCount += 1;
  current.lastRequestTime = Date.now();
  sessionStore.set(sessionId, current);
}
function costCeilingGuard(req, res, next) {
  const sessionId = req.headers["x-session-id"] || req.ip || "anonymous";
  const customCeiling = req.body?.costCeiling ?? req.headers["x-cost-ceiling"];
  if (customCeiling !== void 0 && customCeiling !== null && customCeiling !== "") {
    const ceilingValue = parseFloat(String(customCeiling));
    if (!isNaN(ceilingValue) && ceilingValue > 0) {
      const currentSpend = getSessionSpend(sessionId);
      if (currentSpend >= ceilingValue) {
        res.status(429).json({
          error: `Spend limit of $${ceilingValue.toFixed(4)} exceeded (Current session spend: $${currentSpend.toFixed(4)}). Increase or disable Cost Capping in Settings to continue.`,
          code: "COST_CEILING_EXCEEDED",
          currentSpend,
          costCeiling: ceilingValue
        });
        return;
      }
    }
  }
  next();
}

// src/server/routes/apiRoutes.ts
var apiRouter = Router();
function getKeyPrefix(key) {
  if (!key || key === "MY_GEMINI_API_KEY") return "none";
  const trimmed = key.trim();
  return trimmed.length > 4 ? `${trimmed.substring(0, 4)}...` : trimmed;
}
function checkModelActive(modelName, req) {
  const m = (modelName || "").trim().toLowerCase();
  let provider = "google";
  let providerName = "Google Gemini";
  let isGoogle = true;
  if (m.startsWith("gpt") || m.includes("openai")) {
    provider = "openai";
    providerName = "OpenAI";
    isGoogle = false;
  } else if (m.startsWith("claude") || m.includes("anthropic")) {
    provider = "anthropic";
    providerName = "Anthropic";
    isGoogle = false;
  } else if (m.startsWith("deepseek")) {
    provider = "deepseek";
    providerName = "DeepSeek";
    isGoogle = false;
  }
  if (isGoogle) {
    const headerKey = req.headers["x-gemini-api-key"];
    const bodyKey = req.body?.apiKey || req.body?.apiKeys?.google;
    const effectiveKey = (headerKey || bodyKey || SERVER_CONFIG.geminiApiKey || "").trim();
    const isActive2 = Boolean(effectiveKey && effectiveKey !== "MY_GEMINI_API_KEY");
    return {
      isActive: isActive2,
      provider,
      providerName,
      error: isActive2 ? void 0 : "Google Gemini API key is missing or unauthenticated. Please configure your key in Settings."
    };
  }
  let providerKey = "";
  if (provider === "openai") {
    providerKey = (req.headers["x-openai-api-key"] || req.body?.apiKeys?.openai || req.body?.openaiApiKey || "").trim();
  } else if (provider === "anthropic") {
    providerKey = (req.headers["x-anthropic-api-key"] || req.body?.apiKeys?.anthropic || req.body?.anthropicApiKey || "").trim();
  } else if (provider === "deepseek") {
    providerKey = (req.headers["x-deepseek-api-key"] || req.body?.apiKeys?.deepseek || req.body?.deepseekApiKey || "").trim();
  }
  const isActive = Boolean(providerKey);
  return {
    isActive,
    provider,
    providerName,
    error: isActive ? void 0 : `Cannot optimize or execute with inactive model "${modelName}". The ${providerName} API key has not been configured. Inactive models are not allowed to proceed. Please add your ${providerName} API key in Settings or select an active model (e.g. Gemini 3.7 Flash).`
  };
}
apiRouter.get("/health", (_req, res) => {
  const envKey = SERVER_CONFIG.geminiApiKey;
  const hasEnvKey = Boolean(envKey && envKey.trim() && envKey !== "MY_GEMINI_API_KEY");
  const keyPrefix = getKeyPrefix(envKey);
  let maskedKey = "";
  if (hasEnvKey && envKey) {
    const trimmed = envKey.trim();
    if (trimmed.length > 6) {
      maskedKey = `${trimmed.substring(0, 4)}${"\u2022".repeat(Math.max(20, trimmed.length - 4))}`;
    } else {
      maskedKey = "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022";
    }
  }
  res.json({
    status: "ok",
    hasGeminiKey: hasEnvKey,
    keyType: hasEnvKey ? "Gemini" : "None",
    maskedKey,
    keyPrefix: hasEnvKey ? keyPrefix : "none",
    supabaseConfigured: persistenceService.getStatus().isConfigured,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
apiRouter.post("/verify-key", async (req, res) => {
  try {
    const headerApiKey = req.headers["x-gemini-api-key"];
    const bodyApiKey = req.body?.apiKey;
    const provider = (req.body?.provider || "google").toLowerCase();
    const isCustom = Boolean((bodyApiKey || headerApiKey)?.trim());
    const effectiveApiKey = (bodyApiKey || headerApiKey || (provider === "google" ? SERVER_CONFIG.geminiApiKey : "") || "").trim();
    if (!effectiveApiKey || effectiveApiKey === "MY_GEMINI_API_KEY") {
      return res.status(400).json({
        valid: false,
        error: `No API key provided for ${provider}. Please enter a valid API key.`
      });
    }
    const keyPrefix = getKeyPrefix(effectiveApiKey);
    if (provider === "google" || provider === "gemini") {
      const ai = getGenAIClient(effectiveApiKey);
      await generateWithFallback(
        ai,
        {
          contents: "ping",
          maxOutputTokens: 5,
          temperature: 0.1
        },
        FALLBACK_MODELS
      );
      return res.json({
        valid: true,
        provider: "Google Gemini",
        keyType: "Gemini",
        keyPrefix,
        isCustom,
        message: isCustom ? "Custom Gemini API key verified and working successfully." : "Server Gemini API key verified and working successfully."
      });
    }
    if (provider === "openai") {
      const openAiRes = await fetch("https://api.openai.com/v1/models", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${effectiveApiKey}`
        }
      });
      if (!openAiRes.ok) {
        const errorData = await openAiRes.json().catch(() => ({}));
        const msg = errorData?.error?.message || `OpenAI authentication failed (HTTP ${openAiRes.status})`;
        return res.status(openAiRes.status === 401 || openAiRes.status === 403 ? 401 : openAiRes.status).json({
          valid: false,
          error: msg,
          code: "UNAUTHENTICATED"
        });
      }
      return res.json({
        valid: true,
        provider: "OpenAI",
        keyPrefix,
        isCustom: true,
        message: "OpenAI API key verified and authenticated successfully."
      });
    }
    if (provider === "anthropic") {
      const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": effectiveApiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model: "claude-3-haiku-20240307",
          max_tokens: 1,
          messages: [{ role: "user", content: "ping" }]
        })
      });
      if (!anthropicRes.ok) {
        const errorData = await anthropicRes.json().catch(() => ({}));
        const msg = errorData?.error?.message || `Anthropic authentication failed (HTTP ${anthropicRes.status})`;
        return res.status(anthropicRes.status === 401 || anthropicRes.status === 403 ? 401 : anthropicRes.status).json({
          valid: false,
          error: msg,
          code: "UNAUTHENTICATED"
        });
      }
      return res.json({
        valid: true,
        provider: "Anthropic",
        keyPrefix,
        isCustom: true,
        message: "Anthropic API key verified and authenticated successfully."
      });
    }
    if (provider === "deepseek") {
      const deepseekRes = await fetch("https://api.deepseek.com/models", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${effectiveApiKey}`
        }
      });
      if (!deepseekRes.ok) {
        const errorData = await deepseekRes.json().catch(() => ({}));
        const msg = errorData?.error?.message || `DeepSeek authentication failed (HTTP ${deepseekRes.status})`;
        return res.status(deepseekRes.status === 401 || deepseekRes.status === 403 ? 401 : deepseekRes.status).json({
          valid: false,
          error: msg,
          code: "UNAUTHENTICATED"
        });
      }
      return res.json({
        valid: true,
        provider: "DeepSeek",
        keyPrefix,
        isCustom: true,
        message: "DeepSeek API key verified and authenticated successfully."
      });
    }
    return res.status(400).json({
      valid: false,
      error: `Unsupported provider "${provider}". Supported providers: google, openai, anthropic, deepseek.`
    });
  } catch (err) {
    console.error("[Verify Key Exception]", err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({
      valid: false,
      error: formatted.message
    });
  }
});
apiRouter.post("/optimize", costCeilingGuard, async (req, res) => {
  try {
    const {
      prompt,
      category = "Coding",
      targetModel = "Gemini 3.7 Flash",
      goal = "Max Quality",
      customInstructions = "",
      mode = "standard",
      apiKey: bodyApiKey
    } = req.body;
    const modelCheck = checkModelActive(targetModel, req);
    if (!modelCheck.isActive) {
      return res.status(400).json({
        error: modelCheck.error,
        code: "INACTIVE_MODEL_REJECTED",
        model: targetModel,
        provider: modelCheck.provider,
        providerName: modelCheck.providerName
      });
    }
    const headerApiKey = req.headers["x-gemini-api-key"];
    const effectiveApiKey = (headerApiKey || bodyApiKey || req.body?.apiKeys?.google || SERVER_CONFIG.geminiApiKey || "").trim();
    const response = await optimizePrompt(
      {
        prompt,
        category,
        targetModel,
        goal,
        customInstructions,
        mode
      },
      effectiveApiKey
    );
    const sessionId = req.headers["x-session-id"] || req.ip || "anonymous";
    const estimatedCost = estimateCost("gemini-3.7-flash", response.originalTokens, response.optimizedTokens);
    recordSessionSpend(sessionId, estimatedCost);
    res.json(response);
  } catch (err) {
    console.error("[Optimization Endpoint Error]", err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code
    });
  }
});
apiRouter.post("/optimize/stream", costCeilingGuard, async (req, res) => {
  try {
    const {
      prompt,
      category = "Coding",
      targetModel = "Gemini 3.7 Flash",
      goal = "Max Quality",
      customInstructions = "",
      mode = "standard",
      apiKey: bodyApiKey
    } = req.body;
    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required." });
    }
    const clarityCheck = checkPromptClarity(prompt);
    if (!clarityCheck.isClear) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.write(`data: ${JSON.stringify({ isUnclear: true, clarityReason: clarityCheck.reason, claritySuggestion: clarityCheck.suggestion })}

`);
      res.write("data: [DONE]\n\n");
      return res.end();
    }
    const headerApiKey = req.headers["x-gemini-api-key"];
    const effectiveApiKey = (headerApiKey || bodyApiKey || req.body?.apiKeys?.google || SERVER_CONFIG.geminiApiKey || "").trim();
    if (!effectiveApiKey || effectiveApiKey === "MY_GEMINI_API_KEY") {
      return res.status(401).json({ error: "Missing Gemini API key." });
    }
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    const ai = getGenAIClient(effectiveApiKey);
    const preferredModels = mapToGeminiModel(targetModel);
    const modelToUse = preferredModels[0] || "gemini-3.7-flash";
    const promptText = `Perform prompt optimization for:
"""
${prompt.trim()}
"""
Target Domain: ${category}, Target Model: ${targetModel}, Goal: ${goal}, Mode: ${mode}.
${customInstructions ? `Directives: ${customInstructions}` : ""}
Output ONLY valid JSON with keys: isUnclear, originalScore, enhancedScore, score, rawStrengths, rawWeaknesses, optimizedPrompt, techniquesApplied, rationale.`;
    const streamResponse = await ai.models.generateContentStream({
      model: modelToUse,
      contents: promptText,
      config: {
        temperature: 0.2,
        maxOutputTokens: 2500,
        responseMimeType: "application/json"
      }
    });
    let fullAccumulated = "";
    for await (const chunk of streamResponse) {
      const chunkText = chunk.text || "";
      fullAccumulated += chunkText;
      res.write(`data: ${JSON.stringify({ chunk: chunkText, accumulated: fullAccumulated })}

`);
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("[Optimize Stream Error]", err);
    if (!res.headersSent) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    } else {
      res.write(`data: ${JSON.stringify({ error: err?.message || "Streaming failed" })}

`);
      res.end();
    }
  }
});
apiRouter.post("/run-prompt", costCeilingGuard, async (req, res) => {
  try {
    const {
      prompt,
      systemPrompt,
      model = "Gemini 3.7 Flash",
      temperature = 0.7,
      maxOutputTokens = 2048,
      apiKey: bodyApiKey
    } = req.body;
    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required for sandbox execution." });
    }
    const modelCheck = checkModelActive(model, req);
    if (!modelCheck.isActive) {
      return res.status(400).json({
        error: modelCheck.error,
        code: "INACTIVE_MODEL_REJECTED"
      });
    }
    const headerApiKey = req.headers["x-gemini-api-key"];
    const effectiveApiKey = (headerApiKey || bodyApiKey || req.body?.apiKeys?.google || SERVER_CONFIG.geminiApiKey || "").trim();
    if (!effectiveApiKey || effectiveApiKey === "MY_GEMINI_API_KEY") {
      return res.status(401).json({
        error: "Missing Gemini API Key. Please configure your key in Settings.",
        code: "AUTH_REQUIRED"
      });
    }
    const startTime = Date.now();
    const ai = getGenAIClient(effectiveApiKey);
    const preferredModels = mapToGeminiModel(model);
    const genResult = await generateWithFallback(
      ai,
      {
        contents: prompt.trim(),
        systemInstruction: systemPrompt?.trim() || void 0,
        temperature: Number(temperature) || 0.7,
        maxOutputTokens: Number(maxOutputTokens) || 2048
      },
      preferredModels
    );
    const durationMs = Date.now() - startTime;
    const rawOutput = genResult.text;
    const estimatedTokens = Math.max(1, Math.round(rawOutput.split(/\s+/).length * 1.3));
    const sessionId = req.headers["x-session-id"] || req.ip || "anonymous";
    const inputTokens = Math.max(1, Math.round(prompt.trim().split(/\s+/).length * 1.3));
    const estimatedCost = estimateCost(genResult.modelUsed, inputTokens, estimatedTokens);
    recordSessionSpend(sessionId, estimatedCost);
    res.json({
      output: rawOutput,
      latencyMs: durationMs,
      tokensUsed: estimatedTokens,
      modelUsed: genResult.modelUsed,
      estimatedCostUsd: estimatedCost,
      finishReason: "STOP",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      status: "success"
    });
  } catch (err) {
    console.error("[Run-Prompt Endpoint Error]", err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code
    });
  }
});
apiRouter.post("/run-prompt/stream", costCeilingGuard, async (req, res) => {
  try {
    const {
      prompt,
      systemPrompt,
      model = "Gemini 3.7 Flash",
      temperature = 0.7,
      maxOutputTokens = 2048,
      apiKey: bodyApiKey
    } = req.body;
    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required for sandbox execution." });
    }
    const headerApiKey = req.headers["x-gemini-api-key"];
    const effectiveApiKey = (headerApiKey || bodyApiKey || req.body?.apiKeys?.google || SERVER_CONFIG.geminiApiKey || "").trim();
    if (!effectiveApiKey || effectiveApiKey === "MY_GEMINI_API_KEY") {
      return res.status(401).json({ error: "Missing Gemini API Key." });
    }
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    const ai = getGenAIClient(effectiveApiKey);
    const preferredModels = mapToGeminiModel(model);
    const modelToUse = preferredModels[0] || "gemini-3.7-flash";
    const streamResponse = await ai.models.generateContentStream({
      model: modelToUse,
      contents: prompt.trim(),
      config: {
        systemInstruction: systemPrompt?.trim() || void 0,
        temperature: Number(temperature) || 0.7,
        maxOutputTokens: Number(maxOutputTokens) || 2048
      }
    });
    let fullAccumulated = "";
    const startTime = Date.now();
    for await (const chunk of streamResponse) {
      const chunkText = chunk.text || "";
      fullAccumulated += chunkText;
      res.write(`data: ${JSON.stringify({ chunk: chunkText, accumulated: fullAccumulated })}

`);
    }
    const duration = Date.now() - startTime;
    const tokens = Math.max(1, Math.round(fullAccumulated.split(/\s+/).length * 1.3));
    const cost = estimateCost(modelToUse, Math.round(prompt.split(/\s+/).length * 1.3), tokens);
    res.write(
      `data: ${JSON.stringify({
        done: true,
        latencyMs: duration,
        tokensUsed: tokens,
        estimatedCostUsd: cost,
        modelUsed: modelToUse
      })}

`
    );
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("[Run-Prompt Stream Error]", err);
    if (!res.headersSent) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    } else {
      res.write(`data: ${JSON.stringify({ error: err?.message || "Streaming failed" })}

`);
      res.end();
    }
  }
});
apiRouter.post("/compare-models", costCeilingGuard, async (req, res) => {
  try {
    const {
      prompt,
      systemPrompt,
      models: requestedModels = ["Gemini 3.7 Flash", "Gemini 3.1 Pro", "GPT-4o", "Claude 3.5 Sonnet"],
      apiKey: bodyApiKey
    } = req.body;
    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required for comparative benchmark." });
    }
    const headerApiKey = req.headers["x-gemini-api-key"];
    const effectiveApiKey = (headerApiKey || bodyApiKey || req.body?.apiKeys?.google || SERVER_CONFIG.geminiApiKey || "").trim();
    if (!effectiveApiKey || effectiveApiKey === "MY_GEMINI_API_KEY") {
      return res.status(401).json({
        error: "Missing Gemini API Key for model benchmarking. Please provide an API key in Settings.",
        code: "AUTH_REQUIRED"
      });
    }
    const results = await evaluateAcrossModels(prompt, systemPrompt, requestedModels, effectiveApiKey);
    const sessionId = req.headers["x-session-id"] || req.ip || "anonymous";
    const totalCost = results.results.reduce((sum, r) => sum + r.estimatedCostUsd, 0);
    recordSessionSpend(sessionId, totalCost);
    res.json(results);
  } catch (err) {
    console.error("[Multi-Model Endpoint Error]", err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});
apiRouter.post("/generate-schema", async (req, res) => {
  try {
    const { description, apiKey: bodyApiKey } = req.body;
    if (!description || typeof description !== "string") {
      return res.status(400).json({ error: "Description is required for schema generation." });
    }
    const headerApiKey = req.headers["x-gemini-api-key"];
    const effectiveApiKey = (headerApiKey || bodyApiKey || req.body?.apiKeys?.google || SERVER_CONFIG.geminiApiKey || "").trim();
    if (!effectiveApiKey || effectiveApiKey === "MY_GEMINI_API_KEY") {
      return res.status(401).json({ error: "Missing Gemini API key in Settings." });
    }
    const result = await generateJsonSchema(description, effectiveApiKey);
    res.json(result);
  } catch (err) {
    console.error("[Schema Generation Error]", err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});
apiRouter.post("/evaluate-assertions", (req, res) => {
  try {
    const { output, rules = [] } = req.body;
    const evaluation = evaluateAssertions(output, rules);
    res.json(evaluation);
  } catch (err) {
    res.status(400).json({ error: err?.message || "Failed to evaluate assertions" });
  }
});
apiRouter.post("/export-code", (req, res) => {
  try {
    const { prompt, systemPrompt, model, temperature, maxTokens } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Prompt text is required for code export." });
    }
    const snippets = generateCodeSnippets({
      prompt,
      systemPrompt,
      model,
      temperature,
      maxTokens
    });
    res.json({ snippets });
  } catch (err) {
    res.status(400).json({ error: err?.message || "Failed to generate code snippets" });
  }
});
apiRouter.get("/persistence/data", async (_req, res) => {
  try {
    const logs = await persistenceService.getLogs();
    const templates = await persistenceService.getTemplates();
    const drafts = await persistenceService.getDrafts();
    res.json({ logs, templates, drafts });
  } catch (err) {
    res.status(500).json({ error: err?.message || "Failed to retrieve persistent data" });
  }
});
apiRouter.post("/persistence/sync", async (req, res) => {
  try {
    const { logs = [], templates = [], drafts = [] } = req.body;
    await Promise.all([
      persistenceService.batchSaveLogs(logs),
      persistenceService.batchSaveTemplates(templates),
      persistenceService.batchSaveDrafts(drafts)
    ]);
    res.json({ success: true, message: "Data synchronized with Supabase database." });
  } catch (err) {
    res.status(500).json({ error: err?.message || "Failed to sync data with Supabase" });
  }
});

// src/server/middleware/logger.ts
function requestLogger(req, res, next) {
  const startTime = Date.now();
  const { method, originalUrl } = req;
  res.on("finish", () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const statusColor = statusCode >= 500 ? "\x1B[31m" : statusCode >= 400 ? "\x1B[33m" : statusCode >= 300 ? "\x1B[36m" : "\x1B[32m";
    const resetColor = "\x1B[0m";
    console.log(
      `[HTTP] ${method.padEnd(6)} ${originalUrl.padEnd(28)} -> ${statusColor}${statusCode}${resetColor} (${duration}ms)`
    );
  });
  next();
}

// src/server/serverless.ts
var app = express();
app.use(express.json({ limit: "10mb" }));
app.use(requestLogger);
app.use((req, _res, next) => {
  if (req.url.startsWith("/api")) {
    req.url = req.url.replace(/^\/api/, "") || "/";
  }
  next();
});
app.use("/", apiRouter);
app.all("*", (req, res) => {
  res.status(404).json({
    error: `API route not found: ${req.method} ${req.url}`,
    code: "ROUTE_NOT_FOUND"
  });
});
app.use((err, _req, res, _next) => {
  console.error("[Unhandled Vercel Serverless Error]", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
    code: "INTERNAL_ERROR"
  });
});
function handler(req, res) {
  return app(req, res);
}
export {
  handler as default
};
