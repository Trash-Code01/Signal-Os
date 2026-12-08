import React, { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { useAppDialog } from '../components/AppDialogProvider';
import { INDUSTRY_STACKS, COUNTRY_PROFILES } from '../lib/constants';
import { LeadContactBar } from '../components/LeadContactBar';
import { getLeadContactSummary, getCrawledEmails, getSelectedEmails, getLeadSourceLinks } from '../lib/leadHelpers';
import {
  Search,
  RotateCcw,
  ChevronDown,
  Globe,
  SlidersHorizontal,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Send,
  Mail,
  Check,
  ExternalLink,
  MessageSquare,
  Filter,
} from 'lucide-react';
import ExportDropdown from '../components/ExportDropdown';
import type { ExportFormat, ExportScope } from '../lib/exportUtils';
import type { LeadGrade, LeadStage, TargetCountry, Lead } from '../types';

interface Filters {
  q: string;
  website: string;
  channel: string;
  stage: string;
  grade: string;
  campaignId: string;
  industry: string;
  country: string;
  contact: string;
  minScore: string;
  sort: string;
}

const EMPTY_FILTERS: Filters = {
  q: '',
  website: 'all',
  channel: '',
  stage: 'all',
  grade: 'all',
  campaignId: '',
  industry: 'all',
  country: 'all',
  contact: 'all',
  minScore: '',
  sort: 'best',
};

const SELECT_CLS =
  'w-full bg-slate-50 border border-slate-200 text-slate-900 text-xs rounded-lg px-2.5 py-1.5 outline-none appearance-none focus:border-blue-500 focus:bg-white transition-colors cursor-pointer';
const LABEL_CLS = 'block text-[10px] font-semibold text-slate-500 mb-1 uppercase tracking-wider';

export default function LeadsPage() {
  const [searchParams] = useSearchParams();
  const initialCampaignId = searchParams.get('campaignId') || searchParams.get('campaign') || '';
  const initialQuery = searchParams.get('q') || '';
  const initialCountry = searchParams.get('country') || 'all';
  const initialIndustry = searchParams.get('industry') || 'all';

  const {
    leads,
    campaigns,
    deleteLeads,
    permanentDeleteLeads,
    sendSingleLeadOutreach,
    currentUser,
  } = useAppStore();
  const navigate = useNavigate();
  const { confirm } = useAppDialog();

  const [filters, setFilters] = useState<Filters>({
    ...EMPTY_FILTERS,
    campaignId: initialCampaignId,
    q: initialQuery,
    country: initialCountry,
    industry: initialIndustry,
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const activeLeads = useMemo(() => leads.filter((l) => !l.deleted_at), [leads]);
  const countries = ['India', 'USA', 'UK', 'Australia'] as const;

  const updateFilters = (patch: Partial<Filters>) => setFilters((p) => ({ ...p, ...patch }));
  const resetFilters = () => setFilters({ ...EMPTY_FILTERS, q: filters.q });

  const activeFilterCount = Object.entries(filters).filter(
    ([k, v]) => k !== 'q' && k !== 'sort' && v && v !== 'all'
  ).length;

  const filteredLeads = useMemo(() => {
    return activeLeads
      .filter((lead) => {
        // Search query
        if (filters.q.trim()) {
          const q = filters.q.toLowerCase().trim();
          const matchName = lead.name.toLowerCase().includes(q);
          const matchCity = lead.city.toLowerCase().includes(q);
          const matchIndustry = lead.industry.toLowerCase().includes(q);
          const matchProblem = (lead.primary_problem || '').toLowerCase().includes(q);
          const matchContact = lead.contacts.some(
            (c) => (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q)
          );
          if (!matchName && !matchCity && !matchIndustry && !matchProblem && !matchContact) return false;
        }

        // Campaign ID filter
        if (filters.campaignId && String(lead.campaign_id) !== filters.campaignId) {
          return false;
        }

        // Country filter
        if (filters.country !== 'all') {
          if (filters.country === 'international') {
            if (lead.country === 'India') return false;
          } else if (lead.country !== filters.country) {
            return false;
          }
        }

        // Industry filter
        if (filters.industry !== 'all') {
          if (lead.industry !== filters.industry && lead.industry_stack_id !== filters.industry) {
            return false;
          }
        }

        // Website filter
        if (filters.website !== 'all') {
          if (filters.website === 'no_website' && lead.website_status !== 'no_website') return false;
          if (filters.website === 'has_website' && lead.website_status !== 'has_website') return false;
        }

        // Stage filter
        if (filters.stage !== 'all' && lead.stage !== filters.stage) return false;

        return true;
      })
      .sort((a, b) => {
        if (filters.sort === 'best') return b.commercial_score - a.commercial_score;
        if (filters.sort === 'newest') return b.id - a.id;
        if (filters.sort === 'name') return a.name.localeCompare(b.name);
        return 0;
      });
  }, [activeLeads, filters]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredLeads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLeads.map((l) => l.id));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const handleBulkTrash = () => {
    if (selectedIds.length === 0) return;
    deleteLeads(selectedIds);
    setSelectedIds([]);
    showToast(`Moved ${selectedIds.length} leads to trash`);
  };

  const handleBulkPermanentDelete = async () => {
    if (selectedIds.length === 0) return;
    const ok = await confirm({
      title: 'Permanently Delete Leads',
      message: `Permanently delete ${selectedIds.length} selected lead(s)? This action cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      tone: 'danger',
    });
    if (ok) {
      permanentDeleteLeads(selectedIds);
      setSelectedIds([]);
      showToast(`Deleted ${selectedIds.length} leads permanently`);
    }
  };

  const handleExport = (format: ExportFormat, scope: ExportScope) => {
    const dataToExport = scope === 'selected' ? filteredLeads.filter((l) => selectedIds.includes(l.id)) : filteredLeads;
    if (format === 'json') {
      const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leads-export-${Date.now()}.json`;
      a.click();
    } else {
      // Basic CSV
      const headers = ['Company', 'Contact', 'Email', 'Phone', 'City', 'Country', 'Website', 'Crawled Emails'];
      const rows = dataToExport.map((l) => [
        `"${l.name}"`,
        `"${l.personal_name || l.contact_name || ''}"`,
        `"${l.crawl_email || l.personal_email || ''}"`,
        `"${l.primary_phone || ''}"`,
        `"${l.city}"`,
        `"${l.country}"`,
        `"${l.website_url || ''}"`,
        `"${(l.crawled_emails || []).join('; ')}"`,
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leads-export-${Date.now()}.csv`;
      a.click();
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-slate-50">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Sidebar Filters */}
      <aside
        className={`${
          isSidebarOpen ? 'w-72 border-r' : 'w-0 border-r-0'
        } shrink-0 bg-white border-slate-200 transition-all duration-200 overflow-y-auto p-4 md:p-5 flex flex-col justify-between hidden md:flex`}
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              Filter Leads
            </span>
            {activeFilterCount > 0 && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          {/* Quick Market Filter Toggle */}
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Market Focus</label>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => updateFilters({ country: 'international' })}
                className={`py-1 px-2 rounded-md transition text-center cursor-pointer ${
                  filters.country === 'international' ? 'bg-white text-blue-700 shadow-xs font-bold' : 'text-slate-500'
                }`}
              >
                🌐 International
              </button>
              <button
                type="button"
                onClick={() => updateFilters({ country: 'India' })}
                className={`py-1 px-2 rounded-md transition text-center cursor-pointer ${
                  filters.country === 'India' ? 'bg-white text-emerald-700 shadow-xs font-bold' : 'text-slate-500'
                }`}
              >
                🇮🇳 India
              </button>
            </div>
          </div>

          {/* Target Country Selection */}
          <div>
            <label className={LABEL_CLS}>Specific Country</label>
            <div className="relative">
              <select
                value={filters.country}
                onChange={(e) => updateFilters({ country: e.target.value })}
                className={SELECT_CLS}
              >
                <option value="all">All Countries</option>
                <option value="international">🌐 All International (US/UK/AU)</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {COUNTRY_PROFILES[c]?.flag} {c}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Campaign Selection */}
          <div>
            <label className={LABEL_CLS}>Campaign</label>
            <div className="relative">
              <select
                value={filters.campaignId}
                onChange={(e) => updateFilters({ campaignId: e.target.value })}
                className={SELECT_CLS}
              >
                <option value="">All Campaigns</option>
                {campaigns.filter((c) => !c.deleted_at).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Industry Selection */}
          <div>
            <label className={LABEL_CLS}>Industry Stack</label>
            <div className="relative">
              <select
                value={filters.industry}
                onChange={(e) => updateFilters({ industry: e.target.value })}
                className={SELECT_CLS}
              >
                <option value="all">All Industries</option>
                {INDUSTRY_STACKS.map((stack) => (
                  <option key={stack.id} value={stack.id}>
                    {stack.num}. {stack.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Website Status Selection */}
          <div>
            <label className={LABEL_CLS}>Website Status</label>
            <div className="relative">
              <select
                value={filters.website}
                onChange={(e) => updateFilters({ website: e.target.value })}
                className={SELECT_CLS}
              >
                <option value="all">All Leads</option>
                <option value="has_website">✓ Has Website (Audited & Crawled)</option>
                <option value="no_website">⚠️ No Website (Web Pitch Target)</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Sort Order */}
          <div>
            <label className={LABEL_CLS}>Sort Order</label>
            <div className="relative">
              <select
                value={filters.sort}
                onChange={(e) => updateFilters({ sort: e.target.value })}
                className={SELECT_CLS}
              >
                <option value="best">Quality Score (High to Low)</option>
                <option value="newest">Recently Discovered</option>
                <option value="name">Company Name (A-Z)</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Channel Policy Information */}
        <div className="mt-6 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
          <span className="font-semibold text-slate-900 block">Outreach Protocol:</span>
          <div>• <strong>India:</strong> Hostinger SMTP + WhatsApp</div>
          <div>• <strong>International:</strong> Strict SMTP Email Only</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <section className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
        {/* Top Header */}
        <header className="shrink-0 bg-white border-b border-slate-200 p-4 md:p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="hidden md:flex p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                title="Toggle Filters"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              <div>
                <h1 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <span>Master Leads Directory</span>
                  <span className="text-xs font-mono font-normal text-slate-500 tabular-nums">
                    ({filteredLeads.length} leads across all campaigns)
                  </span>
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Full intelligence dossiers with multi-email crawling, phone lines, social profiles, and screenshot analysis.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ExportDropdown
                totalCount={filteredLeads.length}
                selectedCount={selectedIds.length}
                onExport={handleExport}
                entityName="Leads"
                variant="header"
              />

              <Link
                to="/outreach"
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Go to Outreach Studio</span>
              </Link>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search leads by company, city, contact, industry or email..."
                value={filters.q}
                onChange={(e) => updateFilters({ q: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
              />
            </div>
          </div>

          {/* Bulk Action Banner */}
          {selectedIds.length > 0 && (
            <div className="flex items-center justify-between bg-blue-50 border border-blue-200 p-2.5 rounded-lg text-xs animate-in fade-in">
              <span className="text-blue-900 font-medium">
                {selectedIds.length} prospect{selectedIds.length > 1 ? 's' : ''} selected
              </span>
              <div className="flex items-center gap-2">
                {currentUser.role !== 'viewer' && (
                  <>
                    <button
                      onClick={handleBulkTrash}
                      className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-50 transition cursor-pointer"
                    >
                      Move to Trash
                    </button>
                    <button
                      onClick={handleBulkPermanentDelete}
                      className="px-2.5 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition cursor-pointer"
                    >
                      Delete
                    </button>
                  </>
                )}
                <button
                  onClick={() => setSelectedIds([])}
                  className="text-slate-500 hover:text-slate-900 px-2 py-1 cursor-pointer"
                >
                  Deselect all
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Leads Cards List */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3.5">
          {filteredLeads.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-xl">
              <p className="text-slate-500 text-xs font-medium">No leads match your current filter settings.</p>
              <button
                onClick={resetFilters}
                className="mt-2 text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            filteredLeads.map((lead) => {
              const isSelected = selectedIds.includes(lead.id);
              const summary = getLeadContactSummary(lead);
              const crawled = getCrawledEmails(lead);
              const selectedEmails = getSelectedEmails(lead);
              const hasSite = lead.website_status === 'has_website' && Boolean(lead.website_url);
              const isLaunched = lead.staging_status === 'launched';

              return (
                <div
                  key={lead.id}
                  className={`bg-white hover:border-slate-300 border rounded-xl p-4 sm:p-5 transition shadow-xs space-y-3 ${
                    isSelected ? 'border-blue-500 bg-blue-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(lead.id)}
                        className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            onClick={() => navigate(`/leads/${lead.id}`)}
                            className="font-bold text-slate-900 text-sm hover:text-blue-600 transition-colors cursor-pointer"
                          >
                            {lead.name}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-slate-100 text-slate-700 border">
                            {lead.city}, {lead.country}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.2 rounded border ${
                              hasSite
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {hasSite ? '✓ Has Website (Audited)' : '⚠️ No Website (Pitch Web)'}
                          </span>
                          <span className="text-[10px] text-slate-500 bg-slate-50 px-2 py-0.2 rounded border">
                            Campaign: {lead.campaign_name}
                          </span>
                          {isLaunched && (
                            <span className="text-[10px] font-semibold px-2 py-0.2 rounded bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                              <Check className="w-2.5 h-2.5 text-purple-600" /> Dispatched
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-500 mt-1">
                          Contact: <strong className="text-slate-800">{summary.contactName}</strong> ({summary.contactTitle}) · {lead.industry}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto text-xs">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {lead.ticket_estimate || '₹2,50,000'}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/leads/${lead.id}`)}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-semibold transition flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>Open Lead Workspace</span>
                      </button>

                      <button
                        type="button"
                        disabled={selectedEmails.length === 0}
                        onClick={() => {
                          if (selectedEmails.length === 0) return;
                          sendSingleLeadOutreach(lead.id, selectedEmails);
                          showToast(`Outreach sent to ${selectedEmails.length} email(s) for ${lead.name}!`);
                        }}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition flex items-center gap-1 shadow-xs cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send Now</span>
                      </button>
                    </div>
                  </div>

                  {/* Multi-Email Discovered Summary */}
                  <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                    <span className="text-slate-400 font-semibold text-[11px] flex items-center gap-1">
                      <Mail className="w-3 h-3 text-blue-600" />
                      Crawled Emails ({crawled.length}):
                    </span>
                    {crawled.length === 0 ? (
                      <span className="text-[11px] text-slate-400 italic">No verified email published</span>
                    ) : (
                      crawled.map((em) => (
                        <span
                          key={em}
                          className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
                            selectedEmails.includes(em)
                              ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          {em}
                        </span>
                      ))
                    )}
                  </div>

                  {/* Source Verification Links (Critical for verifying No-Website leads) */}
                  {(() => {
                    const sourceLinks = getLeadSourceLinks(lead);
                    if (sourceLinks.length === 0) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-slate-400 font-semibold flex items-center gap-1">
                          <Globe className="w-3 h-3 text-emerald-600" />
                          {hasSite ? 'Verified Links:' : 'Lead Sources (Verify Business):'}
                        </span>
                        {sourceLinks.map((src) => (
                          <a
                            key={`${src.label}-${src.url}`}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-medium transition ${
                              !hasSite
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border-slate-200'
                            }`}
                            title={src.url}
                          >
                            <span>{src.label}</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                          </a>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Complete Contact & Social Media Strip */}
                  <div className="pt-2 border-t border-slate-100">
                    <LeadContactBar lead={lead} layout="compact" showChannelBadge={true} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
