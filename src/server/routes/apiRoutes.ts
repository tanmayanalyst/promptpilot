import { Router, Request, Response } from 'express';
import { SERVER_CONFIG, FALLBACK_MODELS } from '../config';
import {
  getGenAIClient,
  generateWithFallback,
  mapToGeminiModel,
  formatApiError,
} from '../services/geminiService';
import { optimizePrompt, OptimizationMode } from '../services/promptOptimizationService';
import { evaluateAcrossModels, estimateCost } from '../services/modelEvaluationService';
import { generateJsonSchema } from '../services/schemaService';
import { evaluateAssertions, AssertionRule } from '../services/assertionService';
import { generateCodeSnippets } from '../services/codeExportService';
import { persistenceService } from '../services/persistenceService';
import { costCeilingGuard, recordSessionSpend } from '../middleware/rateLimiter';
import { checkPromptClarity } from '../services/promptClarityService';

export const apiRouter = Router();

function getKeyPrefix(key?: string): string {
  if (!key || key === 'MY_GEMINI_API_KEY') return 'none';
  const trimmed = key.trim();
  return trimmed.length > 4 ? `${trimmed.substring(0, 4)}...` : trimmed;
}

function checkModelActive(
  modelName: string,
  req: Request
): { isActive: boolean; provider: string; providerName: string; error?: string } {
  const m = (modelName || '').trim().toLowerCase();
  let provider = 'google';
  let providerName = 'Google Gemini';
  let isGoogle = true;

  if (m.startsWith('gpt') || m.includes('openai')) {
    provider = 'openai';
    providerName = 'OpenAI';
    isGoogle = false;
  } else if (m.startsWith('claude') || m.includes('anthropic')) {
    provider = 'anthropic';
    providerName = 'Anthropic';
    isGoogle = false;
  } else if (m.startsWith('deepseek')) {
    provider = 'deepseek';
    providerName = 'DeepSeek';
    isGoogle = false;
  }

  if (isGoogle) {
    const headerKey = req.headers['x-gemini-api-key'] as string | undefined;
    const bodyKey = req.body?.apiKey || req.body?.apiKeys?.google;
    const effectiveKey = (headerKey || bodyKey || SERVER_CONFIG.geminiApiKey || '').trim();
    const isActive = Boolean(effectiveKey && effectiveKey !== 'MY_GEMINI_API_KEY');
    return {
      isActive,
      provider,
      providerName,
      error: isActive
        ? undefined
        : 'Google Gemini API key is missing or unauthenticated. Please configure your key in Settings.',
    };
  }

  let providerKey = '';
  if (provider === 'openai') {
    providerKey = (
      (req.headers['x-openai-api-key'] as string) ||
      req.body?.apiKeys?.openai ||
      req.body?.openaiApiKey ||
      ''
    ).trim();
  } else if (provider === 'anthropic') {
    providerKey = (
      (req.headers['x-anthropic-api-key'] as string) ||
      req.body?.apiKeys?.anthropic ||
      req.body?.anthropicApiKey ||
      ''
    ).trim();
  } else if (provider === 'deepseek') {
    providerKey = (
      (req.headers['x-deepseek-api-key'] as string) ||
      req.body?.apiKeys?.deepseek ||
      req.body?.deepseekApiKey ||
      ''
    ).trim();
  }

  const isActive = Boolean(providerKey);
  return {
    isActive,
    provider,
    providerName,
    error: isActive
      ? undefined
      : `Cannot optimize or execute with inactive model "${modelName}". The ${providerName} API key has not been configured. Inactive models are not allowed to proceed. Please add your ${providerName} API key in Settings or select an active model (e.g. Gemini 3.7 Flash).`,
  };
}

// 1. GET /api/health
apiRouter.get('/health', (_req: Request, res: Response) => {
  const envKey = SERVER_CONFIG.geminiApiKey;
  const hasEnvKey = Boolean(envKey && envKey.trim() && envKey !== 'MY_GEMINI_API_KEY');
  const keyPrefix = getKeyPrefix(envKey);

  let maskedKey = '';
  if (hasEnvKey && envKey) {
    const trimmed = envKey.trim();
    if (trimmed.length > 6) {
      maskedKey = `${trimmed.substring(0, 4)}${'•'.repeat(Math.max(20, trimmed.length - 4))}`;
    } else {
      maskedKey = '••••••••••••••••••••';
    }
  }

  res.json({
    status: 'ok',
    hasGeminiKey: hasEnvKey,
    keyType: hasEnvKey ? 'Gemini' : 'None',
    maskedKey,
    keyPrefix: hasEnvKey ? keyPrefix : 'none',
    supabaseConfigured: persistenceService.getStatus().isConfigured,
    timestamp: new Date().toISOString(),
  });
});

