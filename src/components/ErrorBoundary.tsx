import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    let friendly = 'An unexpected error occurred while loading data.';
    if (error instanceof Error) {
      try {
        const parsed = JSON.parse(error.message);
        if (parsed?.error) {
          if (String(parsed.error).includes('Quota exceeded')) {
            friendly =
              'Daily database read quota was reached. Please try again tomorrow or contact the studio via WhatsApp at 0798 501 892.';
          } else if (String(parsed.error).includes('Missing or insufficient permissions')) {
            friendly =
              'You do not have permission to perform this action. Please sign in with an authorized account.';
          } else {
            friendly = String(parsed.error);
          }
        }
      } catch {
        friendly = error.message || friendly;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: unknown) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fafaf9] text-[#1c1917] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#e7e5e4] shadow-xl p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#831843]/10 text-[#831843] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-serif font-bold text-[#1c1917]">
                Something Went Wrong
              </h2>
              <p className="text-sm text-[#57534e] leading-relaxed">
                {this.state.message}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#831843] hover:bg-[#581c87] text-white text-sm font-medium rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Page</span>
              </button>
              <a
                href="https://wa.me/254798501892"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center px-5 py-3 bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-medium rounded-xl transition-colors"
              >
                WhatsApp Studio
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
