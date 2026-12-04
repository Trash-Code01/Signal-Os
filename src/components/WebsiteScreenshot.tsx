import React, { useEffect, useMemo, useState } from 'react';
import type { Lead } from '../types';
import {
  getLiveScreenshotCandidates,
  isPlaceholderScreenshotUrl,
  normalizeWebsiteUrl,
} from '../lib/leadHelpers';
import { Monitor, Smartphone, RotateCw, ExternalLink } from 'lucide-react';

interface WebsiteScreenshotProps {
  lead: Lead;
  viewport: 'desktop' | 'mobile';
  targetUrl?: string | null;
  fullPage?: boolean;
}

export function WebsiteScreenshot({ lead, viewport, targetUrl, fullPage = true }: WebsiteScreenshotProps) {
  const [attemptIdx, setAttemptIdx] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [allFailed, setAllFailed] = useState(false);
  const [cacheBust, setCacheBust] = useState<number | undefined>(undefined);

  const normalizedWebsite = normalizeWebsiteUrl(targetUrl || lead.website_url);
  const storedUrl = targetUrl
    ? undefined
    : viewport === 'desktop'
    ? lead.desktop_screenshot_url
    : lead.mobile_screenshot_url;

  const candidates = useMemo(() => {
    if (!normalizedWebsite || lead.website_reachable === false) return [];
    const list = getLiveScreenshotCandidates(normalizedWebsite, viewport, cacheBust, fullPage);
    if (
      !cacheBust &&
      storedUrl &&
      !isPlaceholderScreenshotUrl(storedUrl) &&
      storedUrl.startsWith('/api/screenshot') &&
      !list.includes(storedUrl)
    ) {
      list.unshift(storedUrl);
    }
    return list;
  }, [normalizedWebsite, lead.website_reachable, storedUrl, viewport, cacheBust, fullPage]);

  useEffect(() => {
    setAttemptIdx(0);
    setIsLoaded(false);
    setAllFailed(false);
  }, [lead.id, normalizedWebsite, viewport, cacheBust]);

  const currentSrc = candidates[attemptIdx];

  useEffect(() => {
    if (!currentSrc || isLoaded || allFailed) return;
    const timer = setTimeout(() => {
      if (attemptIdx + 1 < candidates.length) {
        setAttemptIdx((prev) => prev + 1);
      } else {
        setAllFailed(true);
      }
    }, 18000);
    return () => clearTimeout(timer);
  }, [currentSrc, isLoaded, allFailed, attemptIdx, candidates.length]);

  const isDesktop = viewport === 'desktop';

  if (!normalizedWebsite || lead.website_reachable === false || !currentSrc || allFailed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-xs text-slate-400 p-4 text-center bg-slate-100">
        {isDesktop ? (
          <Monitor className="w-8 h-8 mb-1.5 text-slate-300" />
        ) : (
          <Smartphone className="w-8 h-8 mb-1.5 text-slate-300" />
        )}
        <span className="font-medium text-slate-600">
          {lead.website_reachable === false
            ? 'Website domain unreachable'
            : normalizedWebsite
            ? 'Live screenshot unavailable (site firewall/bot protection or timeout)'
            : `No ${viewport} website render`}
        </span>
        {normalizedWebsite && lead.website_reachable !== false && (
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCacheBust(Date.now())}
              className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>Retry Capture</span>
            </button>
            <a
              href={normalizedWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-[11px] font-medium inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open Site</span>
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-slate-100">
      {!isLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500 text-xs z-10">
          <RotateCw className="w-5 h-5 animate-spin text-blue-600" />
          <span className="font-medium">
            Capturing live {isDesktop ? '1440×900 desktop' : '390×844 mobile'} render...
          </span>
        </div>
      )}

      <img
        key={currentSrc}
        src={currentSrc}
        alt={`${lead.name} ${isDesktop ? 'Desktop' : 'Mobile'} live website screenshot`}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth < 200 || img.naturalHeight < 120) {
            if (attemptIdx + 1 < candidates.length) {
              setAttemptIdx((prev) => prev + 1);
              setIsLoaded(false);
            } else {
              setAllFailed(true);
            }
            return;
          }
          setIsLoaded(true);
        }}
        onError={() => {
          if (attemptIdx + 1 < candidates.length) {
            setAttemptIdx((prev) => prev + 1);
            setIsLoaded(false);
          } else {
            setAllFailed(true);
          }
        }}
        className={`w-full h-full object-cover object-top transition-opacity duration-200 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {isLoaded && (
        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <button
            type="button"
            onClick={() => setCacheBust(Date.now())}
            className="px-2 py-1 rounded bg-slate-900/85 hover:bg-slate-900 text-white text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer shadow-sm"
            title="Recapture live website screenshot"
          >
            <RotateCw className="w-2.5 h-2.5" />
            <span>Refresh</span>
          </button>
          <a
            href={currentSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1 rounded bg-slate-900/85 hover:bg-slate-900 text-white text-[10px] font-medium inline-flex items-center gap-1 shadow-sm"
            title="Open full-size screenshot"
          >
            <ExternalLink className="w-2.5 h-2.5" />
            <span>Full SS</span>
          </a>
        </div>
      )}
    </div>
  );
}
