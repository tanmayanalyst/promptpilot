import React, { createContext, useContext, useState, useEffect } from 'react';
import { PromptLog, PromptTemplate, AppSettings, PromptDraft, CategoryType, ModelType, OptimizationGoal, NavigationTab } from '../types';
import { INITIAL_LOGS, INITIAL_TEMPLATES, INITIAL_DRAFTS, DEFAULT_SETTINGS } from '../data/seedData';

interface AppContextType {
  // Navigation
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  
  // Prompt Optimizer Workflow
  isOptimizerOpen: boolean;
  setIsOptimizerOpen: (open: boolean) => void;
  optimizerInitialPrompt: string;
  setOptimizerInitialPrompt: (prompt: string) => void;
  optimizerInitialCategory: CategoryType;
  setOptimizerInitialCategory: (cat: CategoryType) => void;
  optimizerInitialModel: ModelType;
  setOptimizerInitialModel: (model: ModelType) => void;

  // Selected Log Details Modal
  selectedLog: PromptLog | null;
  setSelectedLog: (log: PromptLog | null) => void;

  // Logs state
  logs: PromptLog[];
  addLog: (log: Omit<PromptLog, 'id' | 'createdAt' | 'timestamp'>) => PromptLog;
  deleteLog: (id: string) => void;
  toggleFavoriteLog: (id: string) => void;
  clearAllLogs: () => void;

  // Templates state
  templates: PromptTemplate[];
  addTemplate: (tpl: Omit<PromptTemplate, 'id'>) => void;
  deleteTemplate: (id: string) => void;
  toggleFavoriteTemplate: (id: string) => void;

  // Drafts state
  drafts: PromptDraft[];
  saveDraft: (draft: Omit<PromptDraft, 'id' | 'lastModified'> & { id?: string }) => void;
  deleteDraft: (id: string) => void;

  // Settings
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>, silent?: boolean) => void;
  resetSettings: () => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  envKeyInfo: {
    hasGeminiKey: boolean;
    maskedKey: string;
    keyType: string;
    keyPrefix: string;
  };
  refreshHealth: () => Promise<void>;

  // Notifications / Toast
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Quick Action
  openOptimizerWithText: (text: string, category?: CategoryType, model?: ModelType) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to ensure all API keys are sanitized and never prefill dummy bullets