// 2. POST /api/verify-key
apiRouter.post('/verify-key', async (req: Request, res: Response) => {
  try {
    const headerApiKey = req.headers['x-gemini-api-key'] as string | undefined;
    const bodyApiKey = req.body?.apiKey as string | undefined;
    const provider = (req.body?.provider || 'google').toLowerCase();
    const isCustom = Boolean((bodyApiKey || headerApiKey)?.trim());
    const effectiveApiKey = (
      bodyApiKey ||
      headerApiKey ||
      (provider === 'google' ? SERVER_CONFIG.geminiApiKey : '') ||
      ''
    ).trim();

    if (!effectiveApiKey || effectiveApiKey === 'MY_GEMINI_API_KEY') {
      return res.status(400).json({
        valid: false,
        error: `No API key provided for ${provider}. Please enter a valid API key.`,
      });
    }

    const keyPrefix = getKeyPrefix(effectiveApiKey);

    if (provider === 'google' || provider === 'gemini') {
      const ai = getGenAIClient(effectiveApiKey);
      await generateWithFallback(
        ai,
        {
          contents: 'ping',
          maxOutputTokens: 5,
          temperature: 0.1,
        },
        FALLBACK_MODELS
      );

      return res.json({
        valid: true,
        provider: 'Google Gemini',
        keyType: 'Gemini',
        keyPrefix,
        isCustom,
        message: isCustom
          ? 'Custom Gemini API key verified and working successfully.'
          : 'Server Gemini API key verified and working successfully.',
      });
    }

    if (provider === 'openai') {
      const openAiRes = await fetch('https://api.openai.com/v1/models', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${effectiveApiKey}`,
        },
      });

      if (!openAiRes.ok) {
        const errorData: any = await openAiRes.json().catch(() => ({}));
        const msg = errorData?.error?.message || `OpenAI authentication failed (HTTP ${openAiRes.status})`;
        return res.status(openAiRes.status === 401 || openAiRes.status === 403 ? 401 : openAiRes.status).json({
          valid: false,
          error: msg,
          code: 'UNAUTHENTICATED',
        });
      }

      return res.json({
        valid: true,
        provider: 'OpenAI',
        keyPrefix,
        isCustom: true,
        message: 'OpenAI API key verified and authenticated successfully.',
      });
    }

    if (provider === 'anthropic') {
      const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': effectiveApiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 1,
          messages: [{ role: 'user', content: 'ping' }],
        }),
      });

      if (!anthropicRes.ok) {
        const errorData: any = await anthropicRes.json().catch(() => ({}));
        const msg = errorData?.error?.message || `Anthropic authentication failed (HTTP ${anthropicRes.status})`;
        return res.status(anthropicRes.status === 401 || anthropicRes.status === 403 ? 401 : anthropicRes.status).json({
          valid: false,
          error: msg,
          code: 'UNAUTHENTICATED',
        });
      }

      return res.json({
        valid: true,
        provider: 'Anthropic',
        keyPrefix,
        isCustom: true,
        message: 'Anthropic API key verified and authenticated successfully.',
      });
    }

    if (provider === 'deepseek') {
      const deepseekRes = await fetch('https://api.deepseek.com/models', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${effectiveApiKey}`,
        },
      });

      if (!deepseekRes.ok) {
        const errorData: any = await deepseekRes.json().catch(() => ({}));
        const msg = errorData?.error?.message || `DeepSeek authentication failed (HTTP ${deepseekRes.status})`;
        return res.status(deepseekRes.status === 401 || deepseekRes.status === 403 ? 401 : deepseekRes.status).json({
          valid: false,
          error: msg,
          code: 'UNAUTHENTICATED',
        });
      }

      return res.json({
        valid: true,
        provider: 'DeepSeek',
        keyPrefix,
        isCustom: true,
        message: 'DeepSeek API key verified and authenticated successfully.',
      });
    }

    return res.status(400).json({
      valid: false,
      error: `Unsupported provider "${provider}". Supported providers: google, openai, anthropic, deepseek.`,
    });
  } catch (err: any) {
    console.error('[Verify Key Exception]', err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({
      valid: false,
      error: formatted.message,
    });
  }
});

