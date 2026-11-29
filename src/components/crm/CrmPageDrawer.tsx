import React, { useState } from 'react';
import {
  X,
  ExternalLink,
  Mail,
  Phone,
  Calendar,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  User,
  Building,
  Globe,
  DollarSign,
  Tag,
  Clock,
  Sparkles,
  ChevronDown,
  Layers,
  MessageSquare,
  FileText,
  Smile,
} from 'lucide-react';
import type { CrmClient, ClientLifecycleStatus, TargetCountry, CrmChecklistItem, CrmMeetingNote } from '../../types';

interface CrmPageDrawerProps {
  client: CrmClient | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, partial: Partial<CrmClient>) => void;
  onDelete: (id: string) => void;
}

const EMOJI_OPTIONS = ['🏢', '🚀', '🏭', '💼', '⚡', '🌟', '🛠️', '📈', '🏥', '📦', '🎯', '✨'];

const COVER_GRADIENTS = [
  'from-blue-600/20 to-indigo-600/20',
  'from-emerald-600/20 to-teal-600/20',
  'from-amber-600/20 to-orange-600/20',
  'from-purple-600/20 to-pink-600/20',
  'from-slate-700/20 to-slate-900/20',
];

export default function CrmPageDrawer({
  client,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
}: CrmPageDrawerProps) {
  if (!isOpen || !client) return null;

  const [activeTab, setActiveTab] = useState<'overview' | 'scope' | 'checklist' | 'meetings'>('overview');
  const [newChecklistText, setNewChecklistText] = useState('');
  const [newScopeText, setNewScopeText] = useState('');
  const [newMeetingTitle, setNewMeetingTitle] = useState('');
  const [newMeetingNotes, setNewMeetingNotes] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const documentData = client.document || {
    icon: '🏢',
    cover_gradient: 'from-blue-600/20 to-indigo-600/20',
    overview_brief: '',
    scope_of_work: [],
    checklist: [],
    meeting_notes: [],
  };

  const handleStatusChange = (status: ClientLifecycleStatus) => {
    onUpdate(client.id, { status });
  };

  const handleCountryChange = (country: TargetCountry) => {
    const currency = country === 'India' ? '₹' : country === 'UK' ? '£' : country === 'Australia' ? 'A$' : '$';
    onUpdate(client.id, { country, currency });
  };

  const handleToggleChecklist = (item: CrmChecklistItem) => {
    const nextChecklist = (documentData.checklist || []).map((c) =>
      c.id === item.id ? { ...c, done: !c.done } : c
    );
    onUpdate(client.id, {
      document: {
        ...documentData,
        checklist: nextChecklist,
      },
    });
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistText.trim()) return;
    const newItem: CrmChecklistItem = {
      id: `chk-${Date.now()}`,
      text: newChecklistText.trim(),
      done: false,
    };
    onUpdate(client.id, {
      document: {
        ...documentData,
        checklist: [...(documentData.checklist || []), newItem],
      },
    });
    setNewChecklistText('');
  };

  const handleDeleteChecklistItem = (id: string) => {
    const next = (documentData.checklist || []).filter((c) => c.id !== id);
    onUpdate(client.id, {
      document: {
        ...documentData,
        checklist: next,
      },
    });
  };

  const handleAddScopeItem = () => {
    if (!newScopeText.trim()) return;
    onUpdate(client.id, {
      document: {
        ...documentData,
        scope_of_work: [...(documentData.scope_of_work || []), newScopeText.trim()],
      },
    });
    setNewScopeText('');
  };

  const handleDeleteScopeItem = (idx: number) => {
    const next = (documentData.scope_of_work || []).filter((_, i) => i !== idx);
    onUpdate(client.id, {
      document: {
        ...documentData,
        scope_of_work: next,
      },
    });
  };

  const handleAddMeetingNote = () => {
    if (!newMeetingTitle.trim()) return;
    const today = new Date().toISOString().split('T')[0];
    const newNote: CrmMeetingNote = {
      id: `meet-${Date.now()}`,
      date: today,
      title: newMeetingTitle.trim(),
      notes: newMeetingNotes.trim(),
      attendees: ['Laraib Asjad', client.contact_name],
    };
    onUpdate(client.id, {
      document: {
        ...documentData,
        meeting_notes: [newNote, ...(documentData.meeting_notes || [])],
      },
    });
    setNewMeetingTitle('');
    setNewMeetingNotes('');
  };

  const handleDeleteMeetingNote = (id: string) => {
    const next = (documentData.meeting_notes || []).filter((m) => m.id !== id);
    onUpdate(client.id, {
      document: {
        ...documentData,
        meeting_notes: next,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-[95] bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Cover Gradient & Action Bar */}
        <div
          className={`h-24 sm:h-28 bg-gradient-to-r ${documentData.cover_gradient} border-b border-slate-200 relative shrink-0 p-3 flex justify-between items-start`}
        >
          <div className="flex items-center gap-1.5 bg-white/80 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs">
            <span className="font-mono text-[11px] text-slate-500">ID: {client.id}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const currentIdx = COVER_GRADIENTS.indexOf(documentData.cover_gradient);
                const nextGrad = COVER_GRADIENTS[(currentIdx + 1) % COVER_GRADIENTS.length];
                onUpdate(client.id, {
                  document: { ...documentData, cover_gradient: nextGrad },
                });
              }}
              className="px-2.5 py-1 bg-white/90 hover:bg-white text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer shadow-2xs flex items-center gap-1"
            >
              <span>Change Cover</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center transition cursor-pointer shadow-2xs"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Emoji Icon Badge */}
          <div className="absolute -bottom-6 left-6">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-md flex items-center justify-center text-2xl hover:scale-105 transition cursor-pointer"
                title="Click to change client icon"
              >
                {documentData.icon}
              </button>

              {showEmojiPicker && (
                <div className="absolute top-16 left-0 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-2 grid grid-cols-4 gap-1.5 w-48">
                  {EMOJI_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        onUpdate(client.id, {
                          document: { ...documentData, icon: emoji },
                        });
                        setShowEmojiPicker(false);
                      }}
                      className="p-1.5 hover:bg-slate-100 rounded text-xl text-center cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Client Title and Header Details */}
        <div className="pt-8 px-6 pb-4 border-b border-slate-100 shrink-0">
          <input
            type="text"
            value={client.name}
            onChange={(e) => onUpdate(client.id, { name: e.target.value })}
            className="text-xl sm:text-2xl font-bold text-slate-900 w-full bg-transparent hover:bg-slate-50 focus:bg-white px-1 -ml-1 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 tracking-tight"
            placeholder="Client Account Name"
          />

          <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
            <span>Contact: <strong className="text-slate-800">{client.contact_name}</strong></span>
            <span>·</span>
            <span>{client.contact_title}</span>
            <span>·</span>
            <span className="font-mono text-slate-400">Created: {client.created_at}</span>
          </div>
        </div>

        {/* Client Properties Table */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 shrink-0 space-y-2.5 text-xs">
          {/* Status Row */}
          <div className="grid grid-cols-12 items-center gap-2">
            <span className="col-span-4 text-slate-500 flex items-center gap-1.5 font-medium">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>Lifecycle Status</span>
            </span>
            <div className="col-span-8">
              <select
                value={client.status}
                onChange={(e) => handleStatusChange(e.target.value as ClientLifecycleStatus)}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="new_prospect">New Prospects</option>
                <option value="in_negotiation">In Negotiation</option>
                <option value="active_retainer">Active Retainer Clients</option>
                <option value="past_client">Past Clients</option>
              </select>
            </div>
          </div>

          {/* Deal Value */}
          <div className="grid grid-cols-12 items-center gap-2">
            <span className="col-span-4 text-slate-500 flex items-center gap-1.5 font-medium">
              <DollarSign className="w-3.5 h-3.5 text-slate-400" />
              <span>Deal / Retainer Value</span>
            </span>
            <div className="col-span-8">
              <input
                type="text"
                value={client.deal_value}
                onChange={(e) => onUpdate(client.id, { deal_value: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Country & Market */}
          <div className="grid grid-cols-12 items-center gap-2">
            <span className="col-span-4 text-slate-500 flex items-center gap-1.5 font-medium">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>Country Market</span>
            </span>
            <div className="col-span-8 flex items-center gap-2">
              <select
                value={client.country}
                onChange={(e) => handleCountryChange(e.target.value as TargetCountry)}
                className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="India">India (₹ INR)</option>
                <option value="USA">USA ($ USD)</option>
                <option value="UK">UK (£ GBP)</option>
                <option value="Australia">Australia (A$ AUD)</option>
              </select>
              <input
                type="text"
                value={client.city}
                onChange={(e) => onUpdate(client.id, { city: e.target.value })}
                placeholder="City / Metro"
                className="w-28 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Industry */}
          <div className="grid grid-cols-12 items-center gap-2">
            <span className="col-span-4 text-slate-500 flex items-center gap-1.5 font-medium">
              <Building className="w-3.5 h-3.5 text-slate-400" />
              <span>Industry Vertical</span>
            </span>
            <div className="col-span-8">
              <input
                type="text"
                value={client.industry}
                onChange={(e) => onUpdate(client.id, { industry: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-12 items-center gap-2">
            <span className="col-span-4 text-slate-500 flex items-center gap-1.5 font-medium">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>Contact Email</span>
            </span>
            <div className="col-span-8">
              <input
                type="email"
                value={client.contact_email}
                onChange={(e) => onUpdate(client.id, { contact_email: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <span className="col-span-4 text-slate-500 flex items-center gap-1.5 font-medium">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>Phone / WhatsApp</span>
            </span>
            <div className="col-span-8">
              <input
                type="text"
                value={client.contact_phone}
                onChange={(e) => onUpdate(client.id, { contact_phone: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Assignee */}
          <div className="grid grid-cols-12 items-center gap-2">
            <span className="col-span-4 text-slate-500 flex items-center gap-1.5 font-medium">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>Team Assignee</span>
            </span>
            <div className="col-span-8">
              <input
                type="text"
                value={client.assignee}
                onChange={(e) => onUpdate(client.id, { assignee: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Sub-Page Document Tabs */}
        <div className="px-6 border-b border-slate-100 flex items-center gap-4 bg-white shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 text-xs font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Overview Brief</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('scope')}
            className={`py-3 text-xs font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'scope'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Scope of Work ({(documentData.scope_of_work || []).length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={`py-3 text-xs font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'checklist'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Checklist ({(documentData.checklist || []).filter((c) => c.done).length}/{(documentData.checklist || []).length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('meetings')}
            className={`py-3 text-xs font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'meetings'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Meeting Notes ({(documentData.meeting_notes || []).length})</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* Tab 1: Overview Brief */}
          {activeTab === 'overview' && (
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Account Brief &amp; Technical Requirements
              </label>
              <textarea
                rows={8}
                value={documentData.overview_brief}
                onChange={(e) =>
                  onUpdate(client.id, {
                    document: { ...documentData, overview_brief: e.target.value },
                  })
                }
                placeholder="Write background notes, client goals, tech stack preferences, timeline requirements..."
                className="w-full p-3.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:border-blue-500 font-sans"
              />

              {client.website_url && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-slate-600">Client Website Domain:</span>
                  <a
                    href={client.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 font-mono font-semibold hover:underline flex items-center gap-1"
                  >
                    <span>{client.website_url}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Scope of Work */}
          {activeTab === 'scope' && (
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Deliverables &amp; Scope Items
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newScopeText}
                  onChange={(e) => setNewScopeText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddScopeItem()}
                  placeholder="e.g. Design 8 High-Conversion responsive product layouts"
                  className="flex-1 p-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleAddScopeItem}
                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Scope</span>
                </button>
              </div>

              <div className="space-y-2 mt-2">
                {(documentData.scope_of_work || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs text-slate-800 group hover:border-slate-300 transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>{item}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteScopeItem(idx)}
                      className="text-slate-400 hover:text-rose-600 transition p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Checklist */}
          {activeTab === 'checklist' && (
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Milestones &amp; Action Items
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newChecklistText}
                  onChange={(e) => setNewChecklistText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem()}
                  placeholder="e.g. Receive 50% deposit and send Figma prototype"
                  className="flex-1 p-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleAddChecklistItem}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </div>

              <div className="space-y-1.5 mt-2">
                {(documentData.checklist || []).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-between text-xs transition"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleChecklist(item)}
                      className="flex items-center gap-2.5 text-left cursor-pointer flex-1"
                    >
                      {item.done ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 shrink-0 hover:text-slate-500" />
                      )}
                      <span className={item.done ? 'line-through text-slate-400' : 'text-slate-800'}>
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteChecklistItem(item.id)}
                      className="text-slate-300 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 4: Meeting Notes */}
          {activeTab === 'meetings' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <span className="text-xs font-bold text-slate-800 block">Record Call / Meeting Log</span>
                <input
                  type="text"
                  value={newMeetingTitle}
                  onChange={(e) => setNewMeetingTitle(e.target.value)}
                  placeholder="Meeting Title (e.g. Sprint Kickoff Call, Pricing Alignment)"
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <textarea
                  rows={3}
                  value={newMeetingNotes}
                  onChange={(e) => setNewMeetingNotes(e.target.value)}
                  placeholder="Key discussion points, decisions made, client feedback..."
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddMeetingNote}
                    disabled={!newMeetingTitle.trim()}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Note</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {(documentData.meeting_notes || []).map((m) => (
                  <div key={m.id} className="p-3.5 border border-slate-200 rounded-xl space-y-1.5 bg-white">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-bold text-slate-900">{m.title}</strong>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-slate-400">{m.date}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteMeetingNote(m.id)}
                          className="text-slate-300 hover:text-rose-600 p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">{m.notes}</p>
                    {m.attendees && (
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 pt-1">
                        <User className="w-3 h-3" />
                        <span>Attendees: {m.attendees.join(', ')}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          {showConfirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-700 font-semibold">Delete account?</span>
              <button
                type="button"
                onClick={() => {
                  onDelete(client.id);
                  onClose();
                }}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Yes, Delete
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmDelete(false)}
                className="px-2 py-1.5 text-slate-600 text-xs hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowConfirmDelete(true)}
              className="text-xs text-rose-600 hover:text-rose-800 font-medium flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Archive Client</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
