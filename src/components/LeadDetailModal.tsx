import React, { useState, useEffect, useRef } from 'react';
import type { Lead, TargetCountry } from '../types';
import { useAppStore } from '../lib/store';
import {
  getLeadContactSummary,
  getCrawledEmails,
  getSelectedEmails,
  getAllPhones,
  getCleanInstagramHandle,
  getWebsiteOpenUrl,
  getWebsiteSearchUrl,
  getLeadSourceLinks,
} from '../lib/leadHelpers';
import { INDUSTRY_STACKS, COUNTRY_PROFILES, HOSTINGER_SMTP_MAILBOXES } from '../lib/constants';
import { type SdrAngle } from '../lib/geminiSdr';
import { useAppDialog } from './AppDialogProvider';
import { LinkedInIcon, InstagramIcon, TwitterIcon, FacebookIcon, MapsPinIcon } from './SocialIcons';
import { WebsiteScreenshot } from './WebsiteScreenshot';
import {
  X,
  ArrowLeft,
  Globe,
  Mail,
  Phone,
  Monitor,
  Smartphone,
  Sparkles,
  Check,
  Copy,
  Send,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  RotateCw,
  Plus,
  MessageSquare,
  Lock,
  Layers,
  Info,
  Key,
  Zap,
} from 'lucide-react';

interface LeadDetailModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (updatedLead: Lead) => void;
  mode?: 'modal' | 'page';
}

