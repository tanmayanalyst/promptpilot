import { SERVER_CONFIG } from '../config';
import { PromptLog, PromptTemplate, PromptDraft, AppSettings } from '../../types';

interface SupabaseResponse<T> {
  data: T | null;
  error: any | null;
}

export class PersistenceService {
  private url: string;
  private key: string;
  private isConfigured: boolean;

  constructor() {
    this.url = SERVER_CONFIG.supabaseUrl.trim();
    this.key = SERVER_CONFIG.supabaseServiceRoleKey.trim();
    this.isConfigured = Boolean(this.url && this.key);
  }

  public getStatus(): { isConfigured: boolean; url: string } {
    return {
      isConfigured: this.isConfigured,
      url: this.isConfigured ? this.url : '',
    };
  }

  private async fetchSupabase<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<SupabaseResponse<T>> {
    if (!this.isConfigured) {
      return { data: null, error: { message: 'Supabase is not configured in server environment.' } };
    }

    const cleanUrl = `${this.url.replace(/\/$/, '')}/rest/v1/${endpoint.replace(/^\//, '')}`;
    const headers: Record<string, string> = {
      apikey: this.key,
      Authorization: `Bearer ${this.key}`,
      'Content-Type': 'application/json',
      Prefer: options.method === 'POST' ? 'return=representation' : 'return=minimal',
      ...(options.headers as Record<string, string>),
    };

    try {
      const response = await fetch(cleanUrl, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { data: null, error: { status: response.status, message: errorText } };
      }

      const text = await response.text();
      const data = text ? JSON.parse(text) : null;
      return { data: data as T, error: null };
    } catch (err: any) {
      return { data: null, error: { message: err?.message || 'Network error communicating with Supabase.' } };
    }
  }

  // --- Prompt Logs ---
  async getLogs(): Promise<PromptLog[]> {
    const res = await this.fetchSupabase<any[]>('prompt_logs?select=*&order=created_at.desc');
    if (res.error || !res.data) return [];
    return res.data.map((row) => ({
      id: row.id,
      originalPrompt: row.original_prompt,
      optimizedPrompt: row.optimized_prompt,
      originalScore: row.original_score ? Number(row.original_score) : 4.0,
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
      rationale: row.rationale || '',
      systemPrompt: row.system_prompt,
    }));
  }

  async saveLog(log: PromptLog): Promise<boolean> {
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
      rationale: log.rationale || '',
      system_prompt: log.systemPrompt || null,
    };

    const res = await this.fetchSupabase('prompt_logs', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(row),
    });
    return !res.error;
  }

  async batchSaveLogs(logs: PromptLog[]): Promise<boolean> {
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
      rationale: log.rationale || '',
      system_prompt: log.systemPrompt || null,
    }));

    const res = await this.fetchSupabase('prompt_logs', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(rows),
    });
    return !res.error;
  }

  async deleteLog(id: string): Promise<boolean> {
    const res = await this.fetchSupabase(`prompt_logs?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return !res.error;
  }

  async clearLogs(): Promise<boolean> {
    const res = await this.fetchSupabase('prompt_logs?id=neq.__none__', {
      method: 'DELETE',
    });
    return !res.error;
  }

  // --- Templates ---
  async getTemplates(): Promise<PromptTemplate[]> {
    const res = await this.fetchSupabase<any[]>('prompt_templates?select=*&order=created_at.desc');
    if (res.error || !res.data) return [];
    return res.data.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description || '',
      category: row.category,
      recommendedModel: row.recommended_model,
      prompt: row.prompt,
      variables: row.variables || [],
      score: Number(row.score || 9.0),
      isCustom: Boolean(row.is_custom),
      isFavorite: Boolean(row.is_favorite),
      tags: row.tags || [],
    }));
  }

  async batchSaveTemplates(templates: PromptTemplate[]): Promise<boolean> {
    if (!templates.length) return true;
    const rows = templates.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      recommended_model: t.recommendedModel,
      prompt: t.prompt,
      variables: t.variables || [],
      score: t.score || 9.0,
      is_custom: t.isCustom ?? true,
      is_favorite: Boolean(t.isFavorite),
      tags: t.tags || [],
      created_at: Date.now(),
    }));

    const res = await this.fetchSupabase('prompt_templates', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(rows),
    });
    return !res.error;
  }

  // --- Drafts ---
  async getDrafts(): Promise<PromptDraft[]> {
    const res = await this.fetchSupabase<any[]>('prompt_drafts?select=*&order=last_modified.desc');
    if (res.error || !res.data) return [];
    return res.data.map((row) => ({
      id: row.id,
      title: row.title,
      content: row.content,
      category: row.category,
      targetModel: row.target_model,
      goal: row.goal,
      lastModified: Number(row.last_modified),
    }));
  }

  async batchSaveDrafts(drafts: PromptDraft[]): Promise<boolean> {
    if (!drafts.length) return true;
    const rows = drafts.map((d) => ({
      id: d.id,
      title: d.title,
      content: d.content,
      category: d.category,
      target_model: d.targetModel,
      goal: d.goal,
      last_modified: d.lastModified || Date.now(),
    }));

    const res = await this.fetchSupabase('prompt_drafts', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(rows),
    });
    return !res.error;
  }
}

export const persistenceService = new PersistenceService();
