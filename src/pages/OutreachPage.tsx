import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { useAppDialog } from '../components/AppDialogProvider';
import { INDUSTRY_STACKS, COUNTRY_PROFILES, HOSTINGER_SMTP_MAILBOXES } from '../lib/constants';
import type { TargetCountry, WebsiteBranch, Lead, Campaign } from '../types';
import { LeadContactBar } from '../components/LeadContactBar';
import {
  getLeadContactSummary,
  getCrawledEmails,
  getSelectedEmails,
  getAllPhones,
  getCleanInstagramHandle,
  getWebsiteOpenUrl,
  getWebsiteSearchUrl,
  normalizeWebsiteUrl,
  parseCitiesInput,
} from '../lib/leadHelpers';
import { LinkedInIcon, InstagramIcon, TwitterIcon, FacebookIcon, MapsPinIcon } from '../components/SocialIcons';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Zap,
  Monitor,
  Smartphone,
  Copy,
  Check,
  ArrowRight,
  Filter,
  CheckSquare,
  Globe,
  Layers,
  SlidersHorizontal,
  Mail,
  MessageSquare,
  Info,
  Clock,
  Trash2,
  RotateCw,
  Search,
  HelpCircle,
  Server,
  Target,
  Plus,
  Radio,
  Lock,
  Sparkles,
  ChevronRight,
  Key,
} from 'lucide-react';

