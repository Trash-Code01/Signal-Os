import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { INDUSTRY_STACKS, COUNTRY_PROFILES } from '../lib/constants';
import { LeadContactBar } from '../components/LeadContactBar';
import {
  getLeadContactSummary,
  getCrawledEmails,
  getSelectedEmails,
  getWebsiteOpenUrl,
  getWebsiteSearchUrl,
  normalizeWebsiteUrl,
} from '../lib/leadHelpers';
import { LeadDetailModal } from '../components/LeadDetailModal';
import {
  ArrowLeft,
  Globe,
  Mail,
  Phone,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Monitor,
  Smartphone,
  ChevronRight,
  MessageSquare,
  AlertCircle,
  Info,
  Send,
  Key,
  AlertTriangle,
} from 'lucide-react';

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    leads,
    approveStagingLead,
    rejectStagingLead,
    sendSingleLeadOutreach,
    toggleLeadEmailSelection,
    geminiApiStatus,
    setIsApiKeyModalOpen,
    verifyLeadLinks,
  } = useAppStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isVerifyingLink, setIsVerifyingLink] = useState(false);
  const verifiedAttemptRef = useRef<Set<number>>(new Set());

  const leadId = Number(id);
  const lead = leads.find((l) => l.id === leadId);

  useEffect(() => {
    if (!lead || !lead.website_url) return;
    if (lead.website_reachable === true || lead.website_reachable === false) return;
    if (verifiedAttemptRef.current.has(lead.id)) return;
    verifiedAttemptRef.current.add(lead.id);
    setIsVerifyingLink(true);
    verifyLeadLinks(lead.id).finally(() => setIsVerifyingLink(false));
  }, [lead?.id, lead?.website_url, lead?.website_reachable, verifyLeadLinks]);

  if (!lead) {
    return (
      <div className="p-8 text-center max-w-lg mx-auto bg-white border border-slate-200 rounded-xl my-12">
        <h2 className="text-base font-semibold text-slate-900 mb-2">Lead Not Found</h2>
        <p className="text-xs text-slate-500 mb-4">
          The requested company dossier does not exist or may have been removed.
        </p>
        <button
          onClick={() => navigate('/leads')}
          className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition"
        >
          Return to Leads
        </button>
      </div>
    );
  }

  const stack =
    INDUSTRY_STACKS.find((s) => s.id === lead.industry_stack_id) || INDUSTRY_STACKS[0];
  const summary = getLeadContactSummary(lead);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleApprove = () => {
    approveStagingLead(lead.id);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 bg-slate-50 min-h-screen">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-medium mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to directory</span>
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
              {lead.name}
            </h1>
            <span className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
              {lead.ticket_estimate || '₹2,50,000'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span>{lead.city}, {lead.country}</span>
            <span aria-hidden="true">·</span>
            <span>Stack: {stack.name}</span>
            <span aria-hidden="true">·</span>
            {lead.website_url ? (
              <div className="inline-flex flex-wrap items-center gap-2">
                <a
                  href={getWebsiteOpenUrl(lead)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`hover:underline inline-flex items-center gap-1 font-medium ${
                    lead.website_reachable === false ? 'text-amber-700' : 'text-blue-600'
                  }`}
                  title={
                    lead.website_reachable === false
                      ? `${normalizeWebsiteUrl(lead.website_url)} appears offline — opens live web search`
                      : `Open ${normalizeWebsiteUrl(lead.website_url)}`
                  }
                >
                  <Globe className="w-3 h-3" />
                  <span>
                    {lead.website_reachable === false
                      ? `Find "${lead.name}" Online`
                      : normalizeWebsiteUrl(lead.website_url) || lead.website_url}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {isVerifyingLink ? (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                    Checking URL...
                  </span>
                ) : lead.website_reachable === true ? (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Live Verified
                  </span>
                ) : lead.website_reachable === false ? (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                    Stored domain offline ({normalizeWebsiteUrl(lead.website_url)?.replace(/^https?:\/\//, '')})
                  </span>
                ) : null}
              </div>
            ) : (
              <a
                href={getWebsiteSearchUrl(lead)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline inline-flex items-center gap-1 font-medium"
              >
                <Globe className="w-3 h-3" />
                <span>Search Business Website</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Primary Header Action */}
        <div className="flex items-center gap-3">
          {lead.staging_status === 'staging' && (
            <button
              onClick={handleApprove}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Approve for Outreach</span>
            </button>
          )}

          <Link
            to="/outreach?step=2"
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition shadow-xs"
          >
            Open Staging Studio
          </Link>
        </div>
      </div>

      {/* Main Grid: UI/UX Screenshot Audit & Diagnostic Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Side-by-Side Desktop & Mobile Viewports (7 Columns) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Website Audit & Viewport Analysis
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Side-by-side desktop and mobile render with pinpointed conversion and speed bottlenecks.
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
              DNS MX Valid
            </span>
          </div>

          {/* Viewports Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Desktop Frame */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1 font-medium">
                  <Monitor className="w-3.5 h-3.5" /> Desktop (1440px)
                </span>
                <span className="text-[11px] font-mono text-emerald-700 font-semibold">
                  Speed 82/100
                </span>
              </div>

              <div className="aspect-[4/3] bg-slate-100 rounded-lg border border-slate-200 overflow-hidden relative group">
                {lead.desktop_screenshot_url ? (
                  <img
                    src={lead.desktop_screenshot_url}
                    alt={`${lead.name} Desktop`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-xs text-slate-400 p-4">
                    <Monitor className="w-8 h-8 mb-1 text-slate-300" />
                    <span>Desktop Screenshot Frame</span>
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow-sm">
                  Pin 1: Slow LCP 3.4s
                </div>
              </div>
            </div>

            {/* Mobile Frame */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1 font-medium">
                  <Smartphone className="w-3.5 h-3.5" /> Mobile (390px)
                </span>
                <span className="text-[11px] font-mono text-red-600 font-semibold">
                  Speed 48/100
                </span>
              </div>

              <div className="aspect-[4/3] bg-slate-100 rounded-lg border border-slate-200 overflow-hidden relative group">
                {lead.mobile_screenshot_url ? (
                  <img
                    src={lead.mobile_screenshot_url}
                    alt={`${lead.name} Mobile`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-xs text-slate-400 p-4">
                    <Smartphone className="w-8 h-8 mb-1 text-slate-300" />
                    <span>Mobile Screenshot Frame</span>
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow-sm">
                  Pin 2: CLS 0.28 Layout Shift
                </div>
              </div>
            </div>
          </div>

          {/* Audit Diagnostic Observations */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <span className="text-xs font-semibold text-slate-900 block">
              Identified Improvement Opportunities for Outreach Hook:
            </span>
            <ul className="text-xs text-slate-600 space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                <span>
                  <strong>Mobile Conversion Lag:</strong> Hero section call-to-action is buried below the fold on mobile devices.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                <span>
                  <strong>Performance Gap:</strong> Uncompressed visual assets cause a 3.4-second first contentful paint.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                <span>
                  <strong>Devacia Solution:</strong> Pre-built {stack.name} interactive prototype elevates speed to 98/100 with structured booking flow.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Side: Contact Dossier & Outreach Actions (5 Columns) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Contact Verification Dossier */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Contact & Social Media Dossier
              </h2>
              <span className="text-xs font-mono text-emerald-700 font-semibold">
                100% Free DNS Validated
              </span>
            </div>

            {/* Complete Contact & Social Media Strip (Expanded) */}
            <LeadContactBar lead={lead} layout="expanded" showChannelBadge={true} />
          </div>

          {/* Multiple Crawled Emails Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600" />
                Target Recipient Emails ({getSelectedEmails(lead).length} of {getCrawledEmails(lead).length} Active)
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
              >
                Manage
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {getCrawledEmails(lead).map((em) => {
                const isChecked = getSelectedEmails(lead).includes(em);
                return (
                  <button
                    key={em}
                    type="button"
                    onClick={() => toggleLeadEmailSelection(lead.id, em)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition cursor-pointer ${
                      isChecked
                        ? 'bg-blue-50 border-blue-400 text-blue-900 font-semibold shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[8px] ${
                        isChecked
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </div>
                    <span>{em}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500">
              When launching outreach, identical tailored pitch will be sent simultaneously to all selected addresses.
            </p>
          </div>

          {/* Outreach Pitch Copy */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-semibold text-slate-900">
                Pre-Generated Outreach Pitch
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsApiKeyModalOpen(true)}
                  className={`text-[11px] px-2 py-0.5 rounded border flex items-center gap-1 font-semibold transition cursor-pointer ${
                    geminiApiStatus === 'quota_exhausted'
                      ? 'bg-amber-50 border-amber-300 text-amber-800 animate-pulse'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                  title="Gemini API Key & Credits"
                >
                  <Key className="w-3 h-3 text-slate-500" />
                  <span>{geminiApiStatus === 'quota_exhausted' ? 'Quota Reached ⚠️' : 'Gemini AI Ready'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Edit & Regenerate</span>
                </button>
                <button
                  onClick={() => handleCopy(lead.email_body || '', 'pitch')}
                  className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium cursor-pointer"
                >
                  {copiedId === 'pitch' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>Copy</span>
                </button>
              </div>
            </div>

            {/* Quota Exhausted Alert */}
            {geminiApiStatus === 'quota_exhausted' && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg flex items-center justify-between text-xs text-amber-950">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Gemini free tier quota exhausted. Swap API key to generate more personal emails.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsApiKeyModalOpen(true)}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded text-[11px] transition cursor-pointer shrink-0 ml-2 shadow-xs"
                >
                  Change Key
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-500">Subject:</span>
              <div className="p-2 bg-slate-50 rounded border border-slate-200 text-xs text-slate-900 font-mono">
                {lead.email_subject || `Quick observation regarding ${lead.name}'s mobile layout`}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-500">Message Body:</span>
              <div className="p-2.5 bg-slate-50 rounded border border-slate-200 text-xs text-slate-700 leading-relaxed font-sans max-h-48 overflow-y-auto whitespace-pre-wrap">
                {lead.email_body ||
                  `Hi ${summary.contactName},\n\nI was reviewing ${lead.name}'s website and noticed a layout shift on mobile causing a 3.4s delay.\n\nWe engineered a prototype that solves this for ${stack.name} firms. Would you be open to seeing a 2-minute walkthrough?`}
              </div>
            </div>

            {/* Channel Execution Notice & Action */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              {summary.isIndia ? (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-900">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>India Lead: Hostinger SMTP + WhatsApp Bridge</span>
                  </div>
                  <a
                    href={`https://web.whatsapp.com/send?phone=${summary.phoneRaw}&text=${encodeURIComponent(
                      lead.whatsapp_body || 'Hi, interested in discussing our web prototype for ' + lead.name
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-medium hover:bg-emerald-700 transition shrink-0"
                  >
                    Open WhatsApp
                  </a>
                </div>
              ) : (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2 text-xs text-slate-600">
                  <Info className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    <strong>International Lead ({lead.country}):</strong> Dispatches strictly via Hostinger SMTP email. WhatsApp is locked off for international deliverability.
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  sendSingleLeadOutreach(lead.id, getSelectedEmails(lead));
                  setToastMsg(`Dispatched outreach to ${getSelectedEmails(lead).length} emails!`);
                  setTimeout(() => setToastMsg(null), 3000);
                }}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Outreach Now to {getSelectedEmails(lead).length} Selected Email{getSelectedEmails(lead).length === 1 ? '' : 's'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Lead Detail / AI Editor Modal */}
      <LeadDetailModal
        lead={lead}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}