// 3. POST /api/optimize
apiRouter.post('/optimize', costCeilingGuard, async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      category = 'Coding',
      targetModel = 'Gemini 3.7 Flash',
      goal = 'Max Quality',
      customInstructions = '',
      mode = 'standard',
      apiKey: bodyApiKey,
    } = req.body;

    const modelCheck = checkModelActive(targetModel, req);
    if (!modelCheck.isActive) {
      return res.status(400).json({
        error: modelCheck.error,
        code: 'INACTIVE_MODEL_REJECTED',
        model: targetModel,
        provider: modelCheck.provider,
        providerName: modelCheck.providerName,
      });
    }

    const headerApiKey = req.headers['x-gemini-api-key'] as string | undefined;
    const effectiveApiKey = (
      headerApiKey ||
      bodyApiKey ||
      req.body?.apiKeys?.google ||
      SERVER_CONFIG.geminiApiKey ||
      ''
    ).trim();

    const response = await optimizePrompt(
      {
        prompt,
        category,
        targetModel,
        goal,
        customInstructions,
        mode: mode as OptimizationMode,
      },
      effectiveApiKey
    );

    const sessionId = (req.headers['x-session-id'] as string) || req.ip || 'anonymous';
    const estimatedCost = estimateCost('gemini-3.7-flash', response.originalTokens, response.optimizedTokens);
    recordSessionSpend(sessionId, estimatedCost);

    res.json(response);
  } catch (err: any) {
    console.error('[Optimization Endpoint Error]', err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
    });
  }
});

