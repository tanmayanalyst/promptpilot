import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, Sparkles, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[React ErrorBoundary Caught Error]', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetState = () => {
    try {
      localStorage.removeItem('promptpilot_drafts');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-[#0E0E10] text-[#E5E1E4] flex items-center justify-center p-6 select-none font-sans">
          <div className="bg-[#1C1B1D] border border-rose-500/30 rounded-3xl p-8 max-w-lg w-full shadow-2xl space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
            {/* Error Icon */}
            <div className="w-16 h-16 rounded-2xl bg-rose-950/50 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400 shadow-inner">
              <AlertCircle className="w-8 h-8" />
            </div>

            {/* Error Title & Description */}
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white tracking-tight">
                Something went wrong
              </h2>
              <p className="text-xs text-[#D1C7BD] leading-relaxed">
                Your data is safe. Try reloading.
              </p>
            </div>

            {/* Diagnostic Message */}
            {this.state.error && (
              <div className="text-left bg-[#131315] border border-white/5 rounded-2xl p-4 text-[11px] font-mono text-rose-300 overflow-x-auto max-h-32">
                {this.state.error.message}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={this.handleReload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#DEC1AF] hover:bg-[#ebd5c8] text-[#28180D] font-semibold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload</span>
              </button>

              <button
                onClick={this.handleResetState}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#252427] hover:bg-[#2E2D30] text-[#DEC1AF] border border-white/10 font-medium px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Reset App</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
