import React, { useState } from 'react';
import { X, Send, Paperclip, Loader2 } from 'lucide-react';

interface CampaignModalProps {
  isOpen: boolean;
  selectedCount: number;
  onClose: () => void;
  onSend: (subject: string, body: string, catalogPdf: File | null) => Promise<void>;
}

export const CampaignModal: React.FC<CampaignModalProps> = ({
  isOpen,
  selectedCount,
  onClose,
  onSend,
}) => {
  const [subject, setSubject] = useState(
    'Wholesale Partnership for {{companyName}} — Handcrafted {{product}} from India'
  );
  const [body, setBody] = useState(
    `Hello {{contactName}},\n\nWe came across {{companyName}} in {{location}} and admired your collection.\n\nWe are direct manufacturers and exporters of handcrafted {{product}} from India, supplying wholesale and boutique partners across the US. I have attached our latest product catalog with wholesale pricing and MOQ details.\n\nWould you be open to a brief call or reviewing a sample kit?\n\nBest regards,\nExport Sales Team`
  );
  const [catalogPdf, setCatalogPdf] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    try {
      await onSend(subject, body, catalogPdf);
      onClose();
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Send B2B Outreach Campaign
            </h3>
            <p className="text-xs text-slate-500">
              Sending personalized emails to {selectedCount} selected buyer(s)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Email Message
              </label>
              <span className="text-[11px] text-slate-400">
                Variables: {'{{companyName}}'}, {'{{contactName}}'}, {'{{product}}'}, {'{{location}}'}
              </span>
            </div>
            <textarea
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Product Presentation / Catalog (PDF)
            </label>
            <label className="flex items-center gap-2 border border-dashed border-slate-300 rounded-lg px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 cursor-pointer">
              <Paperclip className="w-4 h-4 text-indigo-600" />
              <span>
                {catalogPdf ? catalogPdf.name : 'Click to attach Product Catalog PDF'}
              </span>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setCatalogPdf(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {isSending ? 'Sending...' : 'Launch Outreach'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};