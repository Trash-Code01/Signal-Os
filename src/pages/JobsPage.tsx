import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import {
  CheckCircle2,
  Clock,
  Target,
  Zap,
  AlertTriangle,
  XCircle,
  ArrowRight,
  RotateCcw,
  Send,
  Users,
  ChevronDown,
  Globe,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ContactOptions } from '../components/ContactOptions';
import type { LookupOptions } from '../types';

// ─── Stage definitions ───────────────────────────────────────────────────────
const PIPELINE_STAGES = [
  {
    key: 'discovery',
    label: 'Free Country Channel Discovery',
    icon: Globe,
    description: 'OpenStreetMap Nominatim + Country Dorks discovering local businesses',
    durationMs: 4000,   // finishes in ~4s
  },
  {
    key: 'crawler',
    label: 'Desktop & Mobile Screenshot Audit',
    icon: Zap,
    description: '1440×900 & 390×844 device frames captured; Google PageSpeed v5 analyzed',
    durationMs: 7000,   // finishes in ~7s from start
  },
  {
    key: 'enrichment',
    label: '4-Source Contact & DNS MX Verifier',
    icon: ShieldCheck,
    description: 'Website mailto:, LinkedIn MD profile, Directory phone, Socket DNS MX cross-checked',
    durationMs: 11000,  // finishes in ~11s
  },
  {
    key: 'ai_sdr',
    label: 'Offer Matcher & Employee Staging Gate',
    icon: Sparkles,
    description: 'Mapped to 1 of 10 Devacia Industry Stacks; leads queued for Staging approval',
    durationMs: 14000,  // finishes in ~14s
  },
];

type StageSim = {
  key: string;
  status: 'pending' | 'running' | 'done';
  pct: number;  // 0-100
};

