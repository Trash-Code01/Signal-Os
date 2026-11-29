import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { useAppStore } from '../lib/store';
import { ApiKeyModal } from './ApiKeyModal';
import { CheckCircle2, Mail, Sparkles, AlertTriangle, AlertCircle } from 'lucide-react';

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { currentUser, geminiApiStatus, setIsApiKeyModalOpen } = useAppStore();
  const isAuth = location.pathname === '/login';

  if (isAuth) {
    return <main className="min-h-screen bg-[#09090b] text-white">{children}</main>;
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar />
      <main className="flex-1 min-w-0 min-h-screen relative pb-20 md:pb-0 flex flex-col overflow-x-hidden">
        {/* Top Context Bar - Minimal Light Enterprise */}
        <header className="border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 py-2.5 text-xs text-slate-500 flex flex-wrap justify-between items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-slate-600 flex-wrap">
            <span className="font-semibold text-slate-900">SignalOS Enterprise</span>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="truncate max-w-[180px] sm:max-w-none">{currentUser?.email}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="capitalize font-medium text-slate-700">{currentUser?.role?.replace('_', ' ')}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              100% Free Zero-Key Mode Active
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs flex-wrap">
            {currentUser?.role === 'viewer' && (
              <span className="text-amber-700 font-medium">
                Viewer Access Only
              </span>
            )}

            <div className="flex items-center gap-1.5 text-slate-500">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>Hostinger SMTP Ready</span>
            </div>

            {/* Gemini API Credit / Status Indicator */}
            {geminiApiStatus === 'quota_exhausted' ? (
              <button
                type="button"
                onClick={() => setIsApiKeyModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-semibold transition cursor-pointer shadow-xs animate-pulse"
                title="Google AI Studio quota reached. Click to swap Gemini API key"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Gemini Quota Reached · Change Key</span>
              </button>
            ) : geminiApiStatus === 'invalid_key' ? (
              <button
                type="button"
                onClick={() => setIsApiKeyModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 hover:bg-red-100 border border-red-300 text-red-800 text-[11px] font-semibold transition cursor-pointer shadow-xs"
                title="Gemini API Key authentication failed. Click to update"
              >
                <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>Gemini Key Invalid · Update</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsApiKeyModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[11px] font-medium transition cursor-pointer"
                title="Gemini 2.5 Flash Free SDR Engine Active. Click to view credits or switch key"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Gemini AI: Active (Quota Ready)</span>
              </button>
            )}

            <Link
              to="/settings"
              className="font-medium text-blue-600 hover:text-blue-700 transition"
            >
              Settings
            </Link>
          </div>
        </header>

        <div className="flex-1 min-w-0">{children}</div>
        <MobileNav />
      </main>

      {/* Global Hot-Swap Gemini API Key & Credits Modal */}
      <ApiKeyModal />
    </div>
  );
}
