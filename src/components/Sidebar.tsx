import React from 'react';
import { Sparkles, History, LayoutTemplate, FileEdit, Star, Settings, Info, Sun, Moon, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

import { NavigationTab } from '../types';

interface SidebarProps {
  onCloseMobile?: () => void;
  onOpenCommandPalette?: () => void;
}

interface NavItem {
  id: NavigationTab;
  label: string;
  icon: any;
  count?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile, onOpenCommandPalette }) => {
  const { activeTab, setActiveTab, logs, templates, drafts, theme, toggleTheme, envKeyInfo, settings } = useApp();

  const favoriteCount = logs.filter(l => l.isFavorite).length + templates.filter(t => t.isFavorite).length;
  const isEngineActive = Boolean(settings.apiKeys.google?.trim()) || Boolean(envKeyInfo.hasGeminiKey);

  const navItems: NavItem[] = [
    { id: 'optimize', label: 'Studio', icon: Sparkles },
    { id: 'history', label: 'History', icon: History, count: logs.length },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate, count: templates.length },
    { id: 'drafts', label: 'Drafts', icon: FileEdit, count: drafts.length },
    { id: 'favorites', label: 'Favorites', icon: Star, count: favoriteCount },
  ];

  const handleNavClick = (tabId: NavigationTab) => {
    setActiveTab(tabId);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <aside className="w-64 min-h-screen bg-[#09090B] border-r border-white/[0.07] flex flex-col justify-between p-3.5 select-none shrink-0 z-20 transition-colors duration-200">
      {/* Top Header & Brand */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1.5 pt-1.5">
          <div 
            onClick={() => handleNavClick('optimize')}
            className="flex items-center gap-2.5 cursor-pointer group flex-1"
            role="button"
            tabIndex={0}
            aria-label="Go to prompt studio"
            onKeyDown={(e) => e.key === 'Enter' && handleNavClick('optimize')}
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2B231D] to-[#171412] border border-[#DEC1AF]/30 flex items-center justify-center text-[#DEC1AF] group-hover:border-[#DEC1AF]/70 transition-all shadow-sm">
              <Sparkles className="w-4 h-4 text-[#DEC1AF]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm tracking-tight text-white">PromptPilot</span>
              </div>
              <p className="text-[10px] text-[#A1A1AA] tracking-tight font-normal">Prompt Studio</p>
            </div>
          </div>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/5 cursor-pointer"
              aria-label="Close navigation sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Command Palette Quick Search */}
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#121215] hover:bg-[#18181D] border border-white/[0.06] hover:border-white/15 text-xs text-[#A1A1AA] hover:text-white transition-all cursor-pointer focus-visible:ring-1 focus-visible:ring-[#DEC1AF]"
            aria-label="Search or jump to (Cmd+K / Ctrl+K)"
          >
            <span className="text-[11px] font-normal">Search or jump to...</span>
            <kbd className="text-[10px] font-mono text-[#DEC1AF] bg-[#1E1E24] px-1.5 py-0.5 rounded border border-white/[0.08]">
              ⌘K
            </kbd>
          </button>
        )}

        {/* Primary Navigation items */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                onClick={() => handleNavClick(item.id)}
                aria-label={`Navigate to ${item.label}`}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium border transition-colors duration-100 ease-out relative cursor-pointer focus-visible:ring-1 focus-visible:ring-[#DEC1AF] ${
                  isActive
                    ? 'bg-[#18181D] text-white shadow-xs border-white/[0.08]'
                    : 'border-transparent text-[#A1A1AA] hover:text-white hover:bg-[#121215]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#DEC1AF]' : 'text-[#71717A]'}`} />
                  <span>{item.label}</span>
                </div>
                {item.count !== undefined && item.count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono ${
                    isActive ? 'bg-[#2B231D] text-[#DEC1AF] border border-[#4A3B31]' : 'bg-[#18181D] text-[#71717A]'
                  }`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Navigation & Status */}
      <div className="space-y-3 pt-3 border-t border-white/[0.06]">
        {/* Settings and About */}
        <div className="space-y-1">
          <button
            id="nav-settings"
            onClick={() => handleNavClick('settings')}
            aria-label="Navigate to Settings"
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors duration-100 ease-out cursor-pointer focus-visible:ring-1 focus-visible:ring-[#DEC1AF] ${
              activeTab === 'settings'
                ? 'bg-[#18181D] text-white border-white/[0.08]'
                : 'border-transparent text-[#A1A1AA] hover:text-white hover:bg-[#121215]'
            }`}
          >
            <Settings className={`w-3.5 h-3.5 ${activeTab === 'settings' ? 'text-[#DEC1AF]' : 'text-[#71717A]'}`} />
            <span>Settings</span>
          </button>

          <button
            id="nav-about"
            onClick={() => handleNavClick('about')}
            aria-label="Navigate to About PromptPilot"
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors duration-100 ease-out cursor-pointer focus-visible:ring-1 focus-visible:ring-[#DEC1AF] ${
              activeTab === 'about'
                ? 'bg-[#18181D] text-white border-white/[0.08]'
                : 'border-transparent text-[#A1A1AA] hover:text-white hover:bg-[#121215]'
            }`}
          >
            <Info className={`w-3.5 h-3.5 ${activeTab === 'about' ? 'text-[#DEC1AF]' : 'text-[#71717A]'}`} />
            <span>About</span>
          </button>
        </div>

        {/* Compact Theme Switcher & Engine Status */}
        <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isEngineActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="text-[10px] text-[#71717A] font-medium">
              {isEngineActive ? 'Connected' : 'No Key'}
            </span>
          </div>

          <div className="flex items-center bg-[#121215] p-0.5 rounded-lg border border-white/[0.06] gap-0.5">
            <button
              id="btn-theme-dark"
              type="button"
              onClick={() => theme !== 'dark' && toggleTheme()}
              className={`p-1 rounded-md text-[10px] transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#1F1F24] text-white'
                  : 'text-[#71717A] hover:text-white'
              }`}
              aria-label="Switch to Dark theme"
            >
              <Moon className="w-3 h-3 text-[#DEC1AF]" />
            </button>
            <button
              id="btn-theme-light"
              type="button"
              onClick={() => theme !== 'light' && toggleTheme()}
              className={`p-1 rounded-md text-[10px] transition-all cursor-pointer ${
                theme === 'light'
                  ? 'bg-[#EAE3DA] text-[#1C1A18]'
                  : 'text-[#71717A] hover:text-white'
              }`}
              aria-label="Switch to Light theme"
            >
              <Sun className="w-3 h-3 text-amber-500" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
