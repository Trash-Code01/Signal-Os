import React, { useState } from 'react';
import {
  Table as TableIcon,
  Kanban,
  ListFilter,
  Search,
  Plus,
  FileSpreadsheet,
  Users,
  Shield,
  Building2,
  Globe,
  ExternalLink,
  ChevronRight,
  MoreHorizontal,
  DollarSign,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Clock,
  Briefcase,
  X,
  Mail,
  UserPlus,
  FileText,
  FolderPlus,
  SlidersHorizontal,
  Trash2,
  Edit2,
  BookOpen,
  Copy,
  Layers,
} from 'lucide-react';
import { useAppStore } from '../lib/store';
import { useAppDialog } from '../components/AppDialogProvider';
import type {
  CrmClient,
  ClientLifecycleStatus,
  TargetCountry,
  UserRole,
  CrmTableSheet,
  CrmCustomPage,
  CustomColumn,
  CustomColumnType,
} from '../types';
import CrmPageDrawer from '../components/crm/CrmPageDrawer';
import CrmSpreadsheetImportModal from '../components/crm/CrmSpreadsheetImportModal';

const STATUS_CONFIG: Record<
  ClientLifecycleStatus,
  { label: string; badgeClass: string; columnBg: string; borderClass: string }
> = {
  new_prospect: {
    label: 'New Prospects',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    columnBg: 'bg-blue-50/30',
    borderClass: 'border-blue-200',
  },
  in_negotiation: {
    label: 'In Negotiation',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    columnBg: 'bg-amber-50/30',
    borderClass: 'border-amber-200',
  },
  active_retainer: {
    label: 'Active Retainer Clients',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    columnBg: 'bg-emerald-50/30',
    borderClass: 'border-emerald-200',
  },
  past_client: {
    label: 'Past Clients',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    columnBg: 'bg-slate-50/30',
    borderClass: 'border-slate-200',
  },
};

const LIFECYCLE_STAGES: ClientLifecycleStatus[] = [
  'new_prospect',
  'in_negotiation',
  'active_retainer',
  'past_client',
];

