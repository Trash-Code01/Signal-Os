import React, { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { LeadDetailModal } from '../components/LeadDetailModal';

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { leads, verifyLeadLinks } = useAppStore();
  const verifiedAttemptRef = useRef<Set<number>>(new Set());

  const leadId = Number(id);
  const lead = leads.find((l) => l.id === leadId);

  useEffect(() => {
    if (!lead || !lead.website_url) return;
    if (lead.website_reachable === true || lead.website_reachable === false) return;
    if (verifiedAttemptRef.current.has(lead.id)) return;
    verifiedAttemptRef.current.add(lead.id);
    void verifyLeadLinks(lead.id);
  }, [lead?.id, lead?.website_url, lead?.website_reachable, verifyLeadLinks]);

  if (!lead) {
    return (
      <div className="p-8 text-center max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl shadow-xs my-12 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Lead Not Found</h2>
        <p className="text-xs text-slate-500">
          The requested company dossier does not exist or may have been removed.
        </p>
        <button
          type="button"
          onClick={() => navigate('/leads')}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition cursor-pointer"
        >
          Return to Leads
        </button>
      </div>
    );
  }

  return (
    <LeadDetailModal
      lead={lead}
      isOpen={true}
      mode="page"
      onClose={() => {
        if (window.history.length > 1) navigate(-1);
        else navigate('/outreach');
      }}
    />
  );
}
