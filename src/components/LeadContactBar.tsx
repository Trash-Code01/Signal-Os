import React, { useState } from 'react';
import type { Lead } from '../types';
import { getLeadContactSummary } from '../lib/leadHelpers';
import { LinkedInIcon, InstagramIcon, TwitterIcon, FacebookIcon, MapsPinIcon } from './SocialIcons';
import { Mail, Phone, Copy, Check, MessageSquare } from 'lucide-react';

interface LeadContactBarProps {
  lead: Lead;
  layout?: 'compact' | 'expanded';
  showChannelBadge?: boolean;
}

export function LeadContactBar({
  lead,
  layout = 'compact',
  showChannelBadge = true,
}: LeadContactBarProps) {
  const summary = getLeadContactSummary(lead);
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const copy = (text: string, type: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  if (layout === 'compact') {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
        {/* Email */}
        <div className="flex items-center gap-1 font-mono text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
          {summary.email ? (
            <>
              <a
                href={`mailto:${summary.email}`}
                onClick={(e) => e.stopPropagation()}
                className="hover:underline hover:text-blue-600 truncate max-w-[180px]"
                title={summary.email}
              >
                {summary.email}
              </a>
              <button
                onClick={(e) => copy(summary.email, 'email', e)}
                className="text-slate-400 hover:text-slate-700 p-0.5"
                title="Copy Email"
              >
                {copiedType === 'email' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              </button>
            </>
          ) : (
            <span className="text-slate-400 italic">No email listed</span>
          )}
        </div>

        {/* Phone */}
        <div className="flex items-center gap-1 font-mono text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
          {summary.phone ? (
            <>
              <a
                href={`tel:${summary.phoneRaw}`}
                onClick={(e) => e.stopPropagation()}
                className="hover:underline hover:text-blue-600"
              >
                {summary.phone}
              </a>
              <button
                onClick={(e) => copy(summary.phone, 'phone', e)}
                className="text-slate-400 hover:text-slate-700 p-0.5"
                title="Copy Phone"
              >
                {copiedType === 'phone' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              </button>
            </>
          ) : (
            <span className="text-slate-400 italic">No phone listed</span>
          )}
        </div>

        {/* All Social Media Icons */}
        <div className="flex items-center gap-1.5 pl-1 border-l border-slate-200">
          <a
            href={summary.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-1 rounded text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition"
            title={summary.socialsVerified.linkedin ? 'Verified LinkedIn Profile' : 'Find on LinkedIn'}
          >
            <LinkedInIcon className="w-3.5 h-3.5" />
          </a>

          <a
            href={summary.socials.instagram}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-1 rounded text-slate-500 hover:text-pink-600 hover:bg-pink-50 transition"
            title={summary.socialsVerified.instagram ? 'Verified Instagram Profile' : 'Find on Instagram'}
          >
            <InstagramIcon className="w-3.5 h-3.5" />
          </a>

          <a
            href={summary.socials.twitter}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
            title={summary.socialsVerified.twitter ? 'Verified X / Twitter Profile' : 'Find on X / Twitter'}
          >
            <TwitterIcon className="w-3.5 h-3.5" />
          </a>

          <a
            href={summary.socials.facebook}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
            title={summary.socialsVerified.facebook ? 'Verified Facebook Page' : 'Find on Facebook'}
          >
            <FacebookIcon className="w-3.5 h-3.5" />
          </a>

          <a
            href={summary.socials.maps}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-1 rounded text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition"
            title="Open Google Maps Location"
          >
            <MapsPinIcon className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Channel Policy Badge */}
        {showChannelBadge && (
          <div className="ml-auto">
            {summary.isIndia ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <MessageSquare className="w-2.5 h-2.5" /> Email + WhatsApp
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                <Mail className="w-2.5 h-2.5" /> Email Only (Intl)
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Expanded Layout (For Dossier & Drawer)
  return (
    <div className="space-y-3">
      {/* Contact Header */}
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block">
            Direct Contact
          </span>
          <span className="text-xs font-semibold text-slate-900 block truncate">
            {summary.contactName} ({summary.contactTitle})
          </span>
        </div>

        <div>
          {summary.isIndia ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <MessageSquare className="w-3 h-3" /> India: Email + WhatsApp
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
              <Mail className="w-3 h-3" /> Intl: Email Only (No WhatsApp)
            </span>
          )}
        </div>
      </div>

      {/* Grid of Contact Elements */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        {/* Email Card */}
        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 block uppercase font-medium">Verified Email</span>
            {summary.email ? (
              <a
                href={`mailto:${summary.email}`}
                className="font-mono text-slate-900 hover:text-blue-600 hover:underline block truncate"
              >
                {summary.email}
              </a>
            ) : (
              <span className="font-mono text-slate-400 italic block">No email found</span>
            )}
          </div>
          {summary.email && (
            <button
              onClick={(e) => copy(summary.email, 'email', e)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded transition"
              title="Copy Email"
            >
              {copiedType === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* Phone Card */}
        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 block uppercase font-medium">Direct Phone Line</span>
            {summary.phone ? (
              <a
                href={`tel:${summary.phoneRaw}`}
                className="font-mono text-slate-900 hover:text-blue-600 hover:underline block"
              >
                {summary.phone}
              </a>
            ) : (
              <span className="font-mono text-slate-400 italic block">No phone listed</span>
            )}
          </div>
          {summary.phone && (
            <button
              onClick={(e) => copy(summary.phone, 'phone', e)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded transition"
              title="Copy Phone"
            >
              {copiedType === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Social Media Strip */}
      <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-1.5">
        <span className="text-[10px] text-slate-400 block uppercase font-medium">
          Social Media &amp; Maps Links
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={summary.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-xs font-medium transition"
          >
            <LinkedInIcon className="w-3.5 h-3.5 text-blue-700" />
            <span>{summary.socialsVerified.linkedin ? 'LinkedIn' : 'Find on LinkedIn'}</span>
          </a>

          <a
            href={summary.socials.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 hover:bg-pink-50 text-slate-700 hover:text-pink-700 border border-slate-200 text-xs font-medium transition"
          >
            <InstagramIcon className="w-3.5 h-3.5 text-pink-600" />
            <span>{summary.socialsVerified.instagram ? 'Instagram' : 'Find on Instagram'}</span>
          </a>

          <a
            href={summary.socials.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 text-xs font-medium transition"
          >
            <TwitterIcon className="w-3.5 h-3.5 text-slate-900" />
            <span>{summary.socialsVerified.twitter ? 'X / Twitter' : 'Find on X'}</span>
          </a>

          <a
            href={summary.socials.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 text-xs font-medium transition"
          >
            <FacebookIcon className="w-3.5 h-3.5 text-blue-600" />
            <span>{summary.socialsVerified.facebook ? 'Facebook' : 'Find on Facebook'}</span>
          </a>

          <a
            href={summary.socials.maps}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-800 border border-slate-200 text-xs font-medium transition"
          >
            <MapsPinIcon className="w-3.5 h-3.5 text-amber-600" />
            <span>Google Maps</span>
          </a>
        </div>
      </div>
    </div>
  );
}