// 3b. POST /api/optimize/stream (Server-Sent Events streaming over POST)
apiRouter.post('/optimize/stream', costCeilingGuard, async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      category = 'Coding',
      targetModel = 'Gemini 3.7 Flash',
      goal = 'Max Quality',
      customInstructions = '',
      mode = 'standard',
      apiKey: bodyApiKey,
    } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const clarityCheck = checkPromptClarity(prompt);
    if (!clarityCheck.isClear) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.write(`data: ${JSON.stringify({ isUnclear: true, clarityReason: clarityCheck.reason, claritySuggestion: clarityCheck.suggestion })}\n\n`);
      res.write('data: [DONE]\n\n');
      return res.end();
    }

    const headerApiKey = req.headers['x-gemini-api-key'] as string | undefined;
    const effectiveApiKey = (
      headerApiKey ||
      bodyApiKey ||
      req.body?.apiKeys?.google ||
      SERVER_CONFIG.geminiApiKey ||
      ''
    ).trim();

    if (!effectiveApiKey || effectiveApiKey === 'MY_GEMINI_API_KEY') {
      return res.status(401).json({ error: 'Missing Gemini API key.' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const ai = getGenAIClient(effectiveApiKey);
    const preferredModels = mapToGeminiModel(targetModel);
    const modelToUse = preferredModels[0] || 'gemini-3.7-flash';

    const promptText = `Perform prompt optimization for:
"""
${prompt.trim()}
"""
Target Domain: ${category}, Target Model: ${targetModel}, Goal: ${goal}, Mode: ${mode}.
${customInstructions ? `Directives: ${customInstructions}` : ''}
Output ONLY valid JSON with keys: isUnclear, originalScore, enhancedScore, score, rawStrengths, rawWeaknesses, optimizedPrompt, techniquesApplied, rationale.`;

    const streamResponse = await ai.models.generateContentStream({
      model: modelToUse,
      contents: promptText,
      config: {
        temperature: 0.2,
        maxOutputTokens: 2500,
        responseMimeType: 'application/json',
      },
    });

    let fullAccumulated = '';
    for await (const chunk of streamResponse) {
      const chunkText = chunk.text || '';
      fullAccumulated += chunkText;
      res.write(`data: ${JSON.stringify({ chunk: chunkText, accumulated: fullAccumulated })}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err: any) {
    console.error('[Optimize Stream Error]', err);
    if (!res.headersSent) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    } else {
      res.write(`data: ${JSON.stringify({ error: err?.message || 'Streaming failed' })}\n\n`);
      res.end();
    }
  }
});

// 4. POST /api/run-prompt
apiRouter.post('/run-prompt', costCeilingGuard, async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      systemPrompt,
      model = 'Gemini 3.7 Flash',
      temperature = 0.7,
      maxOutputTokens = 2048,
      apiKey: bodyApiKey,
    } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required for sandbox execution.' });
    }

    const modelCheck = checkModelActive(model, req);
    if (!modelCheck.isActive) {
      return res.status(400).json({
        error: modelCheck.error,
        code: 'INACTIVE_MODEL_REJECTED',
      });
    }

    const headerApiKey = req.headers['x-gemini-api-key'] as string | undefined;
    const effectiveApiKey = (
      headerApiKey ||
      bodyApiKey ||
      req.body?.apiKeys?.google ||
      SERVER_CONFIG.geminiApiKey ||
      ''
    ).trim();

    if (!effectiveApiKey || effectiveApiKey === 'MY_GEMINI_API_KEY') {
      return res.status(401).json({
        error: 'Missing Gemini API Key. Please configure your key in Settings.',
        code: 'AUTH_REQUIRED',
      });
    }

    const startTime = Date.now();
    const ai = getGenAIClient(effectiveApiKey);
    const preferredModels = mapToGeminiModel(model);

    const genResult = await generateWithFallback(
      ai,
      {
        contents: prompt.trim(),
        systemInstruction: systemPrompt?.trim() || undefined,
        temperature: Number(temperature) || 0.7,
        maxOutputTokens: Number(maxOutputTokens) || 2048,
      },
      preferredModels
    );

    const durationMs = Date.now() - startTime;
    const rawOutput = genResult.text;
    const estimatedTokens = Math.max(1, Math.round(rawOutput.split(/\s+/).length * 1.3));

    const sessionId = (req.headers['x-session-id'] as string) || req.ip || 'anonymous';
    const inputTokens = Math.max(1, Math.round(prompt.trim().split(/\s+/).length * 1.3));
    const estimatedCost = estimateCost(genResult.modelUsed, inputTokens, estimatedTokens);
    recordSessionSpend(sessionId, estimatedCost);

    res.json({
      output: rawOutput,
      latencyMs: durationMs,
      tokensUsed: estimatedTokens,
      modelUsed: genResult.modelUsed,
      estimatedCostUsd: estimatedCost,
      finishReason: 'STOP',
      timestamp: new Date().toISOString(),
      status: 'success',
    });
  } catch (err: any) {
    console.error('[Run-Prompt Endpoint Error]', err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
    });
  }
});

// 4b. POST /api/run-prompt/stream (SSE streaming test runner)
apiRouter.post('/run-prompt/stream', costCeilingGuard, async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      systemPrompt,
      model = 'Gemini 3.7 Flash',
      temperature = 0.7,
      maxOutputTokens = 2048,
      apiKey: bodyApiKey,
    } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required for sandbox execution.' });
    }

    const headerApiKey = req.headers['x-gemini-api-key'] as string | undefined;
    const effectiveApiKey = (
      headerApiKey ||
      bodyApiKey ||
      req.body?.apiKeys?.google ||
      SERVER_CONFIG.geminiApiKey ||
      ''
    ).trim();

    if (!effectiveApiKey || effectiveApiKey === 'MY_GEMINI_API_KEY') {
      return res.status(401).json({ error: 'Missing Gemini API Key.' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const ai = getGenAIClient(effectiveApiKey);
    const preferredModels = mapToGeminiModel(model);
    const modelToUse = preferredModels[0] || 'gemini-3.7-flash';

    const streamResponse = await ai.models.generateContentStream({
      model: modelToUse,
      contents: prompt.trim(),
      config: {
        systemInstruction: systemPrompt?.trim() || undefined,
        temperature: Number(temperature) || 0.7,
        maxOutputTokens: Number(maxOutputTokens) || 2048,
      },
    });

    let fullAccumulated = '';
    const startTime = Date.now();

    for await (const chunk of streamResponse) {
      const chunkText = chunk.text || '';
      fullAccumulated += chunkText;
      res.write(`data: ${JSON.stringify({ chunk: chunkText, accumulated: fullAccumulated })}\n\n`);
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
        modelUsed: modelToUse,
      })}\n\n`
    );
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err: any) {
    console.error('[Run-Prompt Stream Error]', err);
    if (!res.headersSent) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    } else {
      res.write(`data: ${JSON.stringify({ error: err?.message || 'Streaming failed' })}\n\n`);
      res.end();
    }
  }
});

