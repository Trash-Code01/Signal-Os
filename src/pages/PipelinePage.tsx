import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { INDUSTRY_STACKS, COUNTRY_PROFILES } from '../lib/constants';
import type { DealItem, DealStage, TargetCountry } from '../types';
import {
  Kanban,
  MessageSquare,
  DollarSign,
  ArrowRight,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Mail,
  X,
} from 'lucide-react';

const STAGES: Array<{ id: DealStage; label: string; description: string }> = [
  {
    id: 'reply_received',
    label: '1. Positive Reply',
    description: 'Interest confirmed via Email / WhatsApp',
  },
  {
    id: 'prototype_sent',
    label: '2. 1-Page Prototype',
    description: 'Custom visual mockup link delivered',
  },
  {
    id: 'discovery_booked',
    label: '3. Discovery Call',
    description: 'Meeting scheduled with decision maker',
  },
  {
    id: 'proposal_sent',
    label: '4. Proposal Active',
    description: 'Scope & pricing under executive review',
  },
  {
    id: 'closed_won',
    label: '5. Closed Won',
    description: 'Deposit paid · Retainer kicked off',
  },
];

export default function PipelinePage() {
  const { deals, updateDealStage } = useAppStore();
  const [selectedCountryFilter, setSelectedCountryFilter] = useState<'all' | TargetCountry>('all');
  const [activeThreadModal, setActiveThreadModal] = useState<DealItem | null>(null);

  const filteredDeals = deals.filter((d) => {
    if (selectedCountryFilter !== 'all' && d.country !== selectedCountryFilter) return false;
    return true;
  });

  const getStageIndex = (stage: DealStage) => STAGES.findIndex((s) => s.id === stage);

  const moveDeal = (dealId: string, currentStage: DealStage, direction: 'forward' | 'backward') => {
    const curIdx = getStageIndex(currentStage);
    const targetIdx = direction === 'forward' ? curIdx + 1 : curIdx - 1;
    if (targetIdx >= 0 && targetIdx < STAGES.length) {
      updateDealStage(dealId, STAGES[targetIdx].id);
    }
  };

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
              Pipeline &amp; Deal Closing
            </h1>
            <Link
              to="/crm"
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1 shadow-2xs transition"
            >
              <span>CRM Database</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Triaging positive Hostinger SMTP &amp; WhatsApp replies through prototypes to closed retainers.
          </p>
        </div>

        {/* Country Filter Bar */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
          {(['all', 'India', 'USA', 'UK', 'Australia'] as const).map((country) => (
            <button
              key={country}
              onClick={() => setSelectedCountryFilter(country)}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                selectedCountryFilter === country
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {country === 'all' ? 'All Corridors' : country}
            </button>
          ))}
        </div>
      </div>

      {/* 5-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
        {STAGES.map((stage) => {
          const stageDeals = filteredDeals.filter((d) => d.stage === stage.id);

          return (
            <div
              key={stage.id}
              className="bg-slate-100/70 border border-slate-200 rounded-xl p-3 flex flex-col min-h-[500px]"
            >
              {/* Column Header */}
              <div className="pb-3 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 text-xs">{stage.label}</span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {stageDeals.length}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 truncate">{stage.description}</div>
              </div>

              {/* Deal Cards */}
              <div className="flex-1 space-y-2.5 pt-3">
                {stageDeals.length > 0 ? (
                  stageDeals.map((deal) => {
                    const stageIdx = getStageIndex(deal.stage);
                    const canMoveBack = stageIdx > 0;
                    const canMoveForward = stageIdx < STAGES.length - 1;

                    return (
                      <div
                        key={deal.id}
                        className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs hover:border-slate-300 transition space-y-2"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-semibold text-slate-900 text-xs block truncate">
                              {deal.company_name}
                            </span>
                            <span className="text-[11px] font-mono font-semibold text-slate-900 shrink-0 tabular-nums">
                              {deal.value_display}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {deal.contact_name} · {deal.country}
                          </div>
                        </div>

                        {/* Recent Thread Snip */}
                        {deal.snippet && (
                          <div
                            onClick={() => setActiveThreadModal(deal)}
                            className="p-2 bg-slate-50 rounded text-[11px] text-slate-600 line-clamp-2 cursor-pointer hover:bg-slate-100 transition"
                          >
                            "{deal.snippet}"
                          </div>
                        )}

                        {/* Triage Movement Controls */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <button
                            disabled={!canMoveBack}
                            onClick={() => moveDeal(deal.id, deal.stage, 'backward')}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                            title="Move back"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setActiveThreadModal(deal)}
                            className="text-[11px] text-blue-600 hover:underline font-medium"
                          >
                            View Thread
                          </button>

                          <button
                            disabled={!canMoveForward}
                            onClick={() => moveDeal(deal.id, deal.stage, 'forward')}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                            title="Advance stage"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-6 text-center text-[11px] text-slate-400">
                    No active deals
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Message Thread Modal */}
      {activeThreadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {activeThreadModal.company_name}
                </h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  {activeThreadModal.contact_name} · {activeThreadModal.country}
                </div>
              </div>
              <button
                onClick={() => setActiveThreadModal(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-semibold text-slate-900 block">Latest Inbound Communication:</span>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 leading-relaxed font-sans whitespace-pre-wrap">
                {activeThreadModal.snippet || 'No message recorded.'}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs">
              <span className="font-mono text-slate-700">
                Value: <strong>{activeThreadModal.value_display}</strong>
              </span>
              <button
                onClick={() => setActiveThreadModal(null)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
