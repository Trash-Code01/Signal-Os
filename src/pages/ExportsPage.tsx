import React, { useState } from 'react';
import { useAppStore } from '../lib/store';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Code2,
  Check,
  Loader2,
  Database,
  Rocket,
} from 'lucide-react';
import {
  exportLeads,
  exportCampaignsWithLeads,
  type ExportFormat,
} from '../lib/exportUtils';

export default function ExportsPage() {
  const { leads, campaigns } = useAppStore();
  const [exporting, setExporting] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeLeads = leads.filter((l) => !l.deleted_at);
  const activeCampaigns = campaigns.filter((c) => !c.deleted_at);
  const qualifiedLeads = activeLeads.filter(
    (l) => l.stage === 'qualified' || l.commercial_score >= 80
  );

  const handleExport = (
    type: string,
    dataset: 'leads' | 'campaigns',
    format: ExportFormat
  ) => {
    try {
      setExporting(type);
      if (dataset === 'leads') {
        exportLeads(activeLeads, format, `devacia-leads-${activeLeads.length}`);
      } else {
        exportCampaignsWithLeads({
          campaigns: activeCampaigns,
          leads: activeLeads,
          format,
          filenamePrefix: `devacia-campaigns-bundle-${activeLeads.length}`,
        });
      }
      setSuccess(type);
      setTimeout(() => setSuccess(null), 2500);
    } catch (e) {
      console.error('Export failed:', e);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto pb-32">
      {/* Header */}
      <div className="mt-4 mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight mb-2">
          Data Exports Hub
        </h1>
        <p className="text-sm text-zinc-400">
          Export enriched leads and campaign datasets into Excel spreadsheets, CSVs, or JSON files.
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-[#121214] border border-zinc-800/80 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-zinc-400 font-medium">Total CRM Leads</div>
            <div className="text-xl font-bold text-white">{activeLeads.length}</div>
          </div>
        </div>

        <div className="bg-[#121214] border border-zinc-800/80 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-zinc-400 font-medium">Qualified Leads</div>
            <div className="text-xl font-bold text-emerald-400">{qualifiedLeads.length}</div>
          </div>
        </div>

        <div className="bg-[#121214] border border-zinc-800/80 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
            <Rocket className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-zinc-400 font-medium">Active Campaigns</div>
            <div className="text-xl font-bold text-white">{activeCampaigns.length}</div>
          </div>
        </div>
      </div>

      {/* Section 1: Leads Exports */}
      <div className="mb-10">
        <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-400 mb-4 flex items-center gap-2">
          <Database className="w-4 h-4 text-purple-400" />
          Leads CRM Exports
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Excel */}
          <div className="bg-[#121214] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between hover:border-zinc-700 transition">
            <div>
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base mb-1 flex items-center gap-2">
                Excel Workbook
                <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                Full formatted spreadsheet with auto-calculated column widths and styled sheets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleExport('leads-xlsx', 'leads', 'xlsx')}
              disabled={exporting !== null}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-xl transition cursor-pointer"
            >
              {exporting === 'leads-xlsx' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : success === 'leads-xlsx' ? (
                <>
                  <Check className="w-4 h-4" /> Downloaded
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Export Excel ({activeLeads.length})
                </>
              )}
            </button>
          </div>

          {/* CSV */}
          <div className="bg-[#121214] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between hover:border-zinc-700 transition">
            <div>
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base mb-1 flex items-center gap-2">
                CSV Spreadsheet
                <span className="text-xs font-mono text-blue-400 bg-blue-950/60 px-1.5 py-0.5 rounded">
                  .csv
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                UTF-8 BOM formatted for instant import into Google Sheets, Excel, or Notion.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleExport('leads-csv', 'leads', 'csv')}
              disabled={exporting !== null}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-xl transition cursor-pointer"
            >
              {exporting === 'leads-csv' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : success === 'leads-csv' ? (
                <>
                  <Check className="w-4 h-4" /> Downloaded
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Export CSV ({activeLeads.length})
                </>
              )}
            </button>
          </div>

          {/* JSON */}
          <div className="bg-[#121214] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between hover:border-zinc-700 transition">
            <div>
              <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3">
                <Code2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base mb-1 flex items-center gap-2">
                JSON Raw Data
                <span className="text-xs font-mono text-purple-400 bg-purple-950/60 px-1.5 py-0.5 rounded">
                  .json
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                Complete structured records with full audit scores, digital gaps, and contacts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleExport('leads-json', 'leads', 'json')}
              disabled={exporting !== null}
              className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-xl transition cursor-pointer"
            >
              {exporting === 'leads-json' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : success === 'leads-json' ? (
                <>
                  <Check className="w-4 h-4" /> Downloaded
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Export JSON ({activeLeads.length})
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: Campaigns & Leads Bundle */}
      <div>
        <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-400 mb-4 flex items-center gap-2">
          <Rocket className="w-4 h-4 text-emerald-400" />
          Campaigns & Enriched Leads Bundles
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#121214] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-white text-base mb-1">Dual-Sheet Excel Archive</h3>
              <p className="text-xs text-zinc-400 mb-4">
                Contains separate worksheets for Campaign metadata and All discovered Leads.
              </p>
            </div>
            <button
              onClick={() => handleExport('bundle-xlsx', 'campaigns', 'xlsx')}
              disabled={exporting !== null}
              className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
            >
              {exporting === 'bundle-xlsx' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Export Full Bundle (.xlsx)
            </button>
          </div>

          <div className="bg-[#121214] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-white text-base mb-1">Campaign Leads CSV</h3>
              <p className="text-xs text-zinc-400 mb-4">
                Combined dataset of all active campaign leads ready for import into CRM or email senders.
              </p>
            </div>
            <button
              onClick={() => handleExport('bundle-csv', 'campaigns', 'csv')}
              disabled={exporting !== null}
              className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
            >
              {exporting === 'bundle-csv' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Export Full Bundle (.csv)
            </button>
          </div>

          <div className="bg-[#121214] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-white text-base mb-1">Full Database JSON Dump</h3>
              <p className="text-xs text-zinc-400 mb-4">
                Raw JSON export of all campaigns, target geometries, and associated lead dossiers.
              </p>
            </div>
            <button
              onClick={() => handleExport('bundle-json', 'campaigns', 'json')}
              disabled={exporting !== null}
              className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
            >
              {exporting === 'bundle-json' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Export Full Bundle (.json)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
