import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import {
  Search,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Target,
  Send,
  Users,
  Radio,
  ArrowRight,
  ShieldCheck,
  Globe,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Mail,
  Check,
  MessageSquare,
} from 'lucide-react';
import ExportDropdown from '../components/ExportDropdown';
import { exportCampaignsWithLeads, type ExportFormat, type ExportScope } from '../lib/exportUtils';
import type { CampaignStatus, Lead } from '../types';
import { COUNTRY_PROFILES } from '../lib/constants';
import { LeadDetailModal } from '../components/LeadDetailModal';
import { getCrawledEmails, getSelectedEmails, getLeadContactSummary } from '../lib/leadHelpers';
import { LinkedInIcon, InstagramIcon, TwitterIcon, FacebookIcon, MapsPinIcon } from '../components/SocialIcons';

export default function CampaignsPage() {
  const navigate = useNavigate();
  const {
    campaigns,
    leads,
    deleteCampaigns,
    recoverCampaigns,
    permanentDeleteCampaigns,
    sendCampaignOutreach,
    currentUser,
  } = useAppStore();

  const [statusTab, setStatusTab] = useState<'active' | 'trash'>('active');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [expandedCampaignId, setExpandedCampaignId] = useState<number | null>(null);

  // Single Lead Inspection Modal
  const [inspectingLead, setInspectingLead] = useState<Lead | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [sendingCampaignId, setSendingCampaignId] = useState<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const isTrash = Boolean(c.deleted_at);
      if (statusTab === 'active' && isTrash) return false;
      if (statusTab === 'trash' && !isTrash) return false;

      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          c.name.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          (c.city && c.city.toLowerCase().includes(q)) ||
          (c.country && c.country.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [campaigns, statusTab, search]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCampaigns.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCampaigns.map((c) => c.id));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkAction = (action: 'delete' | 'recover' | 'permanent') => {
    if (!selectedIds.length) return;
    if (action === 'delete') {
      deleteCampaigns(selectedIds);
    } else if (action === 'recover') {
      recoverCampaigns(selectedIds);
    } else if (action === 'permanent') {
      if (window.confirm('Are you sure you want to permanently delete these campaigns?')) {
        permanentDeleteCampaigns(selectedIds);
      }
    }
    setSelectedIds([]);
  };

  const handleExport = (format: ExportFormat, scope: ExportScope) => {
    const targetCampaigns =
      scope === 'selected' && selectedIds.length > 0
        ? filteredCampaigns.filter((c) => selectedIds.includes(c.id))
        : filteredCampaigns;

    const targetIds = targetCampaigns.map((c) => c.id);
    const relatedLeads = leads.filter((l) => targetIds.includes(l.campaign_id));

    exportCampaignsWithLeads({
      campaigns: targetCampaigns,
      leads: relatedLeads,
      format,
    });
  };

  const handle1ClickCampaignSend = (campaignId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSendingCampaignId(campaignId);
    setTimeout(() => {
      const res = sendCampaignOutreach(campaignId);
      setSendingCampaignId(null);
      showToast(
        `Dispatched outreach to ${res.emailsSent} recipient emails across ${res.totalLeads} leads in campaign!`
      );
    }, 1000);
  };

  const toggleExpand = (campaignId: number) => {
    setExpandedCampaignId((prev) => (prev === campaignId ? null : campaignId));
  };

  const statusBadge = (status: CampaignStatus) => {
    if (status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Completed
        </span>
      );
    }
    if (status === 'running' || status === 'processing') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping"></span> Running
        </span>
      );
    }
    if (status === 'completed_partial') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-600" /> Partial Target
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3 text-rose-600" /> Failed
      </span>
    );
  };

  return (
    <div className="p-4 md:p-8 max-w-[1440px] w-full mx-auto space-y-6 pb-24">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
              Lead Generation & Outreach Campaigns
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-mono">Crawler Discovery & 1-Click Outreach</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Campaigns Hub
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View all lead discovery campaigns and created outreach runs. Select a campaign to inspect its leads and launch outreach in a single click.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end">
          <ExportDropdown
            totalCount={filteredCampaigns.length}
            selectedCount={selectedIds.length}
            onExport={handleExport}
            entityName="Campaigns"
            variant="header"
          />

          {currentUser.role !== 'viewer' && (
            <Link
              to="/campaigns/new"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition shadow-xs whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Run New Campaign (10 to 2000 Leads)
            </Link>
          )}
        </div>
      </div>

      {/* Workflow Navigation Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-slate-900 block">
              Direct Campaign-to-Outreach Workflow
            </span>
            <span className="text-slate-500 text-[11px]">
              Every campaign groups discovered leads by industry and country. Click <strong>&quot;1-Click Outreach&quot;</strong> to dispatch all leads in that campaign immediately or review each lead&apos;s multiple crawled emails and screenshot audit.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/outreach?market=international"
            className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition"
          >
            🌐 International Outreach
          </Link>
          <Link
            to="/outreach?market=india"
            className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
          >
            🇮🇳 India Outreach
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-slate-200">
        <button
          onClick={() => {
            setStatusTab('active');
            setSelectedIds([]);
          }}
          className={`pb-2.5 px-2 text-xs font-semibold transition cursor-pointer ${
            statusTab === 'active'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Active Campaigns ({campaigns.filter((c) => !c.deleted_at).length})
        </button>
        <button
          onClick={() => {
            setStatusTab('trash');
            setSelectedIds([]);
          }}
          className={`pb-2.5 px-2 text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
            statusTab === 'trash'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Trash ({campaigns.filter((c) => Boolean(c.deleted_at)).length})
        </button>
      </div>

      {/* Main Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {/* Search & Actions Bar */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-slate-50/75">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search campaigns by name, city, country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 text-xs text-slate-900 rounded-lg pl-9 pr-4 py-1.5 outline-none focus:border-blue-500 transition placeholder:text-slate-400"
            />
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">{selectedIds.length} selected</span>
              {statusTab === 'active' ? (
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Move ({selectedIds.length}) to Trash
                </button>
              ) : (
                <>
                  <button
                    onClick={() => handleBulkAction('recover')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Recover
                  </button>
                  <button
                    onClick={() => handleBulkAction('permanent')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                  >
                    Permanent Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Campaigns Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase tracking-wider border-b border-slate-200 font-semibold">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={
                      filteredCampaigns.length > 0 && selectedIds.length === filteredCampaigns.length
                    }
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-slate-700">Campaign Name & Volume</th>
                <th className="px-4 py-3 text-slate-700">Country & City</th>
                <th className="px-4 py-3 text-slate-700">Industry Stack</th>
                <th className="px-4 py-3 text-slate-700">Outreach Channel Policy</th>
                <th className="px-4 py-3 text-slate-700">Progress</th>
                <th className="px-4 py-3 text-right text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <p className="text-sm font-medium text-slate-600">No campaigns found.</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click &quot;Run New Campaign&quot; to discover leads for any target volume (10 up to 2,000).
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((c) => {
                  const isSelected = selectedIds.includes(c.id);
                  const isExpanded = expandedCampaignId === c.id;
                  const relatedLeads = leads.filter((l) => l.campaign_id === c.id && !l.deleted_at);
                  const pct = c.target > 0 ? Math.min(100, Math.round((c.progress / c.target) * 100)) : 100;
                  const countryProf = c.country ? COUNTRY_PROFILES[c.country] : null;
                  const isIndia = c.country === 'India';
                  const launchedCount = relatedLeads.filter((l) => l.staging_status === 'launched').length;

                  return (
                    <React.Fragment key={c.id}>
                      <tr
                        className={`hover:bg-slate-50/80 transition group ${
                          isSelected ? 'bg-blue-50/50' : ''
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(c.id)}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
                          />
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleExpand(c.id)}
                              className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                              title="Toggle campaign leads view"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-blue-600" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                            <div>
                              <span
                                onClick={() => toggleExpand(c.id)}
                                className="font-semibold text-slate-900 hover:text-blue-600 transition cursor-pointer"
                              >
                                {c.name}
                              </span>
                              <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                                <span className="font-mono text-blue-700 font-semibold">{c.target} Target Volume</span>
                                <span>·</span>
                                <span className="font-mono text-slate-500">{relatedLeads.length} leads generated</span>
                                {launchedCount > 0 && (
                                  <>
                                    <span>·</span>
                                    <span className="text-purple-600 font-semibold">{launchedCount} dispatched</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {countryProf && <span className="text-sm">{countryProf.flag}</span>}
                            <span className="font-medium text-slate-900">
                              {c.country || 'Global'}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500">
                            {c.city ? c.city : 'Target Metro'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="inline-block capitalize px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                            {c.sub_industry || c.industry}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                              isIndia
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-blue-50 text-blue-800 border-blue-200'
                            }`}
                          >
                            {isIndia ? <MessageSquare className="w-3 h-3 text-emerald-600" /> : <ShieldCheck className="w-3 h-3 text-blue-600" />}
                            <span>{isIndia ? 'Email & WhatsApp' : 'Email Only'}</span>
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="w-28">
                            <div className="flex justify-between text-[11px] mb-1 font-mono">
                              <span className="text-slate-600">{relatedLeads.length} leads</span>
                              <span className="text-slate-400">{c.target}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full"
                                style={{ width: `${Math.min(100, Math.round((relatedLeads.length / Math.max(1, c.target)) * 100))}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => handle1ClickCampaignSend(c.id, e)}
                              disabled={sendingCampaignId === c.id || relatedLeads.length === 0}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-[11px] flex items-center gap-1 shadow-xs transition cursor-pointer"
                              title="1-Click outreach dispatch to all leads in this campaign"
                            >
                              <Send className="w-3 h-3" />
                              <span>{sendingCampaignId === c.id ? 'Sending...' : '1-Click Outreach'}</span>
                            </button>

                            <Link
                              to={`/outreach?campaign=${c.id}&market=${isIndia ? 'india' : 'international'}`}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition"
                              title="Open Outreach Studio for this campaign"
                            >
                              Studio
                            </Link>

                            <button
                              type="button"
                              onClick={() => toggleExpand(c.id)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer"
                              title="Inspect campaign leads"
                            >
                              <Users className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Campaign Leads View */}
                      {isExpanded && (
                        <tr className="bg-slate-50/90 border-b border-slate-200">
                          <td colSpan={7} className="p-4 sm:p-5">
                            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                <div>
                                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-blue-600" />
                                    Leads inside &quot;{c.name}&quot; ({relatedLeads.length} leads)
                                  </h4>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    Click any lead to inspect screenshots, select which crawled emails to message, or edit AI SDR copy.
                                  </p>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={(e) => handle1ClickCampaignSend(c.id, e)}
                                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>Dispatch All {relatedLeads.length} Leads</span>
                                  </button>
                                </div>
                              </div>

                              <div className="divide-y divide-slate-100">
                                {relatedLeads.map((l) => {
                                  const sum = getLeadContactSummary(l);
                                  const crawled = getCrawledEmails(l);
                                  const selected = getSelectedEmails(l);
                                  const hasSite = l.website_status === 'has_website' && Boolean(l.website_url);

                                  return (
                                    <div
                                      key={l.id}
                                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                          <span
                                            onClick={() => {
                                              setInspectingLead(l);
                                              setIsModalOpen(true);
                                            }}
                                            className="font-bold text-slate-900 hover:text-blue-600 cursor-pointer"
                                          >
                                            {l.name}
                                          </span>
                                          <span className="text-[10px] text-slate-400">·</span>
                                          <span className="text-slate-600 font-medium">
                                            {sum.contactName} ({sum.contactTitle})
                                          </span>
                                          <span
                                            className={`text-[10px] font-semibold px-2 py-0.2 rounded border ${
                                              hasSite
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-amber-50 text-amber-700 border-amber-200'
                                            }`}
                                          >
                                            {hasSite ? 'Website Audited' : 'No Website'}
                                          </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                                          <span className="font-mono text-slate-700">{sum.phone}</span>
                                          <span>·</span>
                                          <span className="font-mono text-blue-700">
                                            {selected.length} of {crawled.length} Crawled Emails Selected
                                          </span>
                                          <span>·</span>
                                          {/* Social links */}
                                          <div className="flex items-center gap-1">
                                            <a href={sum.socials.linkedin} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-blue-700 p-0.5">
                                              <LinkedInIcon className="w-3 h-3" />
                                            </a>
                                            <a href={sum.socials.instagram} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-pink-600 p-0.5">
                                              <InstagramIcon className="w-3 h-3" />
                                            </a>
                                            <a href={sum.socials.maps} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-emerald-600 p-0.5">
                                              <MapsPinIcon className="w-3 h-3" />
                                            </a>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setInspectingLead(l);
                                            setIsModalOpen(true);
                                          }}
                                          className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                                        >
                                          <Sparkles className="w-3 h-3 text-amber-500" />
                                          <span>AI Edit & Emails</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SINGLE LEAD MODAL */}
      <LeadDetailModal
        lead={inspectingLead}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setInspectingLead(null);
        }}
        onSave={(updated) => {
          setInspectingLead(updated);
        }}
      />
    </div>
  );
}
