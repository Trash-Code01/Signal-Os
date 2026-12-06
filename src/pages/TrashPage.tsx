import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { useAppDialog } from '../components/AppDialogProvider';
import {
  RotateCcw,
  Trash2,
  Search,
  AlertTriangle,
  Globe,
  Mail,
  Phone,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export default function TrashPage() {
  const { leads, recoverLeads, permanentDeleteLeads, currentUser } = useAppStore();
  const { confirm } = useAppDialog();

  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const deletedLeads = useMemo(() => {
    return leads
      .filter((l) => Boolean(l.deleted_at))
      .filter((l) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase().trim();
        return (
          l.name.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q) ||
          l.industry.toLowerCase().includes(q)
        );
      });
  }, [leads, search]);

  const toggleSelectAll = () => {
    if (selectedIds.length === deletedLeads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(deletedLeads.map((l) => l.id));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkRecover = () => {
    if (!selectedIds.length) return;
    recoverLeads(selectedIds);
    setSelectedIds([]);
  };

  const handleBulkPermanentDelete = async () => {
    if (!selectedIds.length) return;
    const ok = await confirm({
      title: 'Empty Selected Trash Records',
      message: `Permanently delete ${selectedIds.length} trashed lead record(s)? This cannot be undone.`,
      confirmLabel: 'Delete Forever',
      tone: 'danger',
    });
    if (ok) {
      permanentDeleteLeads(selectedIds);
      setSelectedIds([]);
    }
  };

  return (
    <div className="flex h-[calc(100vh-42px)] overflow-hidden bg-[#09090b] text-white">
      {/* Sidebar Info */}
      <aside
        className={`shrink-0 bg-[#0c0c0e] border-r border-zinc-800/80 flex flex-col p-5 transition-all duration-300 hidden md:flex ${
          isSidebarOpen ? 'w-64 opacity-100' : 'w-0 p-0 opacity-0 overflow-hidden border-r-0'
        }`}
      >
        <div className="mb-6">
          <h1 className="text-sm font-bold text-white uppercase tracking-wider">Trash Bin</h1>
          <p className="text-xs text-zinc-500 mt-1">{deletedLeads.length} archived leads</p>
        </div>

        <div className="bg-[#121214] border border-amber-500/20 p-4 rounded-xl text-xs text-amber-200/90 leading-relaxed mb-4">
          <AlertTriangle className="w-4 h-4 text-amber-400 mb-2" />
          Leads in the trash are excluded from all active campaign reports and CRM filters. You can restore them anytime or permanently delete them.
        </div>
      </aside>

      {/* Main Section */}
      <section className="flex-1 flex flex-col overflow-hidden">
        <header className="p-4 md:px-6 md:py-4 border-b border-zinc-800 bg-[#0f0f12] flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="hidden md:flex p-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 transition cursor-pointer"
              >
                {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              </button>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                <span>Trash Bin</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-normal">
                  {deletedLeads.length} leads
                </span>
              </h1>
            </div>

            {selectedIds.length > 0 && currentUser.role !== 'viewer' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBulkRecover}
                  className="flex items-center gap-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Recover ({selectedIds.length})
                </button>
                <button
                  onClick={handleBulkPermanentDelete}
                  className="flex items-center gap-1.5 bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 border border-rose-500/40 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Permanent Delete
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search archived leads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#18181b] border border-zinc-700/80 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-purple-500"
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
          {deletedLeads.length === 0 ? (
            <div className="p-12 text-center bg-[#121214] border border-zinc-800 rounded-2xl">
              <p className="text-zinc-400 font-medium">Trash bin is clean. No leads currently deleted.</p>
              <Link to="/leads" className="text-xs text-purple-400 hover:text-purple-300 mt-2 inline-block">
                ← Return to active CRM leads
              </Link>
            </div>
          ) : (
            deletedLeads.map((lead) => {
              const isSelected = selectedIds.includes(lead.id);
              return (
                <div
                  key={lead.id}
                  className={`bg-[#121214] border rounded-xl p-4 transition ${
                    isSelected ? 'border-purple-500/60 bg-purple-950/20' : 'border-zinc-800/80'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(lead.id)}
                        className="mt-1 w-4 h-4 rounded bg-zinc-800 border-zinc-700 accent-purple-500 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-white text-base truncate">{lead.name}</div>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          <span className="capitalize">{lead.industry}</span> • {lead.city}, {lead.country} • Campaign: {lead.campaign_name}
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-1">
                          Deleted on {lead.deleted_at ? new Date(lead.deleted_at).toLocaleString() : 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <span className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 font-mono">
                        Score {lead.commercial_score}
                      </span>

                      {currentUser.role !== 'viewer' && (
                        <>
                          <button
                            onClick={() => recoverLeads([lead.id])}
                            className="flex items-center gap-1 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Restore
                          </button>
                          <button
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Delete Lead Permanently',
                                message: `Permanently delete "${lead.name}"? This cannot be undone.`,
                                confirmLabel: 'Delete Forever',
                                tone: 'danger',
                              });
                              if (ok) {
                                permanentDeleteLeads([lead.id]);
                              }
                            }}
                            className="p-1.5 text-zinc-500 hover:text-rose-400 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
                            title="Permanent delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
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
