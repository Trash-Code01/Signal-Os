export type UserRole = 'super_admin' | 'admin' | 'member' | 'viewer';

export type TargetCountry = 'India' | 'USA' | 'UK' | 'Australia';
export type WebsiteBranch = 'all' | 'no_website' | 'has_website';
export type WebsiteFilterType = WebsiteBranch;
export type OutreachChannelPolicy = 'email_only' | 'email_and_whatsapp';
export type StagingStatus = 'staging' | 'approved' | 'rejected' | 'launched';

export type DealStage =
  | 'reply_received'
  | 'prototype_sent'
  | 'discovery_booked'
  | 'proposal_sent'
  | 'closed_won';

export interface DealItem {
  id: string;
  lead_id: number;
  company_name: string;
  contact_name: string;
  country: TargetCountry;
  industry_stack_id: string;
  stage: DealStage;
  reply_channel: 'email' | 'whatsapp';
  value_display: string;
  last_activity: string;
  snippet: string;
  deal_value_numeric?: number;
  deal_value_display?: string;
  latest_message?: string;
  contact_email?: string;
}

export interface Account {
  id: number;
  email: string;
  name: string | null;
  role: UserRole;
  is_active: boolean;
  personal_email_enabled: boolean;
  phone_enabled: boolean;
}

export interface LookupOptions {
  personal_email_enabled: boolean;
  phone_enabled: boolean;
}

export type LeadStage =
  | 'needs_review'
  | 'new'
  | 'reviewing'
  | 'contacted'
  | 'qualified'
  | 'proposal'
  | 'won'
  | 'lost';

export type LeadGrade = 'A+' | 'A' | 'B';

export type CampaignStatus =
  | 'processing'
  | 'running'
  | 'completed'
  | 'completed_partial'
  | 'needs_review'
  | 'failed';

export interface Contact {
  name?: string | null;
  title?: string | null;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  linkedin_url?: string | null;
  source?: string | null;
  source_url?: string | null;
  verification_status?: string | null;
  confidence?: number | null;
  contact_type?: 'company' | 'personal' | 'professional' | string | null;
}

export interface SocialProfile {
  platform: string;
  url: string;
  verified?: boolean;
}

export interface AuditMetrics {
  mobile: number;
  desktop: number;
  ux: number;
  conversion: number;
}

export interface UiUxGapPin {
  id: string;
  num: number;
  device: 'desktop' | 'mobile';
  xPct: number;
  yPct: number;
  title: string;
  note: string;
}

export interface LeadDossier {
  metrics: AuditMetrics;
  digital_gaps: string[];
  why_contact: string;
  outreach_angle: string;
  evidence_summary: string;
}

export interface LeadActivity {
  id: string;
  type: 'note' | 'generated_email' | 'stage_change' | 'enrichment' | 'staging_approval' | 'smtp_dispatch' | 'whatsapp_dispatch' | 'instagram_dispatch' | 'email_reply';
  title: string;
  body: string;
  created_at: string;
  author?: string;
}

export interface IndustryStackMeta {
  id: string;
  num: string;
  name: string;
  devacia_offer: string;
  case_study: string;
  currency_range: {
    India: string;
    USA: string;
    UK: string;
    Australia: string;
  };
  offer_headline?: string;
  ticket_range?: string;
  sla?: string;
}

export interface CapturedPageAudit {
  url: string;
  label: string;
  title?: string;
  headings?: string[];
  excerpt?: string;
  desktop_screenshot_url: string;
  mobile_screenshot_url: string;
  captured_at?: string;
}

export interface SiteAuditSummary {
  cms_platform?: string;
  has_viewport_meta?: boolean;
  has_pdf_menus?: boolean;
  pdf_urls?: string[];
  has_online_reservation?: boolean;
  has_online_ordering?: boolean;
  has_catering?: boolean;
  has_quote_form?: boolean;
  has_contact_form?: boolean;
  pages_crawled?: number;
  story_highlights?: string;
  page_titles?: string[];
  key_observations?: string[];
  industry_label?: string;
  has_appointment_booking?: boolean;
  services_clearly_shown?: boolean;
  doctor_page_has_booking_cta?: boolean;
  cta_buttons_found?: string[];
  sitemap_found?: boolean;
  sitemap_url?: string | null;
  sitemap_total_urls?: number;
  important_pages_present?: string[];
  important_pages_missing?: string[];
}

export interface Lead {
  id: number;
  name: string;
  normalized_name?: string | null;
  industry: string;
  sub_industry?: string | null;
  country: TargetCountry;
  state_province?: string | null;
  city: string;
  address?: string | null;
  primary_phone?: string | null;
  listing_phone?: string | null;
  crawl_email?: string | null;
  crawl_phone?: string | null;
  personal_email?: string | null;
  personal_phone?: string | null;
  personal_name?: string | null;
  personal_title?: string | null;
  contact_name?: string | null;
  website_url?: string | null;
  website_status: 'has_website' | 'no_website' | 'unknown';
  website_reachable?: boolean | null;
  google_place_id?: string | null;
  rating?: number | null;
  review_count?: number | null;
  commercial_score: number;
  grade: LeadGrade;
  stage: LeadStage;
  campaign_id: number;
  campaign_name: string;
  primary_problem?: string | null;
  recommended_offer?: string | null;
  outreach_angle?: string | null;
  created_at: string;
  deleted_at: string | null;
  discovery_sources: Array<{ channel: string; url?: string | null }>;
  contacts: Contact[];
  social_profiles?: SocialProfile[];
  crawled_emails?: string[];
  selected_emails?: string[];
  all_phones?: string[];
  crawled_pages_count?: number;
  screenshot_analyzed?: boolean;
  dossier: LeadDossier;
  activities: LeadActivity[];
  data_mode?: 'live' | 'synthetic';

