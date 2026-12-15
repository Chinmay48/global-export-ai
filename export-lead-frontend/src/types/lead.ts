export type BuyerCategory =
  | 'UNCLASSIFIED'
  | 'B2B_WHOLESALER'
  | 'B2B_RETAILER'
  | 'INDIVIDUAL'
  | 'IRRELEVANT';

export type OutreachStatus =
  | 'PENDING'
  | 'INVALID_EMAIL'
  | 'READY'
  | 'SENT'
  | 'FAILED';

export interface Lead {
  id: number;
  companyName: string;
  contactName: string | null;
  email: string | null;
  phoneNumber: string | null;
  websiteUrl: string | null;
  websiteDomain: string | null;
  location: string | null;
  productKeyword: string | null;
  source: string | null;
  websiteSnippet: string | null;
  emailValid: boolean;
  buyerCategory: BuyerCategory;
  aiConfidence: number | null;
  aiReasoning: string | null;
  outreachStatus: OutreachStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalLeads: number;
  validEmails: number;
  b2bBuyers: number;
  emailsSent: number;
  pendingOrReady: number;
  failedOrInvalid: number;
}

export interface DiscoverySummary {
  totalFound: number;
  newlySaved: number;
  duplicatesSkipped: number;
  savedLeads: Lead[];
}

export interface EmailLog {
  id: number;
  recipientEmail: string;
  subject: string;
  bodyPreview: string;
  attachmentName: string | null;
  status: 'SENT' | 'FAILED';
  errorMessage: string | null;
  sentAt: string;
}

export interface CampaignResult {
  totalRequested: number;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  logs: EmailLog[];
}