import React, { useState } from 'react';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Check,
  AlertCircle,
  Copy,
  Table,
  Sparkles,
} from 'lucide-react';
import type { CrmClient, ClientLifecycleStatus, TargetCountry } from '../../types';

interface CrmSpreadsheetImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (clients: Array<Partial<CrmClient>>) => void;
}

export default function CrmSpreadsheetImportModal({
  isOpen,
  onClose,
  onImport,
}: CrmSpreadsheetImportModalProps) {
  const [activeTab, setActiveTab] = useState<'paste' | 'upload'>('paste');
  const [pastedData, setPastedData] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<Array<Partial<CrmClient>>>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  if (!isOpen) return null;

  const sampleCsvHeader = 'Company Name,Contact Person,Email,Phone,Country,Industry,Deal Value,Status';
  const sampleRow1 = 'Aura Health Technologies,Dr. Rajesh Nair,rajesh@aurahealth.in,+91 98230 11223,India,Healthcare & Clinics,₹3.2 Lakh,in_negotiation';
  const sampleRow2 = 'Summit Logistics Hub,Marcus Vance,marcus@summitfreight.co.uk,+44 20 7946 0991,UK,Logistics & Warehousing,£3,500 GBP,active_retainer';
  const sampleFullText = `${sampleCsvHeader}\n${sampleRow1}\n${sampleRow2}`;

  const parseTextToClients = (raw: string) => {
    setParseError(null);
    const lines = raw
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      setParsedRows([]);
      return;
    }

    const firstLine = lines[0];
    const isTabSeparated = firstLine.includes('\t');
    const delimiter = isTabSeparated ? '\t' : ',';

    const parseCsvLine = (line: string): string[] => {
      if (delimiter === '\t') {
        return line.split('\t').map((c) => c.replace(/^["']|["']$/g, '').trim());
      }
      const re = /(?:,|\n|^)("(?:(?:"")*[^"]*)*"|[^",\n]*|(?:\n|$))/g;
      const row: string[] = [];
      let match;
      while ((match = re.exec(line))) {
        let value = match[1];
        if (value === undefined) break;
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.slice(1, -1).replace(/""/g, '"');
        }
        row.push(value.trim());
        if (match.index + match[0].length >= line.length) break;
      }
      return row.filter((_, idx, arr) => idx < arr.length || arr.length > 1);
    };

    const headerParts = parseCsvLine(firstLine).map((h) => h.toLowerCase());
    const hasHeader =
      headerParts.some((h) => h.includes('company') || h.includes('name') || h.includes('email') || h.includes('client'));

    const dataLines = hasHeader ? lines.slice(1) : lines;

    const results: Array<Partial<CrmClient>> = [];

    dataLines.forEach((line) => {
      const parts = parseCsvLine(line);
      if (parts.length === 0 || !parts.some((p) => p.length > 0)) return;

      const name = parts[0] || 'Imported Account';
      const contact_name = parts[1] || 'Primary Contact';
      const contact_email = parts[2] || '';
      const contact_phone = parts[3] || '';
      const rawCountry = (parts[4] || 'India').trim();
      const country: TargetCountry = ['India', 'USA', 'UK', 'Australia'].includes(rawCountry)
        ? (rawCountry as TargetCountry)
        : 'India';
      const industry = parts[5] || 'B2B Services';
      const deal_value = parts[6] || (country === 'India' ? '₹2.0 Lakh' : '$3,000 USD');
      const rawStatus = (parts[7] || 'new_prospect').toLowerCase().replace(/\s+/g, '_');
      const status: ClientLifecycleStatus = ['new_prospect', 'in_negotiation', 'active_retainer', 'past_client'].includes(rawStatus)
        ? (rawStatus as ClientLifecycleStatus)
        : 'new_prospect';

      results.push({
        name,
        contact_name,
        contact_email,
        contact_phone,
        country,
        industry,
        deal_value,
        status,
        currency: country === 'India' ? '₹' : country === 'UK' ? '£' : country === 'Australia' ? 'A$' : '$',
        assignee: 'Laraib Asjad',
        source: 'sheet_import',
        document: {
          icon: '📊',
          cover_gradient: 'from-blue-600/20 to-indigo-600/20',
          overview_brief: `Imported spreadsheet record for ${name}. Tracked in CRM database.`,
          scope_of_work: ['Account onboarding & initial consultation'],
          checklist: [{ id: `imp-${Date.now()}-chk1`, text: 'Review imported requirements and confirm deal value', done: false }],
          meeting_notes: [],
        },
      });
    });

    if (results.length === 0) {
      setParseError('Could not find valid rows. Check your format or try pasting with column headers.');
    }
    setParsedRows(results);
  };

  const handlePasteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setPastedData(val);
    parseTextToClients(val);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setPastedData(text);
        setActiveTab('paste');
        parseTextToClients(text);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    setPastedData(sampleFullText);
    parseTextToClients(sampleFullText);
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) return;
    onImport(parsedRows);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Import Clients from Spreadsheets
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste directly from Google Sheets, Excel, or drop a CSV file with automatic column matching
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="px-5 pt-3 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('paste')}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === 'paste'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Paste from Google Sheets / Excel
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === 'upload'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Upload .CSV File
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold pb-2.5 flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Load Sample Data</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'paste' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <label className="font-semibold text-slate-700">
                  Paste rows (TSV or CSV format):
                </label>
                <span className="text-[11px] font-mono text-slate-400">
                  Headers supported: Company, Contact, Email, Phone, Country, Industry, Deal Value, Status
                </span>
              </div>
              <textarea
                rows={6}
                value={pastedData}
                onChange={handlePasteChange}
                placeholder={`Company Name\tContact Person\tEmail\tPhone\tCountry\tIndustry\tDeal Value\tStatus\nApex Mfg\tVikram Patel\tvikram@apex.in\t+91 98112 00111\tIndia\tB2B Manufacturing\t₹2.5 Lakh\tin_negotiation`}
                className="w-full p-3 font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>
          ) : (
            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center bg-slate-50/50 hover:bg-slate-50 transition">
              <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-800">
                Drop your client CSV file here, or browse
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports standard CSV exports from Google Sheets, Microsoft Excel, or CRM tools
              </p>
              <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shadow-xs">
                <span>Select .CSV File</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {parseError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Parsed Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Table className="w-3.5 h-3.5 text-blue-600" />
                  <span>Preview ({parsedRows.length} client accounts detected)</span>
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Ready to import
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Company</th>
                      <th className="py-2 px-3">Contact</th>
                      <th className="py-2 px-3">Email</th>
                      <th className="py-2 px-3">Country</th>
                      <th className="py-2 px-3">Deal Value</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-semibold text-slate-900">{row.name}</td>
                        <td className="py-2 px-3 text-slate-700">{row.contact_name}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">{row.contact_email || '—'}</td>
                        <td className="py-2 px-3 text-slate-600">{row.country}</td>
                        <td className="py-2 px-3 font-mono font-semibold text-slate-900">{row.deal_value}</td>
                        <td className="py-2 px-3">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                            {row.status?.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-between bg-slate-50/80">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmImport}
            disabled={parsedRows.length === 0}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Import {parsedRows.length > 0 ? `${parsedRows.length} Clients` : 'Clients'} into CRM</span>
          </button>
        </div>
      </div>
    </div>
  );
}