export default function OutreachPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    leads,
    campaigns,
    createCampaign,
    dispatchLogs,
    generateLeadEmail,
    sendCampaignOutreach,
    sendSingleLeadOutreach,
    sendSingleWhatsAppOutreach,
    sendSingleInstagramOutreach,
    toggleLeadEmailSelection,
    updateLead,
    clearDispatchLogs,
    geminiApiStatus,
    setIsApiKeyModalOpen,
  } = useAppStore();
  const navigate = useNavigate();
  const { prompt, alertModal } = useAppDialog();

  const campaignParam = searchParams.get('campaign');
  const marketParam = searchParams.get('market');

  // TOP-LEVEL TOGGLE: 'international' vs 'india'
  const [outreachMode, setOutreachMode] = useState<'international' | 'india'>(
    marketParam === 'india' ? 'india' : 'international'
  );

  // Selected Campaign
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);

  // Search & Website Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [websiteFilter, setWebsiteFilter] = useState<WebsiteBranch>('all');

  const [sendingWaId, setSendingWaId] = useState<number | null>(null);
  const [showExtensionModal, setShowExtensionModal] = useState(false);

  // Quick Lead Gen Modal
  const [showQuickGenModal, setShowQuickGenModal] = useState(false);
  const [quickGenQuantity, setQuickGenQuantity] = useState(50);
  const [quickGenIndustry, setQuickGenIndustry] = useState('b2b_manufacturing');
  const [quickGenCustomIndustry, setQuickGenCustomIndustry] = useState('');
  const [quickGenCountry, setQuickGenCountry] = useState<TargetCountry>('USA');
  const [quickGenCity, setQuickGenCity] = useState('Dallas, Austin, Houston');
  const [isGenerating, setIsGenerating] = useState(false);

  // UI Toast and Launch Status
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isBatchSending, setIsBatchSending] = useState(false);
  const [generatingLeadId, setGeneratingLeadId] = useState<number | null>(null);
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);
  const [batchGenProgress, setBatchGenProgress] = useState<{ done: number; total: number } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    showToast('Copied to clipboard');
  };

  const handleSendWhatsApp = (lead: Lead, phoneOverride?: string) => {
    const summary = getLeadContactSummary(lead);
    const rawTarget = phoneOverride || lead.primary_phone || summary.phoneRaw || '+916306940734';
    let cleanPhone = rawTarget.replace(/[^0-9]/g, '');
    if (cleanPhone.length === 10) {
      cleanPhone = '91' + cleanPhone;
    } else if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) {
      cleanPhone = '91' + cleanPhone.slice(1);
    }

    const message =
      lead.whatsapp_body ||
      `Hi ${lead.personal_name || lead.contact_name || ''} 👋 — Laraib from Devacia. Saw your business profile in ${lead.city}! May I share a quick 1-page visual prototype?`;

    // 1. Open WhatsApp Web tab SYNCHRONOUSLY directly from user click gesture (bypasses browser popup blockers)
    const targetUrl = `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
    const popup = window.open(targetUrl, '_blank');
    if (!popup || popup.closed || typeof popup.closed === 'undefined') {
      // Fallback in case browser has extreme popup restrictions
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
    }

    // 2. Copy message text to clipboard in parallel
    try {
      navigator.clipboard.writeText(message).catch(() => {});
    } catch {}

    // 3. Mark in store as dispatched & log activity
    setSendingWaId(lead.id);
    sendSingleWhatsAppOutreach(lead.id, cleanPhone, message).finally(() => {
      setSendingWaId(null);
    });
    showToast(`WhatsApp Web opened for +${cleanPhone}! Message copied to clipboard.`);
  };

  // 1-Click Unified Outreach: Sends Email via Hostinger SMTP + launches WhatsApp simultaneously
  const handleCombinedOutreach = (lead: Lead) => {
    if (!lead.email_body?.trim()) {
      showToast(`Generate the personalized email for ${lead.name} first!`);
      return;
    }
    const selected = getSelectedEmails(lead);
    // 1. Dispatch cold email via Hostinger SMTP
    sendSingleLeadOutreach(lead.id, selected);

    // 2. Dispatch WhatsApp message (opens WhatsApp Web & triggers background runner)
    handleSendWhatsApp(lead);

    showToast(`⚡ 1-Click Sent! Dispatched Email to ${selected.length} address(es) & launched WhatsApp for ${lead.name}!`);
  };

  const handleGenerateSingleEmail = async (lead: Lead) => {
    setGeneratingLeadId(lead.id);
    try {
      const pitch = await generateLeadEmail(lead.id, {
        forceCrawl: !(lead.captured_pages && lead.captured_pages.length > 0),
      });
      if (pitch) {
        showToast(
          `Generated email for ${lead.name} via ${pitch.model_name} (${pitch.screenshots_analyzed || 0} screenshots, ${
            pitch.captured_pages?.length || 0
          } pages)!`
        );
      } else {
        showToast(`Could not generate email for ${lead.name}`);
      }
    } finally {
      setGeneratingLeadId(null);
    }
  };

  const handleBatchGenerateEmails = async () => {
    const pending = campaignLeads.filter((l) => !l.email_body || !l.email_body.trim());
    if (pending.length === 0) {
      showToast('All leads in this campaign already have generated emails!');
      return;
    }
    setIsBatchGenerating(true);
    setBatchGenProgress({ done: 0, total: pending.length });
    let completed = 0;
    try {
      for (const lead of pending) {
        setGeneratingLeadId(lead.id);
        await generateLeadEmail(lead.id, {
          forceCrawl: !(lead.captured_pages && lead.captured_pages.length > 0),
        });
        completed += 1;
        setBatchGenProgress({ done: completed, total: pending.length });
      }
      showToast(`Generated personalized emails for ${completed} lead(s) in ${selectedCampaign?.name}!`);
    } finally {
      setGeneratingLeadId(null);
      setIsBatchGenerating(false);
      setBatchGenProgress(null);
    }
  };

  // Instagram Direct Message Outreach
  const handleSendInstagram = async (lead: Lead, handleOverride?: string) => {
    let handle = handleOverride || lead.instagram_handle;
    if (!handle) {
      const defaultCandidate = getCleanInstagramHandle(lead);
      const input = await prompt({
        title: 'Confirm Instagram Handle',
        message: `Enter or confirm the Instagram username for ${lead.name} before launching DM outreach.`,
        label: 'Instagram @username',
        defaultValue: defaultCandidate,
        placeholder: 'e.g. brightsmile.dental',
        confirmLabel: 'Open Instagram & Copy Pitch',
        validate: (v) =>
          v.replace(/^@/, '').replace(/[^a-zA-Z0-9_.]/g, '').length < 2
            ? 'Enter a valid Instagram username.'
            : null,
      });
      if (!input || !input.trim()) return;
      handle = input.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9_\.]/g, '');
      updateLead(lead.id, { instagram_handle: handle });
    } else {
      handle = handle.replace(/^@/, '').trim();
    }

    const message =
      lead.instagram_body ||
      `Hey @${handle} 👋 — Laraib from Devacia (devacia.com). Loved what you're doing with ${lead.name}! Noticed a couple of conversion gaps on mobile. Would love to share a quick 1-page visual prototype if you're open to it!`;

    // 1. Open Instagram canonical profile URL directly (desktop web standard: instagram.com/<username>/)
    const targetUrl = `https://www.instagram.com/${encodeURIComponent(handle)}/`;
    const popup = window.open(targetUrl, '_blank');
    if (!popup || popup.closed || typeof popup.closed === 'undefined') {
      window.location.assign(targetUrl);
    }

    // 2. Copy Instagram message to clipboard
    try {
      navigator.clipboard.writeText(message).catch(() => {});
    } catch {}

    // 3. Mark in store as dispatched & log activity
    sendSingleInstagramOutreach(lead.id, handle, message);
    showToast(`📸 Instagram opened for @${handle}! Pitch copied to clipboard.`);
  };

  // Sync outreach mode with URL or campaign
  useEffect(() => {
    if (campaignParam) {
      const cId = Number(campaignParam);
      const camp = campaigns.find((c) => c.id === cId);
      if (camp) {
        setSelectedCampaignId(cId);
        if (camp.country === 'India') {
          setOutreachMode('india');
        } else {
          setOutreachMode('international');
        }
      }
    }
  }, [campaignParam, campaigns]);

  // Handle market toggle switch
  const handleToggleMode = (mode: 'international' | 'india') => {
    setOutreachMode(mode);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('market', mode);
      return next;
    });

    // Auto-select first matching campaign in that market
    const matching = campaigns.filter((c) =>
      !c.deleted_at && (mode === 'india' ? c.country === 'India' : c.country !== 'India')
    );
    if (matching.length > 0) {
      setSelectedCampaignId(matching[0].id);
    } else {
      setSelectedCampaignId(null);
    }
  };

  // Filter campaigns strictly by chosen market
  const marketCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (c.deleted_at) return false;
      if (outreachMode === 'india') {
        return c.country === 'India';
      } else {
        return c.country !== 'India';
      }
    });
  }, [campaigns, outreachMode]);

  // Set default selected campaign if none selected
  useEffect(() => {
    if (marketCampaigns.length > 0 && (!selectedCampaignId || !marketCampaigns.some((c) => c.id === selectedCampaignId))) {
      setSelectedCampaignId(marketCampaigns[0].id);
    }
  }, [marketCampaigns, selectedCampaignId]);

  const selectedCampaign = campaigns.find((c) => c.id === selectedCampaignId);

  // Leads for the selected campaign
  const campaignLeads = useMemo(() => {
    if (!selectedCampaignId) return [];
    return leads.filter((l) => {
      if (l.deleted_at) return false;
      if (l.campaign_id !== selectedCampaignId) return false;

      // Website status filter
      if (websiteFilter === 'has_website' && l.website_status !== 'has_website') return false;
      if (websiteFilter === 'no_website' && l.website_status !== 'no_website') return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = l.name.toLowerCase().includes(q);
        const matchCity = l.city.toLowerCase().includes(q);
        const matchProblem = (l.primary_problem || '').toLowerCase().includes(q);
        const matchContact = (l.personal_name || l.contact_name || '').toLowerCase().includes(q);
        if (!matchName && !matchCity && !matchProblem && !matchContact) return false;
      }

      return true;
    });
  }, [leads, selectedCampaignId, websiteFilter, searchQuery]);

  // Batch Outreach Trigger: 1-Click Send across campaign
  const handleBatchSendCampaign = () => {
    if (!selectedCampaignId || campaignLeads.length === 0) return;
    const readyLeads = campaignLeads.filter((l) => Boolean(l.email_body && l.email_body.trim()));
    if (readyLeads.length === 0) {
      void alertModal({
        title: 'Generate Emails First',
        tone: 'warning',
        message: 'No personalized outreach drafts exist yet for this campaign. Run "Generate All Emails" so each prospect receives tailored audit insights before dispatching.',
        confirmLabel: 'Understood',
      });
      return;
    }

    setIsBatchSending(true);
    setTimeout(() => {
      const result = sendCampaignOutreach(selectedCampaignId);
      setIsBatchSending(false);
      showToast(
        `Dispatched outreach to ${result.emailsSent} recipient emails across ${result.totalLeads} leads in ${selectedCampaign?.name}!`
      );
    }, 800);
  };

  const handleOpenLeadModal = (lead: Lead) => {
    navigate(`/leads/${lead.id}`);
  };

  const handleQuickLeadGenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isCustom = quickGenIndustry === 'custom';
    const customLabel = quickGenCustomIndustry.trim();
    if (isCustom && !customLabel) {
      showToast('Please enter a custom industry to search.');
      return;
    }

    setIsGenerating(true);

    const stack = INDUSTRY_STACKS.find((s) => s.id === quickGenIndustry) || INDUSTRY_STACKS[0];
    const citiesList = parseCitiesInput(quickGenCity);
    const industryLabel = isCustom ? customLabel : stack.name;
    const industrySlug = isCustom
      ? customLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'custom'
      : stack.id;

    try {
      const newCampaign = await createCampaign(
        {
          name: `${quickGenCountry} ${citiesList.slice(0, 2).join(' + ') || 'Metro'} ${industryLabel} Run`,
          country: quickGenCountry,
          cities: citiesList.length ? citiesList : ['Metropolitan'],
          industry: industrySlug,
          sub_industry: isCustom ? customLabel : '',
          target_quantity: Number(quickGenQuantity),
          min_quality_score: 75,
          discovery_channels: ['google_maps', 'web_crawler', 'business_directories'],
          website_filter: 'has_website',
          personal_email_enabled: true,
          phone_enabled: true,
          industry_stack_id: isCustom ? 'custom' : stack.id,
        },
        { waitForDiscovery: true }
      );

      setShowQuickGenModal(false);
      setSelectedCampaignId(newCampaign.id);
      showToast(`Discovered ${newCampaign.progress} unique leads for ${newCampaign.name}!`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Calculate total recipient mailboxes across current campaign
  const totalMailboxesInCampaign = useMemo(() => {
    return campaignLeads.reduce((acc, lead) => {
      const selected = getSelectedEmails(lead);
      return acc + (selected.length > 0 ? selected.length : 1);
    }, 0);
  }, [campaignLeads]);

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-[1500px] w-full mx-auto space-y-6 bg-slate-50 min-h-screen pb-24">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & TOP-LEVEL MARKET TOGGLE */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
              Outreach Studio
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-mono">1-Click Campaign Dispatch</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Outreach Campaigns & Lead Dispatch
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a lead generation campaign, configure multi-email recipient mailboxes, edit AI SDR copy, and dispatch outreach in 1 click.
          </p>
        </div>

        {/* TOP LEVEL TOGGLE: INTERNATIONAL vs INDIA */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleToggleMode('international')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                outreachMode === 'international'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>🌐 International (Email Only)</span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleMode('india')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                outreachMode === 'india'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>🇮🇳 India (Email & WhatsApp)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setQuickGenCountry(outreachMode === 'india' ? 'India' : 'USA');
              setShowQuickGenModal(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Run New Lead Campaign</span>
          </button>
        </div>
      </div>

      {/* POLICY & COMPLIANCE BANNER */}
      <div
        className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
          outreachMode === 'international'
            ? 'bg-blue-50/70 border-blue-200 text-blue-950'
            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-start gap-3">
          {outreachMode === 'international' ? (
            <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          ) : (
            <MessageSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <span>
                {outreachMode === 'international'
                  ? 'Strict International Cold Outreach Policy (USA, UK, Australia)'
                  : 'India Multi-Channel Outreach Engine (Hostinger SMTP + WhatsApp Bridge)'}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-white/70 border font-semibold">
                {outreachMode === 'international' ? 'Email Only' : 'Email + WhatsApp'}
              </span>
            </div>
            <p className="text-xs mt-1 text-slate-600 leading-relaxed">
              {outreachMode === 'international'
                ? 'For International prospects, outreach dispatches exclusively via verified business email through the Hostinger SMTP pool (smtp.hostinger.com). WhatsApp is locked off to prevent international spam penalties and maintain domain reputation.'
                : 'For Indian businesses, both Hostinger SMTP cold email and direct WhatsApp Web messaging are active. Pre-filled high-converting icebreakers are staged with 1-click launch.'}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex flex-col items-end text-xs font-mono text-slate-500 shrink-0 gap-1.5">
          <div className="flex items-center gap-2">
            <span>Hostinger Pool: 4 Online</span>
            <span>·</span>
            <span>DNS MX: Active</span>
          </div>
          <button
            type="button"
            onClick={() => setIsApiKeyModalOpen(true)}
            className={`px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1 border transition cursor-pointer ${
              geminiApiStatus === 'quota_exhausted'
                ? 'bg-amber-100 border-amber-300 text-amber-900 animate-pulse'
                : 'bg-white/80 border-slate-200 text-slate-700 hover:bg-white'
            }`}
          >
            <Key className="w-3 h-3 text-slate-500" />
            <span>{geminiApiStatus === 'quota_exhausted' ? 'Gemini Quota Reached (Change Key)' : 'Gemini AI: Ready'}</span>
          </button>
        </div>
      </div>

      {/* Auto-Sender Extension Banner for India */}
      {outreachMode === 'india' && (
        <div className="p-3.5 bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-950">
          <div className="flex items-start sm:items-center gap-2.5">
            <Zap className="w-4 h-4 text-emerald-600 fill-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold text-slate-900">Hands-Free WhatsApp Auto-Sender Ready:</span>
              <span className="text-slate-600 ml-1.5">
                Automatically clicks Send inside WhatsApp Web as soon as the chat opens — zero typing or pressing Enter needed!
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowExtensionModal(true)}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer shadow-xs transition"
          >
            Enable Auto-Sender (10s) ↗
          </button>
        </div>
      )}

      {/* Quota Exhausted Warning Alert in Outreach Studio */}
      {geminiApiStatus === 'quota_exhausted' && (
        <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 animate-in fade-in duration-150">
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold text-sm">Gemini AI SDR Quota Limit Reached (HTTP 429)</span>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Your current Gemini API key has consumed its Google AI Studio free tier limits. Switch to a new free key to continue generating personal cold emails without losing campaign state.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsApiKeyModalOpen(true)}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs transition cursor-pointer shadow-xs shrink-0 self-start sm:self-auto"
          >
            Change API Key Now
          </button>
        </div>
      )}

      {/* TWO COLUMN WORKSPACE: Campaign Selector (Left) + Leads & 1-Click Dispatch (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Campaigns in this Market (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-blue-600" />
                Select Campaign ({marketCampaigns.length})
              </h2>
              <span className="text-[10px] text-slate-400 font-mono">
                {outreachMode === 'international' ? 'US/UK/AU' : 'India'}
              </span>
            </div>

            {marketCampaigns.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 space-y-2">
                <p>No campaigns found for {outreachMode === 'international' ? 'International' : 'India'} market.</p>
                <button
                  type="button"
                  onClick={() => setShowQuickGenModal(true)}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Create One Now
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
                {marketCampaigns.map((c) => {
                  const isSelected = selectedCampaignId === c.id;
                  const cLeads = leads.filter((l) => l.campaign_id === c.id && !l.deleted_at);
                  const launchedCount = cLeads.filter((l) => l.staging_status === 'launched').length;

                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedCampaignId(c.id)}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-blue-50/80 border-blue-500 ring-1 ring-blue-500 shadow-xs'
                          : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-xs text-slate-900 leading-snug">
                          {c.name}
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-700 shrink-0">
                          {c.country}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Target: <strong className="text-slate-800">{c.target} Leads</strong></span>
                        <span className="font-mono">{cLeads.length} Available</span>
                      </div>

                      {/* Mini Progress Bar */}
                      <div className="space-y-1">
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full"
                            style={{
                              width: `${cLeads.length > 0 ? Math.min(100, (launchedCount / cLeads.length) * 100) : 0}%`,
                            }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>{launchedCount} Dispatched</span>
                          <span>{cLeads.length - launchedCount} Pending</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Stats Box */}
          {selectedCampaign && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-xs text-xs">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px] block">
                Active Campaign Configuration
              </span>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Industry Stack:</span>
                <span className="font-semibold text-slate-900">{selectedCampaign.sub_industry || selectedCampaign.industry}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Target Cities:</span>
                <span className="font-semibold text-slate-900 truncate max-w-[180px]">{selectedCampaign.cities?.join(', ') || selectedCampaign.city}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Channel Policy:</span>
                <span className="font-semibold text-slate-900 font-mono">
                  {outreachMode === 'india' ? 'Email + WhatsApp' : 'Email Only (SMTP)'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Total Crawled Mailboxes:</span>
                <span className="font-bold text-blue-700 font-mono">{totalMailboxesInCampaign} Mailboxes</span>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Selected Campaign Leads & 1-Click Outreach (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          {selectedCampaign ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-5">
              {/* Top Banner with 1-Click Batch Send */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-r from-blue-900 to-indigo-900 text-white shadow-md">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/30 text-blue-200 border border-blue-400/30">
                      Campaign Outreach Ready
                    </span>
                    <span className="text-xs text-blue-200">
                      {campaignLeads.length} Leads · {totalMailboxesInCampaign} Selected Mailboxes
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold tracking-tight mt-1 text-white">
                    {selectedCampaign.name}
                  </h3>
                  <p className="text-xs text-blue-200/90 mt-0.5">
                    Click Send below to dispatch to all selected emails simultaneously via Hostinger SMTP {outreachMode === 'india' ? '+ WhatsApp payload' : ''}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleBatchGenerateEmails}
                    disabled={isBatchGenerating || campaignLeads.length === 0}
                    className="px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-4 h-4 ${isBatchGenerating ? 'animate-spin' : ''}`} />
                    <span>
                      {isBatchGenerating && batchGenProgress
                        ? `Analyzing Sites (${batchGenProgress.done}/${batchGenProgress.total})...`
                        : `Generate All Emails (${campaignLeads.filter((l) => !l.email_body?.trim()).length} Pending)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBatchSendCampaign}
                    disabled={isBatchSending || campaignLeads.filter((l) => Boolean(l.email_body?.trim())).length === 0}
                    className="px-5 py-3 rounded-xl bg-white hover:bg-blue-50 text-blue-900 font-bold text-xs flex items-center justify-center gap-2 transition shadow-lg shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Send className={`w-4 h-4 ${isBatchSending ? 'animate-pulse' : ''}`} />
                    <span>
                      {isBatchSending
                        ? 'Dispatching Campaign...'
                        : outreachMode === 'india'
                        ? `🚀 Send Ready (${campaignLeads.filter((l) => Boolean(l.email_body?.trim())).length})`
                        : `🚀 Send Ready (${campaignLeads.filter((l) => Boolean(l.email_body?.trim())).length})`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Filters & Search Toolbar */}
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 border-b border-slate-100 pb-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search leads by name, city, contact..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setWebsiteFilter('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] transition cursor-pointer ${
                        websiteFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      All ({leads.filter((l) => l.campaign_id === selectedCampaignId).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setWebsiteFilter('has_website')}
                      className={`px-2.5 py-1 rounded-md text-[11px] transition cursor-pointer ${
                        websiteFilter === 'has_website' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Has Website
                    </button>
                    <button
                      type="button"
                      onClick={() => setWebsiteFilter('no_website')}
                      className={`px-2.5 py-1 rounded-md text-[11px] transition cursor-pointer ${
                        websiteFilter === 'no_website' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      No Website
                    </button>
                  </div>
                </div>
              </div>

              {/* Leads List inside Campaign */}
              <div className="space-y-3.5">
                {campaignLeads.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    No leads matching your current filters in this campaign.
                  </div>
                ) : (
                  campaignLeads.map((lead) => {
                    const summary = getLeadContactSummary(lead);
                    const crawled = getCrawledEmails(lead);
                    const selected = getSelectedEmails(lead);
                    const hasSite = lead.website_status === 'has_website' && Boolean(lead.website_url);
                    const isLaunched = lead.staging_status === 'launched';

                    return (
                      <div
                        key={lead.id}
                        className={`p-4 rounded-xl border transition space-y-3 ${
                          isLaunched
                            ? 'bg-purple-50/30 border-purple-200'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {/* Lead Top Row */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-slate-900 hover:text-blue-600 transition cursor-pointer" onClick={() => handleOpenLeadModal(lead)}>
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
                                {hasSite ? '✓ Has Website (Audited)' : '⚠️ No Website (Web Pitch)'}
                              </span>
                              {isLaunched && (
                                <span className="text-[10px] font-semibold px-2 py-0.2 rounded bg-purple-100 text-purple-800 border border-purple-200 flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5" /> Dispatched
                                </span>
                              )}
                              {lead.whatsapp_sent_at && (
                                <span className="text-[10px] font-semibold px-2 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5" /> WhatsApp Sent
                                </span>
                              )}
                              {lead.instagram_sent_at && (
                                <span className="text-[10px] font-semibold px-2 py-0.2 rounded bg-pink-100 text-pink-800 border border-pink-200 flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5" /> Insta Sent
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              Contact: <strong className="text-slate-800">{summary.contactName}</strong> ({summary.contactTitle})
                            </div>
                          </div>

                          {/* Action Buttons for Single Lead */}
                          <div className="flex flex-wrap items-center gap-2 self-end sm:self-start">
                            <button
                              type="button"
                              onClick={() => handleGenerateSingleEmail(lead)}
                              disabled={generatingLeadId === lead.id}
                              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                              title="Analyze captured 4 pages & screenshots to generate a tailored email"
                            >
                              <RotateCw className={`w-3.5 h-3.5 ${generatingLeadId === lead.id ? 'animate-spin' : ''}`} />
                              <span>
                                {generatingLeadId === lead.id
                                  ? 'Analyzing...'
                                  : lead.email_body?.trim()
                                  ? 'Regenerate Email'
                                  : 'Generate Email'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenLeadModal(lead)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                              <span>Inspect &amp; Screenshots</span>
                            </button>

                            {outreachMode === 'india' ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {/* ⚡ UNIFIED 1-CLICK SEND: Dispatches Email via Hostinger SMTP AND WhatsApp simultaneously */}
                                <button
                                  type="button"
                                  disabled={!lead.email_body?.trim()}
                                  onClick={() => handleCombinedOutreach(lead)}
                                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm hover:shadow"
                                  title="1-Click: Dispatches Hostinger SMTP cold email to selected mailboxes AND launches WhatsApp Web with pre-filled AI pitch simultaneously"
                                >
                                  <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                                  <span>⚡ 1-Click Send (Email + WA)</span>
                                </button>

                                {/* Instagram DM Button */}
                                <button
                                  type="button"
                                  onClick={() => handleSendInstagram(lead)}
                                  className="px-2.5 py-1.5 rounded-lg border border-pink-300 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-xs"
                                  title="Open Instagram DM with pre-filled AI pitch and auto-copied text"
                                >
                                  <InstagramIcon className="w-3.5 h-3.5 text-pink-600" />
                                  <span>Send Insta DM</span>
                                </button>

                                {/* Email only button */}
                                <button
                                  type="button"
                                  disabled={!lead.email_body?.trim()}
                                  onClick={() => {
                                    const ok = sendSingleLeadOutreach(lead.id, selected);
                                    showToast(
                                      ok
                                        ? `Email dispatched to ${selected.length} emails for ${lead.name}!`
                                        : 'Generate email first before sending.'
                                    );
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-600 text-xs font-medium flex items-center gap-1 transition cursor-pointer"
                                  title="Send Hostinger SMTP email only"
                                >
                                  <Mail className="w-3 h-3 text-blue-600" />
                                  <span>Email Only</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!lead.email_body?.trim()}
                                  onClick={() => {
                                    const ok = sendSingleLeadOutreach(lead.id, selected);
                                    showToast(
                                      ok
                                        ? `Outreach sent to ${selected.length} emails for ${lead.name}!`
                                        : 'Generate email first before sending.'
                                    );
                                  }}
                                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>Send Now</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSendInstagram(lead)}
                                  className="px-2.5 py-1.5 rounded-lg border border-pink-300 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-xs"
                                  title="Open Instagram DM with pre-filled AI pitch and auto-copied text"
                                >
                                  <InstagramIcon className="w-3.5 h-3.5 text-pink-600" />
                                  <span>Send Insta DM</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Crawled Multi-Email Selector Strip */}
                        <div className="bg-slate-50/80 p-2.5 rounded-lg border border-slate-200 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] text-slate-600">
                            <span className="font-bold flex items-center gap-1 text-slate-800">
                              <Mail className="w-3 h-3 text-blue-600" />
                              Crawled Recipient Emails ({selected.length} of {crawled.length} Selected):
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Check / uncheck emails to receive identical pitch
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {crawled.map((em) => {
                              const isChecked = selected.includes(em);
                              return (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => toggleLeadEmailSelection(lead.id, em)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono border transition cursor-pointer ${
                                    isChecked
                                      ? 'bg-blue-50 border-blue-400 text-blue-900 font-semibold'
                                      : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                                  }`}
                                >
                                  <div
                                    className={`w-3 h-3 rounded flex items-center justify-center border text-[8px] ${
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
                        </div>

                        {/* Contacts & All Social Media Icons */}
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                          <div className="flex items-center gap-3">
                            {/* Phone */}
                            <div className="flex items-center gap-1 font-mono text-slate-700">
                              <span className="text-slate-400">Phone:</span>
                              <a href={`tel:${summary.phoneRaw}`} className="hover:underline hover:text-blue-600">
                                {lead.primary_phone || summary.phone}
                              </a>
                              {outreachMode === 'india' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const custom = await prompt({
                                      title: 'Update WhatsApp Phone Number',
                                      message: `Set the WhatsApp destination number for ${lead.name} with international country code.`,
                                      label: 'Phone Number (with country code)',
                                      defaultValue: lead.primary_phone || summary.phone || '+916306940734',
                                      placeholder: '+91 98XXXXXXXX',
                                      confirmLabel: 'Update Number',
                                      validate: (v) =>
                                        v.replace(/[^0-9]/g, '').length < 7
                                          ? 'Enter a valid phone number including digits.'
                                          : null,
                                    });
                                    if (custom && custom.trim()) {
                                      updateLead(lead.id, { primary_phone: custom.trim(), listing_phone: custom.trim() });
                                      showToast(`Updated phone for ${lead.name} to ${custom.trim()}`);
                                    }
                                  }}
                                  className="text-[10px] text-blue-600 hover:underline pl-0.5 cursor-pointer font-sans"
                                  title="Click to change to any real WhatsApp phone number"
                                >
                                  (edit)
                                </button>
                              )}
                            </div>

                            {/* Instagram ID with (edit) */}
                            <div className="flex items-center gap-1 font-mono text-slate-700 pl-2 border-l border-slate-200">
                              <InstagramIcon className="w-3 h-3 text-pink-600" />
                              <span className="text-slate-400">Insta:</span>
                              <span className="text-pink-700 font-semibold truncate max-w-[140px]">
                                @{lead.instagram_handle || getCleanInstagramHandle(lead)}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const current = lead.instagram_handle || getCleanInstagramHandle(lead);
                                  const custom = await prompt({
                                    title: 'Update Instagram Handle',
                                    message: `Enter the verified Instagram @username for ${lead.name}.`,
                                    label: 'Instagram Username',
                                    defaultValue: current,
                                    placeholder: 'e.g. devacia.agency',
                                    confirmLabel: 'Save Handle',
                                    validate: (v) =>
                                      v.replace(/^@/, '').replace(/[^a-zA-Z0-9_.]/g, '').length < 2
                                        ? 'Enter a valid Instagram username.'
                                        : null,
                                  });
                                  if (custom && custom.trim()) {
                                    const clean = custom.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9_\.]/g, '');
                                    updateLead(lead.id, { instagram_handle: clean });
                                    showToast(`Updated Instagram ID for ${lead.name} to @${clean}`);
                                  }
                                }}
                                className="text-[10px] text-pink-600 hover:underline pl-0.5 cursor-pointer font-sans"
                                title="Click to change to any real Instagram @username"
                              >
                                (edit)
                              </button>
                            </div>

                            {/* All 5 Social Profiles */}
                            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                              <a
                                href={summary.socials.linkedin}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 rounded text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition"
                                title="LinkedIn"
                              >
                                <LinkedInIcon className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={summary.socials.instagram}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 rounded text-slate-500 hover:text-pink-600 hover:bg-pink-50 transition"
                                title="Instagram"
                              >
                                <InstagramIcon className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={summary.socials.twitter}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                                title="Twitter / X"
                              >
                                <TwitterIcon className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={summary.socials.facebook}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                                title="Facebook"
                              >
                                <FacebookIcon className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={summary.socials.maps}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 rounded text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition"
                                title="Google Maps"
                              >
                                <MapsPinIcon className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>

                          {/* Website Link or Web Search */}
                          {hasSite ? (
                            <a
                              href={getWebsiteOpenUrl(lead)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-blue-600 hover:underline inline-flex items-center gap-1"
                            >
                              <span>{normalizeWebsiteUrl(lead.website_url) || lead.website_url}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <a
                              href={getWebsiteSearchUrl(lead)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-amber-700 hover:underline font-medium inline-flex items-center gap-1"
                            >
                              <span>Search Online</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        {/* SDR Pitch Snippet */}
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1">
                          {lead.email_body?.trim() ? (
                            <>
                              <div className="font-semibold text-slate-800 text-[11px] truncate">
                                Subject: {lead.email_subject || `Ideas for ${lead.name}'s website`}
                              </div>
                              <p className="text-slate-600 text-[11px] line-clamp-2 leading-relaxed">
                                {lead.email_body}
                              </p>
                            </>
                          ) : (
                            <div className="flex items-center justify-between gap-2 py-0.5">
                              <span className="text-[11px] text-amber-800 font-medium">
                                ⏳ Email not generated yet · {lead.captured_pages?.length || (hasSite ? 1 : 0)} page(s) ready for AI screenshot audit
                              </span>
                              <button
                                type="button"
                                onClick={() => handleGenerateSingleEmail(lead)}
                                disabled={generatingLeadId === lead.id}
                                className="text-[11px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer"
                              >
                                {generatingLeadId === lead.id ? 'Analyzing...' : 'Generate Now'}
                              </button>
                            </div>
                          )}
                          {outreachMode === 'india' && lead.whatsapp_body && (
                            <div className="pt-2 border-t border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-emerald-900">
                              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="font-semibold text-emerald-800 shrink-0">WA Pitch:</span>
                                <span className="truncate text-slate-700">&quot;{lead.whatsapp_body}&quot;</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(lead.whatsapp_body!, `wa-${lead.id}`)}
                                  className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedId === `wa-${lead.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                  <span>Copy</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSendWhatsApp(lead)}
                                  className="text-[10px] text-emerald-700 hover:underline font-semibold flex items-center gap-0.5 cursor-pointer"
                                >
                                  <span>Open Web</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Instagram DM Pitch */}
                          <div className="pt-2 border-t border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-pink-900">
                            <div className="flex items-center gap-1.5 flex-1 min-w-0">
                              <InstagramIcon className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                              <span className="font-semibold text-pink-800 shrink-0">Insta DM:</span>
                              <span className="truncate text-slate-700">
                                &quot;{lead.instagram_body || `Hey @${(lead.instagram_handle || lead.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')).replace(/^@/, '')} 👋 — Laraib from Devacia. Loved what you're doing with ${lead.name}!`}&quot;
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  const handle = (lead.instagram_handle || lead.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')).replace(/^@/, '');
                                  const text =
                                    lead.instagram_body ||
                                    `Hey @${handle} 👋 — Laraib from Devacia (devacia.com). Loved what you're doing with ${lead.name}! Noticed a couple of conversion gaps on mobile. Would love to share a quick 1-page visual prototype if you're open to it!`;
                                  copyToClipboard(text, `ig-${lead.id}`);
                                }}
                                className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                              >
                                {copiedId === `ig-${lead.id}` ? <Check className="w-3 h-3 text-pink-600" /> : <Copy className="w-3 h-3" />}
                                <span>Copy</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSendInstagram(lead)}
                                className="text-[10px] text-pink-700 hover:underline font-semibold flex items-center gap-0.5 cursor-pointer"
                              >
                                <span>Open IG</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
              <Target className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700">No Campaign Selected</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Choose a campaign from the left panel to inspect leads, select recipient email addresses, and launch outreach in 1 click.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* QUICK CAMPAIGN DISCOVERY MODAL */}
      {showQuickGenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 space-y-5 border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-600" />
                  Run Lead Generation Campaign
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Discover verified business leads by industry & country, with multi-email crawling and screenshot analysis.
                </p>
              </div>
              <button
                onClick={() => setShowQuickGenModal(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleQuickLeadGenSubmit} className="space-y-4">
              {/* Country Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Target Country
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['India', 'USA', 'UK', 'Australia'] as TargetCountry[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setQuickGenCountry(c);
                        if (c === 'India') setQuickGenCity('Delhi NCR, Gurugram, Mumbai');
                        else if (c === 'USA') setQuickGenCity('Dallas, Austin, Houston');
                        else if (c === 'UK') setQuickGenCity('London, Manchester, Birmingham');
                        else setQuickGenCity('Sydney, Melbourne, Brisbane');
                      }}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        quickGenCountry === c
                          ? 'bg-blue-50 border-blue-500 text-blue-900 ring-1 ring-blue-500'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span>{COUNTRY_PROFILES[c].flag}</span>
                      <span>{c}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Industry Stack */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Industry Stack
                </label>
                <select
                  value={quickGenIndustry}
                  onChange={(e) => setQuickGenIndustry(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-500"
                >
                  {INDUSTRY_STACKS.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.num} {s.name} ({s.currency_range[quickGenCountry] || s.currency_range.India})
                    </option>
                  ))}
                  <option value="custom">✨ Custom Industry (Type &amp; Search Any Niche)</option>
                </select>
                {quickGenIndustry === 'custom' && (
                  <input
                    type="text"
                    value={quickGenCustomIndustry}
                    onChange={(e) => setQuickGenCustomIndustry(e.target.value)}
                    placeholder="Type custom industry (e.g. Law Firm, Dental Implants, Bakery, Logistics)..."
                    className="w-full px-3 py-2 text-xs bg-indigo-50/60 border border-indigo-300 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-600 placeholder:text-slate-400"
                    required
                  />
                )}
              </div>

              {/* Cities */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Target Cities / Hubs (Comma Separated)
                </label>
                <input
                  type="text"
                  value={quickGenCity}
                  onChange={(e) => setQuickGenCity(e.target.value)}
                  placeholder="e.g. New Delhi, Mumbai, Gurugram"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-500"
                />
                {parseCitiesInput(quickGenCity).length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {parseCitiesInput(quickGenCity).map((city) => (
                      <span
                        key={city}
                        className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-medium"
                      >
                        {city}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Target Volume (10, 50, 100, 500, 1000, 2000 leads) */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Target Volume
                  </label>
                  <span className="text-xs font-bold text-blue-700 font-mono">{quickGenQuantity} Leads</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[10, 50, 100, 500, 1000, 2000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setQuickGenQuantity(v)}
                      className={`py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
                        quickGenQuantity === v
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {v >= 1000 ? `${v / 1000}k` : v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowQuickGenModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>{isGenerating ? 'Generating Leads...' : `Launch ${quickGenQuantity} Lead Campaign`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ZERO-CLICK WHATSAPP AUTO-SENDER MODAL */}
      {showExtensionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  ⚡
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Hands-Free WhatsApp Auto-Sender
                  </h3>
                  <p className="text-xs text-slate-500">
                    Never type or press Enter in WhatsApp Web again!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExtensionModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                Meta&apos;s default WhatsApp Web link opens the chat with the text filled in the message box, but does not press send automatically.
              </p>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 text-emerald-950 font-medium">
                <span className="font-bold block text-emerald-900">3-Step 10-Second Activation in Chrome:</span>
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-emerald-900/90 font-mono">
                  <li>Open Chrome &amp; navigate to <code className="bg-white px-1.5 py-0.5 rounded border border-emerald-300 font-bold">chrome://extensions</code></li>
                  <li>Toggle on <strong>Developer mode</strong> in the top-right corner.</li>
                  <li>Click <strong>Load unpacked</strong> and select folder:</li>
                </ol>
                <div className="bg-white p-2 rounded-lg border border-emerald-300 font-mono text-[11px] text-slate-800 break-all select-all">
                  C:\Users\91630\antigravity\Signal-Os\extensions\signalos-whatsapp-autosender
                </div>
              </div>
              <p className="text-slate-500">
                ✅ Once loaded, clicking <strong>⚡ 1-Click Send (Email + WA)</strong> will send the email, open WhatsApp Web, and dispatch the message automatically in 1 second hands-free!
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowExtensionModal(false)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs transition"
              >
                Got It, Ready to Outreach!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
