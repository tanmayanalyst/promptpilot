-- =========================================================
-- PromptPilot Intelligence Studio — Supabase Database Migration
-- Tables: prompt_logs, prompt_templates, prompt_drafts, app_settings
-- =========================================================

-- 1. Prompt Logs Table (Optimization history & benchmark logs)
CREATE TABLE IF NOT EXISTS prompt_logs (
  id TEXT PRIMARY KEY,
  original_prompt TEXT NOT NULL,
  optimized_prompt TEXT NOT NULL,
  original_score NUMERIC DEFAULT 4.0,
  enhanced_score NUMERIC DEFAULT 9.4,
  score NUMERIC DEFAULT 9.4,
  raw_strengths JSONB DEFAULT '[]'::jsonb,
  raw_weaknesses JSONB DEFAULT '[]'::jsonb,
  category TEXT DEFAULT 'Coding',
  model TEXT DEFAULT 'Gemini 3.7 Flash',
  timestamp TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  original_tokens INTEGER DEFAULT 0,
  optimized_tokens INTEGER DEFAULT 0,
  is_favorite BOOLEAN DEFAULT FALSE,
  techniques_applied JSONB DEFAULT '[]'::jsonb,
  rationale TEXT,
  system_prompt TEXT
);

CREATE INDEX IF NOT EXISTS idx_prompt_logs_created_at ON prompt_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prompt_logs_favorite ON prompt_logs (is_favorite);
CREATE INDEX IF NOT EXISTS idx_prompt_logs_category ON prompt_logs (category);

-- 2. Prompt Templates Table (Template library & reusable scaffolds)
CREATE TABLE IF NOT EXISTS prompt_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'Coding',
  recommended_model TEXT DEFAULT 'Gemini 3.7 Flash',
  prompt TEXT NOT NULL,
  variables JSONB DEFAULT '[]'::jsonb,
  score NUMERIC DEFAULT 9.0,
  is_custom BOOLEAN DEFAULT TRUE,
  is_favorite BOOLEAN DEFAULT FALSE,
  tags JSONB DEFAULT '[]'::jsonb,
  created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

CREATE INDEX IF NOT EXISTS idx_prompt_templates_category ON prompt_templates (category);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_favorite ON prompt_templates (is_favorite);

-- 3. Prompt Drafts Table (Unsaved work & drafts workspace)
CREATE TABLE IF NOT EXISTS prompt_drafts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT DEFAULT 'Coding',
  target_model TEXT DEFAULT 'Gemini 3.7 Flash',
  goal TEXT DEFAULT 'Max Quality',
  last_modified BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_prompt_drafts_modified ON prompt_drafts (last_modified DESC);

-- 4. App Settings Table (User workspace configuration & defaults)
CREATE TABLE IF NOT EXISTS app_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  settings_json JSONB NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

-- Enable Row Level Security (RLS) - Open policies for service role & authenticated clients
ALTER TABLE prompt_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read-write for prompt_logs" ON prompt_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for prompt_templates" ON prompt_templates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for prompt_drafts" ON prompt_drafts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for app_settings" ON app_settings FOR ALL USING (true) WITH CHECK (true);