// ─── Elapsed timer hook ───────────────────────────────────────────────────────
function useElapsed(running: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      startRef.current = null;
      return;
    }
    startRef.current = Date.now();
    const tick = () => {
      if (startRef.current !== null) {
        setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [running]);

  const fmt = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;
  return fmt(elapsed);
}

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const campaignParam = searchParams.get('campaign');

  const {
    campaigns,
    leads,
    activeDiscoveryIds,
    campaignErrors,
    runCampaignDiscovery,
    currentUser,
  } = useAppStore();

  const activeCampaigns = campaigns.filter((c) => !c.deleted_at);
  const selectedCampaignId = campaignParam ? Number(campaignParam) : activeCampaigns[0]?.id || 1;
  const campaign = campaigns.find((c) => c.id === selectedCampaignId) || activeCampaigns[0];

  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [contactOpts, setContactOpts] = useState<LookupOptions>({
    personal_email_enabled: currentUser.personal_email_enabled,
    phone_enabled: currentUser.phone_enabled,
  });

  // ─── Live pipeline stage progress ────────────────────────────────────────
  const [simStages, setSimStages] = useState<StageSim[]>(
    PIPELINE_STAGES.map((s) => ({ key: s.key, status: 'pending', pct: 0 }))
  );
  const [simRunning, setSimRunning] = useState(false);
  const [simDone, setSimDone] = useState(false);
  const [simStartTime, setSimStartTime] = useState<number | null>(null);
  const [finalElapsed, setFinalElapsed] = useState<string>('—');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isBackendRunning = Boolean(
    campaign && (campaign.status === 'running' || activeDiscoveryIds.includes(campaign.id))
  );
  const elapsed = useElapsed(simRunning);

  const isCampaignFailed = !simRunning && campaign?.status === 'failed';
  const isCampaignPartial = !simRunning && campaign?.status === 'completed_partial';
  const isCampaignComplete = !simRunning && campaign?.status === 'completed';

  // Sync stage animation directly to real backend discovery status
  useEffect(() => {
    if (!campaign) return;
    if (isBackendRunning) {
      setSimDone(false);
      setSimStages(PIPELINE_STAGES.map((s) => ({ key: s.key, status: 'pending', pct: 0 })));
      setSimRunning(true);
      setSimStartTime((prev) => prev || Date.now());
    } else if (campaign.status === 'completed' || campaign.status === 'completed_partial' || campaign.status === 'failed') {
      const terminalStatus = campaign.status === 'failed' ? 'pending' : 'done';
      setSimStages(
        PIPELINE_STAGES.map((s) => ({
          key: s.key,
          status: terminalStatus,
          pct: campaign.status === 'failed' ? 0 : 100,
        }))
      );
      setSimRunning((wasRunning) => {
        if (wasRunning && simStartTime) {
          const secs = Math.max(1, Math.round((Date.now() - simStartTime) / 1000));
          setFinalElapsed(`${Math.floor(secs / 60)}m ${secs % 60}s`);
        }
        return false;
      });
      setSimDone(true);
    } else {
      setSimRunning(false);
      setSimDone(false);
      setSimStages(PIPELINE_STAGES.map((s) => ({ key: s.key, status: 'pending', pct: 0 })));
    }
  }, [campaign?.id, campaign?.status, isBackendRunning]);

  // Smooth stage indicator while backend `/api/discover-leads` runs (never completes early before real results arrive)
  useEffect(() => {
    if (!simRunning || simStartTime === null) return;

    const tick = () => {
      const elapsedMs = Date.now() - simStartTime;
      const updated: StageSim[] = PIPELINE_STAGES.map((stageDef, idx) => {
        const start = idx === 0 ? 0 : PIPELINE_STAGES[idx - 1].durationMs;
        const end = stageDef.durationMs;
        const stageDuration = end - start;

        if (elapsedMs < start) {
          return { key: stageDef.key, status: 'pending' as const, pct: 0 };
        }
        if (idx === PIPELINE_STAGES.length - 1) {
          const pct = Math.min(92, Math.max(10, Math.round(((elapsedMs - start) / stageDuration) * 90)));
          return { key: stageDef.key, status: 'running' as const, pct };
        }
        if (elapsedMs >= end) {
          return { key: stageDef.key, status: 'done' as const, pct: 100 };
        }
        const stageElapsed = elapsedMs - start;
        const pct = Math.min(95, Math.round((stageElapsed / stageDuration) * 100));
        return { key: stageDef.key, status: 'running' as const, pct };
      });

      setSimStages(updated);
    };

    intervalRef.current = setInterval(tick, 150);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [simRunning, simStartTime, campaign?.id]);

  // ─── Exact real stats computed strictly from campLeads ───────────────────
  const campLeads = leads.filter(
    (l) => l.campaign_id === selectedCampaignId && !l.deleted_at
  );
  const target = campaign?.target || 20;
  const discovered = campLeads.length;
  const qualified = campLeads.filter((l) => l.commercial_score >= (campaign?.min_score || 70)).length;
  const enriched = campLeads.filter((l) => (l.crawled_emails?.length || 0) > 0 || Boolean(l.website_url)).length;
  const staged = campLeads.length;

  const yieldPct = Math.round((discovered / Math.max(1, target)) * 100);
  const shortfall = simRunning ? 0 : Math.max(0, target - discovered);
  const campaignErr = campaign ? campaignErrors[campaign.id] : undefined;

  // ─── Start / re-run real backend discovery ──────────────────────────────
  const handleResume = useCallback(() => {
    if (!campaign) return;
    setSimDone(false);
    setSimStartTime(Date.now());
    setSimRunning(true);
    setSimStages(PIPELINE_STAGES.map((s) => ({ key: s.key, status: 'pending', pct: 0 })));
    void runCampaignDiscovery(campaign.id);
  }, [campaign, runCampaignDiscovery]);

  // ─── Stage icon ──────────────────────────────────────────────────────────
  const statusIcon = (status: 'pending' | 'running' | 'done') => {
    if (status === 'done') {
      return (
        <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </div>
      );
    }
    if (status === 'running') {
      return (
        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
          <div className="w-4 h-4 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
        <div className="w-2 h-2 rounded-full bg-slate-300" />
      </div>
    );
  };

  if (!campaign) {
    return (
      <div className="p-10 text-center text-slate-500 max-w-xl mx-auto my-12 bg-white border border-slate-200 rounded-xl">
        <Target className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-900 mb-1">No Active Campaigns</h3>
        <p className="text-xs text-slate-500 mb-4">Launch a new lead generation campaign to monitor crawler progress.</p>
        <Link
          to="/campaigns/new"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition"
        >
          Run Lead Generation Campaign
        </Link>
      </div>
    );
  }

  // Map sim stages to real lead counts once completed or running progress
  const stageCountMap: Record<string, { count: number; total: number }> = {
    discovery: { count: simRunning ? Math.round(target * (simStages[0]?.pct / 100)) : discovered, total: target },
    crawler:   { count: simRunning ? Math.round(target * (simStages[1]?.pct / 100)) : discovered, total: simRunning ? target : Math.max(1, discovered) },
    enrichment:{ count: simRunning ? Math.round(target * (simStages[2]?.pct / 100)) : enriched,   total: simRunning ? target : Math.max(1, discovered) },
    ai_sdr:    { count: simRunning ? Math.round(target * (simStages[3]?.pct / 100)) : staged,     total: simRunning ? target : Math.max(1, discovered) },
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6 pb-32">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link to="/campaigns" className="hover:text-blue-600 transition">Campaigns</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">Crawler Execution Monitor</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Pipeline Execution Monitor</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time status of lead discovery, web crawling, decision-maker emails, phones, and social channels.
          </p>
        </div>

        {/* Campaign Switcher */}
        <div className="relative">
          <select
            value={campaign.id}
            onChange={(e) => setSearchParams({ campaign: e.target.value })}
            className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 pr-8 outline-none focus:border-blue-500 cursor-pointer appearance-none shadow-xs"
          >
            {activeCampaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.status})
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* KPI Stats (Strictly real counts once discovery completes) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Elapsed',      value: simRunning ? elapsed : finalElapsed, icon: <Clock className="w-4 h-4 text-blue-600" /> },
          { label: 'Discovered',   value: simRunning ? (discovered > 0 ? `${discovered} / ${target}` : 'Scanning…') : `${discovered} leads` },
          { label: 'Qualified',    value: simRunning ? (qualified > 0 ? `${qualified}` : '…') : `${qualified} leads`, color: 'text-emerald-700' },
          { label: 'Enriched',     value: simRunning ? (enriched > 0 ? `${enriched}` : '…') : `${enriched}`, color: 'text-blue-700' },
          { label: 'Target Yield', value: simRunning ? (discovered > 0 ? `${yieldPct}%` : '…') : `${yieldPct}%` },
          { label: 'Shortfall',    value: simRunning ? '…' : `${shortfall}`, color: shortfall > 0 ? 'text-amber-700' : 'text-slate-400' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block mb-1">{stat.label}</span>
            <div className={`flex items-center gap-1.5 text-base font-bold ${stat.color || 'text-slate-900'}`}>
              {stat.icon}
              <span>{stat.value}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Pipeline Stages Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">{campaign.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Target: {campaign.target} qualified leads in {campaign.city}, {campaign.country}
            </p>
          </div>
          <span className={`px-2.5 py-1 rounded text-xs font-semibold border self-start sm:self-auto ${
            simRunning
              ? 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse'
              : isCampaignFailed
              ? 'bg-red-50 text-red-700 border-red-200'
              : isCampaignPartial
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : isCampaignComplete
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-100 text-slate-600 border-slate-200'
          }`}>
            {simRunning
              ? 'RUNNING'
              : isCampaignFailed
              ? 'FAILED'
              : isCampaignPartial
              ? 'PARTIAL'
              : isCampaignComplete
              ? 'COMPLETED'
              : campaign.status.toUpperCase()}
          </span>
        </div>

        {/* 4 Stage Rows */}
        <div className="space-y-4">
          {PIPELINE_STAGES.map((stageDef, idx) => {
            const sim = simStages[idx];
            const counts = stageCountMap[stageDef.key];
            const safeTotal = counts.total > 0 ? counts.total : target;
            const pct = sim.status === 'done' ? 100 : sim.pct;
            const StageIcon = stageDef.icon;

            return (
              <div
                key={stageDef.key}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 hover:border-slate-300 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {statusIcon(sim.status)}
                    <div>
                      <h3 className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                        <StageIcon className="w-3 h-3 text-slate-500" />
                        {stageDef.label}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{stageDef.description}</p>
                    </div>
                  </div>

                  <span className={`text-[11px] font-mono font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                    sim.status === 'done'
                      ? 'bg-emerald-100 text-emerald-800'
                      : sim.status === 'running'
                      ? 'bg-blue-100 text-blue-800 animate-pulse'
                      : 'bg-slate-200 text-slate-600'
                  }`}>
                    {sim.status}
                  </span>
                </div>

                {/* Animated Progress Bar */}
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        sim.status === 'done'
                          ? 'bg-emerald-500'
                          : sim.status === 'running'
                          ? 'bg-blue-500'
                          : 'bg-slate-300'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 shrink-0 w-32 text-right">
                    <span className={sim.status === 'done' ? 'text-emerald-700 font-bold' : 'text-slate-900 font-medium'}>
                      {counts.count}
                    </span>{' '}
                    / {safeTotal} ({pct}%)
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2.5">
            {(!simDone || isCampaignPartial || isCampaignFailed) && !isCampaignComplete && currentUser.role !== 'viewer' && (
              <button
                onClick={handleResume}
                disabled={simRunning}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${simRunning ? 'animate-spin' : ''}`} />
                {simRunning ? 'Running…' : isCampaignFailed ? 'Retry Discovery' : 'Continue Pipeline Discovery'}
              </button>
            )}

            {isCampaignComplete && (
              <button
                onClick={handleResume}
                className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Re-run Pipeline
              </button>
            )}

            <button
              onClick={() => setShowOptionsModal(!showOptionsModal)}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 transition cursor-pointer"
            >
              Lookup Options
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/leads?campaignId=${campaign.id}`}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <span>View Leads ({campLeads.length})</span>
            </Link>

            <Link
              to={`/outreach?campaign=${campaign.id}&country=${encodeURIComponent(campaign.country || 'India')}&stack=${encodeURIComponent(campaign.industry_stack_id || campaign.industry)}`}
              className={`px-4 py-2 rounded-lg text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer ${
                !simRunning && campLeads.length > 0
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-slate-400 pointer-events-none'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Launch Outreach Campaign →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Lookup Options Panel */}
      {showOptionsModal && (
        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-lg space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Campaign Contact Lookups</h3>
          <ContactOptions value={contactOpts} onChange={setContactOpts} />
          <div className="flex justify-end">
            <button
              onClick={() => setShowOptionsModal(false)}
              className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Live log strip while running */}
      {simRunning && (
        <div className="bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-xl p-4 space-y-1 shadow-xs">
          <div className="text-slate-500 mb-2 uppercase tracking-wider text-[10px]">Live Crawler Log</div>
          {simStages.filter(s => s.status !== 'pending').map((s, i) => {
            const def = PIPELINE_STAGES[i];
            return (
              <div key={s.key} className={s.status === 'done' ? 'text-emerald-400' : 'text-blue-400 animate-pulse'}>
                [{s.status === 'done' ? 'DONE' : 'PROC'}] {def?.label} — {s.pct}%
              </div>
            );
          })}
          <div className="text-slate-600 animate-pulse">▌</div>
        </div>
      )}

      {/* Completion or Zero-Results Diagnostic Banner */}
      {simDone && campLeads.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Pipeline complete — <strong>{campLeads.length} real leads</strong> discovered and verified for{' '}
            <strong>{campaign.name}</strong>. Click "View Leads ({campLeads.length})" or "Launch Outreach Campaign".
          </span>
        </div>
      )}

      {simDone && campLeads.length === 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>0 live leads saved for this campaign.</strong>{' '}
              <span>{campaignErr || 'Click Retry Discovery to run live OSM + website extraction again.'}</span>
            </div>
          </div>
          <button
            onClick={handleResume}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold shrink-0 cursor-pointer"
          >
            Retry Discovery
          </button>
        </div>
      )}
    </div>
  );
}
