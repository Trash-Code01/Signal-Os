import React from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { COUNTRY_PROFILES, INDUSTRY_STACKS } from '../lib/constants';
import { getInSoftwareApiConfig } from '../lib/apiConfig';
import type { TargetCountry } from '../types';
import {
  ArrowRight,
  CheckCircle2,
  Users,
  Send,
  Layers,
  Clock,
  TrendingUp,
  ShieldCheck,
  Mail,
} from 'lucide-react';
import IncomingRepliesWidget from '../components/IncomingRepliesWidget';

export default function DashboardPage() {
  const { leads, campaigns, dispatchLogs } = useAppStore();

  const totalLeads = leads.filter((l) => !l.deleted_at).length;
  const stagingLeads = leads.filter((l) => !l.deleted_at && l.staging_status === 'staging').length;
  const approvedLeads = leads.filter((l) => !l.deleted_at && l.staging_status === 'approved').length;
  const launchedLeads = leads.filter((l) => !l.deleted_at && l.staging_status === 'launched').length;

  const totalPipelineValue = '₹18,50,000 / $24,500';

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-8 space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Executive Command Center
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Real-time operations summary across 4 country corridors and 10 industry stacks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/outreach"
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <span>Launch 3-Step Outreach</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Metric Strip - Minimal Light Enterprise */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Total Verified Prospects
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            {totalLeads}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Free DNS MX heuristics active
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Pending Staging Review
          </div>
          <div className="text-2xl font-bold font-mono text-amber-700 mt-1 tabular-nums">
            {stagingLeads}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Ready for 1-click audit approval
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Dispatched Outbound
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            {launchedLeads + dispatchLogs.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Via Hostinger SMTP pool
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Active Pipeline Value
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 mt-1 tabular-nums">
            {totalPipelineValue}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            10 industry stacks active
          </div>
        </div>
      </div>

      {/* Incoming Prospect Email Replies Widget */}
      <IncomingRepliesWidget />

      {/* 4-Country Operations Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Country Outreach Corridors</h2>
            <p className="text-xs text-slate-500">
              Jurisdiction-specific outreach rules, channels, and delivery configurations.
            </p>
          </div>
          <span className="text-xs text-slate-500">4 Active Regions</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['India', 'USA', 'UK', 'Australia'] as TargetCountry[]).map((country) => {
            const profile = COUNTRY_PROFILES[country];
            const countryCount = leads.filter((l) => !l.deleted_at && l.country === country).length;
            const countryStaged = leads.filter(
              (l) => !l.deleted_at && l.country === country && l.staging_status === 'staging'
            ).length;

            return (
              <div
                key={country}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm">{country}</span>
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {countryCount} prospects
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400">Hubs: </span>
                      <span className="font-medium text-slate-800">{profile.hubs}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Channel Policy: </span>
                      <span className="font-medium text-slate-800">
                        {profile.channelPolicy === 'email_and_whatsapp' ? 'Email & WhatsApp' : 'Direct SMTP Email'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Phone Code: </span>
                      <span className="font-medium text-slate-800">{profile.phoneCode}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-500">
                    {countryStaged} in staging
                  </span>
                  <Link
                    to={`/outreach?step=1`}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    <span>Target</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Primary Workflow Shortcut Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Unified 3-Step Outreach Workflow
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            1. Target Country & Stack → 2. Review Audit in Staging Gate → 3. Launch via Free SMTP Rotation.
          </p>
        </div>

        <Link
          to="/outreach"
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 shrink-0"
        >
          <span>Open Outreach Studio</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* SMTP & Free Architecture Footer Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-slate-400 shrink-0" />
          <span>
            Hostinger SMTP &amp; IMAP Connected:{' '}
            <strong className="text-slate-800">
              {getInSoftwareApiConfig().smtp.mailboxes.join(', ')}
            </strong>{' '}
            active for outbound &amp; live reply sync.
          </span>
        </div>

        <Link to="/settings" className="font-semibold text-blue-600 hover:text-blue-700 shrink-0">
          Configure Mailboxes & View Zero-Key Status →
        </Link>
      </div>
    </div>
  );
}