const sanitizeApiKeys = (keys: any) => {
  const clean = {
    openai: '',
    anthropic: '',
    google: '',
    deepseek: '',
  };
  if (!keys || typeof keys !== 'object') return clean;
  for (const [k, v] of Object.entries(keys)) {
    if (typeof v === 'string') {
      if (v.includes('•') || v.startsWith('sk-proj-••') || v.startsWith('sk-ant-••') || v.startsWith('AIza••')) {
        clean[k as keyof typeof clean] = '';
      } else {
        clean[k as keyof typeof clean] = v;
      }
    }
  }
  return clean;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<NavigationTab>('optimize');
  const [isOptimizerOpen, setIsOptimizerOpenState] = useState(false);
  const [optimizerInitialPrompt, setOptimizerInitialPrompt] = useState('');
  const [optimizerInitialCategory, setOptimizerInitialCategory] = useState<CategoryType>('Coding');
  const [optimizerInitialModel, setOptimizerInitialModel] = useState<ModelType>('Gemini 3.7 Flash');
  const [selectedLog, setSelectedLog] = useState<PromptLog | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Server Environment Key Info
  const [envKeyInfo, setEnvKeyInfo] = useState<{
    hasGeminiKey: boolean;
    maskedKey: string;
    keyType: string;
    keyPrefix: string;
  }>({
    hasGeminiKey: false,
    maskedKey: '',
    keyType: 'none',
    keyPrefix: 'none',
  });

  const refreshHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setEnvKeyInfo({
          hasGeminiKey: Boolean(data.hasGeminiKey),
          maskedKey: data.maskedKey || (data.hasGeminiKey ? 'AIzaSy••••••••••••••••••••••••••••••••' : ''),
          keyType: data.keyType || 'none',
          keyPrefix: data.keyPrefix || 'none',
        });
      }
    } catch (e) {
      console.warn('Failed to fetch health info', e);
    }
  };

  const syncWithServer = async () => {
    try {
      const res = await fetch('/api/persistence/data');
      if (res.ok) {
        const data = await res.json();
        const serverLogs = data.logs || [];
        const serverTemplates = data.templates || [];
        const serverDrafts = data.drafts || [];

        const hasServerData = serverLogs.length > 0 || serverTemplates.length > 0 || serverDrafts.length > 0;

        if (hasServerData) {
          if (serverLogs.length > 0) setLogs(serverLogs);
          if (serverTemplates.length > 0) setTemplates(serverTemplates);
          if (serverDrafts.length > 0) setDrafts(serverDrafts);
        } else {
          // If server database is empty but client has local records, migrate them to server once
          const localLogs = logs;
          const localTemplates = templates;
          const localDrafts = drafts;

          if (localLogs.length > 0 || localTemplates.length > 0 || localDrafts.length > 0) {
            await fetch('/api/persistence/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                logs: localLogs,
                templates: localTemplates,
                drafts: localDrafts,
              }),
            });
          }
        }
      }
    } catch (e) {
      console.warn('Supabase persistence sync skipped (using offline localStorage fallback).', e);
    }
  };

  useEffect(() => {
    refreshHealth();
    syncWithServer();
  }, []);

  // Persistence: Logs (purge any old mock seed logs from earlier sessions)
  const [logs, setLogs] = useState<PromptLog[]>(() => {
    try {
      const saved = localStorage.getItem('promptpilot_logs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out dummy seed items like log-1, log-2, etc. so the screen starts completely clean
          const realLogs = parsed.filter((l: any) => !l.id?.startsWith('log-1') && !l.id?.startsWith('log-2') && !l.id?.startsWith('log-3') && !l.id?.startsWith('log-4') && !l.id?.startsWith('log-5') && !l.id?.startsWith('log-6') && !l.id?.startsWith('log-7'));
          return realLogs;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_LOGS;
  });

  // Persistence: Templates
  const [templates, setTemplates] = useState<PromptTemplate[]>(() => {
    try {
      const saved = localStorage.getItem('promptpilot_templates');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_TEMPLATES;
  });

  // Persistence: Drafts
  const [drafts, setDrafts] = useState<PromptDraft[]>(() => {
    try {
      const saved = localStorage.getItem('promptpilot_drafts');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_DRAFTS;
  });

  // Persistence: Settings with sanitized blank keys
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('promptpilot_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          apiKeys: sanitizeApiKeys(parsed.apiKeys),
        };
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_SETTINGS;
  });

  // Active Theme calculation
  const theme: 'dark' | 'light' = settings.theme || (settings.darkMode !== false ? 'dark' : 'light');

  // Apply Theme to DOM root
  useEffect(() => {
    const isDark = theme === 'dark';
    const root = document.documentElement;
    const body = document.body;

    if (isDark) {
      root.classList.add('dark');
      root.classList.remove('light');
      root.setAttribute('data-theme', 'dark');
      body.classList.add('dark');
      body.classList.remove('light');
      body.style.backgroundColor = '#09090B';
      body.style.color = '#EDEDF0';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.setAttribute('data-theme', 'light');
      body.classList.remove('dark');
      body.classList.add('light');
      body.style.backgroundColor = '#F8F8F6';
      body.style.color = '#18181B';
    }
  }, [theme]);

  const setTheme = (newTheme: 'dark' | 'light') => {
    const isDark = newTheme === 'dark';
    setSettings((prev) => ({
      ...prev,
      darkMode: isDark,
      theme: newTheme,
    }));
  };

  const toggleTheme = () => {
    const nextTheme: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    showToast(`Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} Mode`);
  };

  // Save changes to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('promptpilot_logs', JSON.stringify(logs));
    } catch (e) {
      console.error(e);
    }
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem('promptpilot_templates', JSON.stringify(templates));
    } catch (e) {
      console.error(e);
    }
  }, [templates]);

  useEffect(() => {
    try {
      localStorage.setItem('promptpilot_drafts', JSON.stringify(drafts));
    } catch (e) {
      console.error(e);
    }
  }, [drafts]);

  useEffect(() => {
    try {
      localStorage.setItem('promptpilot_settings', JSON.stringify(settings));
    } catch (e) {
      console.error(e);
    }
  }, [settings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const addLog = (logData: Omit<PromptLog, 'id' | 'createdAt' | 'timestamp'>): PromptLog => {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const timeStr = `${months[now.getMonth()]} ${now.getDate()}, ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    const newLog: PromptLog = {
      ...logData,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
      timestamp: timeStr,
      isFavorite: logData.isFavorite ?? false,
    };

    setLogs((prev) => [newLog, ...prev]);
    showToast('Prompt optimization saved to History');
    return newLog;
  };

  const deleteLog = (id: string) => {
    setLogs((prev) => prev.filter((item) => item.id !== id));
    if (selectedLog?.id === id) {
      setSelectedLog(null);
    }
    showToast('Prompt record deleted');
  };

  const toggleFavoriteLog = (id: string) => {
    setLogs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isFavorite: !item.isFavorite } : item))
    );
    if (selectedLog?.id === id) {
      setSelectedLog((prev) => (prev ? { ...prev, isFavorite: !prev.isFavorite } : null));
    }
  };

  const clearAllLogs = () => {
    setLogs([]);
    setSelectedLog(null);
    showToast('Optimization history cleared');
  };

  const addTemplate = (tpl: Omit<PromptTemplate, 'id'>) => {
    const newTpl: PromptTemplate = {
      ...tpl,
      id: `tpl-${Date.now()}`,
      isCustom: true,
    };
    setTemplates((prev) => [newTpl, ...prev]);
    showToast('Template saved to library');
  };

  const deleteTemplate = (id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    showToast('Template deleted');
  };

  const toggleFavoriteTemplate = (id: string) => {
    setTemplates((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isFavorite: !t.isFavorite } : t))
    );
  };

  const saveDraft = (draftData: Omit<PromptDraft, 'id' | 'lastModified'> & { id?: string }) => {
    if (draftData.id) {
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === draftData.id
            ? { ...d, ...draftData, lastModified: Date.now() }
            : d
        )
      );
      showToast('Draft updated');
    } else {
      const newDraft: PromptDraft = {
        ...draftData,
        id: `draft-${Date.now()}`,
        lastModified: Date.now(),
      };
      setDrafts((prev) => [newDraft, ...prev]);
      showToast('Draft created');
    }
  };

  const deleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    showToast('Draft removed');
  };

  const updateSettings = (newSettings: Partial<AppSettings>, silent = false) => {
    setSettings((prev) => ({
      ...prev,
      ...newSettings,
      apiKeys: {
        ...prev.apiKeys,
        ...(newSettings.apiKeys || {}),
      },
      advancedRouting: {
        ...prev.advancedRouting,
        ...(newSettings.advancedRouting || {}),
      },
    }));
    if (!silent) {
      showToast('Settings saved successfully');
    }
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    showToast('Settings reset to default');
  };

  const setIsOptimizerOpen = (open: boolean) => {
    setIsOptimizerOpenState(open);
    if (open) {
      setActiveTab('optimize');
    }
  };

  const openOptimizerWithText = (text: string, category: CategoryType = 'Coding', model: ModelType = 'Gemini 3.7 Flash') => {
    setOptimizerInitialPrompt(text);
    setOptimizerInitialCategory(category);
    setOptimizerInitialModel(model);
    setActiveTab('optimize');
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        isOptimizerOpen: activeTab === 'optimize' || isOptimizerOpen,
        setIsOptimizerOpen,
        optimizerInitialPrompt,
        setOptimizerInitialPrompt,
        optimizerInitialCategory,
        setOptimizerInitialCategory,
        optimizerInitialModel,
        setOptimizerInitialModel,
        selectedLog,
        setSelectedLog,
        logs,
        addLog,
        deleteLog,
        toggleFavoriteLog,
        clearAllLogs,
        templates,
        addTemplate,
        deleteTemplate,
        toggleFavoriteTemplate,
        drafts,
        saveDraft,
        deleteDraft,
        settings,
        updateSettings,
        resetSettings,
        theme,
        toggleTheme,
        setTheme,
        envKeyInfo,
        refreshHealth,
        toastMessage,
        showToast,
        openOptimizerWithText,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
