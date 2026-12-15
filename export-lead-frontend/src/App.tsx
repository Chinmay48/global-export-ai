import React, { useCallback, useEffect, useState } from 'react';
import { Globe2, Users, History, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { leadApi } from './api/leadApi';
import type {
  BuyerCategory,
  DashboardStats,
  EmailLog,
  Lead,
  OutreachStatus,
} from './types/lead';
import { StatsCards } from './components/StatsCards';
import { DiscoveryPanel } from './components/DiscoveryPanel';
import { LeadsTable } from './components/LeadsTable';
import { CampaignModal } from './components/CampaignModal';
import { EmailLogsPanel } from './components/EmailLogsPanel';

type ActiveTab = 'leads' | 'logs';

interface BannerNotification {
  type: 'success' | 'error';
  message: string;
}

const INITIAL_STATS: DashboardStats = {
  totalLeads: 0,
  validEmails: 0,
  b2bBuyers: 0,
  emailsSent: 0,
  pendingOrReady: 0,
  failedOrInvalid: 0,
};

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('leads');
  const [stats, setStats] = useState<DashboardStats>(INITIAL_STATS);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [categoryFilter, setCategoryFilter] = useState<BuyerCategory | ''>('');
  const [statusFilter, setStatusFilter] = useState<OutreachStatus | ''>('');
  const [isCampaignOpen, setIsCampaignOpen] = useState(false);
  const [notification, setNotification] = useState<BannerNotification | null>(null);

  const showBanner = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
  };

  const refreshAll = useCallback(async () => {
    try {
      const [statsData, leadsData, logsData] = await Promise.all([
        leadApi.getStats(),
        leadApi.getLeads({ category: categoryFilter, status: statusFilter }),
        leadApi.getEmailLogs(),
      ]);
      setStats(statsData);
      setLeads(leadsData);
      setEmailLogs(logsData);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard data';
      showBanner('error', msg);
    }
  }, [categoryFilter, statusFilter]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleDiscover = async (
    productKeyword: string,
    location: string,
    limit: number
  ) => {
    try {
      const summary = await leadApi.discoverLeads({
        productKeyword,
        location,
        limit,
      });
      showBanner(
        'success',
        `Discovery complete: ${summary.newlySaved} new lead(s) saved, ${summary.duplicatesSkipped} duplicate(s) skipped.`
      );
      await refreshAll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lead discovery failed';
      showBanner('error', msg);
    }
  };

  const handleUploadCsv = async (file: File) => {
    try {
      const summary = await leadApi.uploadCsv(file);
      showBanner(
        'success',
        `CSV imported: ${summary.newlySaved} new lead(s) added, ${summary.duplicatesSkipped} duplicate(s) skipped.`
      );
      await refreshAll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'CSV upload failed';
      showBanner('error', msg);
    }
  };

  const handleClassifyAll = async () => {
    try {
      const updated = await leadApi.classifyAll();
      showBanner(
        'success',
        `Gemini AI classified ${updated.length} lead(s) into B2B/Individual segments.`
      );
      await refreshAll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI classification failed';
      showBanner('error', msg);
    }
  };

  const handleClassifySingle = async (id: number) => {
    try {
      await leadApi.classifySingle(id);
      showBanner('success', 'Lead re-classified with Gemini AI.');
      await refreshAll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to classify lead';
      showBanner('error', msg);
    }
  };

  const handleDeleteLead = async (id: number) => {
    try {
      await leadApi.deleteLead(id);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      showBanner('success', 'Lead removed.');
      await refreshAll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete lead';
      showBanner('error', msg);
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const selectableIds = leads
      .filter((l) => l.emailValid && l.outreachStatus !== 'SENT')
      .map((l) => l.id);

    const allChecked =
      selectableIds.length > 0 &&
      selectableIds.every((id) => selectedIds.includes(id));

    if (allChecked) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableIds);
    }
  };

  const handleSendCampaign = async (
    subject: string,
    body: string,
    catalogPdf: File | null
  ) => {
    try {
      const result = await leadApi.sendCampaign({
        leadIds: selectedIds,
        subject,
        body,
        catalogPdf,
      });
      showBanner(
        'success',
        `Outreach finished: ${result.sentCount} sent, ${result.skippedCount} skipped, ${result.failedCount} failed.`
      );
      setSelectedIds([]);
      await refreshAll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Campaign send failed';
      showBanner('error', msg);
    }
  };

  const unclassifiedCount = leads.filter(
    (l) => l.buyerCategory === 'UNCLASSIFIED'
  ).length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-600 text-white">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                GlobalExport AI
              </h1>
              <p className="text-xs text-slate-500">
                B2B Buyer Discovery, Verification & Cold Outreach Pipeline
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                activeTab === 'leads'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Buyer Leads ({stats.totalLeads})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                activeTab === 'logs'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Email History ({emailLogs.length})
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {notification && (
          <div
            className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm ${
              notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="p-1 hover:opacity-70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <StatsCards stats={stats} />

        {activeTab === 'leads' ? (
          <>
            <DiscoveryPanel
              onDiscover={handleDiscover}
              onUploadCsv={handleUploadCsv}
              onClassifyAll={handleClassifyAll}
              unclassifiedCount={unclassifiedCount}
            />

            <LeadsTable
              leads={leads}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onToggleSelectAll={handleToggleSelectAll}
              categoryFilter={categoryFilter}
              statusFilter={statusFilter}
              onCategoryFilterChange={setCategoryFilter}
              onStatusFilterChange={setStatusFilter}
              onClassifySingle={handleClassifySingle}
              onDeleteLead={handleDeleteLead}
              onOpenCampaignModal={() => setIsCampaignOpen(true)}
            />
          </>
        ) : (
          <EmailLogsPanel logs={emailLogs} />
        )}
      </main>

      <CampaignModal
        isOpen={isCampaignOpen}
        selectedCount={selectedIds.length}
        onClose={() => setIsCampaignOpen(false)}
        onSend={handleSendCampaign}
      />
    </div>
  );
}

export default App;