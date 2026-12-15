import React from 'react';
import { CheckCircle2, XCircle, Paperclip } from 'lucide-react';
import type { EmailLog } from '../types/lead';

interface EmailLogsPanelProps {
  logs: EmailLog[];
}

export const EmailLogsPanel: React.FC<EmailLogsPanelProps> = ({ logs }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Recipient</th>
              <th className="py-3 px-4">Subject & Preview</th>
              <th className="py-3 px-4">Attachment</th>
              <th className="py-3 px-4">Sent At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  No outreach emails sent yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    {log.status === 'SENT' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Sent
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full"
                        title={log.errorMessage || 'Failed'}
                      >
                        <XCircle className="w-3.5 h-3.5" /> Failed
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {log.recipientEmail}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800">{log.subject}</div>
                    <div className="text-xs text-slate-500 line-clamp-1">
                      {log.bodyPreview}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {log.attachmentName ? (
                      <span className="inline-flex items-center gap-1">
                        <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                        {log.attachmentName}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {new Date(log.sentAt).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};