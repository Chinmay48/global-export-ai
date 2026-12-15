import React from 'react';
import { Users, CheckCircle2, Building2, Send, AlertCircle } from 'lucide-react';
import type { DashboardStats } from '../types/lead';

interface StatsCardsProps {
  stats: DashboardStats;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  const cards = [
    {
      label: 'Total Leads',
      value: stats.totalLeads,
      icon: Users,
      color: 'text-slate-700',
      bg: 'bg-slate-100',
    },
    {
      label: 'Valid Emails (MX)',
      value: stats.validEmails,
      icon: CheckCircle2,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Verified B2B Buyers',
      value: stats.b2bBuyers,
      icon: Building2,
      color: 'text-indigo-700',
      bg: 'bg-indigo-50',
    },
    {
      label: 'Outreach Sent',
      value: stats.emailsSent,
      icon: Send,
      color: 'text-blue-700',
      bg: 'bg-blue-50',
    },
    {
      label: 'Invalid / Failed',
      value: stats.failedOrInvalid,
      icon: AlertCircle,
      color: 'text-rose-700',
      bg: 'bg-rose-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                {card.label}
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
            </div>
            <div className={`p-3 rounded-lg ${card.bg} ${card.color}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
};