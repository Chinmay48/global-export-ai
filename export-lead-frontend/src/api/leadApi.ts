import axios from 'axios';
import type {
  BuyerCategory,
  CampaignResult,
  DashboardStats,
  DiscoverySummary,
  EmailLog,
  Lead,
  OutreachStatus,
} from '../types/lead';

const api = axios.create({
  baseURL: '/api',
});

export const leadApi = {
  getStats: async (): Promise<DashboardStats> => {
    const { data } = await api.get<DashboardStats>('/leads/stats');
    return data;
  },

  getLeads: async (filters?: {
    category?: BuyerCategory | '';
    status?: OutreachStatus | '';
  }): Promise<Lead[]> => {
    const params: Record<string, string> = {};
    if (filters?.category) params.category = filters.category;
    if (filters?.status) params.status = filters.status;

    const { data } = await api.get<Lead[]>('/leads', { params });
    return data;
  },

  discoverLeads: async (payload: {
    productKeyword: string;
    location: string;
    limit?: number;
  }): Promise<DiscoverySummary> => {
    const { data } = await api.post<DiscoverySummary>('/leads/discover', payload);
    return data;
  },

  uploadCsv: async (file: File): Promise<DiscoverySummary> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await api.post<DiscoverySummary>('/leads/upload-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  classifyAll: async (): Promise<Lead[]> => {
    const { data } = await api.post<Lead[]>('/leads/classify');
    return data;
  },

  classifySingle: async (id: number): Promise<Lead> => {
    const { data } = await api.post<Lead>(`/leads/${id}/classify`);
    return data;
  },

  deleteLead: async (id: number): Promise<void> => {
    await api.delete(`/leads/${id}`);
  },

  sendCampaign: async (params: {
    leadIds: number[];
    subject: string;
    body: string;
    catalogPdf?: File | null;
  }): Promise<CampaignResult> => {
    const formData = new FormData();
    params.leadIds.forEach((id) => formData.append('leadIds', String(id)));
    formData.append('subject', params.subject);
    formData.append('body', params.body);
    if (params.catalogPdf) {
      formData.append('catalogPdf', params.catalogPdf);
    }

    const { data } = await api.post<CampaignResult>('/campaigns/send', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  getEmailLogs: async (): Promise<EmailLog[]> => {
    const { data } = await api.get<EmailLog[]>('/campaigns/logs');
    return data;
  },
};