import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Layers,
  BarChart3,
  Users,
  Kanban,
  Settings,
  LogOut,
  Search,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Target,
  Radio,
  Send,
  Zap,
  Building2,
} from 'lucide-react';
import { useAppStore } from '../lib/store';

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const { currentUser, leads, campaigns, geminiApiStatus, unreadRepliesCount, crmClients, logout } = useAppStore();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    logout();
    navigate('/login');
  };

  const stagingCount = leads.filter((l) => !l.deleted_at && l.staging_status === 'staging').length;
  const activeCampaignsCount = campaigns.filter((c) => !c.deleted_at).length;

  const isActive = (path: string, exact: boolean = false) => {
    if (exact) return pathname === path;
    return pathname === path || (path !== '/dashboard' && pathname.startsWith(path));
  };

  const getLinkClass = (path: string, exact: boolean = false) => {
    const active = isActive(path, exact);
    return `flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
      collapsed ? 'justify-center px-0' : ''
    } ${
      active
        ? 'bg-blue-50 text-blue-700 font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;
  };

  return (
    <aside
      className={`border-r border-slate-200 bg-white text-slate-800 hidden md:flex flex-col transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div className={`p-4 border-b border-slate-100 ${collapsed ? 'p-3 flex justify-center' : ''}`}>
        <div className="flex items-center justify-between w-full">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-7 w-7 rounded-md bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                S
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-slate-900 text-sm tracking-tight truncate">SignalOS</span>
                <span className="text-[11px] text-slate-500 truncate">Enterprise Outreach</span>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-7 w-7 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md flex items-center justify-center transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {!collapsed && (
          <div className="mt-3 relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search prospects..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const target = e.target as HTMLInputElement;
                  if (target.value.trim()) {
                    navigate(`/leads?q=${encodeURIComponent(target.value.trim())}`);
                  }
                }
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 pl-8 pr-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white transition-colors"
            />
          </div>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto p-3 space-y-6">
        <div>
          {!collapsed && (
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Core Workflow
            </div>
          )}
          <nav className="space-y-1">
            <Link to="/campaigns" className={getLinkClass('/campaigns')}>
              <Target className="w-4 h-4 shrink-0 text-blue-600" />
              {!collapsed && (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <span className="truncate">Campaigns</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                    {activeCampaignsCount}
                  </span>
                </div>
              )}
            </Link>

            <Link to="/leads" className={getLinkClass('/leads')}>
              <Users className="w-4 h-4 shrink-0 text-emerald-600" />
              {!collapsed && (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <span className="truncate">Leads Directory</span>
                  <span className="text-[10px] font-mono text-slate-500">
                    {leads.filter((l) => !l.deleted_at).length}
                  </span>
                </div>
              )}
            </Link>

            <Link to="/outreach" className={getLinkClass('/outreach')}>
              <Send className="w-4 h-4 shrink-0 text-indigo-600" />
              {!collapsed && (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <span className="truncate">Outreach Studio</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">
                    1-Click
                  </span>
                </div>
              )}
            </Link>

            <Link to="/crm" className={getLinkClass('/crm')}>
              <Building2 className="w-4 h-4 shrink-0 text-cyan-600" />
              {!collapsed && (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <span className="truncate">CRM Database</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700">
                    {crmClients.length}
                  </span>
                </div>
              )}
            </Link>

            <Link to="/pipeline" className={getLinkClass('/pipeline')}>
              <Kanban className="w-4 h-4 shrink-0 text-amber-600" />
              {!collapsed && <span>Pipeline Kanban (Deals)</span>}
            </Link>

            <Link to="/dashboard" className={getLinkClass('/dashboard', true)}>
              <BarChart3 className="w-4 h-4 shrink-0 text-slate-500" />
              {!collapsed && (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <span className="truncate">Dashboard &amp; Replies</span>
                  {unreadRepliesCount > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 animate-pulse">
                      {unreadRepliesCount} new
                    </span>
                  )}
                </div>
              )}
            </Link>
          </nav>
        </div>

        <div>
          {!collapsed && (
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              System
            </div>
          )}
          <nav className="space-y-1">
            <Link to="/credits" className={getLinkClass('/credits')}>
              <Zap className={`w-4 h-4 shrink-0 ${geminiApiStatus === 'quota_exhausted' ? 'text-amber-500 animate-pulse' : 'text-amber-500'}`} />
              {!collapsed && (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <span className="truncate">API Credits &amp; Health</span>
                  {geminiApiStatus === 'quota_exhausted' ? (
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 animate-pulse font-mono">
                      Quota!
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700">
                      Active
                    </span>
                  )}
                </div>
              )}
            </Link>

            <Link to="/settings" className={getLinkClass('/settings')}>
              <Settings className="w-4 h-4 shrink-0" />
              {!collapsed && <span>SMTP &amp; API Settings</span>}
            </Link>
          </nav>
        </div>
      </div>

      {/* Sidebar Footer with 0-Key Banner */}
      {!collapsed ? (
        <div className="p-3 border-t border-slate-100 bg-slate-50 text-[11px] space-y-2">
          <div className="flex items-center gap-1.5 text-slate-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Zero-Key Architecture</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Free DNS MX heuristics, public audits, and direct SMTP rotation active.
          </p>
          <div className="pt-1 flex items-center justify-between text-slate-500">
            <span className="truncate">{currentUser?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="hover:text-slate-900 transition cursor-pointer p-1 rounded hover:bg-slate-200/60"
              title="Log out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 border-t border-slate-100 flex justify-center">
          <button
            type="button"
            onClick={handleLogout}
            className="text-slate-400 hover:text-slate-700 transition cursor-pointer p-1 rounded hover:bg-slate-200/60"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      )}
    </aside>
  );
}
