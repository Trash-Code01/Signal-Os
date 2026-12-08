import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { ContactOptions } from '../components/ContactOptions';
import { parseCitiesInput } from '../lib/leadHelpers';
import {
  DISCOVERY_CHANNELS,
  WEBSITE_OPTIONS,
  INDUSTRY_STACKS,
  COUNTRY_PROFILES,
} from '../lib/constants';
import type { LookupOptions, TargetCountry, WebsiteBranch } from '../types';
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Layers,
  Sparkles,
  ShieldCheck,
  Check,
  Zap,
  Target,
  Send,
  CheckCircle2,
} from 'lucide-react';

export default function NewCampaignPage() {
  const navigate = useNavigate();
  const { createCampaign, currentUser } = useAppStore();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [country, setCountry] = useState<TargetCountry>('India');
  const [websiteBranch, setWebsiteBranch] = useState<WebsiteBranch>('has_website');
  const [selectedStackId, setSelectedStackId] = useState<string>('b2b_manufacturing');
  const [customIndustry, setCustomIndustry] = useState('');
  const [campaignName, setCampaignName] = useState('');
  const [targetCities, setTargetCities] = useState('Delhi NCR, Gurugram, Noida, Mumbai');
  const [targetQuantity, setTargetQuantity] = useState(25);
  const [minScore, setMinScore] = useState(75);

  const [channels, setChannels] = useState<string[]>(
    DISCOVERY_CHANNELS.map((c) => c.id)
  );

  const [lookupOptions, setLookupOptions] = useState<LookupOptions>({
    personal_email_enabled: currentUser.personal_email_enabled,
    phone_enabled: currentUser.phone_enabled,
  });

  const isCustomIndustry = selectedStackId === 'custom';
  const selectedStack = INDUSTRY_STACKS.find((s) => s.id === selectedStackId) || INDUSTRY_STACKS[0];
  const effectiveIndustryName = isCustomIndustry
    ? customIndustry.trim() || 'Custom Industry'
    : selectedStack.name;
  const parsedCities = parseCitiesInput(targetCities);
  const countryProfile = COUNTRY_PROFILES[country];

  const handleCountrySelect = (c: TargetCountry) => {
    setCountry(c);
    if (c === 'India') {
      setTargetCities('Delhi NCR, Gurugram, Noida, Mumbai');
    } else if (c === 'USA') {
      setTargetCities('Dallas, Austin, Houston, Chicago');
    } else if (c === 'UK') {
      setTargetCities('London, Manchester, Birmingham, Leeds');
    } else if (c === 'Australia') {
      setTargetCities('Sydney, Melbourne, Brisbane, Perth');
    }
  };

  const toggleChannel = (channelId: string) => {
    setChannels((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [...prev, channelId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!channels.length) {
      setError('Please select at least one discovery channel.');
      return;
    }

    if (isCustomIndustry && !customIndustry.trim()) {
      setError('Please enter your custom industry or niche to search.');
      setStep(2);
      return;
    }

    setLoading(true);
    setError('');

    const citiesList = parseCitiesInput(targetCities);
    const customSlug = customIndustry
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    const generatedName =
      campaignName.trim() ||
      `${countryProfile.flag} ${country} ${effectiveIndustryName} (${websiteBranch === 'no_website' ? 'No-Web' : 'Audit'})`;

    try {
      const newCampaign = await createCampaign(
        {
          name: generatedName,
          country,
          state_province: citiesList[0] || '',
          cities: citiesList.length ? citiesList : ['Metropolitan District'],
          industry: isCustomIndustry ? customSlug || 'custom' : selectedStack.id,
          sub_industry: isCustomIndustry ? customIndustry.trim() : selectedStack.name,
          target_quantity: Number(targetQuantity),
          min_quality_score: Number(minScore),
          discovery_channels: channels,
          website_filter: websiteBranch,
          personal_email_enabled: lookupOptions.personal_email_enabled,
          phone_enabled: lookupOptions.phone_enabled,
          industry_stack_id: isCustomIndustry ? 'custom' : selectedStackId,
        },
        { waitForDiscovery: false }
      );

      // Navigate immediately to the live Pipeline Execution Monitor while discovery runs
      navigate(`/jobs?campaign=${newCampaign.id}`);
    } catch {
      setError('Could not launch campaign. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-4 md:p-8 pb-32">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-5">
        <div>
          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 transition mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Campaigns
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
              Run Lead Generation Campaign
            </h1>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Crawler Discovery Wizard
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Discover qualified B2B businesses by country & industry stack. Scrapes verified emails, phone numbers, and all social media profiles.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/outreach"
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5 text-blue-600" />
            <span>Go to Outreach Studio</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-slate-400 hover:text-slate-700 font-bold ml-2">✕</button>
        </div>
      )}

      {/* Main 12-Column Grid */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Columns: Configuration Wizard */}
        <div className="lg:col-span-8 space-y-5">
          {/* Step Navigation Pill Strip */}
          <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer ${
                step === 1 ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              1. Country & Website Branch
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer ${
                step === 2 ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              2. 10 Industry Stacks
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer ${
                step === 3 ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              3. Channels & Scoring
            </button>
          </div>

          {/* STEP 1: Country & Website Presence Branch */}
          {step === 1 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-6 shadow-xs">
              {/* Country Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Step 1A • Select Target Country
                  </label>
                  <span className="text-[11px] text-slate-500">Auto-applies outreach channel policy</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(['India', 'USA', 'UK', 'Australia'] as TargetCountry[]).map((c) => {
                    const prof = COUNTRY_PROFILES[c];
                    const isSelected = country === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleCountrySelect(c)}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer relative ${
                          isSelected
                            ? 'bg-blue-50 border-blue-500 shadow-xs ring-1 ring-blue-500'
                            : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-2xl mb-1">{prof.flag}</div>
                        <div className="text-xs font-bold text-slate-900">{c}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{prof.phoneCode}</div>
                        <div className="text-[10px] font-semibold mt-1.5 text-blue-700">
                          {c === 'India' ? 'Email + WhatsApp' : 'Email Only'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Website Branch Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Step 1B • Choose Website Presence Branch
                  </label>
                  <span className="text-[11px] text-slate-500">Determines lead audit & pitch angle</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {WEBSITE_OPTIONS.map((opt) => {
                    const isSelected = websiteBranch === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setWebsiteBranch(opt.id as WebsiteBranch)}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 border-blue-500 shadow-xs ring-1 ring-blue-500'
                            : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{opt.label}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">{opt.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Cities */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Target Cities / Hubs
                </label>
                <input
                  type="text"
                  value={targetCities}
                  onChange={(e) => setTargetCities(e.target.value)}
                  placeholder="e.g. New Delhi, Mumbai, Bengaluru"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                />
                <span className="text-[11px] text-slate-500 block mt-1">
                  Separate multiple cities with commas (e.g. <code className="font-mono text-slate-700">New Delhi, Mumbai</code>) to target and search every city evenly.
                </span>
                {parsedCities.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Targeting {parsedCities.length} {parsedCities.length === 1 ? 'City' : 'Cities'}:
                    </span>
                    {parsedCities.map((city) => (
                      <span
                        key={city}
                        className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-medium"
                      >
                        {city}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-2 transition cursor-pointer shadow-xs"
                >
                  <span>Next: Select Industry Stack</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: 10 Industry Campaign Stacks */}
          {step === 2 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5 shadow-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  Step 2 • Select Devacia Industry Campaign Stack (1–10)
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                  Mapped to High-Converting Diagnostic Pitch Frameworks
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
                {INDUSTRY_STACKS.map((s) => {
                  const isSelected = selectedStackId === s.id;
                  const price = s.currency_range[country] || s.currency_range.India;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedStackId(s.id)}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 border-blue-500 shadow-xs ring-1 ring-blue-500'
                          : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">
                          #{s.num} {s.name}
                        </span>
                        <span className="text-[11px] font-mono text-emerald-700 font-semibold">{price}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-snug">{s.devacia_offer}</p>
                      <div className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
                        <span className="text-blue-600 font-medium">Proof:</span> {s.case_study}
                      </div>
                    </button>
                  );
                })}

                {/* #11 Custom Industry Option */}
                <button
                  type="button"
                  onClick={() => setSelectedStackId('custom')}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer sm:col-span-2 ${
                    isCustomIndustry
                      ? 'bg-indigo-50 border-indigo-500 shadow-xs ring-1 ring-indigo-500'
                      : 'bg-slate-50 border-dashed border-slate-300 hover:bg-white hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      #11 Custom Industry / Niche Search
                    </span>
                    <span className="text-[11px] font-mono text-indigo-700 font-semibold">Any Industry</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                    Type any specific industry, profession, or keyword (e.g. Law Firm, Dental Implants, Interior Designer, Bakery, Logistics) and discover matching businesses across your target cities.
                  </p>
                </button>
              </div>

              {isCustomIndustry && (
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-indigo-900">
                    Enter Custom Industry to Search
                  </label>
                  <input
                    type="text"
                    value={customIndustry}
                    onChange={(e) => {
                      setCustomIndustry(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="e.g. Law Firm, Architecture Studio, Pet Grooming, Logistics, Bakery..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-indigo-300 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 placeholder:text-slate-400"
                    autoFocus
                  />
                  <p className="text-[11px] text-indigo-700">
                    You can also enter comma-separated keywords (e.g. <code className="font-mono">dentist, orthodontist</code>) to broaden live discovery.
                  </p>
                </div>
              )}

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
                >
                  &larr; Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isCustomIndustry && !customIndustry.trim()) {
                      setError('Please enter your custom industry or niche before continuing.');
                      return;
                    }
                    setError('');
                    setStep(3);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-2 transition cursor-pointer shadow-xs"
                >
                  <span>Next: Channels & Discovery Tuning</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Channels, Quality & Contact Options */}
          {step === 3 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-6 shadow-xs">
              {/* Optional Campaign Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Campaign Title (Optional)
                </label>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder={`${countryProfile.flag} ${country} ${effectiveIndustryName} Run`}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                />
              </div>

              {/* Discovery Channels */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Discovery Channels (Free Public Crawlers)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DISCOVERY_CHANNELS.map((ch) => {
                    const isChecked = channels.includes(ch.id);
                    return (
                      <div
                        key={ch.id}
                        onClick={() => toggleChannel(ch.id)}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-2.5 ${
                          isChecked
                            ? 'bg-blue-50/70 border-blue-400'
                            : 'bg-slate-50 border-slate-200 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center border text-[10px] ${
                            isChecked
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-slate-300 bg-white text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{ch.label}</div>
                          <p className="text-[10px] text-slate-500 mt-0.5">{ch.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Target Volume Selection (10 to 2000 leads) */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Target Lead Volume (How many leads to discover)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Run campaigns at any scale — from 10 test leads up to 2,000 enterprise leads per run.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Custom count:</span>
                    <input
                      type="number"
                      min="5"
                      max="10000"
                      value={targetQuantity}
                      onChange={(e) => setTargetQuantity(Math.max(1, Number(e.target.value)))}
                      className="w-24 px-2.5 py-1 text-xs font-bold font-mono text-blue-700 bg-slate-50 border border-slate-300 rounded-lg text-right focus:bg-white focus:outline-none focus:border-blue-500"
                    />
                    <span className="text-xs font-bold text-slate-700">Leads</span>
                  </div>
                </div>

                {/* Quick Volume Preset Buttons */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    { val: 10, label: '10 Leads', desc: 'Quick Test' },
                    { val: 50, label: '50 Leads', desc: 'Standard' },
                    { val: 100, label: '100 Leads', desc: 'Growth' },
                    { val: 500, label: '500 Leads', desc: 'Regional' },
                    { val: 1000, label: '1,000 Leads', desc: 'Scale' },
                    { val: 2000, label: '2,000 Leads', desc: 'High Volume' },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setTargetQuantity(p.val)}
                      className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                        targetQuantity === p.val
                          ? 'bg-blue-600 border-blue-600 text-white font-bold shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold">{p.label}</div>
                      <div className={`text-[10px] ${targetQuantity === p.val ? 'text-blue-100' : 'text-slate-400'}`}>
                        {p.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Minimum Quality Score */}
              <div className="pt-2">
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Minimum Quality Score
                    </label>
                    <span className="text-xs font-bold text-emerald-700 font-mono">{minScore} / 100</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="90"
                    step="5"
                    value={minScore}
                    onChange={(e) => setMinScore(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>50 (Broad)</span>
                    <span>75 (High Quality)</span>
                    <span>90 (Strict)</span>
                  </div>
                </div>

              {/* Contact Research Preferences */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <ContactOptions value={lookupOptions} onChange={setLookupOptions} />
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
                >
                  &larr; Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-2 transition cursor-pointer shadow-xs"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {loading ? 'Starting Discovery...' : 'Start Lead Generation Crawler'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Columns: Sticky Live Execution Summary & Policy Guard */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 sticky top-16 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">Execution Specs</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                100% Free Zero-Key
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Target Country:</span>
                <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <span>{countryProfile.flag}</span>
                  {country}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Website Branch:</span>
                <span className={`font-semibold ${websiteBranch === 'no_website' ? 'text-amber-700' : 'text-blue-700'}`}>
                  {websiteBranch === 'no_website' ? 'Branch A: No Website' : 'Branch B: UI/UX Audit'}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Target Cities ({parsedCities.length || 1}):</span>
                <span className="font-semibold text-slate-900 truncate max-w-[180px] text-right">
                  {parsedCities.join(', ') || 'Metropolitan'}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Industry Stack:</span>
                <span className="font-semibold text-slate-900 truncate max-w-[180px] text-right">
                  {isCustomIndustry ? `Custom: ${effectiveIndustryName}` : `#${selectedStack.num} ${selectedStack.name}`}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Ticket Estimate:</span>
                <span className="text-emerald-700 font-bold font-mono">
                  {selectedStack.currency_range[country] || selectedStack.currency_range.India}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Contact Details:</span>
                <span className="text-slate-900 font-medium text-right">
                  Email, Phone & All Socials
                </span>
              </div>
            </div>

            {/* Policy Enforcement Card */}
            <div className={`p-3.5 rounded-lg border space-y-1.5 ${
              country === 'India'
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-blue-50/70 border-blue-200 text-blue-900'
            }`}>
              <div className="flex items-center gap-2 text-xs font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {country === 'India' ? '🇮🇳 India Outreach Policy' : `🌍 ${country} International Policy`}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600">
                {country === 'India'
                  ? 'Dual-Channel: Hostinger SMTP Email + India WhatsApp Web launcher enabled.'
                  : 'Strict International Email-Only: Dispatches via Hostinger SMTP. WhatsApp locked off to protect domain sender score.'}
              </p>
            </div>

            {/* Immediate Next Step Notice */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
              <strong className="block text-slate-900 mb-0.5">Automated Outreach Staging:</strong>
              Generated leads enter the Staging Review Gate with verified emails, phones, and social channels (LinkedIn, Instagram, X, Facebook, Google Maps) ready for 1-Click Launch.
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
            >
              <Zap className="w-4 h-4" />
              {loading ? 'Starting Lead Crawler...' : 'Run Lead Generation Campaign'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
