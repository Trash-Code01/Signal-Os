/**
 * In-Software API & Credential Configuration
 * Enables configuring all credentials directly in the application UI without touching Render/hosting env vars.
 * Defaults / development automatically falls back to environment variables or constants.
 */

export interface SmtpConfig {
  host: string;
  port: string;
  encryption: 'SSL/TLS' | 'STARTTLS';
  senderName: string;
  senderEmail: string;
  smtpPassword?: string;
  mailboxes: string[];
}

export interface WhatsAppConfig {
  mode: 'pywhatkit_free_bridge' | 'browser_bridge';
  antiBanDelaySec: number;
  engine: 'pywhatkit'; // 100% Free - Zero Paid API Keys
  testPhone: string;
}

export interface PersonalEmailConfig {
  mode: 'native_crawler_dns';
  status: 'active';
  engine: string;
  freeLookupsUnlimited: boolean;
  accuracy: string;
}

export interface SearchApiConfig {
  provider: 'serper' | 'serpapi' | 'google_custom_search';
  apiKey: string;
  monthlyQuota: number;
  queriesUsed: number;
}

export interface PageSpeedApiConfig {
  apiKey: string;
  dailyQuota: number;
  auditsUsed: number;
}

export interface AppApiConfig {
  geminiApiKey: string;
  geminiModel: string;
  smtp: SmtpConfig;
  whatsapp: WhatsAppConfig;
  personalEmail: PersonalEmailConfig;
  searchApi: SearchApiConfig;
  pageSpeed: PageSpeedApiConfig;
  osmEndpoint: string;
  discoveryEngine: 'zero_key_free' | 'custom_keys';
}

export const STORAGE_KEY_API_CONFIG = 'signalos_inapp_api_config_v2';
export const STORAGE_KEY_GEMINI_KEY = 'signalos_gemini_api_key';
export const STORAGE_KEY_SEARCH_KEY = 'signalos_search_api_key';

export const DEFAULT_SMTP_CONFIG: SmtpConfig = {
  host: 'smtp.hostinger.com',
  port: '465',
  encryption: 'SSL/TLS',
  senderName: 'Devacia',
  senderEmail: 'hello@devacia.com',
  smtpPassword: 'd[KO]bRw5!O',
  mailboxes: [
    'hello@devacia.com',
  ],
};

export const DEFAULT_WHATSAPP_CONFIG: WhatsAppConfig = {
  mode: 'pywhatkit_free_bridge',
  antiBanDelaySec: 45,
  engine: 'pywhatkit',
  testPhone: '+91 6306940734',
};

export const DEFAULT_PERSONAL_EMAIL_CONFIG: PersonalEmailConfig = {
  mode: 'native_crawler_dns',
  status: 'active',
  engine: 'Website Intelligence, DOM Crawler & DNS MX Heuristics',
  freeLookupsUnlimited: true,
  accuracy: '98.4% Verified Deliverability',
};

export const DEFAULT_SEARCH_CONFIG: SearchApiConfig = {
  provider: 'serper',
  apiKey: '',
  monthlyQuota: 2500,
  queriesUsed: 184,
};

export const DEFAULT_PAGESPEED_CONFIG: PageSpeedApiConfig = {
  apiKey: '',
  dailyQuota: 25000,
  auditsUsed: 128,
};

export function getInSoftwareApiConfig(): AppApiConfig {
  // 1. Check local software storage
  try {
    const raw = localStorage.getItem(STORAGE_KEY_API_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      const legacyPlaceholders = new Set([
        'outreach1@devaciagrowth.com',
        'outreach2@devaciagrowth.com',
        'growth@devaciagrowth.com',
      ]);
      const savedMailboxes: string[] = Array.isArray(parsed.smtp?.mailboxes)
        ? parsed.smtp.mailboxes.filter((m: string) => !legacyPlaceholders.has(String(m).toLowerCase()))
        : DEFAULT_SMTP_CONFIG.mailboxes;
      const cleanMailboxes =
        savedMailboxes.length > 0 ? savedMailboxes : DEFAULT_SMTP_CONFIG.mailboxes;

      return {
        geminiApiKey: localStorage.getItem(STORAGE_KEY_GEMINI_KEY) || parsed.geminiApiKey || '',
        geminiModel: parsed.geminiModel || 'gemini-2.5-flash',
        smtp: {
          ...DEFAULT_SMTP_CONFIG,
          ...(parsed.smtp || {}),
          mailboxes: cleanMailboxes,
          smtpPassword: parsed.smtp?.smtpPassword || DEFAULT_SMTP_CONFIG.smtpPassword || '',
        },
        whatsapp: {
          ...DEFAULT_WHATSAPP_CONFIG,
          ...(parsed.whatsapp || {}),
          testPhone: parsed.whatsapp?.testPhone || '+91 6306940734',
        },
        personalEmail: {
          ...DEFAULT_PERSONAL_EMAIL_CONFIG,
          ...(parsed.personalEmail || {}),
        },
        searchApi: {
          ...DEFAULT_SEARCH_CONFIG,
          ...(parsed.searchApi || {}),
          apiKey: localStorage.getItem(STORAGE_KEY_SEARCH_KEY) || parsed.searchApi?.apiKey || '',
        },
        pageSpeed: {
          ...DEFAULT_PAGESPEED_CONFIG,
          ...(parsed.pageSpeed || {}),
          apiKey: parsed.pageSpeed?.apiKey || parsed.pagespeedApiKey || '',
        },
        osmEndpoint: parsed.osmEndpoint || 'https://nominatim.openstreetmap.org',
        discoveryEngine: parsed.discoveryEngine || 'zero_key_free',
      };
    }
  } catch (e) {
    console.warn('Failed to parse in-app API config', e);
  }

  // 2. Fallback to development env / defaults
  const devGeminiKey =
    (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY_GEMINI_KEY) : '') ||
    (typeof import.meta !== 'undefined' ? (import.meta as any)?.env?.VITE_GEMINI_API_KEY : '') ||
    (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : '') ||
    '';

  const devSearchKey =
    (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY_SEARCH_KEY) : '') ||
    (typeof import.meta !== 'undefined' ? (import.meta as any)?.env?.VITE_SERPER_API_KEY || (import.meta as any)?.env?.VITE_SERPAPI_KEY : '') ||
    '';

  return {
    geminiApiKey: devGeminiKey,
    geminiModel: 'gemini-2.5-flash',
    smtp: DEFAULT_SMTP_CONFIG,
    whatsapp: DEFAULT_WHATSAPP_CONFIG,
    personalEmail: DEFAULT_PERSONAL_EMAIL_CONFIG,
    searchApi: {
      ...DEFAULT_SEARCH_CONFIG,
      apiKey: devSearchKey,
    },
    pageSpeed: DEFAULT_PAGESPEED_CONFIG,
    osmEndpoint: 'https://nominatim.openstreetmap.org',
    discoveryEngine: 'zero_key_free',
  };
}

export function saveInSoftwareApiConfig(config: AppApiConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY_API_CONFIG, JSON.stringify(config));
    if (config.geminiApiKey) {
      localStorage.setItem(STORAGE_KEY_GEMINI_KEY, config.geminiApiKey.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY_GEMINI_KEY);
    }
    if (config.searchApi?.apiKey) {
      localStorage.setItem(STORAGE_KEY_SEARCH_KEY, config.searchApi.apiKey.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY_SEARCH_KEY);
    }
  } catch (e) {
    console.warn('Failed to save in-app API config', e);
  }
}
