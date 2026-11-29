import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Layers, Target, BarChart3, Users, Kanban, Settings, Zap, Building2 } from 'lucide-react';
import { useAppStore } from '../lib/store';

export function MobileNav() {
  const location = useLocation();
  const { leads, campaigns, geminiApiStatus, crmClients } = useAppStore();
  const pathname = location.pathname;

  const stagingCount = leads.filter((l) => !l.deleted_at && l.staging_status === 'staging').length;
  const runningCampaigns = campaigns.filter((c) => !c.deleted_at && c.status === 'running').length;

  const navItems = [
    { label: 'CRM', path: '/crm', icon: Building2, badge: crmClients.length },
    { label: 'Outreach', path: '/outreach', icon: Layers, badge: stagingCount },
    { label: 'Leads', path: '/leads', icon: Users },
    { label: 'Campaigns', path: '/campaigns', icon: Target, badge: runningCampaigns },
    { label: 'Credits', path: '/credits', icon: Zap },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 py-1 px-3 flex justify-around items-center md:hidden">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path));
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center py-1.5 px-2.5 rounded-lg text-[10px] font-medium transition-colors relative ${
              active ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5 mb-0.5" />
              {item.badge && item.badge > 0 ? (
                <span className="absolute -top-1 -right-2 bg-slate-900 text-white text-[9px] font-mono rounded-full px-1 py-0.2">
                  {item.badge}
                </span>
              ) : null}
            </div>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