// 5. POST /api/compare-models
apiRouter.post('/compare-models', costCeilingGuard, async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      systemPrompt,
      models: requestedModels = ['Gemini 3.7 Flash', 'Gemini 3.1 Pro', 'GPT-4o', 'Claude 3.5 Sonnet'],
      apiKey: bodyApiKey,
    } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required for comparative benchmark.' });
    }

    const headerApiKey = req.headers['x-gemini-api-key'] as string | undefined;
    const effectiveApiKey = (
      headerApiKey ||
      bodyApiKey ||
      req.body?.apiKeys?.google ||
      SERVER_CONFIG.geminiApiKey ||
      ''
    ).trim();

    if (!effectiveApiKey || effectiveApiKey === 'MY_GEMINI_API_KEY') {
      return res.status(401).json({
        error: 'Missing Gemini API Key for model benchmarking. Please provide an API key in Settings.',
        code: 'AUTH_REQUIRED',
      });
    }

    const results = await evaluateAcrossModels(prompt, systemPrompt, requestedModels, effectiveApiKey);

    const sessionId = (req.headers['x-session-id'] as string) || req.ip || 'anonymous';
    const totalCost = results.results.reduce((sum, r) => sum + r.estimatedCostUsd, 0);
    recordSessionSpend(sessionId, totalCost);

    res.json(results);
  } catch (err: any) {
    console.error('[Multi-Model Endpoint Error]', err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 6. POST /api/generate-schema
apiRouter.post('/generate-schema', async (req: Request, res: Response) => {
  try {
    const { description, apiKey: bodyApiKey } = req.body;
    if (!description || typeof description !== 'string') {
      return res.status(400).json({ error: 'Description is required for schema generation.' });
    }

    const headerApiKey = req.headers['x-gemini-api-key'] as string | undefined;
    const effectiveApiKey = (
      headerApiKey ||
      bodyApiKey ||
      req.body?.apiKeys?.google ||
      SERVER_CONFIG.geminiApiKey ||
      ''
    ).trim();

    if (!effectiveApiKey || effectiveApiKey === 'MY_GEMINI_API_KEY') {
      return res.status(401).json({ error: 'Missing Gemini API key in Settings.' });
    }

    const result = await generateJsonSchema(description, effectiveApiKey);
    res.json(result);
  } catch (err: any) {
    console.error('[Schema Generation Error]', err);
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 7. POST /api/evaluate-assertions
apiRouter.post('/evaluate-assertions', (req: Request, res: Response) => {
  try {
    const { output, rules = [] } = req.body as { output: string; rules: AssertionRule[] };
    const evaluation = evaluateAssertions(output, rules);
    res.json(evaluation);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to evaluate assertions' });
  }
});

// 8. POST /api/export-code
apiRouter.post('/export-code', (req: Request, res: Response) => {
  try {
    const { prompt, systemPrompt, model, temperature, maxTokens } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt text is required for code export.' });
    }

    const snippets = generateCodeSnippets({
      prompt,
      systemPrompt,
      model,
      temperature,
      maxTokens,
    });

    res.json({ snippets });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to generate code snippets' });
  }
});

// 9. Persistence Endpoints (Supabase Sync & Migration)
apiRouter.get('/persistence/data', async (_req: Request, res: Response) => {
  try {
    const logs = await persistenceService.getLogs();
    const templates = await persistenceService.getTemplates();
    const drafts = await persistenceService.getDrafts();
    res.json({ logs, templates, drafts });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to retrieve persistent data' });
  }
});

apiRouter.post('/persistence/sync', async (req: Request, res: Response) => {
  try {
    const { logs = [], templates = [], drafts = [] } = req.body;
    await Promise.all([
      persistenceService.batchSaveLogs(logs),
      persistenceService.batchSaveTemplates(templates),
      persistenceService.batchSaveDrafts(drafts),
    ]);
    res.json({ success: true, message: 'Data synchronized with Supabase database.' });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to sync data with Supabase' });
  }
});
