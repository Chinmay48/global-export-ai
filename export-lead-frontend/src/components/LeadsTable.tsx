import React from 'react';
import {
  ExternalLink,
  Mail,
  Phone,
  Sparkles,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { BuyerCategory, Lead, OutreachStatus } from '../types/lead';

interface LeadsTableProps {
  leads: Lead[];
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onToggleSelectAll: () => void;
  categoryFilter: BuyerCategory | '';
  statusFilter: OutreachStatus | '';
  onCategoryFilterChange: (val: BuyerCategory | '') => void;
  onStatusFilterChange: (val: OutreachStatus | '') => void;
  onClassifySingle: (id: number) => Promise<void>;
  onDeleteLead: (id: number) => Promise<void>;
  onOpenCampaignModal: () => void;
}

const CATEGORY_BADGES: Record<BuyerCategory, string> = {
  UNCLASSIFIED: 'bg-slate-100 text-slate-700',
  B2B_WHOLESALER: 'bg-indigo-100 text-indigo-800',
  B2B_RETAILER: 'bg-purple-100 text-purple-800',
  INDIVIDUAL: 'bg-amber-100 text-amber-800',
  IRRELEVANT: 'bg-rose-100 text-rose-700',
};

const STATUS_BADGES: Record<OutreachStatus, string> = {
  PENDING: 'bg-slate-100 text-slate-700',
  INVALID_EMAIL: 'bg-rose-100 text-rose-700',
  READY: 'bg-emerald-100 text-emerald-800',
  SENT: 'bg-blue-100 text-blue-800',
  FAILED: 'bg-red-100 text-red-800',
};

export const LeadsTable: React.FC<LeadsTableProps> = ({
  leads,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  categoryFilter,
  statusFilter,
  onCategoryFilterChange,
  onStatusFilterChange,
  onClassifySingle,
  onDeleteLead,
  onOpenCampaignModal,
}) => {
  const selectableLeads = leads.filter(
    (l) => l.emailValid && l.outreachStatus !== 'SENT'
  );
  const allSelectableChecked =
    selectableLeads.length > 0 &&
    selectableLeads.every((l) => selectedIds.includes(l.id));

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) =>
              onCategoryFilterChange(e.target.value as BuyerCategory | '')
            }
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="">All Categories</option>
            <option value="B2B_WHOLESALER">B2B Wholesaler</option>
            <option value="B2B_RETAILER">B2B Retailer</option>
            <option value="UNCLASSIFIED">Unclassified</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="IRRELEVANT">Irrelevant</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as OutreachStatus | '')
            }
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="READY">Ready to Send</option>
            <option value="SENT">Sent</option>
            <option value="INVALID_EMAIL">Invalid Email</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenCampaignModal}
          disabled={selectedIds.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
        >
          <Mail className="w-4 h-4" />
          Send Outreach ({selectedIds.length} Selected)
        </button>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
              <th className="py-3 px-4 w-10">
                <input
                  type="checkbox"
                  checked={allSelectableChecked}
                  onChange={onToggleSelectAll}
                  className="rounded border-slate-300"
                  title="Select all valid unsent leads"
                />
              </th>
              <th className="py-3 px-4">Company & Location</th>
              <th className="py-3 px-4">Contact Info</th>
              <th className="py-3 px-4">AI Classification</th>
              <th className="py-3 px-4">Outreach Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-500">
                  No buyer leads found yet. Search a product & city above or import a CSV file.
                </td>
              </tr>
            ) : (
              leads.map((lead) => {
                const isSelectable =
                  lead.emailValid && lead.outreachStatus !== 'SENT';
                return (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        disabled={!isSelectable}
                        checked={selectedIds.includes(lead.id)}
                        onChange={() => onToggleSelect(lead.id)}
                        className="rounded border-slate-300 disabled:opacity-30"
                      />
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <span>{lead.companyName}</span>
                        {lead.websiteUrl && (
                          <a
                            href={lead.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-400 hover:text-indigo-600"
                            title={lead.websiteUrl}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {lead.location || 'USA'} •{' '}
                        <span className="text-slate-400">{lead.source}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 space-y-1">
                      {lead.email ? (
                        <div className="flex items-center gap-1.5 text-slate-800">
                          {lead.emailValid ? (
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-600 shrink-0"
                            //   title="MX DNS Verified"
                            />
                          ) : (
                            <XCircle
                              className="w-4 h-4 text-rose-500 shrink-0"
                            //   title="Invalid or Unreachable Email"
                            />
                          )}
                          <span className="truncate max-w-[210px]">{lead.email}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">
                          No email extracted
                        </span>
                      )}

                      {lead.phoneNumber && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{lead.phoneNumber}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          CATEGORY_BADGES[lead.buyerCategory]
                        }`}
                      >
                        {lead.buyerCategory.replace('_', ' ')}
                      </span>
                      {lead.aiReasoning && (
                        <p
                          className="text-xs text-slate-500 mt-1 max-w-xs line-clamp-2"
                          title={lead.aiReasoning}
                        >
                          {lead.aiReasoning}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          STATUS_BADGES[lead.outreachStatus]
                        }`}
                      >
                        {lead.outreachStatus.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => onClassifySingle(lead.id)}
                        className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg cursor-pointer"
                        title="Re-classify with Gemini AI"
                      >
                        <Sparkles className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLead(lead.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Delete Lead"
                      >
                        <Trash2 className="w-4 h-4" />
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
  );
};