export default function CrmPage() {
  const {
    crmClients,
    addCrmClient,
    updateCrmClient,
    deleteCrmClient,
    importCrmClientsBatch,
    crmTableSheets,
    addCrmTableSheet,
    updateCrmTableSheet,
    deleteCrmTableSheet,
    addCustomColumnToSheet,
    deleteCustomColumnFromSheet,
    crmCustomPages,
    addCrmCustomPage,
    updateCrmCustomPage,
    deleteCrmCustomPage,
    users,
    addUser,
    updateUser,
    currentUser,
  } = useAppStore();
  const { confirm } = useAppDialog();

  // Navigation mode: Tables & Sheets vs. Pages & Documents
  const [activeMainTab, setActiveMainTab] = useState<'tables' | 'pages'>('tables');

  // Selected Table Sheet (null = All Clients)
  const [selectedSheetId, setSelectedSheetId] = useState<string>('all');

  // View Mode: Table, Board, List
  const [activeView, setActiveView] = useState<'table' | 'board' | 'list'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedCountryFilter, setSelectedCountryFilter] = useState<string>('all');

  // Modals & Drawers
  const [selectedClient, setSelectedClient] = useState<CrmClient | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [isNewTableModalOpen, setIsNewTableModalOpen] = useState(false);
  const [isAddColumnModalOpen, setIsAddColumnModalOpen] = useState(false);
  const [isNewPageModalOpen, setIsNewPageModalOpen] = useState(false);
  const [isRolesModalOpen, setIsRolesModalOpen] = useState(false);
  const [selectedPageForView, setSelectedPageForView] = useState<CrmCustomPage | null>(null);
  const [pageFilterCategory, setPageFilterCategory] = useState<string>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // New Client Form State
  const [newName, setNewName] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCountry, setNewCountry] = useState<TargetCountry>('India');
  const [newCity, setNewCity] = useState('Mumbai');
  const [newIndustry, setNewIndustry] = useState('B2B Manufacturing');
  const [newDealValue, setNewDealValue] = useState('₹2.5 Lakh');
  const [newStatus, setNewStatus] = useState<ClientLifecycleStatus>('new_prospect');

  // New Table / Sheet State
  const [newTableName, setNewTableName] = useState('');
  const [newTableIcon, setNewTableIcon] = useState('📑');
  const [newTableDesc, setNewTableDesc] = useState('');

  // New Custom Column State
  const [newColName, setNewColName] = useState('');
  const [newColType, setNewColType] = useState<CustomColumnType>('text');
  const [newColOptions, setNewColOptions] = useState('');

  // New Page State
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageIcon, setNewPageIcon] = useState('📄');
  const [newPageCategory, setNewPageCategory] = useState<'contracts' | 'sow' | 'onboarding' | 'playbook' | 'general'>('general');
  const [newPageContent, setNewPageContent] = useState('');

  // Roles Invite State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('member');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Resolved active table sheet
  const activeSheet = crmTableSheets.find((s) => s.id === selectedSheetId);

  // Filter clients
  const filteredClients = crmClients.filter((client) => {
    // If a custom sheet is selected, filter by table_id (or if 'all', show everything)
    if (selectedSheetId !== 'all' && client.table_id && client.table_id !== selectedSheetId) {
      return false;
    }
    if (selectedStatusFilter !== 'all' && client.status !== selectedStatusFilter) return false;
    if (selectedCountryFilter !== 'all' && client.country !== selectedCountryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = client.name.toLowerCase().includes(q);
      const matchContact = client.contact_name.toLowerCase().includes(q);
      const matchEmail = client.contact_email?.toLowerCase().includes(q);
      const matchIndustry = client.industry.toLowerCase().includes(q);
      const matchCity = client.city.toLowerCase().includes(q);
      if (!matchName && !matchContact && !matchEmail && !matchIndustry && !matchCity) {
        return false;
      }
    }
    return true;
  });

  const handleOpenClientDrawer = (client: CrmClient) => {
    setSelectedClient(client);
    setIsDrawerOpen(true);
  };

  const handleSaveNewClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const currency = newCountry === 'India' ? '₹' : newCountry === 'UK' ? '£' : newCountry === 'Australia' ? 'A$' : '$';

    const created = addCrmClient({
      table_id: selectedSheetId !== 'all' ? selectedSheetId : undefined,
      name: newName.trim(),
      contact_name: newContact.trim() || 'Primary Contact',
      contact_title: 'Decision Maker',
      contact_email: newEmail.trim() || 'contact@client.com',
      contact_phone: newPhone.trim() || '+91 98112 00111',
      industry: newIndustry.trim() || 'B2B Services',
      industry_stack_id: 'b2b_manufacturing',
      country: newCountry,
      city: newCity.trim() || 'Metro',
      status: newStatus,
      deal_value: newDealValue.trim() || (newCountry === 'India' ? '₹2.5 Lakh' : '$3,500 USD'),
      currency,
      assignee: currentUser.name || 'Laraib Asjad',
      source: 'manual_entry',
      document: {
        icon: '🏢',
        cover_gradient: 'from-blue-600/20 to-indigo-600/20',
        overview_brief: `Client account created for ${newName}.`,
        scope_of_work: ['Discovery workshop & project scoping'],
        checklist: [{ id: `chk-${Date.now()}`, text: 'Execute contract & collect initial retainer', done: false }],
        meeting_notes: [],
      },
    });

    setIsNewClientModalOpen(false);
    setNewName('');
    setNewContact('');
    setNewEmail('');
    setNewPhone('');
    showToast(`✓ Added "${created.name}" to CRM`);
    handleOpenClientDrawer(created);
  };

  const handleCreateNewTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    const newSheet = addCrmTableSheet({
      name: newTableName.trim(),
      icon: newTableIcon.trim() || '📑',
      description: newTableDesc.trim() || 'Custom CRM table sheet tailored to your workflows',
      custom_columns: [
        { id: `col-${Date.now()}-1`, name: 'Notes & Milestones', type: 'text' },
      ],
    });
    setSelectedSheetId(newSheet.id);
    setIsNewTableModalOpen(false);
    setNewTableName('');
    setNewTableDesc('');
    showToast(`✓ Created custom table "${newSheet.name}"`);
  };

  const handleAddCustomColumn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim() || !selectedSheetId || selectedSheetId === 'all') {
      showToast('Select a custom table to add custom columns.');
      return;
    }
    const optionsArray = newColType === 'select' && newColOptions.trim()
      ? newColOptions.split(',').map((o) => o.trim()).filter((o) => o.length > 0)
      : undefined;

    addCustomColumnToSheet(selectedSheetId, {
      name: newColName.trim(),
      type: newColType,
      options: optionsArray,
    });
    setIsAddColumnModalOpen(false);
    setNewColName('');
    setNewColOptions('');
    showToast(`✓ Added column "${newColName.trim()}" to table`);
  };

  const handleCreateNewPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim()) return;
    const created = addCrmCustomPage({
      title: newPageTitle.trim(),
      icon: newPageIcon || '📄',
      category: newPageCategory,
      content: newPageContent.trim() || `# ${newPageTitle.trim()}\n\nEnter your document notes here...`,
    });
    setIsNewPageModalOpen(false);
    setNewPageTitle('');
    setNewPageContent('');
    setSelectedPageForView(created);
    showToast(`✓ Created document "${created.title}"`);
  };

  const handleInviteTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    addUser(inviteEmail.trim(), inviteRole);
    setInviteEmail('');
    showToast(`✓ Invited ${inviteEmail.trim()} as ${inviteRole.replace(/_/g, ' ')}`);
  };

  const handleBatchImport = (batch: Array<Partial<CrmClient>>) => {
    const enrichedBatch = batch.map((b) => ({
      ...b,
      table_id: selectedSheetId !== 'all' ? selectedSheetId : undefined,
    }));
    const count = importCrmClientsBatch(enrichedBatch);
    showToast(`✓ Successfully imported ${count} client accounts into CRM`);
  };

  // Status stage metrics
  const activeRetainersCount = crmClients.filter((c) => c.status === 'active_retainer').length;
  const inNegotiationCount = crmClients.filter((c) => c.status === 'in_negotiation').length;
  const newProspectsCount = crmClients.filter((c) => c.status === 'new_prospect').length;
  const pastClientsCount = crmClients.filter((c) => c.status === 'past_client').length;

  return (
    <div className="space-y-6 pb-20">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-[110] bg-slate-900 border border-slate-700 text-white text-xs px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white flex items-center justify-center font-bold text-xl shadow-sm">
            🗂️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Client CRM &amp; Database
              </h1>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                {crmClients.length} Accounts
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Customizable multi-view CRM tables, spreadsheet imports, and workspace pages according to your business needs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Main Workspace Mode Tabs: Tables vs Pages */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveMainTab('tables')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                activeMainTab === 'tables'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5 text-blue-600" />
              <span>Tables &amp; Sheets</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMainTab('pages')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                activeMainTab === 'pages'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-purple-600" />
              <span>Pages &amp; Docs ({crmCustomPages.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsRolesModalOpen(true)}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Manage Team Access, Invites, and Roles"
          >
            <Users className="w-3.5 h-3.5 text-blue-600" />
            <span>Team ({users.length})</span>
          </button>

          {activeMainTab === 'tables' ? (
            <>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                title="Import accounts from Google Sheets, Excel, or CSV"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Import Sheets</span>
              </button>

              <button
                type="button"
                onClick={() => setIsNewClientModalOpen(true)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Client</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsNewPageModalOpen(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Page / SOW</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION A: TABLES & SHEETS VIEW */}
      {activeMainTab === 'tables' && (
        <div className="space-y-5">
          {/* Custom Tables & Sheets Bar */}
          <div className="bg-slate-50/80 border border-slate-200 p-2 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2">
                Tables:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSheetId('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  selectedSheetId === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
                }`}
              >
                <span>📊 All Accounts</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${selectedSheetId === 'all' ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'}`}>
                  {crmClients.length}
                </span>
              </button>

              {crmTableSheets.map((sheet) => {
                const sheetCount = crmClients.filter((c) => c.table_id === sheet.id).length;
                const isSelected = selectedSheetId === sheet.id;
                return (
                  <div key={sheet.id} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => setSelectedSheetId(sheet.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
                      }`}
                    >
                      <span>{sheet.icon} {sheet.name}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${isSelected ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'}`}>
                        {sheetCount}
                      </span>
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => setIsNewTableModalOpen(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 flex items-center gap-1 cursor-pointer transition shadow-2xs"
                title="Create a new custom table / spreadsheet sheet"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Table / Sheet</span>
              </button>
            </div>

            {/* Custom Table Action Controls */}
            {activeSheet && (
              <div className="flex items-center gap-2 px-2">
                <button
                  type="button"
                  onClick={() => setIsAddColumnModalOpen(true)}
                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1 shadow-2xs cursor-pointer"
                  title="Add a custom column to this sheet"
                >
                  <Plus className="w-3 h-3 text-emerald-600" />
                  <span>Add Column</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Delete Custom Table',
                      message: `Delete custom table "${activeSheet.name}" and its column configuration?`,
                      confirmLabel: 'Delete Table',
                      tone: 'danger',
                    });
                    if (ok) {
                      deleteCrmTableSheet(activeSheet.id);
                      setSelectedSheetId('all');
                      showToast(`Deleted table "${activeSheet.name}"`);
                    }
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                  title="Delete table"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Lifecycle Status Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div
              onClick={() => setSelectedStatusFilter('new_prospect')}
              className={`p-3.5 sm:p-4 rounded-2xl border transition cursor-pointer ${
                selectedStatusFilter === 'new_prospect'
                  ? 'bg-blue-50/80 border-blue-400 ring-2 ring-blue-200'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-blue-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  New Prospects
                </span>
                <span className="text-[10px] font-mono">Stage 1</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900">
                  {newProspectsCount}
                </span>
                <span className="text-[11px] text-slate-500">Pipeline Intake</span>
              </div>
            </div>

            <div
              onClick={() => setSelectedStatusFilter('in_negotiation')}
              className={`p-3.5 sm:p-4 rounded-2xl border transition cursor-pointer ${
                selectedStatusFilter === 'in_negotiation'
                  ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-200'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-amber-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  In Negotiation
                </span>
                <span className="text-[10px] font-mono">Stage 2</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900">
                  {inNegotiationCount}
                </span>
                <span className="text-[11px] text-slate-500">Active Proposals</span>
              </div>
            </div>

            <div
              onClick={() => setSelectedStatusFilter('active_retainer')}
              className={`p-3.5 sm:p-4 rounded-2xl border transition cursor-pointer ${
                selectedStatusFilter === 'active_retainer'
                  ? 'bg-emerald-50/80 border-emerald-400 ring-2 ring-emerald-200'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-emerald-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Active Retainers
                </span>
                <span className="text-[10px] font-mono">Contracted</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900">
                  {activeRetainersCount}
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold">Live Clients</span>
              </div>
            </div>

            <div
              onClick={() => setSelectedStatusFilter('past_client')}
              className={`p-3.5 sm:p-4 rounded-2xl border transition cursor-pointer ${
                selectedStatusFilter === 'past_client'
                  ? 'bg-slate-100 border-slate-400 ring-2 ring-slate-300'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  Past Clients
                </span>
                <span className="text-[10px] font-mono">Archived</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900">
                  {pastClientsCount}
                </span>
                <span className="text-[11px] text-slate-500">Delivered</span>
              </div>
            </div>
          </div>

          {/* View Mode & Filter Controls Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* View Selector */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveView('table')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    activeView === 'table'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5 text-blue-600" />
                  <span>Table</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('board')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    activeView === 'board'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Kanban className="w-3.5 h-3.5 text-amber-600" />
                  <span>Board</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('list')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    activeView === 'list'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ListFilter className="w-3.5 h-3.5 text-emerald-600" />
                  <span>List</span>
                </button>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-wrap items-center gap-2 flex-1 md:justify-end">
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search accounts, industries..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="all">All Stages ({crmClients.length})</option>
                  <option value="new_prospect">New Prospects ({newProspectsCount})</option>
                  <option value="in_negotiation">In Negotiation ({inNegotiationCount})</option>
                  <option value="active_retainer">Active Retainer Clients ({activeRetainersCount})</option>
                  <option value="past_client">Past Clients ({pastClientsCount})</option>
                </select>

                <select
                  value={selectedCountryFilter}
                  onChange={(e) => setSelectedCountryFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="all">All Countries</option>
                  <option value="India">India</option>
                  <option value="USA">USA</option>
                  <option value="UK">UK</option>
                  <option value="Australia">Australia</option>
                </select>
              </div>
            </div>
          </div>

          {/* VIEW 1: TABLE VIEW WITH DYNAMIC CUSTOM COLUMNS */}
          {activeView === 'table' && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-3 px-4 min-w-[220px]">Client Account</th>
                      <th className="py-3 px-4 min-w-[150px]">Status</th>
                      <th className="py-3 px-4 min-w-[130px]">Deal / Retainer</th>
                      <th className="py-3 px-4 min-w-[150px]">Primary Contact</th>
                      <th className="py-3 px-4 min-w-[160px]">Industry</th>
                      <th className="py-3 px-4 min-w-[120px]">Country</th>
                      <th className="py-3 px-4 min-w-[120px]">Assignee</th>

                      {/* Dynamic Custom Columns Defined for this Table */}
                      {(activeSheet?.custom_columns || []).map((col) => (
                        <th key={col.id} className="py-3 px-4 min-w-[160px] text-blue-700 bg-blue-50/30 font-semibold border-l border-slate-100">
                          <div className="flex items-center justify-between gap-1">
                            <span>{col.name}</span>
                            <button
                              type="button"
                              onClick={() => deleteCustomColumnFromSheet(activeSheet!.id, col.id)}
                              className="text-slate-300 hover:text-rose-600 p-0.5"
                              title="Delete column"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </th>
                      ))}

                      <th className="py-3 px-4 text-right min-w-[90px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClients.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7 + (activeSheet?.custom_columns?.length || 0) + 1}
                          className="py-12 text-center text-slate-400"
                        >
                          <p className="font-semibold text-slate-600">No client accounts match this filter</p>
                          <p className="text-[11px] mt-0.5">Click "New Client" or "Import Sheets" to add records.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredClients.map((client) => {
                        const statusConfig = STATUS_CONFIG[client.status];
                        return (
                          <tr
                            key={client.id}
                            onClick={() => handleOpenClientDrawer(client)}
                            className="hover:bg-slate-50/70 transition cursor-pointer group"
                          >
                            {/* Name & Icon */}
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-base shrink-0 group-hover:scale-110 transition">
                                  {client.document?.icon || '🏢'}
                                </span>
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-900 block truncate group-hover:text-blue-600 transition">
                                    {client.name}
                                  </span>
                                  {client.website_url ? (
                                    <span className="text-[10px] text-slate-400 truncate block font-mono">
                                      {client.website_url.replace(/^https?:\/\//, '')}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-slate-400 font-mono">ID: {client.id}</span>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Status Dropdown */}
                            <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                              <select
                                value={client.status}
                                onChange={(e) =>
                                  updateCrmClient(client.id, {
                                    status: e.target.value as ClientLifecycleStatus,
                                  })
                                }
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border cursor-pointer focus:outline-none ${statusConfig.badgeClass}`}
                              >
                                <option value="new_prospect">New Prospects</option>
                                <option value="in_negotiation">In Negotiation</option>
                                <option value="active_retainer">Active Retainer Clients</option>
                                <option value="past_client">Past Clients</option>
                              </select>
                            </td>

                            {/* Deal Value */}
                            <td className="py-3 px-4">
                              <span className="font-mono font-bold text-slate-900 tabular-nums">
                                {client.deal_value}
                              </span>
                            </td>

                            {/* Contact */}
                            <td className="py-3 px-4">
                              <div className="min-w-0">
                                <strong className="text-slate-800 block truncate">{client.contact_name}</strong>
                                <span className="text-[10px] text-slate-400 block truncate font-mono">
                                  {client.contact_email || '—'}
                                </span>
                              </div>
                            </td>

                            {/* Industry */}
                            <td className="py-3 px-4 text-slate-700 truncate max-w-[180px]">
                              {client.industry}
                            </td>

                            {/* Country */}
                            <td className="py-3 px-4 text-slate-700">
                              <span>{client.country}</span>
                              <span className="text-slate-400 text-[10px] block font-mono">{client.city}</span>
                            </td>

                            {/* Assignee */}
                            <td className="py-3 px-4 text-slate-600">
                              {client.assignee}
                            </td>

                            {/* Custom Column Values */}
                            {(activeSheet?.custom_columns || []).map((col) => {
                              const cellVal = client.custom_fields?.[col.id] ?? '';
                              return (
                                <td
                                  key={col.id}
                                  className="py-3 px-4 border-l border-slate-100"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type={col.type === 'number' ? 'number' : 'text'}
                                    value={cellVal}
                                    placeholder={`Enter ${col.name}...`}
                                    onChange={(e) => {
                                      const updatedFields = {
                                        ...(client.custom_fields || {}),
                                        [col.id]: e.target.value,
                                      };
                                      updateCrmClient(client.id, { custom_fields: updatedFields });
                                    }}
                                    className="w-full bg-transparent hover:bg-slate-100 focus:bg-white border-b border-transparent focus:border-blue-500 px-1 py-0.5 text-xs text-slate-800 outline-none"
                                  />
                                </td>
                              );
                            })}

                            {/* Quick open */}
                            <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleOpenClientDrawer(client)}
                                className="px-2.5 py-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-xs font-semibold transition cursor-pointer"
                              >
                                Open
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 2: BOARD VIEW (KANBAN) */}
          {activeView === 'board' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              {LIFECYCLE_STAGES.map((stageKey) => {
                const config = STATUS_CONFIG[stageKey];
                const stageClients = filteredClients.filter((c) => c.status === stageKey);

                return (
                  <div
                    key={stageKey}
                    className={`rounded-2xl border ${config.borderClass} ${config.columnBg} p-3 sm:p-4 flex flex-col min-h-[480px] shadow-2xs`}
                  >
                    {/* Column Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/60 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-slate-900">
                          {config.label}
                        </span>
                        <span className="text-[11px] font-mono px-1.5 py-0.2 rounded-md bg-white border border-slate-200 text-slate-600 font-bold">
                          {stageClients.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNewStatus(stageKey);
                          setIsNewClientModalOpen(true);
                        }}
                        className="w-6 h-6 rounded-md hover:bg-white text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                        title={`Add client directly to ${config.label}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Cards List */}
                    <div className="space-y-3 flex-1 overflow-y-auto">
                      {stageClients.length === 0 ? (
                        <div className="h-32 border-2 border-dashed border-slate-200/80 rounded-xl flex items-center justify-center text-center p-3 text-[11px] text-slate-400">
                          No accounts in this stage
                        </div>
                      ) : (
                        stageClients.map((client) => (
                          <div
                            key={client.id}
                            onClick={() => handleOpenClientDrawer(client)}
                            className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs hover:shadow-sm hover:border-slate-300 transition cursor-pointer group space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center text-sm shrink-0">
                                  {client.document?.icon || '🏢'}
                                </span>
                                <strong className="text-xs font-bold text-slate-900 truncate group-hover:text-blue-600 transition">
                                  {client.name}
                                </strong>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                              <span className="font-mono font-bold text-slate-900 tabular-nums">
                                {client.deal_value}
                              </span>
                              <span className="text-[10px] text-slate-500 font-medium">
                                {client.country}
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-600 truncate">
                              {client.contact_name} · {client.industry}
                            </div>

                            {/* Move Stage Select */}
                            <div
                              className="pt-1.5 flex items-center justify-between"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[10px] text-slate-400">Move stage:</span>
                              <select
                                value={client.status}
                                onChange={(e) =>
                                  updateCrmClient(client.id, {
                                    status: e.target.value as ClientLifecycleStatus,
                                  })
                                }
                                className="text-[10px] font-semibold bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 cursor-pointer"
                              >
                                <option value="new_prospect">New Prospect</option>
                                <option value="in_negotiation">In Negotiation</option>
                                <option value="active_retainer">Active Retainer</option>
                                <option value="past_client">Past Client</option>
                              </select>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* VIEW 3: LIST VIEW */}
          {activeView === 'list' && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs divide-y divide-slate-100 overflow-hidden">
              {filteredClients.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">
                  No clients found in this category.
                </div>
              ) : (
                filteredClients.map((client) => {
                  const config = STATUS_CONFIG[client.status];
                  return (
                    <div
                      key={client.id}
                      onClick={() => handleOpenClientDrawer(client)}
                      className="p-3.5 sm:p-4 hover:bg-slate-50/70 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-lg shrink-0">
                          {client.document?.icon || '🏢'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <strong className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                              {client.name}
                            </strong>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${config.badgeClass}`}>
                              {config.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                            <span>{client.contact_name}</span>
                            <span>·</span>
                            <span>{client.industry}</span>
                            <span>·</span>
                            <span>{client.city}, {client.country}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 justify-between sm:justify-end">
                        <div className="text-right">
                          <span className="text-xs sm:text-sm font-mono font-bold text-slate-900 block tabular-nums">
                            {client.deal_value}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Assigned: {client.assignee}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* SECTION B: PAGES & DOCUMENTS (SOW, SLA, PLAYBOOKS) */}
      {activeMainTab === 'pages' && (
        <div className="space-y-5">
          {/* Category Filter Pills & Add Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-500 mr-1">Category:</span>
              {(['all', 'contracts', 'sow', 'onboarding', 'general'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPageFilterCategory(cat)}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer capitalize ${
                    pageFilterCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {cat === 'all' ? 'All Pages' : cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsNewPageModalOpen(true)}
              className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Page</span>
            </button>
          </div>

          {/* Grid of Pages & Documents */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {crmCustomPages
              .filter((p) => pageFilterCategory === 'all' || p.category === pageFilterCategory)
              .map((page) => (
                <div
                  key={page.id}
                  onClick={() => setSelectedPageForView(page)}
                  className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-slate-300 hover:shadow-sm transition cursor-pointer flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition">
                        {page.icon || '📄'}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize font-medium">
                        {page.category}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-purple-700 transition line-clamp-2">
                      {page.title}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {page.content.replace(/^#+\s+/gm, '')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>Updated: {page.updated_at}</span>
                    <span className="text-purple-600 font-semibold group-hover:underline">Open Doc &rarr;</span>
                  </div>
                </div>
              ))}
          </div>

          {/* Modal / Reader for Selected Page */}
          {selectedPageForView && (
            <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{selectedPageForView.icon}</span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{selectedPageForView.title}</h3>
                      <span className="text-[11px] font-mono text-slate-400 capitalize">Category: {selectedPageForView.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedPageForView.content);
                        showToast('Document markdown copied to clipboard');
                      }}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Delete Document Page',
                          message: `Delete document "${selectedPageForView.title}"? This action cannot be undone.`,
                          confirmLabel: 'Delete Document',
                          tone: 'danger',
                        });
                        if (ok) {
                          deleteCrmCustomPage(selectedPageForView.id);
                          setSelectedPageForView(null);
                          showToast('Document deleted');
                        }
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                      title="Delete document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPageForView(null)}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                  <textarea
                    rows={16}
                    value={selectedPageForView.content}
                    onChange={(e) => {
                      const updated = { ...selectedPageForView, content: e.target.value };
                      setSelectedPageForView(updated);
                      updateCrmCustomPage(selectedPageForView.id, { content: e.target.value });
                    }}
                    className="w-full p-4 font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 leading-relaxed focus:bg-white focus:outline-none focus:border-purple-500"
                    placeholder="Markdown content..."
                  />
                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedPageForView(null)}
                    className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: NEW CLIENT CREATOR */}
      {isNewClientModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                  +
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Create New Client Account
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewClientModalOpen(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewClient} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Company / Account Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Apex Industrial Solutions"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Name</label>
                  <input
                    type="text"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    placeholder="e.g. Vikram Sharma"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="v.sharma@apex.in"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Country</label>
                  <select
                    value={newCountry}
                    onChange={(e) => {
                      const c = e.target.value as TargetCountry;
                      setNewCountry(c);
                      setNewDealValue(c === 'India' ? '₹2.5 Lakh' : c === 'UK' ? '£2,800 GBP' : c === 'Australia' ? 'A$4,500 AUD' : '$3,500 USD');
                    }}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="India">India</option>
                    <option value="USA">USA</option>
                    <option value="UK">UK</option>
                    <option value="Australia">Australia</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">City</label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="e.g. Mumbai, Dallas, London"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Industry</label>
                  <input
                    type="text"
                    value={newIndustry}
                    onChange={(e) => setNewIndustry(e.target.value)}
                    placeholder="B2B Manufacturing"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Deal / Retainer Value</label>
                  <input
                    type="text"
                    value={newDealValue}
                    onChange={(e) => setNewDealValue(e.target.value)}
                    placeholder="₹2.5 Lakh"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Initial Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as ClientLifecycleStatus)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="new_prospect">New Prospects</option>
                  <option value="in_negotiation">In Negotiation</option>
                  <option value="active_retainer">Active Retainer Clients</option>
                  <option value="past_client">Past Clients</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewClientModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Create Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE NEW TABLE / SHEET */}
      {isNewTableModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                  📑
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Create Custom Table / Sheet
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewTableModalOpen(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewTable} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-4 gap-2">
                <div className="col-span-1">
                  <label className="font-semibold text-slate-700 block mb-1">Icon</label>
                  <input
                    type="text"
                    value={newTableIcon}
                    onChange={(e) => setNewTableIcon(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-center text-lg focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="col-span-3">
                  <label className="font-semibold text-slate-700 block mb-1">Table Name *</label>
                  <input
                    type="text"
                    required
                    value={newTableName}
                    onChange={(e) => setNewTableName(e.target.value)}
                    placeholder="e.g. Enterprise Retainers, SEO Clients"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description / Purpose</label>
                <input
                  type="text"
                  value={newTableDesc}
                  onChange={(e) => setNewTableDesc(e.target.value)}
                  placeholder="e.g. Dedicated tracking for clients on monthly SLA contracts"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewTableModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Create Table
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD CUSTOM COLUMN TO ACTIVE TABLE */}
      {isAddColumnModalOpen && activeSheet && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                  +
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Add Column to "{activeSheet.name}"
                  </h3>
                  <span className="text-[10px] text-slate-400">Define a custom field according to your needs</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddColumnModalOpen(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomColumn} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Column Label *</label>
                <input
                  type="text"
                  required
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="e.g. Contract Renewal Date, Figma URL, Lead Engineer"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Field Data Type</label>
                <select
                  value={newColType}
                  onChange={(e) => setNewColType(e.target.value as CustomColumnType)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="text">Text (Single-line notes)</option>
                  <option value="number">Number (Hours, count)</option>
                  <option value="currency">Currency (MRR, revenue)</option>
                  <option value="date">Date (Renewal, deadline)</option>
                  <option value="url">URL (Figma link, web repo)</option>
                  <option value="select">Dropdown Select (Options)</option>
                </select>
              </div>

              {newColType === 'select' && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Dropdown Options (comma-separated)</label>
                  <input
                    type="text"
                    value={newColOptions}
                    onChange={(e) => setNewColOptions(e.target.value)}
                    placeholder="e.g. Net 15, Net 30, Advance, Escrow"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddColumnModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Add Column
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: CREATE NEW PAGE / SOW / DOCUMENT */}
      {isNewPageModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">📄</span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Create Custom CRM Page / Document
                  </h3>
                  <span className="text-[10px] text-slate-400">Contracts, SOWs, Onboarding Playbooks, and Project Notes</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNewPageModalOpen(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewPage} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-4 gap-2">
                <div className="col-span-1">
                  <label className="font-semibold text-slate-700 block mb-1">Icon</label>
                  <input
                    type="text"
                    value={newPageIcon}
                    onChange={(e) => setNewPageIcon(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-center text-lg focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="col-span-3">
                  <label className="font-semibold text-slate-700 block mb-1">Document Title *</label>
                  <input
                    type="text"
                    required
                    value={newPageTitle}
                    onChange={(e) => setNewPageTitle(e.target.value)}
                    placeholder="e.g. Master Service Agreement (SLA), SOW Rate Card"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Category</label>
                <select
                  value={newPageCategory}
                  onChange={(e) => setNewPageCategory(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="contracts">Contracts &amp; Legal Agreements</option>
                  <option value="sow">Scope of Work (SOW)</option>
                  <option value="onboarding">Client Onboarding Playbook</option>
                  <option value="playbook">Technical Architecture SOP</option>
                  <option value="general">General Client Notes</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Document Content (Markdown supported)</label>
                <textarea
                  rows={8}
                  value={newPageContent}
                  onChange={(e) => setNewPageContent(e.target.value)}
                  placeholder="# Document Overview&#10;&#10;Write the full terms, deliverables checklist, rate cards, or playbook steps..."
                  className="w-full p-3 font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewPageModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Save Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: TEAM INVITES & ACCESS ROLES */}
      {isRolesModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Team Access &amp; Role Permissions
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Invite collaborators and control CRM database editing rights
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRolesModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              {/* Invite Bar */}
              <form onSubmit={handleInviteTeamMember} className="space-y-2">
                <label className="font-semibold text-slate-800 block">
                  Invite New Member to CRM:
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@devacia.com"
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as UserRole)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer (Read-Only)</option>
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Invite</span>
                  </button>
                </div>
              </form>

              {/* Members List */}
              <div className="space-y-2">
                <span className="font-bold uppercase tracking-wider text-slate-700 text-[10px] block">
                  Current Workspace Members ({users.length})
                </span>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {users.map((user) => {
                    const initialLetter = (user.name || user.email || 'U').charAt(0).toUpperCase();
                    return (
                      <div key={user.id} className="p-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                            {initialLetter}
                          </div>
                          <div className="min-w-0">
                            <strong className="text-slate-900 block truncate">{user.name || user.email}</strong>
                            <span className="text-[11px] text-slate-500 truncate block font-mono">{user.email}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={user.role}
                            onChange={(e) => updateUser(user.id, { role: e.target.value as UserRole })}
                            className="text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 cursor-pointer"
                          >
                            <option value="super_admin">Super Admin</option>
                            <option value="admin">Admin</option>
                            <option value="member">Member</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/60 flex justify-end">
              <button
                type="button"
                onClick={() => setIsRolesModalOpen(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SPREADSHEET IMPORT MODAL */}
      <CrmSpreadsheetImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleBatchImport}
      />

      {/* CLIENT SUB-PAGE DRAWER */}
      <CrmPageDrawer
        client={selectedClient}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedClient(null);
        }}
        onUpdate={(id, partial) => {
          updateCrmClient(id, partial);
          if (selectedClient && selectedClient.id === id) {
            setSelectedClient({ ...selectedClient, ...partial });
          }
        }}
        onDelete={(id) => {
          deleteCrmClient(id);
          setIsDrawerOpen(false);
          setSelectedClient(null);
          showToast('✓ Client account archived');
        }}
      />
    </div>
  );
}