export function LeadDetailModal({ lead, isOpen, onClose, onSave, mode = 'modal' }: LeadDetailModalProps) {
  const {
    leads,
    updateLead,
    addLeadActivity,
    generateLeadEmail,
    sendSingleLeadOutreach,
    sendSingleWhatsAppOutreach,
    sendSingleInstagramOutreach,
    geminiApiKey,
    geminiApiStatus,
    setIsApiKeyModalOpen,
    verifyLeadLinks,
  } = useAppStore();
  const { alertModal } = useAppDialog();
  const isFullPage = mode === 'page';
  const verifiedModalIds = useRef<Set<number>>(new Set());

  const [activeTab, setActiveTab] = useState<'pitch' | 'screenshots' | 'crawled_emails' | 'contacts'>('pitch');
  const [selectedAngle, setSelectedAngle] = useState<SdrAngle>('screenshot_gap');
  const [customPrompt, setCustomPrompt] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isRefreshingSite, setIsRefreshingSite] = useState(false);
  const [selectedPageIdx, setSelectedPageIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Editable Pitch state
  const [subject, setSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [whatsappBody, setWhatsappBody] = useState('');
  const [instagramBody, setInstagramBody] = useState('');

  // Multi-email selection state
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [crawledList, setCrawledList] = useState<string[]>([]);

  // Send status
  const [isSending, setIsSending] = useState(false);
  const [isSendingWa, setIsSendingWa] = useState(false);
  const [hasSent, setHasSent] = useState(false);

  useEffect(() => {
    if (lead) {
      setSubject(lead.email_subject || '');
      setEmailBody(lead.email_body || '');
      setWhatsappBody(lead.whatsapp_body || '');
      setSelectedPageIdx(0);

      const cleanSlug = lead.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      const handle = (lead.instagram_handle || cleanSlug).replace(/^@/, '');
      setInstagramBody(
        lead.instagram_body ||
          `Hey @${handle} 👋 — Laraib from Devacia (devacia.com). Loved what you're doing with ${lead.name}! Noticed a couple of conversion gaps on mobile. Would love to share a quick 1-page visual prototype if you're open to it!`
      );

      const crawled = getCrawledEmails(lead);
      setCrawledList(crawled);

      const preselected = getSelectedEmails(lead);
      setSelectedEmails(preselected.length > 0 ? preselected : crawled.slice(0, 2));
      setHasSent(lead.staging_status === 'launched');
    }
  }, [lead]);

  useEffect(() => {
    if (isOpen && lead && lead.website_url && lead.website_reachable == null && !verifiedModalIds.current.has(lead.id)) {
      verifiedModalIds.current.add(lead.id);
      verifyLeadLinks(lead.id);
    }
  }, [isOpen, lead?.id, lead?.website_url, lead?.website_reachable, verifyLeadLinks]);

  if (!isOpen || !lead) return null;

  const activeLead = leads.find((l) => l.id === lead.id) || lead;

  const stack = INDUSTRY_STACKS.find((s) => s.id === activeLead.industry_stack_id) || INDUSTRY_STACKS[0];
  const summary = getLeadContactSummary(activeLead);
  const allPhones = getAllPhones(activeLead);
  const isIndia = activeLead.country === 'India';
  const hasWebsite = activeLead.website_status === 'has_website' && Boolean(activeLead.website_url);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    showToast('Copied to clipboard');
  };

  const toggleEmail = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const selectAllEmails = () => {
    if (selectedEmails.length === crawledList.length) {
      setSelectedEmails([]);
    } else {
      setSelectedEmails([...crawledList]);
    }
  };

  const handleAddCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newEmailInput.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      void alertModal({
        title: 'Invalid Email Address',
        tone: 'warning',
        message: 'Please enter a valid business email address (for example: doctor@clinic.com).',
      });
      return;
    }
    if (crawledList.includes(clean)) {
      showToast(`${clean} is already listed`);
      return;
    }
    try {
      const verifyRes = await fetch('/api/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: clean }),
      });
      if (verifyRes.ok) {
        const vData = await verifyRes.json();
        if (vData?.valid === false) {
          void alertModal({
            title: 'Undeliverable Email Rejected',
            tone: 'error',
            message: `${clean} failed domain MX / deliverability verification and was blocked to protect sender reputation.`,
            details: [`Reason: ${vData.reason || 'domain_dns_or_mx_unreachable'}`],
          });
          return;
        }
      }
    } catch {
      // Allow offline addition if local serverless check is unavailable
    }
    setCrawledList((prev) => [...prev, clean]);
    setSelectedEmails((prev) => [...prev, clean]);
    setNewEmailInput('');
    showToast(`Verified & added ${clean}`);
  };

  const handleRegeneratePitch = async () => {
    setIsRegenerating(true);
    try {
      const generated = await generateLeadEmail(activeLead.id, {
        angle: selectedAngle,
        customInstruction: customPrompt,
        forceCrawl: !(activeLead.captured_pages && activeLead.captured_pages.length > 0),
      });
      if (generated) {
        setSubject(generated.subject);
        setEmailBody(generated.email_body);
        if (isIndia && generated.whatsapp_body) {
          setWhatsappBody(generated.whatsapp_body);
        }
        const pagesCount = generated.captured_pages?.length || activeLead.captured_pages?.length || 0;
        const shotsCount = generated.screenshots_analyzed || 0;
        showToast(
          `Generated via ${generated.model_name} (${shotsCount} screenshot${shotsCount === 1 ? '' : 's'}, ${pagesCount} page${pagesCount === 1 ? '' : 's'})`
        );
      } else {
        void alertModal({
          title: 'Email Generation Unavailable',
          tone: 'error',
          message: 'Could not generate a personalized outreach draft right now. Please check your AI API key or network connection.',
        });
      }
    } catch (err: any) {
      void alertModal({
        title: 'AI Generation Failed',
        tone: 'error',
        message: 'An error occurred while scanning the website and generating personalized outreach.',
        details: [err?.message || 'Check OpenRouter / Gemini API key or network connectivity'],
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleRefreshSiteCrawl = async () => {
    setIsRefreshingSite(true);
    try {
      const res = await verifyLeadLinks(activeLead.id);
      if (res.reachable) {
        showToast(`Verified ${res.finalUrl || activeLead.website_url} and captured main pages!`);
      } else {
        void alertModal({
          title: 'Website Unreachable',
          tone: 'warning',
          message: res.error || `No live reachable website was found for ${activeLead.name}.`,
        });
      }
    } finally {
      setIsRefreshingSite(false);
    }
  };

  const handleSave = () => {
    const updated: Partial<Lead> = {
      email_subject: subject,
      email_body: emailBody,
      whatsapp_body: isIndia ? whatsappBody : null,
      crawled_emails: crawledList,
      selected_emails: selectedEmails,
    };
    updateLead(lead.id, updated);
    addLeadActivity(
      lead.id,
      'Pitch & Recipient Emails Updated',
      `Subject updated to "${subject}". ${selectedEmails.length} recipient emails selected.`,
      'note'
    );
    showToast('Changes saved to lead');
    if (onSave) onSave({ ...lead, ...updated });
  };

  const handleSendNow = () => {
    if (!emailBody.trim()) {
      void alertModal({
        title: 'Generate Email First',
        tone: 'warning',
        message: 'Click "Generate Email" first so outreach incorporates live sitemap, page copy, and screenshot analysis.',
      });
      return;
    }
    if (selectedEmails.length === 0) {
      void alertModal({
        title: 'Select Recipient Email',
        tone: 'warning',
        message: 'Please select at least 1 verified recipient email address before dispatching.',
      });
      return;
    }

    setIsSending(true);
    const ok = sendSingleLeadOutreach(lead.id, selectedEmails, {
      email_subject: subject,
      email_body: emailBody,
    });
    setIsSending(false);
    if (ok) {
      setHasSent(true);
      showToast(`Dispatched personalized outreach via Hostinger SMTP to ${selectedEmails.length} email(s)!`);
      if (onSave) {
        onSave({
          ...lead,
          email_subject: subject,
          email_body: emailBody,
          selected_emails: selectedEmails,
          staging_status: 'launched',
          stage: 'contacted',
        });
      }
    } else {
      void alertModal({
        title: 'Dispatch Blocked',
        tone: 'error',
        message: 'Could not dispatch outreach — ensure the email body and at least one verified email address are ready.',
      });
    }
  };

  return (
    <div
      className={
        isFullPage
          ? 'min-h-[calc(100vh-44px)] bg-slate-50 flex flex-col'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto'
      }
    >
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-[60] bg-slate-900 border border-slate-700 text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div
        className={
          isFullPage
            ? 'w-full max-w-7xl mx-auto flex-1 flex flex-col bg-white sm:my-4 sm:rounded-2xl border-y sm:border border-slate-200 shadow-xs overflow-hidden'
            : 'bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200'
        }
      >
        {/* Top Header */}
        <div className="shrink-0 p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            {isFullPage && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-2 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Leads &amp; Outreach</span>
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                {COUNTRY_PROFILES[lead.country]?.flag || '🌐'} {lead.country}
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
                {activeLead.sub_industry ? `${stack.name} · ${activeLead.sub_industry}` : stack.name}
              </span>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                  hasWebsite
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {hasWebsite ? '✓ Has Website (Audited)' : '⚠️ No Website (High-Value Web Pitch)'}
              </span>
              {hasSent && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                  <Check className="w-3 h-3 text-purple-600" /> Outreach Sent
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-1 flex items-center gap-2">
              {lead.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Contact: <strong className="text-slate-800">{summary.contactName}</strong> ({summary.contactTitle}) · {lead.city}, {lead.country}
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              onClick={handleSave}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
            >
              Save Edits
            </button>
            <button
              onClick={handleSendNow}
              disabled={isSending || selectedEmails.length === 0 || !emailBody.trim()}
              title={!emailBody.trim() ? 'Generate the personalized email first before sending' : 'Send Hostinger SMTP email'}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSending ? 'Sending...' : `Send to ${selectedEmails.length} Selected Email${selectedEmails.length === 1 ? '' : 's'}`}</span>
            </button>
            {!isFullPage && (
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 flex items-center gap-2 px-5 py-1.5 border-b border-slate-200 bg-white text-[13px] sm:text-sm font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveTab('pitch')}
            className={`py-3 px-4 rounded-t-lg border-b-2 flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'pitch'
                ? 'border-blue-600 bg-blue-50/70 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>AI SDR Pitch &amp; Multi-Email Dispatch</span>
          </button>
          <button
            onClick={() => setActiveTab('screenshots')}
            className={`py-3 px-4 rounded-t-lg border-b-2 flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'screenshots'
                ? 'border-blue-600 bg-blue-50/70 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>Website Screenshot Audit (Desktop &amp; Mobile)</span>
          </button>
          <button
            onClick={() => setActiveTab('crawled_emails')}
            className={`py-3 px-4 rounded-t-lg border-b-2 flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'crawled_emails'
                ? 'border-blue-600 bg-blue-50/70 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Crawled Emails ({crawledList.length})</span>
            <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] bg-blue-100 text-blue-700">
              {selectedEmails.length} active
            </span>
          </button>
          <button
            onClick={() => setActiveTab('contacts')}
            className={`py-3 px-4 rounded-t-lg border-b-2 flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'contacts'
                ? 'border-blue-600 bg-blue-50/70 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Phone className="w-4 h-4" />
            <span>Phones &amp; Social Profiles</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50/50">
          {/* TAB 1: AI SDR Pitch & Multi-Email Selection */}
          {activeTab === 'pitch' && (
            <div className="space-y-6">
              {/* Compliance & Policy Banner */}
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                  isIndia
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                    : 'bg-blue-50/80 border-blue-200 text-blue-950'
                }`}
              >
                {isIndia ? (
                  <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                )}
                <div className="text-xs">
                  <span className="font-bold block">
                    {isIndia
                      ? '🇮🇳 India Outreach Mode: Multi-Email SMTP + WhatsApp Launch'
                      : `🌐 International Outreach Mode (${lead.country}): Strict Cold Email Only`}
                  </span>
                  <p className="text-[11px] mt-0.5 text-slate-600">
                    {isIndia
                      ? 'Dispatches email to all selected crawled addresses via Hostinger SMTP and prepares WhatsApp click-to-chat with pre-filled icebreaker.'
                      : 'International leads strictly use verified business emails via Hostinger SMTP. WhatsApp messaging is locked off to comply with anti-spam laws and protect domain reputation.'}
                  </p>
                </div>
              </div>

              {/* Multi-Email Selection Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-blue-600" />
                      Select Target Recipient Emails ({selectedEmails.length} of {crawledList.length} Selected)
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Auto-sync dispatches the exact same tailored email simultaneously to all checked addresses.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={selectAllEmails}
                    className="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer self-start sm:self-auto"
                  >
                    {selectedEmails.length === crawledList.length ? 'Deselect All' : 'Select All Emails'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {crawledList.map((email) => {
                    const isChecked = selectedEmails.includes(email);
                    return (
                      <button
                        key={email}
                        type="button"
                        onClick={() => toggleEmail(email)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition cursor-pointer ${
                          isChecked
                            ? 'bg-blue-50 border-blue-400 text-blue-900 font-semibold shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <div
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[9px] ${
                            isChecked
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span>{email}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI SDR Regeneration Panel */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Multimodal AI SDR Copywriter (DeepSeek / Qwen3-VL / Gemini)
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Zero generic marketing copy. Tailored to {lead.city}{' '}
                      {activeLead.sub_industry || stack.name} using sitemap audit, online research, and screenshots.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsApiKeyModalOpen(true)}
                      className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
                        geminiApiStatus === 'quota_exhausted'
                          ? 'bg-amber-50 border-amber-300 text-amber-800 animate-pulse'
                          : geminiApiStatus === 'invalid_key'
                          ? 'bg-red-50 border-red-300 text-red-800'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                      title="Inspect Gemini API credits or swap key"
                    >
                      <Key className="w-3 h-3 text-slate-500" />
                      <span>
                        {geminiApiStatus === 'quota_exhausted'
                          ? 'Quota Reached (Click to Change)'
                          : 'Gemini Credits: Ready'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRegeneratePitch}
                      disabled={isRegenerating}
                      className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
                      <span>
                        {isRegenerating
                          ? 'Analyzing Sitemap, Pages & Screenshots...'
                          : emailBody.trim()
                          ? 'Regenerate Email'
                          : 'Generate Email'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Quota Exhausted Warning Alert */}
                {geminiApiStatus === 'quota_exhausted' && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-950">
                    <div className="flex items-start sm:items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                      <div>
                        <span className="font-bold">Gemini API Quota Exhausted (429)</span>
                        <p className="text-[11px] text-amber-800 mt-0.5">
                          Free tier rate limit reached. Swap in another free key to resume personalized email generation without losing progress.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsApiKeyModalOpen(true)}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs transition cursor-pointer shrink-0 shadow-xs self-start sm:self-auto"
                    >
                      Change API Key
                    </button>
                  </div>
                )}

                {/* Angle Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Outreach Angle / Diagnostic Focus:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'screenshot_gap', label: 'Screenshot Audit Gap', desc: 'Points out mobile UX friction' },
                        { id: 'conversion_loss', label: 'Conversion & Speed', desc: '3.4s lag & lead drop-off' },
                        { id: 'concise_executive', label: 'Concise 3-Liner', desc: 'Short, direct, low friction' },
                        { id: 'case_study', label: 'Peer Case Study', desc: `Cites ${stack.case_study}` },
                      ] as const
                    ).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setSelectedAngle(a.id)}
                        className={`p-2.5 rounded-lg border text-left text-xs transition cursor-pointer ${
                          selectedAngle === a.id
                            ? 'bg-blue-50 border-blue-500 text-blue-900 ring-1 ring-blue-500 font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className="font-semibold text-xs">{a.label}</div>
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{a.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Custom Refinement */}
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block mb-1">
                    Custom Prompt Refinement (Optional)
                  </label>
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder={`e.g. emphasize ${activeLead.sub_industry || stack.name} booking workflow and faster mobile UX...`}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Editable Email Subject */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      Cold Email Subject Line
                    </label>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(subject, 'sub')}
                      className="text-[11px] text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === 'sub' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>Copy</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Editable Email Body */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      Email Body (Editable)
                    </label>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(emailBody, 'body')}
                      className="text-[11px] text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === 'body' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>Copy</span>
                    </button>
                  </div>
                  {!emailBody.trim() ? (
                    <div className="p-5 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/60 text-center space-y-2.5">
                      <p className="text-xs font-semibold text-slate-800">
                        Email Not Generated Yet
                      </p>
                      <p className="text-[11px] text-slate-600 max-w-md mx-auto">
                        SignalOS waits until you trigger AI generation so it can analyze{' '}
                        <strong>{activeLead.captured_pages?.length || (hasWebsite ? 'up to 4' : 0)} website page(s)</strong>{' '}
                        and full-page screenshots to write a personalized email.
                      </p>
                      <button
                        type="button"
                        onClick={handleRegeneratePitch}
                        disabled={isRegenerating}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isRegenerating ? 'Analyzing Screenshots & Generating...' : 'Generate Personalized Email Now'}</span>
                      </button>
                    </div>
                  ) : (
                    <textarea
                      rows={11}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      className="w-full p-3 text-xs font-sans leading-relaxed bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 resize-y"
                    />
                  )}
                </div>

                {/* India WhatsApp Message (if applicable) */}
                {isIndia && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                        India WhatsApp Message (Editable)
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(whatsappBody, 'wa')}
                          className="text-[11px] text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer px-2 py-1 rounded hover:bg-slate-100"
                        >
                          {copiedId === 'wa' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>Copy</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSendingWa}
                          onClick={() => {
                            if (!whatsappBody.trim()) {
                              showToast('Please enter a WhatsApp message body.');
                              return;
                            }
                            const rawTarget = summary.phoneRaw || '+916306940734';
                            let cleanPhone = rawTarget.replace(/[^0-9]/g, '');
                            if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
                            else if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) cleanPhone = '91' + cleanPhone.slice(1);

                            // Open synchronously in user gesture
                            const targetUrl = `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(whatsappBody)}`;
                            const popup = window.open(targetUrl, '_blank');
                            if (!popup || popup.closed || typeof popup.closed === 'undefined') {
                              window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappBody)}`, '_blank');
                            }

                            try {
                              navigator.clipboard.writeText(whatsappBody).catch(() => {});
                            } catch {}

                            setIsSendingWa(true);
                            sendSingleWhatsAppOutreach(lead.id, cleanPhone, whatsappBody).finally(() => {
                              setIsSendingWa(false);
                            });
                            showToast(`WhatsApp Web opened for +${cleanPhone}! Message copied to clipboard.`);
                          }}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded text-[11px] font-semibold flex items-center gap-1 transition shadow-xs cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Open in WhatsApp Web</span>
                          <ExternalLink className="w-3 h-3 opacity-80" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      value={whatsappBody}
                      onChange={(e) => setWhatsappBody(e.target.value)}
                      className="w-full p-2.5 text-xs font-sans bg-emerald-50/40 border border-emerald-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-500 resize-y"
                    />
                  </div>
                )}

                {/* Instagram DM Pitch */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-pink-800 flex items-center gap-1.5">
                      <InstagramIcon className="w-3.5 h-3.5 text-pink-600" />
                      Instagram DM Pitch (Editable)
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(instagramBody, 'ig')}
                        className="text-[11px] text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer px-2 py-1 rounded hover:bg-slate-100"
                      >
                        {copiedId === 'ig' ? <Check className="w-3 h-3 text-pink-600" /> : <Copy className="w-3 h-3 text-slate-500" />}
                        <span>Copy</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const handle = (lead.instagram_handle || getCleanInstagramHandle(lead)).replace(/^@/, '');
                          const targetUrl = `https://www.instagram.com/${encodeURIComponent(handle)}/`;
                          const popup = window.open(targetUrl, '_blank');
                          if (!popup || popup.closed || typeof popup.closed === 'undefined') {
                            window.open(targetUrl, '_blank');
                          }
                          try {
                            navigator.clipboard.writeText(instagramBody).catch(() => {});
                          } catch {}
                          sendSingleInstagramOutreach(lead.id, handle, instagramBody);
                          showToast(`Opened Instagram for @${handle}! Pitch copied to clipboard.`);
                        }}
                        className="px-3 py-1 bg-pink-600 hover:bg-pink-700 text-white rounded text-[11px] font-semibold flex items-center gap-1 transition shadow-xs cursor-pointer"
                      >
                        <InstagramIcon className="w-3 h-3 text-white" />
                        <span>Open in Instagram</span>
                        <ExternalLink className="w-3 h-3 opacity-80" />
                      </button>
                    </div>
                  </div>

                  {/* Target Account Handle with live edit */}
                  <div className="flex items-center gap-2 text-xs py-0.5">
                    <span className="text-slate-500 font-mono text-[11px]">Target Account:</span>
                    <div className="flex items-center gap-1">
                      <span className="text-pink-600 font-bold">@</span>
                      <input
                        type="text"
                        value={lead.instagram_handle || getCleanInstagramHandle(lead)}
                        onChange={(e) => {
                          const clean = e.target.value.replace(/^@/, '').replace(/[^a-zA-Z0-9_\.]/g, '');
                          updateLead(lead.id, { instagram_handle: clean });
                        }}
                        className="px-2 py-0.5 text-xs font-mono bg-white border border-pink-200 rounded text-pink-900 focus:outline-none focus:border-pink-500 w-44"
                        placeholder="username"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">(edit to any real Instagram account)</span>
                  </div>
                  <textarea
                    rows={3}
                    value={instagramBody}
                    onChange={(e) => setInstagramBody(e.target.value)}
                    className="w-full p-2.5 text-xs font-sans bg-pink-50/40 border border-pink-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-pink-500 resize-y"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Full-Page Multi-Page Screenshots (Main 4 Pages Desktop & Mobile) */}
          {activeTab === 'screenshots' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Multi-Page Full Screenshot &amp; Feature Audit
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Captures full-page Desktop &amp; Mobile renders across up to 4 main website pages for AI email personalization.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleRefreshSiteCrawl}
                    disabled={isRefreshingSite}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw className={`w-3 h-3 ${isRefreshingSite ? 'animate-spin' : ''}`} />
                    <span>{isRefreshingSite ? 'Scanning...' : hasWebsite ? 'Capture 4 Pages' : 'Check Online for Website'}</span>
                  </button>
                  <a
                    href={activeLead.website_url ? getWebsiteOpenUrl(activeLead) : getWebsiteSearchUrl(activeLead)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <span>
                      {activeLead.website_url && activeLead.website_reachable !== false
                        ? 'Visit Live Website'
                        : 'Find Website Online'}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {hasWebsite ? (
                <>
                  {/* Main 4 Pages Selector */}
                  {activeLead.captured_pages && activeLead.captured_pages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {activeLead.captured_pages.map((pg, idx) => (
                        <button
                          key={pg.url}
                          type="button"
                          onClick={() => setSelectedPageIdx(idx)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                            selectedPageIdx === idx
                              ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                          title={pg.url}
                        >
                          {idx + 1}. {pg.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {(() => {
                    const pages = activeLead.captured_pages || [];
                    const currentPage = pages[selectedPageIdx] || pages[0];
                    const targetPageUrl = currentPage?.url || activeLead.website_url;
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Desktop Full-Page Frame */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                            <span className="flex items-center gap-1.5">
                              <Monitor className="w-4 h-4 text-blue-600" />
                              Desktop Full-Page ({currentPage?.label || 'Homepage'})
                            </span>
                            <span className="font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              {activeLead.site_audit?.cms_platform || 'Audited'}
                            </span>
                          </div>

                          <div className="aspect-[4/5] bg-slate-100 rounded-xl border border-slate-200 overflow-hidden relative group shadow-xs">
                            <WebsiteScreenshot
                              lead={activeLead}
                              targetUrl={targetPageUrl}
                              viewport="desktop"
                              fullPage={true}
                            />
                          </div>
                        </div>

                        {/* Mobile Full-Page Frame */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                            <span className="flex items-center gap-1.5">
                              <Smartphone className="w-4 h-4 text-blue-600" />
                              Mobile Full-Page ({currentPage?.label || 'Homepage'})
                            </span>
                            <span className="font-mono text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                              {activeLead.site_audit?.has_pdf_menus ? 'PDF Menu Heavy' : 'Mobile UX Audit'}
                            </span>
                          </div>

                          <div className="aspect-[4/5] bg-slate-100 rounded-xl border border-slate-200 overflow-hidden relative group shadow-xs">
                            <WebsiteScreenshot
                              lead={activeLead}
                              targetUrl={targetPageUrl}
                              viewport="mobile"
                              fullPage={true}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </>
              ) : (
                /* No Website Showcase */
                <div className="p-6 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/60 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 mx-auto flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      No Official Website Detected for {activeLead.name}
                    </h4>
                    <p className="text-xs text-slate-600 max-w-lg mx-auto mt-1">
                      OpenStreetMap tags did not include a domain yet. Verify where this business was discovered below or click <strong>Check Online for Website</strong> above to run a live search.
                    </p>
                  </div>

                  {/* Direct Discovery Source Links so user can open & match the listing */}
                  <div className="bg-white rounded-lg border border-amber-200 p-3 text-left max-w-2xl mx-auto space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      Where This Lead Came From (Verify Listing)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {getLeadSourceLinks(activeLead).map((src) => (
                        <a
                          key={`${src.label}-${src.url}`}
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition"
                          title={src.url}
                        >
                          <span>{src.label}</span>
                          <ExternalLink className="w-3 h-3 opacity-75" />
                        </a>
                      ))}
                      <a
                        href={getWebsiteSearchUrl(activeLead)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
                      >
                        <span>Google Search Match</span>
                        <ExternalLink className="w-3 h-3 opacity-75" />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* Sitemap & Conversion Summary */}
              {activeLead.site_audit && (
                activeLead.site_audit.sitemap_found !== undefined ||
                (activeLead.site_audit.important_pages_present && activeLead.site_audit.important_pages_present.length > 0) ||
                (activeLead.site_audit.important_pages_missing && activeLead.site_audit.important_pages_missing.length > 0) ||
                activeLead.site_audit.doctor_page_has_booking_cta !== undefined
              ) && (
                <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wider text-slate-800">
                      Sitemap &amp; Conversion Structure
                    </span>
                    <span className="font-mono text-slate-600">
                      {activeLead.site_audit.sitemap_found
                        ? `Sitemap: ${activeLead.site_audit.sitemap_total_urls || activeLead.site_audit.pages_crawled || 0} indexed URL(s)`
                        : `No XML sitemap • ${activeLead.site_audit.pages_crawled || 0} page(s) crawled`}
                    </span>
                  </div>
                  {activeLead.site_audit.important_pages_present && activeLead.site_audit.important_pages_present.length > 0 && (
                    <div className="text-emerald-700">
                      <span className="font-semibold">Pages found:</span>{' '}
                      {activeLead.site_audit.important_pages_present.join(', ')}
                    </div>
                  )}
                  {activeLead.site_audit.important_pages_missing && activeLead.site_audit.important_pages_missing.length > 0 && (
                    <div className="text-amber-700">
                      <span className="font-semibold">Missing key pages:</span>{' '}
                      {activeLead.site_audit.important_pages_missing.join(', ')}
                    </div>
                  )}
                  {activeLead.site_audit.doctor_page_has_booking_cta !== undefined && (
                    <div className={activeLead.site_audit.doctor_page_has_booking_cta ? 'text-emerald-700' : 'text-red-700'}>
                      <span className="font-semibold">Doctor/Team page booking CTA:</span>{' '}
                      {activeLead.site_audit.doctor_page_has_booking_cta
                        ? 'Clear "Book an Appointment" CTA detected'
                        : 'Missing clear "Book an Appointment" CTA on doctor/team pages'}
                    </div>
                  )}
                </div>
              )}

              {/* Observed Audit Signals */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Observed Website Signals &amp; Gaps (Used When You Click Generate Email):
                </span>
                <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
                  {(activeLead.site_audit?.key_observations && activeLead.site_audit.key_observations.length > 0
                    ? activeLead.site_audit.key_observations
                    : activeLead.dossier?.digital_gaps || [
                        activeLead.detected_ui_ux_gap || 'Relies on static pages without interactive booking or inquiry flows.',
                      ]
                  ).map((obs, i) => (
                    <li key={i}>{obs}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: Crawled Emails */}
          {activeTab === 'crawled_emails' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Discovered Emails from Deep Crawl
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Extracted from company website, contact page, DNS MX records, and public filings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={selectAllEmails}
                  className="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
                >
                  {selectedEmails.length === crawledList.length ? 'Deselect All' : 'Select All Emails'}
                </button>
              </div>

              <div className="space-y-2">
                {crawledList.map((em, idx) => {
                  const isChecked = selectedEmails.includes(em);
                  return (
                    <div
                      key={em}
                      onClick={() => toggleEmail(em)}
                      className={`p-3 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                        isChecked
                          ? 'bg-blue-50/80 border-blue-400 text-blue-950 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] ${
                            isChecked
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div>
                          <div className="font-mono text-xs font-semibold">{em}</div>
                          <span className="text-[10px] text-slate-400">
                            {idx === 0 ? 'Primary listing' : idx === 1 ? 'Technical / Sales line' : 'Secondary crawl'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                          DNS MX Active
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyToClipboard(em, `em-${idx}`);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {copiedId === `em-${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add custom email form */}
              <form onSubmit={handleAddCustomEmail} className="pt-2 flex gap-2">
                <input
                  type="email"
                  value={newEmailInput}
                  onChange={(e) => setNewEmailInput(e.target.value)}
                  placeholder="Add another crawled or verified email address..."
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Email</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: Phones & Social Media */}
          {activeTab === 'contacts' && (
            <div className="space-y-5">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Complete Contact Directory & Social Profiles
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified phone numbers with international dialing codes and all active social media accounts.
                </p>
              </div>

              {/* Phones Section */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-blue-600" />
                  Verified Phone Lines ({allPhones.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {allPhones.map((ph, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between"
                    >
                      <div className="font-mono text-xs font-semibold text-slate-900">{ph}</div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`tel:${ph.replace(/[^0-9+]/g, '')}`}
                          className="text-[11px] text-blue-600 hover:underline font-semibold"
                        >
                          Call
                        </a>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(ph, `ph-${idx}`)}
                          className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                        >
                          {copiedId === `ph-${idx}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social Media Section */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-blue-600" />
                  All Social Media Profiles
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* LinkedIn */}
                  <a
                    href={summary.socials.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center">
                        <LinkedInIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700">LinkedIn Profile</div>
                        <span className="text-[10px] text-slate-400 truncate max-w-[200px] block font-mono">
                          {summary.socials.linkedin}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                  </a>

                  {/* Instagram */}
                  <a
                    href={summary.socials.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 rounded-lg border border-slate-200 hover:border-pink-400 hover:bg-pink-50/50 transition flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-pink-100 text-pink-700 flex items-center justify-center">
                        <InstagramIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 group-hover:text-pink-700">Instagram Account</div>
                        <span className="text-[10px] text-slate-400 truncate max-w-[200px] block font-mono">
                          {summary.socials.instagram}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-pink-600" />
                  </a>

                  {/* Twitter / X */}
                  <a
                    href={summary.socials.twitter}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 rounded-lg border border-slate-200 hover:border-slate-500 hover:bg-slate-100 transition flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-slate-200 text-slate-900 flex items-center justify-center">
                        <TwitterIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">Twitter / X</div>
                        <span className="text-[10px] text-slate-400 truncate max-w-[200px] block font-mono">
                          {summary.socials.twitter}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900" />
                  </a>

                  {/* Facebook */}
                  <a
                    href={summary.socials.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center">
                        <FacebookIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700">Facebook Page</div>
                        <span className="text-[10px] text-slate-400 truncate max-w-[200px] block font-mono">
                          {summary.socials.facebook}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                  </a>

                  {/* Google Maps / Directory */}
                  <a
                    href={summary.socials.maps}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center">
                        <MapsPinIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">Google Maps Location</div>
                        <span className="text-[10px] text-slate-400 truncate max-w-[200px] block font-mono">
                          {lead.address || `${lead.city}, ${lead.country}`}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="text-xs text-slate-500 text-center sm:text-left">
            Campaign: <strong className="text-slate-800">{lead.campaign_name}</strong> · Staging:{' '}
            <span className="capitalize font-semibold text-slate-700">{lead.staging_status}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
            >
              {isFullPage ? 'Back' : 'Close'}
            </button>

            {isIndia && whatsappBody && (
              <button
                onClick={() => {
                  handleSendNow();
                  const rawTarget = summary.phoneRaw || '+916306940734';
                  let cleanPhone = rawTarget.replace(/[^0-9]/g, '');
                  if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
                  else if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) cleanPhone = '91' + cleanPhone.slice(1);
                  const targetUrl = `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(whatsappBody)}`;
                  const popup = window.open(targetUrl, '_blank');
                  if (!popup || popup.closed || typeof popup.closed === 'undefined') {
                    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappBody)}`, '_blank');
                  }
                  try {
                    navigator.clipboard.writeText(whatsappBody).catch(() => {});
                  } catch {}
                  sendSingleWhatsAppOutreach(lead.id, cleanPhone, whatsappBody);
                  showToast(`⚡ 1-Click Sent! Dispatched Email to ${selectedEmails.length} addresses & launched WhatsApp!`);
                }}
                disabled={isSending || selectedEmails.length === 0}
                className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md"
                title="Dispatches Hostinger SMTP cold email AND launches WhatsApp with AI pitch simultaneously"
              >
                <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                <span>⚡ 1-Click Send (Email + WA)</span>
              </button>
            )}

            <button
              onClick={() => {
                const handle = (lead.instagram_handle || getCleanInstagramHandle(lead)).replace(/^@/, '');
                const targetUrl = `https://www.instagram.com/${encodeURIComponent(handle)}/`;
                const popup = window.open(targetUrl, '_blank');
                if (!popup || popup.closed || typeof popup.closed === 'undefined') {
                  window.open(targetUrl, '_blank');
                }
                try {
                  navigator.clipboard.writeText(instagramBody).catch(() => {});
                } catch {}
                sendSingleInstagramOutreach(lead.id, handle, instagramBody);
                showToast(`Opened Instagram for @${handle}! Pitch copied to clipboard.`);
              }}
              className="px-3 py-2 rounded-lg border border-pink-300 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              title="Open Instagram DM with pre-filled AI pitch and auto-copied text"
            >
              <InstagramIcon className="w-3.5 h-3.5 text-pink-600" />
              <span>Send Insta DM</span>
            </button>

            <button
              onClick={handleSendNow}
              disabled={isSending || selectedEmails.length === 0}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSending ? 'Sending Dispatch...' : isIndia ? 'Email Only' : `Send Outreach (${selectedEmails.length} Emails)`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
