import * as XLSX from 'xlsx';
import type { Lead, Campaign } from '../types';

export type ExportFormat = 'xlsx' | 'csv' | 'json';
export type ExportScope = 'selected' | 'all';

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatLeadsForExport(leads: Lead[]) {
  return leads.map((lead) => {
    const contacts = Array.isArray(lead.contacts) ? lead.contacts : [];
    const primaryContact = contacts.find((c) => c.email) || contacts[0] || {};

    const allEmails = Array.from(
      new Set(contacts.map((c) => c.email).filter(Boolean))
    ).join('; ');

    const allPhones = Array.from(
      new Set([lead.listing_phone || lead.primary_phone, ...contacts.map((c) => c.phone || c.mobile)].filter(Boolean))
    ).join('; ');

    const allLinkedIn = Array.from(
      new Set(contacts.map((c) => c.linkedin_url).filter(Boolean))
    ).join('; ');

    const websiteContacts = contacts.filter((c) => ['website_crawl', 'website_structured_data'].includes((c.source || '').toLowerCase()));
    const crawlEmail = lead.crawl_email || websiteContacts.find((c) => c.email)?.email || '';
    const crawlPhone = lead.crawl_phone || websiteContacts.find((c) => c.phone)?.phone || '';
    const listingPhone = lead.listing_phone || lead.primary_phone || '';
    const personalContact = contacts.find((c) => c.source?.includes('snovio') || c.source?.includes('proxycurl') || c.source?.includes('apollo') || c.source?.includes('serper') || c.contact_type === 'personal' || c.contact_type === 'professional') || {};
    const personalEmail = lead.personal_email || personalContact.email || '';
    const personalPhone = lead.personal_phone || personalContact.phone || personalContact.mobile || '';
    const personalName = lead.personal_name || personalContact.name || '';

    return {
      'Lead ID': lead.id,
      'Data Mode': (lead.data_mode || 'live').toUpperCase(),
      'Company Name': lead.name || '',
      'Website': lead.website_url || '',
      'Website Status': lead.website_status || (lead.website_url ? 'has_website' : 'unknown'),
      'Discovery Channels': [...new Set((lead.discovery_sources || []).map((source) => source.channel))].join('; '),
      'Discovery Sources': (lead.discovery_sources || []).map((source) => source.url).filter(Boolean).join('; '),
      'Industry': lead.industry || '',
      'Location': `${lead.city || ''}${lead.city && lead.country ? ', ' : ''}${lead.country || ''}`,
      'City': lead.city || '',
      'State/Province': lead.state_province || '',
      'Country': lead.country || '',
      'Commercial Score': lead.commercial_score ?? 0,
      'Grade': lead.grade || 'U',
      'Stage': (lead.stage || 'new').toUpperCase(),
      'Campaign': lead.campaign_name || '',
      'Crawled Website Email': crawlEmail,
      'Website Phone': crawlPhone,
      'Business Listing Phone': listingPhone,
      'Personal Work Email': personalEmail,
      'Personal Direct Phone': personalPhone,
      'Decision Maker Name': personalName,
      'Primary Contact Name': primaryContact.name || '',
      'Primary Contact Title': primaryContact.title || '',
      'Primary Contact Email': primaryContact.email || '',
      'Primary Contact Phone': primaryContact.phone || primaryContact.mobile || '',
      'Primary Contact LinkedIn': primaryContact.linkedin_url || '',
      'Contact Source': primaryContact.source || '',
      'Contact Verification': primaryContact.verification_status || '',
      'Contact Evidence URL': primaryContact.source_url || '',
      'All Emails': allEmails,
      'All Phone Numbers': allPhones,
      'LinkedIn Profiles': allLinkedIn,
      'Primary Pain Point': lead.primary_problem || '',
      'Recommended Offer': lead.recommended_offer || '',
      'AI Outreach Angle': lead.outreach_angle || '',
      'Created Date': lead.created_at ? new Date(lead.created_at).toISOString().split('T')[0] : '',
    };
  });
}

export function formatCampaignsForExport(campaigns: Campaign[]) {
  return campaigns.map((c) => ({
    'Campaign ID': c.id,
    'Data Mode': (c.data_mode || 'live').toUpperCase(),
    'Campaign Name': c.name || '',
    'Status': (c.status || '').toUpperCase(),
    'Target Leads': c.target || 0,
    'Progress Leads': c.progress || 0,
    'City': c.city || (c.cities && c.cities.join(', ')) || '',
    'Country': c.country || '',
    'Target Geo': `${c.city || ''}${c.city && c.country ? ', ' : ''}${c.country || ''}`,
    'Industry / Niche': c.industry || 'Any',
    'Created Date': c.created_at ? new Date(c.created_at).toISOString().split('T')[0] : '',
  }));
}

