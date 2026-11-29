import React, { useState } from 'react';
import { useAppStore } from '../lib/store';
import { verifyGeminiKey } from '../lib/geminiSdr';
import {
  X,
  Key,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ExternalLink,
  RotateCw,
  Eye,
  EyeOff,
  Copy,
  Check,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export function ApiKeyModal() {
  const {
    geminiApiKey,
    geminiApiStatus,
    setGeminiApiKey,
    setGeminiApiStatus,
    isApiKeyModalOpen,
    setIsApiKeyModalOpen,
    geminiUsageCount,
  } = useAppStore();

  const [inputKey, setInputKey] = useState(geminiApiKey || '');
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    status: 'ready' | 'quota_exhausted' | 'invalid_key';
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isApiKeyModalOpen) return null;

  const handleTestKey = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await verifyGeminiKey(inputKey.trim());
      setTestResult(res);
      setGeminiApiStatus(res.status);
    } catch (e: any) {
      setTestResult({
        success: false,
        status: 'invalid_key',
        message: e?.message || 'Connection test failed',
      });
      setGeminiApiStatus('invalid_key');
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    const cleanKey = inputKey.trim();
    setGeminiApiKey(cleanKey);
    setGeminiApiStatus('ready');
    setIsApiKeyModalOpen(false);
  };

  const handleResetToDefault = () => {
    setInputKey('');
    setGeminiApiKey('');
    setGeminiApiStatus('ready');
    setTestResult(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Gemini AI Engine & Credits Manager
              </h2>
              <p className="text-[11px] text-slate-500">
                Unified SDR model: <span className="font-mono font-semibold text-slate-700">gemini-2.5-flash</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsApiKeyModalOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 text-xs">
          {/* Status Banner */}
          <div
            className={`p-3.5 rounded-xl border flex items-start gap-3 ${
              geminiApiStatus === 'quota_exhausted'
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : geminiApiStatus === 'invalid_key'
                ? 'bg-red-50 border-red-300 text-red-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            {geminiApiStatus === 'quota_exhausted' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : geminiApiStatus === 'invalid_key' ? (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <div className="font-bold flex items-center justify-between">
                <span>
                  {geminiApiStatus === 'quota_exhausted'
                    ? 'API Quota Exhausted (429)'
                    : geminiApiStatus === 'invalid_key'
                    ? 'API Key Authentication Failed'
                    : 'Gemini Free Tier: Active & Credits Available'}
                </span>
                <span className="font-mono text-[10px] bg-white/80 px-2 py-0.5 rounded border border-current">
                  {geminiUsageCount} Generations
                </span>
              </div>
              <p className="text-[11px] mt-1 leading-relaxed opacity-90">
                {geminiApiStatus === 'quota_exhausted'
                  ? 'Your current key has hit the Google AI Studio rate limit. Paste a fresh free API key below and click "Save & Resume" to restart generation immediately.'
                  : geminiApiStatus === 'invalid_key'
                  ? 'The provided key was rejected by Google Gemini API. Please check for leading or trailing whitespace.'
                  : 'Operating on Google AI Studio 100% Free Tier (15 Requests/Min, 1,000,000 Tokens/Min, 1,500 Requests/Day).'}
              </p>
            </div>
          </div>

          {/* Test Feedback if triggered */}
          {testResult && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
                testResult.success
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : testResult.status === 'quota_exhausted'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {testResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
                <span className="font-medium">{testResult.message}</span>
              </div>
              <span className="text-[10px] font-mono uppercase font-bold px-1.5 py-0.5 bg-white/60 rounded">
                {testResult.status}
              </span>
            </div>
          )}

          {/* API Key Input Field */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-blue-600" />
                Active Gemini API Key
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-blue-600 hover:underline font-semibold flex items-center gap-1"
              >
                <span>Get Free Key (Google AI Studio)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIzaSy... (leave blank to use built-in environment key)"
                className="w-full px-3 py-2 pr-20 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-500 text-slate-900 shadow-inner"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                {inputKey && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(inputKey)}
                    className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    title="Copy key"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Keys are stored securely in local browser storage (`signalos_gemini_api_key`) and never sent to third-party tracking servers.
            </p>
          </div>

          {/* Free Tier Quota Guidelines */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
              Google AI Studio 100% Free Quota Limits:
            </span>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-white rounded border border-slate-200">
                <div className="text-sm font-bold text-blue-600">15 RPM</div>
                <div className="text-[10px] text-slate-500">Requests / Min</div>
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <div className="text-sm font-bold text-blue-600">1M TPM</div>
                <div className="text-[10px] text-slate-500">Tokens / Min</div>
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <div className="text-sm font-bold text-blue-600">1,500 RPD</div>
                <div className="text-[10px] text-slate-500">Free Requests/Day</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestKey}
              disabled={isTesting}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'Testing Credits...' : 'Test Connection'}</span>
            </button>
            {inputKey && (
              <button
                type="button"
                onClick={handleResetToDefault}
                className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Reset to Default
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsApiKeyModalOpen(false)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save & Resume Instantly</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
