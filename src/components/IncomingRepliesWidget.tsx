import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { getInSoftwareApiConfig } from '../lib/apiConfig';
import type { EmailReply } from '../types';
import {
  Mail,
  Sparkles,
  CheckCircle2,
  Send,
  CornerDownLeft,
  ChevronDown,
  ChevronUp,
  Inbox,
  Clock,
  RotateCw,
  Flame,
  Calendar,
  DollarSign,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { generateAiReplyResponse } from '../lib/geminiSdr';

function formatTimestamp(value?: string): string {
  if (!value) return 'Recently';
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return value;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function IncomingRepliesWidget({
  compact: _compact = false,
}: {
  compact?: boolean;
}) {
  const {
    emailReplies,
    unreadRepliesCount,
    isSyncingReplies,
    repliesSyncError,
    lastRepliesSyncedAt,
    repliesMailboxStatus,
    syncHostingerReplies,
    markReplyAsRead,
    sendReplyBack,
    crmClients,
    promoteReplyToCrm,
    currentUser,
  } = useAppStore();

  const [filterIntent, setFilterIntent] = useState<string>('all');
  const [expandedReplyId, setExpandedReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<{ [replyId: string]: string }>({});
  const [isGeneratingAiReply, setIsGeneratingAiReply] = useState<string | null>(null);
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = (text: string, isError = false) => {
    setToastMsg({ text, isError });
    setTimeout(() => setToastMsg(null), 4000);
  };

  const smtpConfig = getInSoftwareApiConfig().smtp;
  const activeSignature = currentUser?.name || smtpConfig.senderName || 'Devacia';
  const connectedBoxes = repliesMailboxStatus.filter((m) => m.ok).map((m) => m.mailbox);
  const displayMailbox =
    connectedBoxes.length > 0 ? connectedBoxes.join(', ') : smtpConfig.senderEmail;

  const directRepliesCount = emailReplies.filter((r) => r.is_reply).length;

  const filteredReplies = emailReplies.filter((r) => {
    if (filterIntent === 'all') return true;
    if (filterIntent === 'direct_replies') return Boolean(r.is_reply);
    if (filterIntent === 'unread') return !r.read;
    return r.intent === filterIntent;
  });

  const toggleExpand = (id: string, isRead: boolean) => {
    if (expandedReplyId === id) {
      setExpandedReplyId(null);
    } else {
      setExpandedReplyId(id);
      if (!isRead) {
        markReplyAsRead(id);
      }
    }
  };

  const getDefaultDraft = (reply: EmailReply) =>
    `Hi ${reply.lead_name},\n\nThank you for getting back to us. We would be glad to share the exact details and next steps for ${reply.company_name}.\n\nPlease let us know what time works best for a quick 15-minute walkthrough.\n\nBest regards,\n${activeSignature} | Devacia`;

  const handleSendReply = async (reply: EmailReply) => {
    const text = replyText[reply.id]?.trim() || getDefaultDraft(reply);
    setSendingReplyId(reply.id);
    try {
      const result = await sendReplyBack(reply.id, text);
      if (result.success) {
        setReplyText((prev) => ({ ...prev, [reply.id]: '' }));
        showToast(
          result.message ||
            `Reply sent via Hostinger SMTP (${result.from || reply.recipient_mailbox}) to ${reply.sender_email}`
        );
      } else {
        showToast(result.error || 'Failed to dispatch reply via Hostinger SMTP.', true);
      }
    } finally {
      setSendingReplyId(null);
    }
  };

  const handleGenerateAiResponse = async (reply: EmailReply) => {
    setIsGeneratingAiReply(reply.id);
    try {
      const draft = await generateAiReplyResponse(
        reply.lead_name,
        reply.company_name,
        reply.snippet
      );
      setReplyText((prev) => ({ ...prev, [reply.id]: draft }));
      showToast('Gemini AI drafted response successfully.');
    } catch {
      setReplyText((prev) => ({
        ...prev,
        [reply.id]: getDefaultDraft(reply),
      }));
      showToast('Template loaded.');
    } finally {
      setIsGeneratingAiReply(null);
    }
  };

  const isReplyInCrm = (reply: EmailReply) => {
    return crmClients.some(
      (c) =>
        (c.contact_email &&
          reply.sender_email &&
          c.contact_email.toLowerCase() === reply.sender_email.toLowerCase()) ||
        c.name.toLowerCase() === reply.company_name.toLowerCase()
    );
  };

  const handleMoveToCrm = (reply: EmailReply, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isReplyInCrm(reply)) {
      showToast(`${reply.company_name} is already in your CRM.`);
      return;
    }
    const created = promoteReplyToCrm(reply.id, 'in_negotiation');
    if (created) {
      showToast(`Promoted ${reply.company_name} to CRM under 'In Negotiation'`);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
      {/* Toast */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-[90] border text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 ${
            toastMsg.isError
              ? 'bg-rose-950 border-rose-700'
              : 'bg-slate-900 border-slate-700'
          }`}
        >
          {toastMsg.isError ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50/80 to-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Live Hostinger Inbox &amp; Replies
              </h2>
              {isSyncingReplies ? (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200 flex items-center gap-1">
                  <RotateCw className="w-3 h-3 animate-spin" />
                  <span>Syncing IMAP...</span>
                </span>
              ) : unreadRepliesCount > 0 ? (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                  {unreadRepliesCount} Unread
                </span>
              ) : (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  Live IMAP Connected
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Synced directly via <span className="font-mono text-slate-700">imap.hostinger.com:993</span> ({displayMailbox})
              {lastRepliesSyncedAt && (
                <span className="text-slate-400"> · Last synced {formatTimestamp(lastRepliesSyncedAt)}</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncHostingerReplies({ limit: 30 })}
            disabled={isSyncingReplies}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs disabled:opacity-50"
            title="Fetch latest emails from Hostinger IMAP INBOX"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isSyncingReplies ? 'animate-spin text-blue-600' : ''}`} />
            <span>{isSyncingReplies ? 'Syncing...' : 'Sync Inbox'}</span>
          </button>
        </div>
      </div>

      {/* Sync Error Banner */}
      {repliesSyncError && (
        <div className="px-4 py-3 bg-rose-50 border-b border-rose-200 text-xs text-rose-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Hostinger IMAP error: {repliesSyncError}</span>
          </div>
          <Link to="/settings" className="font-semibold text-rose-900 underline shrink-0">
            Check SMTP/IMAP Settings
          </Link>
        </div>
      )}

      {/* Filter Chips */}
      <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center gap-1.5 text-xs">
        <button
          type="button"
          onClick={() => setFilterIntent('all')}
          className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
            filterIntent === 'all'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          All Inbox ({emailReplies.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterIntent('direct_replies')}
          className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
            filterIntent === 'direct_replies'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          Direct Replies ({directRepliesCount})
        </button>
        {unreadRepliesCount > 0 && (
          <button
            type="button"
            onClick={() => setFilterIntent('unread')}
            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              filterIntent === 'unread'
                ? 'bg-emerald-700 text-white'
                : 'text-emerald-700 hover:bg-emerald-100/60'
            }`}
          >
            Unread ({unreadRepliesCount})
          </button>
        )}
        <button
          type="button"
          onClick={() => setFilterIntent('pricing_requested')}
          className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
            filterIntent === 'pricing_requested'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          Pricing Requests
        </button>
        <button
          type="button"
          onClick={() => setFilterIntent('meeting_requested')}
          className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
            filterIntent === 'meeting_requested'
              ? 'bg-purple-600 text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          Meetings / Calls
        </button>
        <button
          type="button"
          onClick={() => setFilterIntent('interested')}
          className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
            filterIntent === 'interested'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          Warm Leads
        </button>
      </div>

      {/* List of Live IMAP Replies */}
      <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
        {isSyncingReplies && emailReplies.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-xs space-y-2">
            <RotateCw className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
            <p className="font-semibold text-slate-700">
              Fetching live emails from Hostinger IMAP ({displayMailbox})...
            </p>
          </div>
        ) : filteredReplies.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs space-y-2">
            <Mail className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-semibold text-slate-700">No messages in this filter</p>
            <p className="text-slate-400">
              Click &quot;Sync Inbox&quot; above to pull the latest emails from Hostinger IMAP.
            </p>
          </div>
        ) : (
          filteredReplies.map((reply) => {
            const isExpanded = expandedReplyId === reply.id;
            const isSending = sendingReplyId === reply.id;
            return (
              <div
                key={reply.id}
                className={`transition-colors ${
                  !reply.read ? 'bg-blue-50/30' : 'bg-white hover:bg-slate-50/50'
                }`}
              >
                {/* Collapsed Header / Summary Row */}
                <div
                  onClick={() => toggleExpand(reply.id, reply.read)}
                  className="p-4 sm:p-4.5 cursor-pointer flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="relative mt-0.5">
                      <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs shrink-0">
                        {reply.lead_name.charAt(0).toUpperCase()}
                      </div>
                      {!reply.read && (
                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-white" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {reply.lead_name}
                        </strong>
                        <span className="text-[11px] text-slate-500 truncate">
                          · {reply.company_name}
                        </span>

                        {/* Intent Tag */}
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                            reply.intent === 'pricing_requested'
                              ? 'bg-blue-50 border-blue-200 text-blue-700'
                              : reply.intent === 'meeting_requested'
                              ? 'bg-purple-50 border-purple-200 text-purple-700'
                              : reply.intent === 'interested'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                        >
                          {reply.intent === 'pricing_requested' && <DollarSign className="w-3 h-3" />}
                          {reply.intent === 'meeting_requested' && <Calendar className="w-3 h-3" />}
                          {reply.intent === 'interested' && <Flame className="w-3 h-3" />}
                          <span>{reply.intent_label}</span>
                        </span>

                        {reply.replied_back && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Replied</span>
                          </span>
                        )}

                        {isReplyInCrm(reply) ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>In CRM</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleMoveToCrm(reply, e)}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-900 text-white hover:bg-slate-800 transition flex items-center gap-1 shrink-0 cursor-pointer shadow-xs"
                            title="Promote directly to CRM database"
                          >
                            <Briefcase className="w-3 h-3 text-cyan-400" />
                            <span>Move to CRM</span>
                          </button>
                        )}
                      </div>

                      <div className="text-xs font-semibold text-slate-800 mt-1 truncate">
                        {reply.subject}
                      </div>

                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-1 italic">
                        &quot;{reply.snippet}&quot;
                      </p>

                      <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{formatTimestamp(reply.received_at)}</span>
                        </span>
                        <span>·</span>
                        <span>Arrived at: {reply.recipient_mailbox}</span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-slate-400 pt-1 flex items-center gap-2">
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </div>

                {/* Expanded Thread & Quick Reply Panel */}
                {isExpanded && (
                  <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 space-y-3 bg-slate-50/70 border-t border-slate-100 animate-in fade-in duration-150">
                    {/* Full Body View */}
                    <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 border-b border-slate-100 pb-2">
                        <span className="font-mono">
                          From: <strong>{reply.sender_email}</strong>
                        </span>
                        <span className="font-mono">
                          To: <strong>{reply.recipient_mailbox}</strong>
                        </span>
                      </div>
                      <div className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {reply.full_body}
                      </div>
                    </div>

                    {/* Quick Response Composer */}
                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                          <CornerDownLeft className="w-3.5 h-3.5 text-blue-600" />
                          <span>
                            Respond via Hostinger SMTP ({reply.mailbox || smtpConfig.senderEmail})
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() => handleGenerateAiResponse(reply)}
                          disabled={isGeneratingAiReply === reply.id}
                          className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles
                            className={`w-3.5 h-3.5 ${
                              isGeneratingAiReply === reply.id ? 'animate-spin' : ''
                            }`}
                          />
                          <span>
                            {isGeneratingAiReply === reply.id
                              ? 'Gemini Drafting...'
                              : 'Auto-Draft with Gemini AI'}
                          </span>
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        value={
                          replyText[reply.id] !== undefined
                            ? replyText[reply.id]
                            : getDefaultDraft(reply)
                        }
                        onChange={(e) =>
                          setReplyText({ ...replyText, [reply.id]: e.target.value })
                        }
                        placeholder="Draft your reply here..."
                        className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-sans"
                      />

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-400">
                          Dispatched live via Hostinger SMTP &amp; saved to INBOX.Sent.
                        </span>

                        <div className="flex items-center gap-2">
                          {!isReplyInCrm(reply) && (
                            <button
                              type="button"
                              onClick={(e) => handleMoveToCrm(reply, e)}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
                              <span>Move to CRM</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSendReply(reply)}
                            disabled={isSending}
                            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isSending ? 'Sending...' : 'Send Reply'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
