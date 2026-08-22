import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { PromptOptimizerView } from './components/PromptOptimizerView';
import { OptimizationLogView } from './components/OptimizationLogView';
import { TemplateLibraryView } from './components/TemplateLibraryView';
import { DraftsView } from './components/DraftsView';
import { FavoritesView } from './components/FavoritesView';
import { SettingsView } from './components/SettingsView';
import { AboutView } from './components/AboutView';
import { PromptDetailModal } from './components/PromptDetailModal';
import { CommandPalette } from './components/CommandPalette';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CheckCircle, Menu, Search, Sparkles } from 'lucide-react';

function AppContent() {
  const { activeTab, toastMessage, theme } = useApp();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className={`flex flex-col md:flex-row h-screen w-screen overflow-hidden bg-[var(--bg-obsidian)] text-[var(--on-surface)] ${theme}`}>
      {/* Mobile Top Header (Visible only on < 768px) */}
      <header className="flex md:hidden items-center justify-between px-4 py-3 bg-[var(--card-bg)] border-b border-[var(--glass-border)] z-30 shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-2 rounded-xl text-[#A1A1AA] hover:text-[var(--on-surface)] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            aria-label="Open mobile navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[var(--primary-brown)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--primary-tint)]">
              <span className="font-bold text-[10px]">PP</span>
            </div>
            <span className="font-bold text-base tracking-tight text-[var(--on-surface)] italic font-serif">
              PromptPilot
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCommandPaletteOpen(true)}
          className="p-2 rounded-xl text-[var(--primary-tint)] bg-[var(--bg-surface)] border border-[var(--glass-border)] cursor-pointer"
          aria-label="Open Command Palette"
        >
          <Search className="w-4 h-4" />
        </button>
      </header>

      {/* Desktop Sidebar (Persistent) */}
      <div className="hidden md:flex shrink-0">
        <Sidebar onOpenCommandPalette={() => setIsCommandPaletteOpen(true)} />
      </div>

      {/* Mobile Drawer (Collapsible Sheet) */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs md:hidden flex animate-in fade-in duration-150"
          onClick={() => setIsMobileSidebarOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
        >
          <div
            className="w-72 max-w-[80vw] h-full bg-[var(--bg-obsidian)] shadow-2xl flex flex-col animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
              onOpenCommandPalette={() => {
                setIsMobileSidebarOpen(false);
                setIsCommandPaletteOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Main View Area */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
        {activeTab === 'optimize' && <PromptOptimizerView />}
        {activeTab === 'history' && <OptimizationLogView />}
        {activeTab === 'templates' && <TemplateLibraryView />}
        {activeTab === 'drafts' && <DraftsView />}
        {activeTab === 'favorites' && <FavoritesView />}
        {activeTab === 'settings' && <SettingsView />}
        {(activeTab === 'about' || activeTab === 'support') && <AboutView />}

        {/* Global Floating Toast */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#1C1B1D] text-[#DEC1AF] border border-[#5E4634] px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-medium animate-in fade-in slide-in-from-bottom-2 duration-200">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}
      </main>

      {/* Modals */}
      <PromptDetailModal />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