function calculateColWidths(rows: Record<string, unknown>[]) {
  if (!rows.length) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    let maxLen = key.length;
    for (let i = 0; i < Math.min(rows.length, 100); i++) {
      const val = rows[i][key];
      const strVal = val !== null && val !== undefined ? String(val) : '';
      if (strVal.length > maxLen) {
        maxLen = Math.min(strVal.length, 60);
      }
    }
    return { wch: Math.max(maxLen + 3, 10) };
  });
}

export function exportLeads(
  leads: Lead[],
  format: 'xlsx' | 'csv' | 'json',
  filenamePrefix: string = 'devacia-leads'
) {
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `${filenamePrefix}-${timestamp}`;

  if (format === 'json') {
    const jsonBlob = new Blob([JSON.stringify(leads, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    downloadFile(jsonBlob, `${filename}.json`);
    return;
  }

  const rows = formatLeadsForExport(leads);

  if (format === 'csv') {
    const ws = XLSX.utils.json_to_sheet(rows);
    const csvContent = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    downloadFile(blob, `${filename}.csv`);
    return;
  }

  if (format === 'xlsx') {
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = calculateColWidths(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Leads CRM');
    XLSX.writeFile(wb, `${filename}.xlsx`);
    return;
  }
}

export function exportCampaigns(
  campaigns: Campaign[],
  format: 'xlsx' | 'csv' | 'json',
  filenamePrefix: string = 'devacia-campaigns'
) {
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `${filenamePrefix}-${timestamp}`;

  if (format === 'json') {
    const jsonBlob = new Blob([JSON.stringify(campaigns, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    downloadFile(jsonBlob, `${filename}.json`);
    return;
  }

  const rows = formatCampaignsForExport(campaigns);

  if (format === 'csv') {
    const ws = XLSX.utils.json_to_sheet(rows);
    const csvContent = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    downloadFile(blob, `${filename}.csv`);
    return;
  }

  if (format === 'xlsx') {
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = calculateColWidths(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Campaigns');
    XLSX.writeFile(wb, `${filename}.xlsx`);
    return;
  }
}

export function exportCampaignsWithLeads({
  campaigns,
  leads,
  format,
  filenamePrefix,
}: {
  campaigns: Campaign[];
  leads: Lead[];
  format: 'xlsx' | 'csv' | 'json';
  filenamePrefix?: string;
}) {
  const timestamp = new Date().toISOString().split('T')[0];

  let defaultPrefix = 'devacia-campaign-leads';
  if (campaigns.length === 1 && campaigns[0]?.name) {
    const safeName = campaigns[0].name
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    defaultPrefix = `${safeName}_leads`;
  }
  const filename = `${filenamePrefix || defaultPrefix}-${timestamp}`;

  if (format === 'json') {
    const payload = {
      exported_at: new Date().toISOString(),
      total_campaigns: campaigns.length,
      total_leads: leads.length,
      campaigns,
      leads,
    };
    const jsonBlob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    downloadFile(jsonBlob, `${filename}.json`);
    return;
  }

  const leadRows = formatLeadsForExport(leads);
  const campaignRows = formatCampaignsForExport(campaigns);

  if (format === 'csv') {
    const rowsToExport = leadRows.length > 0 ? leadRows : campaignRows;
    const ws = XLSX.utils.json_to_sheet(rowsToExport);
    const csvContent = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    downloadFile(blob, `${filename}.csv`);
    return;
  }

  if (format === 'xlsx') {
    const wb = XLSX.utils.book_new();

    if (leadRows.length > 0) {
      const wsLeads = XLSX.utils.json_to_sheet(leadRows);
      wsLeads['!cols'] = calculateColWidths(leadRows);
      XLSX.utils.book_append_sheet(wb, wsLeads, 'Campaign Leads');
    } else {
      const wsEmpty = XLSX.utils.json_to_sheet([{ Note: 'No leads found for this campaign yet' }]);
      XLSX.utils.book_append_sheet(wb, wsEmpty, 'Campaign Leads');
    }

    if (campaignRows.length > 0) {
      const wsCampaigns = XLSX.utils.json_to_sheet(campaignRows);
      wsCampaigns['!cols'] = calculateColWidths(campaignRows);
      XLSX.utils.book_append_sheet(wb, wsCampaigns, 'Campaign Summary');
    }

    XLSX.writeFile(wb, `${filename}.xlsx`);
    return;
  }
}