  // SignalOS v6 Specific Fields
  industry_stack_id: string;
  staging_status: StagingStatus;
  verification_score: number;
  verification_badges: string[];
  desktop_screenshot_url?: string;
  mobile_screenshot_url?: string;
  captured_pages?: CapturedPageAudit[];
  site_audit?: SiteAuditSummary | null;
  email_generated_at?: string | null;
  detected_ui_ux_gap?: string;
  ui_ux_pins?: UiUxGapPin[];
  ticket_estimate?: string;
  email_subject?: string;
  email_body?: string;
  whatsapp_body?: string | null;
  instagram_body?: string | null;
  instagram_handle?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  smtp_mailbox_used?: string | null;
  whatsapp_sent_at?: string | null;
  instagram_sent_at?: string | null;
  email_sent_at?: string | null;

  // Aliases for unified views
  company?: string;
  location?: string;
  estimated_deal_value?: string;
  contact_role?: string;
  contact_email?: string;
  contact_phone?: string;
  whatsapp_link?: string;
  quality_grade?: string;
  quality_score?: number;
}

export interface Campaign {
  id: number;
  name: string;
  status: CampaignStatus;
  target: number;
  progress: number;
  country: TargetCountry;
  state_province?: string;
  city: string;
  cities: string[];
  industry: string;
  sub_industry?: string;
  min_score: number;
  website_filter: WebsiteBranch;
  discovery_channels: string[];
  personal_email_enabled: boolean;
  phone_enabled: boolean;
  industry_stack_id?: string;
  outreach_channel_policy?: OutreachChannelPolicy;
  created_at: string;
  deleted_at: string | null;
  data_mode?: 'live' | 'synthetic';
}

export interface ProviderHealth {
  name: string;
  state: 'online' | 'degraded' | 'offline';
  message: string;
  latency?: string;
}

export interface PipelineStageProgress {
  key: 'discovery' | 'crawler' | 'enrichment' | 'ai_sdr';
  label: string;
  status: 'pending' | 'running' | 'done' | 'partial' | 'failed';
  count: number;
  total: number;
  description: string;
}

export interface DispatchLogItem {
  id: string;
  timestamp: string;
  channel: 'smtp' | 'whatsapp' | 'instagram';
  leadName: string;
  targetAddress: string;
  status: 'sent' | 'queued' | 'simulated' | 'failed';
  detail: string;
  lead_company?: string;
  recipient_email?: string;
  mailbox_used?: string;
  subject?: string;
}

export type ReplyIntent =
  | 'interested'
  | 'pricing_requested'
  | 'meeting_requested'
  | 'more_info'
  | 'not_interested';

export interface EmailReply {
  id: string;
  uid?: number;
  mailbox?: string;
  lead_id: number;
  lead_name: string;
  company_name: string;
  sender_email: string; // The prospect who replied
  recipient_mailbox: string; // The Hostinger mailbox it arrived at (e.g. hello@devacia.com)
  subject: string;
  snippet: string;
  full_body: string;
  received_at: string;
  received_ms?: number;
  message_id?: string;
  in_reply_to?: string;
  is_reply?: boolean;
  intent: ReplyIntent;
  intent_label: string;
  read: boolean;
  replied_back: boolean;
  replied_at?: string;
  source?: 'imap';
}

export type ClientLifecycleStatus =
  | 'new_prospect'       // New Prospects
  | 'in_negotiation'    // In Negotiation
  | 'active_retainer'   // Active Retainer Clients
  | 'past_client';      // Past Clients

export interface CrmChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface CrmMeetingNote {
  id: string;
  date: string;
  author?: string;
  note?: string;
  title?: string;
  notes?: string;
  attendees?: string[];
}

export interface CrmDocument {
  icon: string;
  cover_gradient: string;
  overview_brief: string;
  scope_of_work: string[];
  checklist: CrmChecklistItem[];
  meeting_notes: CrmMeetingNote[];
}

export type CustomColumnType = 'text' | 'number' | 'currency' | 'select' | 'date' | 'email' | 'url';

export interface CustomColumn {
  id: string;
  name: string;
  type: CustomColumnType;
  options?: string[];
}

export interface CrmTableSheet {
  id: string;
  name: string;
  icon: string;
  description: string;
  custom_columns: CustomColumn[];
  created_at: string;
}

export interface CrmCustomPage {
  id: string;
  title: string;
  icon: string;
  cover_gradient?: string;
  category: 'contracts' | 'sow' | 'onboarding' | 'playbook' | 'general';
  content: string;
  client_id?: string;
  created_at: string;
  updated_at: string;
}

export interface CrmClient {
  id: string;
  table_id?: string;         // Optional assignment to a custom table/sheet
  name: string;              // Company Name
  contact_name: string;      // Primary Decision Maker
  contact_title: string;     // Title / Role (e.g. Managing Director)
  contact_email: string;     // Work or personal email
  contact_phone: string;     // Direct phone line
  industry: string;          // Industry name
  industry_stack_id: string; // e.g. b2b_manufacturing
  country: TargetCountry;    // India, USA, UK, Australia
  city: string;              // Metro hub
  status: ClientLifecycleStatus;
  deal_value: string;        // e.g. "₹2.4 Lakh" or "$4,500 USD"
  currency: string;          // ₹, $, £, A$
  website_url?: string;
  assignee: string;          // Team member email / name
  source: 'outreach_deal' | 'sheet_import' | 'manual_entry' | 'reply_inbox';
  created_at: string;
  updated_at: string;
  document: CrmDocument;
  custom_fields?: Record<string, string | number>;
}


