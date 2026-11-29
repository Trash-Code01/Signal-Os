import React, { useState } from 'react';
import { useAppStore } from '../lib/store';
import type { EmailReply } from '../types';
import {
  Mail,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  Send,
  CornerDownLeft,
  ChevronDown,
  ChevronUp,
  Inbox,
  Clock,
  Building,
  User,
  ArrowRight,
  RotateCw,
  ExternalLink,
  Flame,
  Calendar,
  DollarSign,
  Plus,
  Briefcase,
} from 'lucide-react';
import { generateAiReplyResponse } from '../lib/geminiSdr';

export default function IncomingRepliesWidget({
  compact = false,
}: {
  compact?: boolean;
}) {
  const {
    emailReplies,
    unreadRepliesCount,
    markReplyAsRead,
    sendReplyBack,
    simulateIncomingReply,
    updateDealStage,
    leads,
    crmClients,
    promoteReplyToCrm,
  } = useAppStore();

  const [filterIntent, setFilterIntent] = useState<string>('all');
  const [expandedReplyId, setExpandedReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<{ [replyId: string]: string }>({});
  const [isGeneratingAiReply, setIsGeneratingAiReply] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const filteredReplies = emailReplies.filter((r) => {
    if (filterIntent === 'all') return true;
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

  const handleSendReply = (reply: EmailReply) => {
    const text = replyText[reply.id]?.trim() || 'Thank you for your response. We will prepare the tailored proposal and demo link for your team shortly.';
    sendReplyBack(reply.id, text);
    setReplyText((prev) => ({ ...prev, [reply.id]: '' }));
    showToast(`Reply sent via Hostinger SMTP (${reply.recipient_mailbox}) to ${reply.sender_email}`);
  };

  const handleGenerateAiResponse = async (reply: EmailReply) => {
    setIsGeneratingAiReply(reply.id);
    try {
      const draft = await generateAiReplyResponse(reply.lead_name, reply.company_name, reply.snippet);
      setReplyText((prev) => ({ ...prev, [reply.id]: draft }));
      showToast('Gemini AI drafted response successfully.');
    } catch {
      setReplyText((prev) => ({
        ...prev,
        [reply.id]: `Hi ${reply.lead_name},\n\nThank you for getting back to us. We would be delighted to share the exact case studies and an interactive walkthrough for ${reply.company_name}.\n\nAre you available for a brief 15-minute call this Thursday at 3 PM, or does Friday morning suit you better?\n\nBest regards,\nLaraib Asjad | Devacia`,
      }));
      showToast('Fallback professional template loaded.');
    } finally {
      setIsGeneratingAiReply(null);
    }
  };

  const isReplyInCrm = (reply: EmailReply) => {
    return crmClients.some(
      (c) =>
        (c.contact_email && reply.sender_email && c.contact_email.toLowerCase() === reply.sender_email.toLowerCase()) ||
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
      showToast(`✓ Promoted ${reply.company_name} to CRM under 'In Negotiation'`);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-[90] bg-slate-900 border border-slate-700 text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50/80 to-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Reply
              </h2>
              {unreadRepliesCount > 0 ? (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 animate-pulse flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                  {unreadRepliesCount} New
                </span>
              ) : (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold border">
                  Up to date
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Prospect replies received across Hostinger SMTP mailboxes (<span className="font-mono text-slate-700">hello@devacia.com</span>, etc.)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={simulateIncomingReply}
            className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-blue-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            title="Simulate receiving a new prospect email reply to test widget live"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Simulate Reply</span>
          </button>
        </div>
      </div>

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
          All Replies ({emailReplies.length})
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

      {/* List of Replies */}
      <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
        {filteredReplies.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            <Mail className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No replies in this category</p>
            <p className="mt-0.5">Click "Simulate Reply" above to trigger a test incoming email.</p>
          </div>
        ) : (
          filteredReplies.map((reply) => {
            const isExpanded = expandedReplyId === reply.id;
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
                        {reply.lead_name.charAt(0)}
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
                        "{reply.snippet}"
                      </p>

                      <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{reply.received_at}</span>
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
                      <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-100 pb-2">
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
                          <span>Respond via Hostinger SMTP ({reply.recipient_mailbox})</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => handleGenerateAiResponse(reply)}
                          disabled={isGeneratingAiReply === reply.id}
                          className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles className={`w-3.5 h-3.5 ${isGeneratingAiReply === reply.id ? 'animate-spin' : ''}`} />
                          <span>{isGeneratingAiReply === reply.id ? 'Gemini Drafting...' : 'Auto-Draft with Gemini AI'}</span>
                        </button>
                      </div>

                      <textarea
                        rows={3}
                        value={
                          replyText[reply.id] !== undefined
                            ? replyText[reply.id]
                            : `Hi ${reply.lead_name},\n\nThank you for getting back to us. We would be delighted to share the exact case studies and an interactive walkthrough for ${reply.company_name}.\n\nAre you available for a brief 15-minute call this Thursday at 3 PM, or does Friday morning suit you better?\n\nBest regards,\nLaraib Asjad | Devacia`
                        }
                        onChange={(e) =>
                          setReplyText({ ...replyText, [reply.id]: e.target.value })
                        }
                        placeholder="Draft your reply here..."
                        className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-sans"
                      />

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-400">
                          Dispatched through round-robin Hostinger SMTP with DKIM/SPF alignment.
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
                            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Send Reply</span>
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
