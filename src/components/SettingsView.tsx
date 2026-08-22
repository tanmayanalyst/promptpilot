import React, { useState, useEffect } from 'react';
import { 
  Key, 
  Save, 
  Check, 
  AlertCircle,
  X,
  RefreshCw,
  Lock,
  ShieldCheck,
  Zap,
  Sparkles,
  ExternalLink,
  Sun,
  Moon,
  Palette
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppSettings } from '../types';
import { ALL_MODELS, getModelStatus } from '../utils/modelStatus';
import { ModelLogo } from './ModelLogo';
import { ModelLogoBadge } from './ModelLogoBadge';

interface ProviderConfig {
  id: 'google' | 'openai' | 'anthropic' | 'deepseek';
  name: string;
  subtitle: string;
  placeholder: string;
  brandColor: string;
  brandBg: string;
  brandBorder: string;
  isPrimary?: boolean;
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: 'google',
    name: 'Gemini',
    subtitle: 'Google AI Studio',
    placeholder: 'AIzaSy...',
    brandColor: '#DEC1AF',
    brandBg: 'bg-[#3D2B1F]',
    brandBorder: 'border-[#5E4634]',
    isPrimary: true,
  },
  {
    id: 'openai',
    name: 'OpenAI',
    subtitle: 'GPT-4o, GPT-4',
    placeholder: 'sk-...',
    brandColor: '#10A37F',
    brandBg: 'bg-emerald-950/40',
    brandBorder: 'border-emerald-500/30',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    subtitle: 'Claude 3.5 Sonnet',
    placeholder: 'sk-ant-...',
    brandColor: '#D97706',
    brandBg: 'bg-amber-950/40',
    brandBorder: 'border-amber-500/30',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    subtitle: 'DeepSeek-V3',
    placeholder: 'sk-...',
    brandColor: '#3B82F6',
    brandBg: 'bg-blue-950/40',
    brandBorder: 'border-blue-500/30',
  },
];

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, theme, setTheme, toggleTheme, showToast, envKeyInfo, refreshHealth } = useApp();

  const [formSettings, setFormSettings] = useState<AppSettings>(settings);
  const [verifyingKey, setVerifyingKey] = useState<string | null>(null);
  const [verificationResults, setVerificationResults] = useState<Record<string, { valid: boolean; message: string }>>({});

  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Sync if settings change
  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  // Track if any changes are made
  const isDirty = JSON.stringify(formSettings) !== JSON.stringify(settings);

  const handleSettingChange = (updated: AppSettings) => {
    setFormSettings(updated);
  };

  const handleTestConnection = async (provider: 'google' | 'openai' | 'anthropic' | 'deepseek') => {
    const keyVal = formSettings.apiKeys[provider]?.trim();
    setVerifyingKey(provider);

    try {
      const response = await fetch('/api/verify-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          apiKey: keyVal || undefined,
          provider,
        }),
      });

      let data: any = {};
      try {
        data = await response.json();
      } catch {
        data = { error: 'Network response was not JSON' };
      }

      if (response.ok && data.valid) {
        setVerificationResults((prev) => ({
          ...prev,
          [provider]: { 
            valid: true, 
            message: data.message || `${provider.toUpperCase()} authenticated.` 
          },
        }));
        showToast(`${provider === 'google' ? 'Gemini' : provider.toUpperCase()} verified! ✅`);
        if (provider === 'google') {
          refreshHealth();
        }
      } else {
        setVerificationResults((prev) => ({
          ...prev,
          [provider]: { 
            valid: false, 
            message: data.error || `Failed to authenticate ${provider} key.` 
          },
        }));
        showToast(`Verification failed: ${data.error || 'Invalid key'}`);
      }
    } catch (err: any) {
      setVerificationResults((prev) => ({
        ...prev,
        [provider]: { valid: false, message: err.message || 'Network error verifying credentials.' },
      }));
      showToast('Network error during verification');
    } finally {
      setVerifyingKey(null);
    }
  };

  const handleRequestSave = () => {
    setShowConfirmModal(true);
  };

  const handleConfirmSave = () => {
    updateSettings(formSettings, false);
    setShowConfirmModal(false);
    showToast('Settings saved successfully!');
  };

  const handleCancelSave = () => {
    setShowConfirmModal(false);
  };

  const handleDiscard = () => {
    setFormSettings(settings);
    showToast('Changes reverted');
  };

  const displayMaskedEnvKey = envKeyInfo.maskedKey || 'AIzaSy••••••••••••••••••••••••••••••••';
  const isCustomGeminiActive = Boolean(formSettings.apiKeys.google.trim());

  return (
    <div className="flex-1 min-h-screen bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 overflow-y-auto transition-colors duration-200">
      <div className="max-w-6xl mx-auto space-y-7">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
            <p className="text-xs text-[#D1C7BD]">
              Keys, defaults, and appearance.
            </p>
          </div>

          {/* Top Right Save Changes Button - Appears only when changes are made */}
          {isDirty && (
            <div className="flex items-center gap-2.5 self-start sm:self-auto animate-in fade-in zoom-in-95 duration-200">
              <button
                id="btn-discard-settings-top"
                type="button"
                onClick={handleDiscard}
                className="px-3.5 py-2 text-xs font-medium text-[#D1C7BD] hover:text-white bg-[#1C1B1D] hover:bg-[#252427] border border-white/5 rounded-xl transition-all cursor-pointer"
              >
                Discard
              </button>
              <button
                id="btn-save-settings-top"
                type="button"
                onClick={handleRequestSave}
                className="inline-flex items-center gap-2 bg-[#DEC1AF] hover:bg-[#ebd5c8] active:bg-[#cbb09e] text-[#28180D] font-semibold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
              >
                <Save className="w-3.5 h-3.5 text-[#28180D]" />
                <span>Save</span>
              </button>
            </div>
          )}
        </div>

        {/* Global Banner: Prompt Optimization Engine Status */}
        <div className="bg-gradient-to-r from-[#201A15] via-[#1A181C] to-[#141416] border border-[#5E4634]/40 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 overflow-hidden">
          <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#3D2B1F] border border-[#5E4634] flex items-center justify-center text-[#DEC1AF] shrink-0 shadow-inner">
              <Zap className="w-5 h-5 fill-[#DEC1AF]/20 text-[#DEC1AF]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-white">Prompt Optimization Engine</h3>
                {isCustomGeminiActive ? (
                  <span className="text-[10px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Custom Key Active
                  </span>
                ) : envKeyInfo.hasGeminiKey ? (
                  <span className="text-[10px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Server Key Active
                  </span>
                ) : (
                  <span className="text-[10px] font-medium text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Gemini Key Needed
                  </span>
                )}
              </div>
              <p className="text-xs text-[#D1C7BD] mt-1 leading-relaxed">
                {isCustomGeminiActive || envKeyInfo.hasGeminiKey
                  ? 'Active and ready to optimize raw prompts, evaluate scores, and benchmark multi-model architectures.'
                  : 'Enter your Google AI Studio API key below to enable prompt optimization and multi-model benchmarking.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-stretch sm:self-auto shrink-0 pt-1 md:pt-0">
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#1C1B1D] hover:bg-[#252427] text-[#DEC1AF] border border-white/10 px-3 py-2 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Get Free Key</span>
            </a>

            <button
              id="btn-test-server-connection"
              onClick={() => handleTestConnection('google')}
              disabled={verifyingKey === 'google'}
              className="inline-flex items-center gap-1.5 bg-[#252427] hover:bg-[#2E2D30] text-[#DEC1AF] border border-white/10 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
            >
              {verifyingKey === 'google' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Test Connection</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: API Keys & Theme */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* API Credentials Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-[#E5E1E4]">
                  <Key className="w-5 h-5 text-[#DEC1AF]" />
                  <span className="font-semibold text-base tracking-wide">API Keys</span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-[#DEC1AF] hover:underline flex items-center gap-1"
                  >
                    <span>Get Gemini Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Provider List (Consistent Pattern) */}
              <div className="space-y-3.5">
                {PROVIDERS.map((provider) => {
                  const keyVal = formSettings.apiKeys[provider.id] || '';
                  const hasCustom = Boolean(keyVal.trim());
                  const isVerifying = verifyingKey === provider.id;
                  const res = verificationResults[provider.id];

                  return (
                    <div
                      key={provider.id}
                      className="bg-[#1C1B1D] border border-white/5 rounded-2xl p-4 shadow-md hover:border-white/10 transition-colors space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Provider Brand Header */}
                        <div className="flex items-center gap-3 w-44 shrink-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-inner ${provider.brandBg} ${provider.brandBorder} p-1.5`}
                          >
                            <ModelLogo provider={provider.id} className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-white">{provider.name}</span>
                              {provider.isPrimary && (
                                <span className="text-[9px] font-mono bg-[#3D2B1F] text-[#DEC1AF] border border-[#5E4634] px-1.5 py-0.5 rounded">
                                  Primary
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[#D1C7BD]">{provider.subtitle}</span>
                          </div>
                        </div>

                        {/* Masked Secret Input */}
                        <div className="flex-1 relative flex items-center">
                          <div className="w-full relative flex items-center">
                            <input
                              id={`input-key-${provider.id}`}
                              type="password"
                              autoComplete="off"
                              spellCheck={false}
                              value={keyVal}
                              onChange={(e) =>
                                handleSettingChange({
                                  ...formSettings,
                                  apiKeys: { ...formSettings.apiKeys, [provider.id]: e.target.value },
                                })
                              }
                              placeholder={
                                provider.id === 'google' && envKeyInfo.hasGeminiKey
                                  ? 'Server key active (Secured) • Enter key to override'
                                  : provider.placeholder
                              }
                              className="w-full bg-[#131315] text-xs font-mono text-white pl-3 pr-8 py-2 rounded-xl border border-white/10 focus:border-[#DEC1AF] focus:outline-none transition-colors placeholder-[#8A7D75]"
                            />

                            {hasCustom && (
                              <div className="absolute right-2 flex items-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSettingChange({
                                      ...formSettings,
                                      apiKeys: { ...formSettings.apiKeys, [provider.id]: '' },
                                    })
                                  }
                                  title="Clear custom key"
                                  className="text-[#D1C7BD] hover:text-white p-1 rounded cursor-pointer"
                                  aria-label={`Clear ${provider.name} key`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Test Connection Button */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            id={`btn-test-${provider.id}`}
                            onClick={() => handleTestConnection(provider.id)}
                            disabled={isVerifying}
                            className="bg-[#2A2A2C] hover:bg-[#353437] active:bg-[#1E1E20] text-xs font-medium text-[#DEC1AF] px-3 py-2 rounded-xl border border-white/5 transition-all cursor-pointer flex items-center justify-center gap-1.5 focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
                          >
                            {isVerifying ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#DEC1AF]" />
                                <span>Verifying</span>
                              </>
                            ) : res?.valid ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Verified</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5 text-[#DEC1AF]" />
                                <span>Verify</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Status / Override Notice */}
                      {res ? (
                        <div
                          className={`text-xs px-3 py-1.5 rounded-xl flex items-center gap-2 ${
                            res.valid
                              ? 'bg-emerald-950/30 text-emerald-300 border border-emerald-500/20'
                              : 'bg-rose-950/30 text-rose-300 border border-rose-500/20'
                          }`}
                        >
                          {res.valid ? (
                            <Check className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{res.message}</span>
                        </div>
                      ) : provider.id === 'google' && hasCustom ? (
                        <div className="text-[11px] text-[#DEC1AF] bg-[#3D2B1F]/40 border border-[#5E4634]/30 px-3 py-1 rounded-lg flex items-center gap-1.5">
                          <Lock className="w-3 h-3" />
                          <span>Custom Gemini API key active. Remember to click "Save" at top right to persist across visits.</span>
                        </div>
                      ) : provider.id === 'google' && !hasCustom && !envKeyInfo.hasGeminiKey ? (
                        <div className="text-[11px] text-[#D1C7BD] bg-[#131315] border border-white/5 px-3 py-1.5 rounded-lg flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-amber-300">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>No API key detected in .env or settings. Enter a key above to enable prompt optimization.</span>
                          </div>
                          <a
                            href="https://aistudio.google.com/app/apikey"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#DEC1AF] hover:underline shrink-0 font-medium"
                          >
                            Get Free Key →
                          </a>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Defaults & Appearance */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* Optimization Defaults Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-[#E5E1E4]">
                <Sparkles className="w-5 h-5 text-[#DEC1AF]" />
                <span className="font-semibold text-base tracking-wide">Defaults</span>
              </div>

              <div className="bg-[#1C1B1D] border border-white/5 rounded-2xl p-5 shadow-md space-y-4 text-xs text-[#E5E1E4]">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[#D1C7BD] font-medium">Default Model</label>
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#131315] border border-white/5">
                      <ModelLogoBadge modelName={formSettings.defaultModel} className="w-3.5 h-3.5" />
                      <span className="text-[10px] text-[#DEC1AF] font-medium">{formSettings.defaultModel}</span>
                    </div>
                  </div>
                  <select
                    value={formSettings.defaultModel}
                    onChange={(e) => handleSettingChange({ ...formSettings, defaultModel: e.target.value as any })}
                    className="w-full bg-[#131315] border border-white/10 rounded-xl p-2.5 text-white focus:border-[#DEC1AF]"
                  >
                    {ALL_MODELS.map((m) => {
                      const status = getModelStatus(m, formSettings.apiKeys, envKeyInfo.hasGeminiKey);
                      return (
                        <option key={m} value={m}>
                          {status.selectOptionLabel}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[#D1C7BD] font-medium">Temperature: {formSettings.temperature}</span>
                    <span className="text-[#DEC1AF]">{formSettings.temperature < 0.4 ? 'Deterministic' : 'Creative'}</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.05"
                    value={formSettings.temperature}
                    onChange={(e) => handleSettingChange({ ...formSettings, temperature: parseFloat(e.target.value) })}
                    className="w-full accent-[#DEC1AF]"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[#D1C7BD] font-medium">Max Tokens: {formSettings.maxTokens}</span>
                  </div>
                  <input
                    type="range"
                    min="512"
                    max="4096"
                    step="256"
                    value={formSettings.maxTokens}
                    onChange={(e) => handleSettingChange({ ...formSettings, maxTokens: parseInt(e.target.value) })}
                    className="w-full accent-[#DEC1AF]"
                  />
                </div>
              </div>
            </div>

            {/* Appearance & Theme Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-[#E5E1E4]">
                <Palette className="w-5 h-5 text-[#DEC1AF]" />
                <span className="font-semibold text-base tracking-wide">Appearance</span>
              </div>

              <div className="bg-[#1C1B1D] border border-white/5 rounded-2xl p-5 shadow-md space-y-4 text-xs text-[#E5E1E4]">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-[#D1C7BD] font-medium">Theme</label>
                    <span className="text-[10px] font-mono text-[#DEC1AF] bg-[#3D2B1F] border border-[#5E4634] px-2 py-0.5 rounded-md">
                      {theme === 'dark' ? 'Dark' : 'Light'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      id="btn-settings-theme-dark"
                      onClick={() => {
                        setTheme('dark');
                        handleSettingChange({
                          ...formSettings,
                          darkMode: true,
                          theme: 'dark',
                        });
                      }}
                      className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                        theme === 'dark'
                          ? 'bg-[#252427] border-[#DEC1AF] text-white shadow-md'
                          : 'bg-[#141416] border-white/5 text-[#D1C7BD] hover:border-white/20'
                      }`}
                    >
                      <Moon className={`w-5 h-5 ${theme === 'dark' ? 'text-[#DEC1AF]' : 'text-[#8A7D75]'}`} />
                      <div className="text-center">
                        <div className="font-semibold text-xs text-white">Dark</div>
                        <div className="text-[10px] text-[#8A7D75]">Default dark</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      id="btn-settings-theme-light"
                      onClick={() => {
                        setTheme('light');
                        handleSettingChange({
                          ...formSettings,
                          darkMode: false,
                          theme: 'light',
                        });
                      }}
                      className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                        theme === 'light'
                          ? 'bg-[#EAE3DA] border-[#DEC1AF] text-[#1C1A18] shadow-md'
                          : 'bg-[#141416] border-white/5 text-[#D1C7BD] hover:border-white/20'
                      }`}
                    >
                      <Sun className={`w-5 h-5 ${theme === 'light' ? 'text-amber-500' : 'text-[#8A7D75]'}`} />
                      <div className="text-center">
                        <div className="font-semibold text-xs text-white">Light</div>
                        <div className="text-[10px] text-[#8A7D75]">Clean light</div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Confirmation Modal */}
        {showConfirmModal && (
          <div 
            id="modal-confirm-save"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
          >
            <div className="bg-[#1C1B1D] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 text-[#E5E1E4] relative animate-in zoom-in-95 duration-150">
              
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#3D2B1F] border border-[#5E4634] flex items-center justify-center text-[#DEC1AF] shrink-0 shadow-inner">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 id="confirm-modal-title" className="text-base font-semibold text-white">
                      Confirm Changes
                    </h3>
                    <p className="text-xs text-[#D1C7BD] mt-0.5">
                      PromptPilot Configuration
                    </p>
                  </div>
                </div>
                <button
                  id="btn-close-confirm-modal"
                  onClick={handleCancelSave}
                  className="text-[#D1C7BD] hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Exact user-requested text */}
              <div className="py-2 px-1">
                <p className="text-sm font-medium text-white leading-relaxed">
                  Are you sure want to  save the changes?
                </p>
                <p className="text-xs text-[#D1C7BD] mt-2">
                  Your updated API keys and default optimization parameters will be applied immediately across all active workspaces.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
                <button
                  id="btn-cancel-confirm-modal"
                  type="button"
                  onClick={handleCancelSave}
                  className="px-4 py-2 text-xs font-medium text-[#D1C7BD] hover:text-white bg-[#141416] hover:bg-[#252427] border border-white/10 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-confirm-save-modal"
                  type="button"
                  onClick={handleConfirmSave}
                  className="inline-flex items-center gap-2 bg-[#DEC1AF] hover:bg-[#ebd5c8] active:bg-[#cbb09e] text-[#28180D] font-semibold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
                >
                  <Save className="w-3.5 h-3.5 text-[#28180D]" />
                  <span>Yes, Save Changes</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
