import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  FolderKanban,
  HelpCircle,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  AdminAccessRecord,
  ApprovalRecord,
  AuditLogRecord,
  CmsContentRecord,
  deleteCatalogDocument,
  deleteProjectWithSubdocs,
  InvoiceRecord,
  MilestoneRecord,
  PaymentRecord,
  ProjectMessageRecord,
  ProjectRecord,
  QuotationRecord,
  recordAuditLog,
  subscribeAdmins,
  subscribeInvoices,
  subscribePayments,
  subscribeProjects,
  subscribeProjectSubcollection,
  subscribeQuotations,
  subscribeSupportRequests,
  SupportRequestRecord,
  updatePublicQuotationRequest,
} from '../lib/firestoreRepo';
import {
  buildOnboardingEmailHtml,
  buildOnboardingWhatsAppMessage,
  calculateCommercialTotals,
  calculateInvoiceBalance,
  calculateProjectProgress,
  formatCurrency,
  formatISTDateTime,
  formatWhatsAppUrl,
  isPrivilegedRole,
  LEAD_STATUSES,
  LeadStatus,
  PROJECT_STAGES,
  safeReadJsonResponse,
} from '../lib/domain';
import {
  CalendarEventItem,
  CHAT_CONFIG_CONSOLE_URL,
  ChatMessageItem,
  ChatSpaceItem,
  createCalendarEvent,
  GmailSummary,
  listGoogleChatSpaces,
  listRecentGmailMessages,
  listSpaceMessages,
  listUpcomingCalendarEvents,
  sendGmailMessage,
  sendGoogleChatMessage,
} from '../lib/workspaceApi';
import { SERVICE_DIVISIONS } from '../data/growmoreData';
import { useAuth } from '../context/AuthContext';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { ACCENT_PRESETS, useTheme } from '../context/ThemeContext';
import { AdminCatalogManager } from '../components/AdminCatalogManager';
import { AdminManagersPanel } from '../components/AdminManagersPanel';
import { ConfirmationDialog } from '../components/ConfirmationDialog';

interface AdminDashboardProps {
  onNavigate: (path: string) => void;
}

interface AdminLead {
  id: string;
  referenceNumber: string;
  division: string;
  service: string;
  summary: string;
  objectives: string;
  estimatedCost?: string;
  budgetRange: string;
  timeline: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  companyName: string;
  source: string;
  status: string;
  assignedTo: string;
  internalNotes: string;
  lostReason: string;
  followUpDate: string;
  aiSummary?: string;
  createdAt: string;
  updatedAt: string;
  storageOrigin: 'firestore_quotation' | 'server_lead';
}

const QUOTATION_STATUS_OPTIONS = [
  'new',
  'New',
  'Under Review',
  'Contacted',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
] as const;

function toIsoStringSafe(raw: any): string {
  if (!raw) return new Date().toISOString();
  if (typeof raw === 'string') return raw;
  if (typeof raw?.toDate === 'function') {
    return raw.toDate().toISOString();
  }
  if (typeof raw?.seconds === 'number') {
    return new Date(raw.seconds * 1000).toISOString();
  }
  return new Date().toISOString();
}

interface TriageResult {
  priority: string;
  recommendedOwnerRole: string;
  qualificationSummary: string;
  discoveryQuestions: string[];
}

type AdminSection =
  | 'overview'
  | 'catalog'
  | 'leads'
  | 'projects'
  | 'commercial'
  | 'support'
  | 'cms'
  | 'admins'
  | 'workspace';

const cleanDocId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`.replace(/[^a-zA-Z0-9_-]/g, '-');

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { sessionUser, loading: authLoading, workspaceToken, connectWorkspace, getIdToken, logout } =
    useAuth();
  const { divisions, siteSettings, catalogWarning, dismissCatalogWarning } = useSiteCatalog();
  const { resolvedTheme, toggleLightDark, accent, setAccent, activePreset } = useTheme();

  const [section, setSection] = useState<AdminSection>('overview');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [permissionWarning, setPermissionWarning] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState(false);

  // Convert-to-Project confirmation + Onboarding Notification Suite state
  const [convertDraft, setConvertDraft] = useState<{
    lead: AdminLead;
    projectCode: string;
    title: string;
    division: string;
    agreedPrice: string;
    startDate: string;
    targetDate: string;
    clientEmail: string;
    clientPhone: string;
    scope: string;
  } | null>(null);
  const [convertingProject, setConvertingProject] = useState(false);
  const [convertedNotice, setConvertedNotice] = useState<{
    lead: AdminLead;
    projectId: string;
    projectCode: string;
    title: string;
    division: string;
    agreedPriceLabel: string;
    startDate: string;
    targetDate: string;
    clientEmail: string;
    clientPhone: string;
    scope: string;
    emailSending: boolean;
    emailResultText: string | null;
    copiedHtml: boolean;
  } | null>(null);

  // Leads & Visitor Quotations state (Firestore quotations primary + optional Express server leads)
  const [serverLeads, setServerLeads] = useState<AdminLead[]>([]);
  const [firestoreLeadQuotes, setFirestoreLeadQuotes] = useState<AdminLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadFilter, setLeadFilter] = useState<string>('ALL');
  const [leadSearch, setLeadSearch] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [triageByLead, setTriageByLead] = useState<Record<string, TriageResult>>({});
  const [triageLoading, setTriageLoading] = useState(false);

  // Firestore synced collections
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [milestones, setMilestones] = useState<MilestoneRecord[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [messages, setMessages] = useState<ProjectMessageRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequestRecord[]>([]);
  const [cmsEntries, setCmsEntries] = useState<CmsContentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [adminsList, setAdminsList] = useState<AdminAccessRecord[]>([]);

  // Forms for Projects / Milestones / Approvals / Messages
  const [showNewProjectForm, setShowNewProjectForm] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    clientName: '',
    clientCompany: '',
    clientId: '',
    division: SERVICE_DIVISIONS[0].name,
    scope: '',
    targetDate: '2026-12-30',
  });
  const [newApproval, setNewApproval] = useState({
    title: '',
    deliverableType: 'UI/UX Prototype',
    version: 'v1.0',
    description: '',
  });
  const [msgText, setMsgText] = useState('');
  const [msgVisibility, setMsgVisibility] = useState<'client' | 'internal'>('client');

  // Forms for Quotations / Invoices / Payments
  const [quoteForm, setQuoteForm] = useState({
    projectId: '',
    clientId: '',
    title: '',
    gstApplicable: true,
    taxRatePercent: 18,
    discountAmount: 0,
    terms: '50% upfront on acceptance, 50% upon launch delivery. GST applied as configured.',
    items: [{ description: 'Discovery & Architecture Phase', quantity: 1, rate: 75000 }],
  });
  const [aiProposalBrief, setAiProposalBrief] = useState('');
  const [aiDraftingScope, setAiDraftingScope] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    invoiceId: '',
    amount: 0,
    method: 'Bank Transfer' as PaymentRecord['method'],
    gatewayReference: '',
    paidAt: new Date().toISOString().slice(0, 10),
  });

  // CMS form
  const [cmsForm, setCmsForm] = useState({
    slug: 'hero-headline',
    section: 'homepage_hero',
    title: 'Technology. Creativity. Growth.',
    subtitle: 'Your complete digital partner — from the first idea to business growth.',
    body: '',
    published: true,
  });

  // Workspace Hub state
  const [workspaceTab, setWorkspaceTab] = useState<'gmail' | 'calendar' | 'chat'>('gmail');
  const [workspaceBusy, setWorkspaceBusy] = useState(false);
  const [workspaceErr, setWorkspaceErr] = useState<string | null>(null);
  const [gmailList, setGmailList] = useState<GmailSummary[]>([]);
  const [calendarList, setCalendarList] = useState<CalendarEventItem[]>([]);
  const [chatSpaces, setChatSpaces] = useState<ChatSpaceItem[]>([]);
  const [selectedSpace, setSelectedSpace] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);

  const [emailDraft, setEmailDraft] = useState({ to: '', subject: '', body: '' });
  const [eventDraft, setEventDraft] = useState({
    summary: 'GrowMore Discovery Call',
    attendeeEmail: '',
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    startTime: '11:00',
    durationMins: 45,
    description: 'Scope alignment, timeline review, and technical discovery.',
  });
  const [chatDraft, setChatDraft] = useState('');
  const [aiDraftingEmail, setAiDraftingEmail] = useState(false);

  // Confirmation modal state for external Workspace mutations
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    details: string[];
    confirmLabel: string;
    action: () => Promise<void>;
  } | null>(null);
  const [confirmRunning, setConfirmRunning] = useState(false);

  const authorized = Boolean(sessionUser && isPrivilegedRole(sessionUser.role));
  const isSuperAdmin =
    sessionUser?.role === 'SUPER_ADMIN' || sessionUser?.role === 'ADMIN';

  const loadServerLeads = async () => {
    setLeadsLoading(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/admin/leads', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const { isJson, data } = await safeReadJsonResponse<{ leads?: any[]; error?: string }>(res);
      if (!isJson) {
        // Static SPA deploy (e.g. Vercel without Express backend) — Firestore quotations are primary
        setServerLeads([]);
        return;
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Could not load leads.');
      }
      const loaded: AdminLead[] = (data?.leads || []).map((l: any) => ({
        ...l,
        storageOrigin: 'server_lead' as const,
      }));
      setServerLeads(loaded);
    } catch (err: any) {
      console.warn('Optional server leads fetch skipped:', err?.message || err);
    } finally {
      setLeadsLoading(false);
    }
  };

  useEffect(() => {
    if (!authorized || !sessionUser) return;
    void loadServerLeads();

    const handleSyncWarn = (scopeLabel: string) => (err: Error) => {
      console.warn(`Admin sync warning (${scopeLabel}):`, err?.message || err);
      if (err?.message?.toLowerCase().includes('permission')) {
        setPermissionWarning(
          `Firestore sync paused for ${scopeLabel} — verify your admin account email is verified or refresh rules. Safe local controls remain active.`
        );
      }
    };

    const unsubs: Array<() => void> = [];
    unsubs.push(
      subscribeProjects(
        true,
        sessionUser.uid,
        (list) => {
          setProjects(list);
          if (list.length > 0 && !selectedProjectId) {
            setSelectedProjectId(list[0].id);
            setQuoteForm((prev) => ({
              ...prev,
              projectId: prev.projectId || list[0].id,
              clientId: prev.clientId || list[0].clientId,
            }));
          }
        },
        handleSyncWarn('projects')
      )
    );
    unsubs.push(
      subscribeQuotations(
        true,
        sessionUser.uid,
        (docs) => {
          const visitorQuotes: AdminLead[] = [];
          const commercial: QuotationRecord[] = [];
          for (const q of docs) {
            if (q.referenceNumber || q.contactName || q.source === 'public_quotation' || q.source === 'contact_form' || q.source === 'growmore_assistant') {
              visitorQuotes.push({
                id: q.id,
                referenceNumber: q.referenceNumber || q.id.slice(0, 12).toUpperCase(),
                division: q.division || 'General',
                service: q.service || 'Project Inquiry',
                summary: q.summary || '',
                objectives: q.objectives || '',
                estimatedCost: q.estimatedCost || q.budgetRange || '',
                budgetRange: q.budgetRange || q.estimatedCost || 'Custom Scope',
                timeline: q.timeline || 'Flexible / Undecided',
                contactName: q.contactName || 'Website Visitor',
                contactEmail: q.contactEmail || '',
                contactPhone: q.contactPhone || '',
                companyName: q.companyName || '',
                source: q.source || 'public_quotation',
                status: q.status || 'new',
                assignedTo: q.assignedTo || '',
                internalNotes: q.internalNotes || '',
                lostReason: '',
                followUpDate: '',
                createdAt: toIsoStringSafe(q.createdAt),
                updatedAt: toIsoStringSafe(q.updatedAt),
                storageOrigin: 'firestore_quotation',
              });
            } else {
              commercial.push(q);
            }
          }
          setFirestoreLeadQuotes(visitorQuotes);
          setQuotations(commercial);
        },
        handleSyncWarn('quotations')
      )
    );
    unsubs.push(
      subscribeInvoices(
        true,
        sessionUser.uid,
        (list) => {
          setInvoices(list);
          if (list.length > 0 && !paymentForm.invoiceId) {
            const unpaid = list.find((i) => i.status !== 'Paid') || list[0];
            setPaymentForm((prev) => ({
              ...prev,
              invoiceId: prev.invoiceId || unpaid.id,
              amount: prev.amount || Math.max(0, unpaid.totalAmount - unpaid.paidAmount),
            }));
          }
        },
        handleSyncWarn('invoices')
      )
    );
    unsubs.push(
      subscribePayments(
        true,
        sessionUser.uid,
        setPayments,
        handleSyncWarn('payments')
      )
    );
    unsubs.push(
      subscribeSupportRequests(
        true,
        sessionUser.uid,
        setSupportRequests,
        handleSyncWarn('support requests')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cmsContent'),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
          setCmsEntries(items);
          if (items.length > 0) {
            const first = items.find((c) => c.slug !== 'catalog-hidden-slugs') || items[0];
            setCmsForm({
              slug: first.slug,
              section: first.section,
              title: first.title,
              subtitle: first.subtitle || '',
              body: first.body || '',
              published: Boolean(first.published),
            });
          }
        },
        handleSyncWarn('CMS content')
      )
    );

    unsubs.push(
      subscribeAdmins(
        setAdminsList,
        handleSyncWarn('authorized admins')
      )
    );

    if (isSuperAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc')),
          (snap) => setAuditLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
          handleSyncWarn('audit logs')
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  }, [authorized, sessionUser?.uid, isSuperAdmin]);

  useEffect(() => {
    if (!authorized || !sessionUser || !selectedProjectId) return;
    const onSubWarn = (err: Error) => {
      console.warn('Subcollection sync notice:', err?.message || err);
    };
    const u1 = subscribeProjectSubcollection<MilestoneRecord>(
      selectedProjectId,
      'milestones',
      { clientId: sessionUser.uid, isClient: false },
      (list) => setMilestones([...list].sort((a, b) => a.order - b.order)),
      onSubWarn
    );
    const u2 = subscribeProjectSubcollection<ApprovalRecord>(
      selectedProjectId,
      'approvals',
      { clientId: sessionUser.uid, isClient: false },
      setApprovals,
      onSubWarn
    );
    const u3 = subscribeProjectSubcollection<ProjectMessageRecord>(
      selectedProjectId,
      'messages',
      { clientId: sessionUser.uid, isClient: false },
      setMessages,
      onSubWarn
    );
    return () => {
      u1();
      u2();
      u3();
    };
  }, [authorized, sessionUser?.uid, selectedProjectId]);

  const leads = useMemo(() => {
    const byRef = new Map<string, AdminLead>();
    for (const q of firestoreLeadQuotes) {
      byRef.set(q.referenceNumber || q.id, q);
    }
    for (const s of serverLeads) {
      if (!byRef.has(s.referenceNumber || s.id)) {
        byRef.set(s.referenceNumber || s.id, s);
      }
    }
    return Array.from(byRef.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [firestoreLeadQuotes, serverLeads]);

  useEffect(() => {
    if (!selectedLeadId && leads.length > 0) {
      setSelectedLeadId(leads[0].id);
    }
  }, [leads, selectedLeadId]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchesStatus =
        leadFilter === 'ALL' ||
        lead.status.toLowerCase() === leadFilter.toLowerCase();
      const term = leadSearch.trim().toLowerCase();
      const matchesSearch =
        !term ||
        lead.referenceNumber.toLowerCase().includes(term) ||
        lead.contactName.toLowerCase().includes(term) ||
        lead.companyName.toLowerCase().includes(term) ||
        lead.division.toLowerCase().includes(term) ||
        lead.service.toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [leads, leadFilter, leadSearch]);

  const verifiedRevenueTotal = useMemo(
    () =>
      payments
        .filter((p) => p.status === 'Verified')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [payments]
  );

  const outstandingBalanceTotal = useMemo(
    () =>
      invoices
        .filter((inv) => inv.status !== 'Cancelled' && inv.status !== 'Refunded')
        .reduce((sum, inv) => sum + Math.max(0, inv.totalAmount - inv.paidAmount), 0),
    [invoices]
  );

  const quotePreview = useMemo(
    () =>
      calculateCommercialTotals(
        quoteForm.items,
        quoteForm.discountAmount,
        quoteForm.gstApplicable,
        quoteForm.taxRatePercent
      ),
    [quoteForm.items, quoteForm.discountAmount, quoteForm.gstApplicable, quoteForm.taxRatePercent]
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#101214] text-sm text-[#777F89]">
        Verifying GrowMore administrator session...
      </div>
    );
  }

  if (!authorized || !sessionUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#101214] px-4">
        <div className="max-w-md w-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-8 space-y-5 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold">Administrator Access Required</h1>
          <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            {sessionUser
              ? `Signed in as ${sessionUser.email} (${sessionUser.role}). Only server-verified GrowMore administrators can access the internal Operations Hub.`
              : 'Please sign in with an authorized GrowMore administrator account to access this workspace.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => onNavigate(sessionUser ? sessionUser.destination : '/login')}
              className="px-5 py-2.5 rounded-lg gm-btn-primary text-sm font-semibold"
            >
              {sessionUser ? 'Return to Website' : 'Go to Login'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
            >
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Lead & Quotation Operations
  const handleUpdateLead = async (leadId: string, patch: Partial<AdminLead>) => {
    const targetLead = leads.find((l) => l.id === leadId);
    try {
      if (!targetLead || targetLead.storageOrigin === 'firestore_quotation') {
        await updatePublicQuotationRequest(leadId, {
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.assignedTo !== undefined ? { assignedTo: patch.assignedTo } : {}),
          ...(patch.internalNotes !== undefined ? { internalNotes: patch.internalNotes } : {}),
        });
        setBanner({
          type: 'ok',
          text: `Updated quotation ${targetLead?.referenceNumber || leadId}.`,
        });
        await recordAuditLog({
          actorUid: sessionUser.uid,
          actorEmail: sessionUser.email,
          action: 'UPDATE_QUOTATION_REQUEST',
          entity: 'quotation',
          entityId: leadId,
          outcome: 'success',
          details: `Updated status=${patch.status || targetLead?.status || 'updated'}`,
        });
        return;
      }

      const token = await getIdToken();
      if (!token) return;
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const { isJson, data } = await safeReadJsonResponse<{ lead?: any; error?: string }>(res);
      if (!isJson || !res.ok || !data?.lead) {
        throw new Error(data?.error || 'Failed to update lead.');
      }
      setServerLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...data.lead, storageOrigin: 'server_lead' } : l))
      );
      setBanner({ type: 'ok', text: `Updated lead ${data.lead.referenceNumber}.` });
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'UPDATE_LEAD',
        entity: 'lead',
        entityId: leadId,
        outcome: 'success',
        details: `Updated status=${data.lead.status}`,
      });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Lead update failed.' });
    }
  };

  const handleTriageLead = async (lead: AdminLead) => {
    setTriageLoading(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/ai/triage-lead', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          division: lead.division,
          service: lead.service,
          summary: lead.summary,
          budgetRange: lead.budgetRange,
          timeline: lead.timeline,
        }),
      });
      const { isJson, data } = await safeReadJsonResponse<{ triage?: TriageResult; error?: string }>(res);
      if (!isJson || !res.ok || !data?.triage) {
        throw new Error(data?.error || 'AI triage endpoint is unavailable on static hosting.');
      }
      setTriageByLead((prev) => ({ ...prev, [lead.id]: data.triage as TriageResult }));
      setBanner({ type: 'ok', text: `AI triage completed for ${lead.referenceNumber}.` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Unable to run AI triage.' });
    } finally {
      setTriageLoading(false);
    }
  };

  const openConvertLeadModal = (lead: AdminLead) => {
    const start = new Date().toISOString().slice(0, 10);
    const target = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const numericDigits = lead.budgetRange.replace(/[^\d]/g, '');
    setConvertDraft({
      lead,
      projectCode: `PRJ-${lead.referenceNumber.replace(/[^A-Z0-9-]/gi, '').slice(0, 14)}`,
      title: `${lead.companyName || lead.contactName} — ${lead.service}`,
      division: lead.division,
      agreedPrice: numericDigits ? numericDigits.slice(0, 7) : '25000',
      startDate: start,
      targetDate: target,
      clientEmail: lead.contactEmail,
      clientPhone: lead.contactPhone,
      scope: lead.summary,
    });
  };

  const handleConfirmConvertProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertDraft) return;
    setConvertingProject(true);
    const { lead } = convertDraft;
    const projectId = cleanDocId(`proj-${convertDraft.projectCode.toLowerCase()}`);
    const numericPrice = Number(convertDraft.agreedPrice.replace(/[^\d.]/g, '')) || 0;
    const agreedPriceLabel =
      numericPrice > 0 ? formatCurrency(numericPrice, 'INR') : convertDraft.agreedPrice || lead.budgetRange;

    try {
      const batch = writeBatch(db);
      const clientUid = sessionUser.uid;
      batch.set(doc(db, 'projects', projectId), {
        clientId: clientUid,
        clientName: lead.contactName,
        clientCompany: lead.companyName || '',
        clientEmail: convertDraft.clientEmail.trim(),
        clientPhone: convertDraft.clientPhone.trim(),
        leadId: lead.id,
        agreedPrice: numericPrice,
        name: convertDraft.title.trim(),
        division: convertDraft.division,
        scope: convertDraft.scope.trim(),
        status: 'Discovery',
        progressMethod: 'milestones',
        progressPercent: 8,
        ownerUid: sessionUser.uid,
        startDate: convertDraft.startDate,
        targetDate: convertDraft.targetDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      PROJECT_STAGES.forEach((stage, index) => {
        const msId = `ms-${index + 1}`;
        batch.set(doc(db, 'projects', projectId, 'milestones', msId), {
          projectId,
          clientId: clientUid,
          title: `${stage} Phase`,
          description: `Standard ${stage} deliverable checkpoint for ${lead.service}.`,
          stage,
          targetDate: new Date(Date.now() + (index + 1) * 7 * 86400000).toISOString().slice(0, 10),
          status: index === 0 ? 'In Progress' : 'Pending',
          order: index + 1,
          completionNotes: '',
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
    } catch (err: any) {
      console.warn('Firestore project commit warning:', err?.message || err);
      setPermissionWarning(
        `Project status saved on server; Firestore project sync reported: ${err?.message || 'permission notice'}.`
      );
    }

    try {
      await handleUpdateLead(lead.id, { status: 'Converted' });
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'CONVERT_LEAD_TO_PROJECT',
        entity: 'project',
        entityId: projectId,
        outcome: 'success',
        details: `Converted ${lead.referenceNumber} into ${convertDraft.projectCode} (${agreedPriceLabel}).`,
      });
      setSelectedProjectId(projectId);
      setBanner({
        type: 'ok',
        text: `Converted ${lead.referenceNumber} into project "${convertDraft.title}". Send client onboarding below.`,
      });
      setConvertedNotice({
        lead,
        projectId,
        projectCode: convertDraft.projectCode,
        title: convertDraft.title,
        division: convertDraft.division,
        agreedPriceLabel,
        startDate: convertDraft.startDate,
        targetDate: convertDraft.targetDate,
        clientEmail: convertDraft.clientEmail,
        clientPhone: convertDraft.clientPhone,
        scope: convertDraft.scope,
        emailSending: false,
        emailResultText: null,
        copiedHtml: false,
      });
      setConvertDraft(null);
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Lead conversion failed.' });
    } finally {
      setConvertingProject(false);
    }
  };

  const handleSendOnboardingEmail = async (viaWorkspace = false) => {
    if (!convertedNotice) return;
    setConvertedNotice((prev) =>
      prev ? { ...prev, emailSending: true, emailResultText: null } : prev
    );
    const subject = `Welcome to ${siteSettings.companyName} — Project ${convertedNotice.projectCode} Confirmed`;
    const html = buildOnboardingEmailHtml({
      companyName: siteSettings.companyName,
      tagline: siteSettings.tagline,
      logoUrl: siteSettings.logoUrl,
      clientName: convertedNotice.lead.contactName,
      clientCompany: convertedNotice.lead.companyName,
      projectCode: convertedNotice.projectCode,
      projectTitle: convertedNotice.title,
      division: convertedNotice.division,
      agreedPrice: convertedNotice.agreedPriceLabel,
      startDate: convertedNotice.startDate,
      targetDate: convertedNotice.targetDate,
      scope: convertedNotice.scope,
      contactEmail: siteSettings.contactEmail,
      contactPhone: siteSettings.contactPhone,
    });
    const plainText = buildOnboardingWhatsAppMessage({
      companyName: siteSettings.companyName,
      clientName: convertedNotice.lead.contactName,
      projectCode: convertedNotice.projectCode,
      projectTitle: convertedNotice.title,
      division: convertedNotice.division,
      agreedPrice: convertedNotice.agreedPriceLabel,
      startDate: convertedNotice.startDate,
      targetDate: convertedNotice.targetDate,
      scope: convertedNotice.scope,
      contactPhone: siteSettings.contactPhone,
    });

    try {
      if (viaWorkspace) {
        const gToken = await ensureWorkspaceToken();
        await sendGmailMessage(gToken, convertedNotice.clientEmail, subject, plainText);
        setConvertedNotice((prev) =>
          prev
            ? {
                ...prev,
                emailSending: false,
                emailResultText: `Sent directly via connected Gmail Workspace to ${convertedNotice.clientEmail}.`,
              }
            : prev
        );
      } else {
        const token = await getIdToken();
        if (!token) throw new Error('Session token missing.');
        const res = await fetch('/api/admin/send-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            to: convertedNotice.clientEmail,
            subject,
            html,
            text: plainText,
          }),
        });
        const { isJson, data } = await safeReadJsonResponse<{ error?: string; result?: { mode?: string; reason?: string } }>(res);
        if (!isJson || !res.ok) {
          throw new Error(
            data?.error || 'Direct server SMTP is unavailable on static hosting — use Gmail Send, WhatsApp, Copy HTML, or Mail App below.'
          );
        }
        const viaSmtp = data?.result?.mode === 'smtp';
        setConvertedNotice((prev) =>
          prev
            ? {
                ...prev,
                emailSending: false,
                emailResultText: viaSmtp
                  ? `Branded onboarding email sent to ${convertedNotice.clientEmail}.`
                  : `Email payload logged & ready (${data?.result?.reason || 'SMTP not configured'}). Use Gmail Send, Copy HTML, or Mail App below.`,
              }
            : prev
        );
      }
    } catch (err: any) {
      setConvertedNotice((prev) =>
        prev
          ? {
              ...prev,
              emailSending: false,
              emailResultText: err?.message || 'Unable to send email.',
            }
          : prev
      );
    }
  };

  // Project Operations
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.name.trim() || !newProject.scope.trim()) return;
    try {
      const projectId = cleanDocId('proj');
      const clientId = newProject.clientId.trim() || sessionUser.uid;
      const batch = writeBatch(db);
      batch.set(doc(db, 'projects', projectId), {
        clientId,
        clientName: newProject.clientName.trim() || 'GrowMore Client',
        clientCompany: newProject.clientCompany.trim(),
        name: newProject.name.trim(),
        division: newProject.division,
        scope: newProject.scope.trim(),
        status: 'Discovery',
        progressMethod: 'milestones',
        progressPercent: 0,
        ownerUid: sessionUser.uid,
        startDate: new Date().toISOString().slice(0, 10),
        targetDate: newProject.targetDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      PROJECT_STAGES.forEach((stage, index) => {
        batch.set(doc(db, 'projects', projectId, 'milestones', `ms-${index + 1}`), {
          projectId,
          clientId,
          title: `${stage} Phase`,
          description: `${stage} delivery checkpoint.`,
          stage,
          targetDate: newProject.targetDate,
          status: 'Pending',
          order: index + 1,
          completionNotes: '',
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      setShowNewProjectForm(false);
      setNewProject({
        name: '',
        clientName: '',
        clientCompany: '',
        clientId: '',
        division: SERVICE_DIVISIONS[0].name,
        scope: '',
        targetDate: '2026-12-30',
      });
      setSelectedProjectId(projectId);
      setBanner({ type: 'ok', text: 'Created new project with 6-stage lifecycle milestones.' });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Failed to create project.' });
    }
  };

  const handleMilestoneStatusChange = async (
    ms: MilestoneRecord,
    nextStatus: MilestoneRecord['status']
  ) => {
    if (!activeProject) return;
    try {
      await updateDoc(doc(db, 'projects', activeProject.id, 'milestones', ms.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      const updatedList = milestones.map((m) =>
        m.id === ms.id ? { ...m, status: nextStatus } : m
      );
      const nextProgress = calculateProjectProgress(updatedList);
      await updateDoc(doc(db, 'projects', activeProject.id), {
        progressPercent: nextProgress,
        updatedAt: serverTimestamp(),
      });
      setBanner({ type: 'ok', text: `Milestone "${ms.title}" updated (${nextProgress}% progress).` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not update milestone.' });
    }
  };

  const handleCreateApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newApproval.title.trim()) return;
    const approvalId = cleanDocId('apr');
    try {
      await setDoc(doc(db, 'projects', activeProject.id, 'approvals', approvalId), {
        projectId: activeProject.id,
        clientId: activeProject.clientId,
        title: newApproval.title.trim(),
        description: newApproval.description.trim(),
        deliverableType: newApproval.deliverableType,
        version: newApproval.version.trim() || 'v1.0',
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewApproval({ title: '', deliverableType: 'UI/UX Prototype', version: 'v1.0', description: '' });
      setBanner({ type: 'ok', text: 'Deliverable submitted for client sign-off.' });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Failed to create approval item.' });
    }
  };

  const handleSendProjectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !msgText.trim()) return;
    const messageId = cleanDocId('msg');
    try {
      await setDoc(doc(db, 'projects', activeProject.id, 'messages', messageId), {
        projectId: activeProject.id,
        clientId: activeProject.clientId,
        senderUid: sessionUser.uid,
        senderName: sessionUser.displayName,
        senderRole: sessionUser.role,
        content: msgText.trim(),
        visibility: msgVisibility,
        createdAt: serverTimestamp(),
      });
      setMsgText('');
      setBanner({
        type: 'ok',
        text:
          msgVisibility === 'internal'
            ? 'Posted internal team note (hidden from client).'
            : 'Sent message to client portal.',
      });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not post message.' });
    }
  };

  // Commercial Operations
  const handleAiDraftScope = async () => {
    if (!aiProposalBrief.trim()) return;
    setAiDraftingScope(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/ai/draft-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          mode: 'quotation_scope',
          context: { brief: aiProposalBrief.trim() },
        }),
      });
      const { isJson, data } = await safeReadJsonResponse<{ draft?: string; error?: string }>(res);
      if (!isJson || !res.ok || !data?.draft) {
        throw new Error(data?.error || 'AI scope draft endpoint is unavailable on static hosting.');
      }
      const draftText = data.draft;
      setQuoteForm((prev) => ({
        ...prev,
        terms: draftText.slice(0, 1900),
      }));
      setBanner({ type: 'ok', text: 'AI scope & estimate draft inserted into Terms / Scope Breakdown.' });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'AI draft unavailable.' });
    } finally {
      setAiDraftingScope(false);
    }
  };

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProject = projects.find((p) => p.id === quoteForm.projectId) || projects[0];
    const clientId = quoteForm.clientId.trim() || targetProject?.clientId || sessionUser.uid;
    if (!quoteForm.title.trim()) return;
    const id = cleanDocId('quote');
    const quoteNumber = `QT-2026-${Math.floor(100 + Math.random() * 899)}`;
    try {
      await setDoc(doc(db, 'quotations', id), {
        clientId,
        projectId: targetProject?.id || '',
        quoteNumber,
        title: quoteForm.title.trim(),
        currency: 'INR',
        subtotal: quotePreview.subtotal,
        taxRatePercent: quoteForm.gstApplicable ? quoteForm.taxRatePercent : 0,
        taxAmount: quotePreview.taxAmount,
        discountAmount: quotePreview.discountAmount,
        totalAmount: quotePreview.totalAmount,
        gstApplicable: quoteForm.gstApplicable,
        status: 'Sent',
        issueDate: new Date().toISOString().slice(0, 10),
        expiryDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
        terms: quoteForm.terms.trim(),
        acceptedVersion: 'v1.0',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'CREATE_QUOTATION',
        entity: 'quotation',
        entityId: id,
        outcome: 'success',
        details: `${quoteNumber} total ${formatCurrency(quotePreview.totalAmount, 'INR')}`,
      });
      setQuoteForm((prev) => ({ ...prev, title: '' }));
      setBanner({ type: 'ok', text: `Created and sent quotation ${quoteNumber}.` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Failed to create quotation.' });
    }
  };

  const handleConvertQuoteToInvoice = async (quote: QuotationRecord) => {
    const id = cleanDocId('inv');
    const invoiceNumber = `INV-2026-${Math.floor(100 + Math.random() * 899)}`;
    const subtotalVal = Number(quote.subtotal ?? 0);
    const totalVal = Number(quote.totalAmount ?? subtotalVal);
    try {
      await setDoc(doc(db, 'invoices', id), {
        clientId: quote.clientId || sessionUser.uid,
        projectId: quote.projectId || '',
        invoiceNumber,
        title: quote.title || quote.service || 'Project Quotation Invoice',
        currency: quote.currency || 'INR',
        subtotal: subtotalVal,
        taxRatePercent: quote.taxRatePercent ?? 18,
        taxAmount: quote.taxAmount ?? 0,
        totalAmount: totalVal,
        paidAmount: 0,
        gstin: '29AABCG1234K1Z5',
        status: 'Issued',
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setBanner({
        type: 'ok',
        text: `Issued invoice ${invoiceNumber} from ${quote.quoteNumber || quote.referenceNumber || quote.id}.`,
      });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Failed to convert quotation to invoice.' });
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = invoices.find((i) => i.id === paymentForm.invoiceId);
    if (!inv || paymentForm.amount <= 0) return;
    const payId = cleanDocId('pay');
    try {
      const nextPaid = inv.paidAmount + Number(paymentForm.amount);
      const { derivedStatus } = calculateInvoiceBalance(inv.totalAmount, nextPaid);
      await setDoc(doc(db, 'payments', payId), {
        invoiceId: inv.id,
        clientId: inv.clientId,
        amount: Number(paymentForm.amount),
        currency: inv.currency || 'INR',
        method: paymentForm.method,
        gatewayReference: paymentForm.gatewayReference.trim() || `REF-${Date.now()}`,
        status: 'Verified',
        paidAt: paymentForm.paidAt,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'invoices', inv.id), {
        paidAmount: nextPaid,
        status: derivedStatus,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'RECORD_PAYMENT',
        entity: 'invoice',
        entityId: inv.id,
        outcome: 'success',
        details: `Verified ${formatCurrency(paymentForm.amount, 'INR')} on ${inv.invoiceNumber}`,
      });
      setPaymentForm((prev) => ({ ...prev, gatewayReference: '', amount: 0 }));
      setBanner({ type: 'ok', text: `Verified payment recorded on ${inv.invoiceNumber} (${derivedStatus}).` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Failed to record payment.' });
    }
  };

  // Support & CMS
  const handleSupportStatus = async (
    ticket: SupportRequestRecord,
    nextStatus: SupportRequestRecord['status']
  ) => {
    try {
      await updateDoc(doc(db, 'supportRequests', ticket.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setBanner({ type: 'ok', text: `Support request "${ticket.subject}" marked ${nextStatus}.` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Failed to update support request.' });
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = cmsForm.slug.replace(/[^a-zA-Z0-9_-]/g, '-');
    try {
      await setDoc(doc(db, 'cmsContent', id), {
        slug: cmsForm.slug.trim(),
        section: cmsForm.section.trim(),
        title: cmsForm.title.trim(),
        subtitle: cmsForm.subtitle.trim(),
        body: cmsForm.body.trim(),
        published: cmsForm.published,
        updatedBy: sessionUser.uid,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'SAVE_CMS_CONTENT',
        entity: 'cmsContent',
        entityId: id,
        outcome: 'success',
        details: `Updated CMS entry ${cmsForm.slug}`,
      });
      setBanner({ type: 'ok', text: `Saved CMS entry "${cmsForm.slug}".` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Failed to save CMS content.' });
    }
  };

  // Delete handlers (inline two-click confirmation, zero browser popups)
  const handleDeleteLead = async (lead: AdminLead) => {
    setDeletingKey(true);
    try {
      if (lead.storageOrigin === 'firestore_quotation') {
        await deleteCatalogDocument('quotations', lead.id);
      } else {
        const token = await getIdToken();
        if (!token) return;
        const res = await fetch(`/api/admin/leads/${lead.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        const { isJson, data } = await safeReadJsonResponse<{ error?: string }>(res);
        if (!isJson || !res.ok) {
          throw new Error(data?.error || 'Failed to delete lead.');
        }
        setServerLeads((prev) => prev.filter((l) => l.id !== lead.id));
      }
      if (selectedLeadId === lead.id) {
        const remaining = leads.filter((l) => l.id !== lead.id);
        setSelectedLeadId(remaining[0]?.id || null);
      }
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'DELETE_QUOTATION_REQUEST',
        entity: lead.storageOrigin === 'firestore_quotation' ? 'quotation' : 'lead',
        entityId: lead.id,
        outcome: 'success',
        details: `Deleted inquiry ${lead.referenceNumber} (${lead.contactName})`,
      });
      setConfirmDeleteKey(null);
      setBanner({ type: 'ok', text: `Deleted inquiry ${lead.referenceNumber}.` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not delete lead.' });
    } finally {
      setDeletingKey(false);
    }
  };

  const handleDeleteProject = async (project: ProjectRecord) => {
    setDeletingKey(true);
    try {
      await deleteProjectWithSubdocs(project.id);
      setSelectedProjectId((curr) => {
        if (curr !== project.id) return curr;
        const remaining = projects.filter((p) => p.id !== project.id);
        return remaining[0]?.id || '';
      });
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'DELETE_PROJECT',
        entity: 'project',
        entityId: project.id,
        outcome: 'success',
        details: `Deleted project "${project.name}"`,
      });
      setConfirmDeleteKey(null);
      setBanner({ type: 'ok', text: `Deleted project "${project.name}".` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not delete project.' });
    } finally {
      setDeletingKey(false);
    }
  };

  const handleDeleteApproval = async (ap: ApprovalRecord) => {
    if (!activeProject) return;
    setDeletingKey(true);
    try {
      await deleteCatalogDocument(`projects/${activeProject.id}/approvals`, ap.id);
      setConfirmDeleteKey(null);
      setBanner({ type: 'ok', text: `Deleted deliverable "${ap.title}".` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not delete deliverable.' });
    } finally {
      setDeletingKey(false);
    }
  };

  const handleDeleteQuotation = async (q: QuotationRecord) => {
    setDeletingKey(true);
    try {
      await deleteCatalogDocument('quotations', q.id);
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'DELETE_QUOTATION',
        entity: 'quotation',
        entityId: q.id,
        outcome: 'success',
        details: `Deleted quotation ${q.quoteNumber || q.referenceNumber || q.id}`,
      });
      setConfirmDeleteKey(null);
      setBanner({ type: 'ok', text: `Deleted quotation ${q.quoteNumber || q.referenceNumber || q.id}.` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not delete quotation.' });
    } finally {
      setDeletingKey(false);
    }
  };

  const handleDeleteInvoice = async (inv: InvoiceRecord) => {
    setDeletingKey(true);
    try {
      await deleteCatalogDocument('invoices', inv.id);
      await recordAuditLog({
        actorUid: sessionUser.uid,
        actorEmail: sessionUser.email,
        action: 'DELETE_INVOICE',
        entity: 'invoice',
        entityId: inv.id,
        outcome: 'success',
        details: `Deleted invoice ${inv.invoiceNumber}`,
      });
      setConfirmDeleteKey(null);
      setBanner({ type: 'ok', text: `Deleted invoice ${inv.invoiceNumber}.` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not delete invoice.' });
    } finally {
      setDeletingKey(false);
    }
  };

  const handleDeleteSupportRequest = async (ticket: SupportRequestRecord) => {
    setDeletingKey(true);
    try {
      await deleteCatalogDocument('supportRequests', ticket.id);
      setConfirmDeleteKey(null);
      setBanner({ type: 'ok', text: `Deleted support ticket "${ticket.subject}".` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not delete support request.' });
    } finally {
      setDeletingKey(false);
    }
  };

  const renderInlineDelete = (key: string, label: string, onConfirm: () => Promise<void>) => {
    if (confirmDeleteKey === key) {
      return (
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={deletingKey}
            onClick={() => void onConfirm()}
            aria-label={`Confirm delete ${label}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
          >
            <Check className="w-3 h-3" /> Confirm
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteKey(null)}
            aria-label="Cancel delete"
            className="p-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px]"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setConfirmDeleteKey(key)}
        aria-label={`Delete ${label}`}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-[11px] font-medium hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
      >
        <Trash2 className="w-3 h-3" /> Delete
      </button>
    );
  };

  // Workspace Hub Operations
  const ensureWorkspaceToken = async (): Promise<string> => {
    if (workspaceToken) return workspaceToken;
    return connectWorkspace();
  };

  const handleLoadGmail = async () => {
    setWorkspaceBusy(true);
    setWorkspaceErr(null);
    try {
      const token = await ensureWorkspaceToken();
      const items = await listRecentGmailMessages(token, 8);
      setGmailList(items);
    } catch (err: any) {
      setWorkspaceErr(err?.message || 'Could not load Gmail messages.');
    } finally {
      setWorkspaceBusy(false);
    }
  };

  const handleLoadCalendar = async () => {
    setWorkspaceBusy(true);
    setWorkspaceErr(null);
    try {
      const token = await ensureWorkspaceToken();
      const items = await listUpcomingCalendarEvents(token, 10);
      setCalendarList(items);
    } catch (err: any) {
      setWorkspaceErr(err?.message || 'Could not load Google Calendar events.');
    } finally {
      setWorkspaceBusy(false);
    }
  };

  const handleLoadChat = async () => {
    setWorkspaceBusy(true);
    setWorkspaceErr(null);
    try {
      const token = await ensureWorkspaceToken();
      const spaces = await listGoogleChatSpaces(token);
      setChatSpaces(spaces);
      if (spaces.length > 0) {
        const first = spaces[0].name;
        setSelectedSpace(first);
        const msgs = await listSpaceMessages(token, first);
        setChatMessages(msgs);
      }
    } catch (err: any) {
      setWorkspaceErr(err?.message || 'Could not load Google Chat spaces.');
    } finally {
      setWorkspaceBusy(false);
    }
  };

  const handleAiReplyToEmail = async (mail: GmailSummary) => {
    setAiDraftingEmail(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/ai/draft-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          mode: 'email_reply',
          context: { from: mail.from, subject: mail.subject, snippet: mail.snippet },
        }),
      });
      const { isJson, data } = await safeReadJsonResponse<{ draft?: string; error?: string }>(res);
      if (!isJson || !res.ok || !data?.draft) {
        throw new Error(data?.error || 'AI email draft endpoint is unavailable on static hosting.');
      }
      const addrMatch = mail.from.match(/<([^>]+)>/);
      setEmailDraft({
        to: addrMatch ? addrMatch[1] : mail.from,
        subject: mail.subject.startsWith('Re:') ? mail.subject : `Re: ${mail.subject}`,
        body: data.draft,
      });
    } catch (err: any) {
      setWorkspaceErr(err?.message || 'AI email draft failed.');
    } finally {
      setAiDraftingEmail(false);
    }
  };

  const requestSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailDraft.to.trim() || !emailDraft.subject.trim() || !emailDraft.body.trim()) return;
    setPendingConfirm({
      title: 'Send Email via Gmail?',
      description: 'This will send an external email directly from your connected Google account.',
      details: [
        `To: ${emailDraft.to}`,
        `Subject: ${emailDraft.subject}`,
        `Preview: ${emailDraft.body.slice(0, 120)}${emailDraft.body.length > 120 ? '...' : ''}`,
      ],
      confirmLabel: 'Send Email',
      action: async () => {
        const token = await ensureWorkspaceToken();
        await sendGmailMessage(token, emailDraft.to, emailDraft.subject, emailDraft.body);
        setEmailDraft({ to: '', subject: '', body: '' });
        setBanner({ type: 'ok', text: `Email sent via Gmail to ${emailDraft.to}.` });
      },
    });
  };

  const requestScheduleEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventDraft.summary.trim()) return;
    const startIso = `${eventDraft.date}T${eventDraft.startTime}:00+05:30`;
    const startMs = new Date(startIso).getTime();
    const endDate = new Date(startMs + eventDraft.durationMins * 60000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const istOffset = new Date(endDate.getTime() + 330 * 60000);
    const endIso = `${istOffset.getUTCFullYear()}-${pad(istOffset.getUTCMonth() + 1)}-${pad(
      istOffset.getUTCDate()
    )}T${pad(istOffset.getUTCHours())}:${pad(istOffset.getUTCMinutes())}:00+05:30`;

    setPendingConfirm({
      title: 'Schedule Google Calendar Event?',
      description: 'This will create a live event on your primary Google Calendar (Asia/Kolkata).',
      details: [
        `Event: ${eventDraft.summary}`,
        `Start: ${eventDraft.date} ${eventDraft.startTime} IST (${eventDraft.durationMins} mins)`,
        ...(eventDraft.attendeeEmail ? [`Attendee: ${eventDraft.attendeeEmail}`] : []),
      ],
      confirmLabel: 'Schedule Event',
      action: async () => {
        const token = await ensureWorkspaceToken();
        const created = await createCalendarEvent(token, {
          summary: eventDraft.summary,
          description: eventDraft.description,
          startIso,
          endIso,
          attendeeEmail: eventDraft.attendeeEmail.trim() || undefined,
        });
        setCalendarList((prev) => [created, ...prev]);
        setBanner({ type: 'ok', text: `Scheduled Calendar event "${created.summary}".` });
      },
    });
  };

  const requestSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpace || !chatDraft.trim()) return;
    const spaceLabel =
      chatSpaces.find((s) => s.name === selectedSpace)?.displayName || selectedSpace;
    setPendingConfirm({
      title: 'Post Message to Google Chat?',
      description: 'This will publish a message into the selected Google Chat space.',
      details: [
        `Space: ${spaceLabel}`,
        `Message: ${chatDraft.slice(0, 140)}${chatDraft.length > 140 ? '...' : ''}`,
      ],
      confirmLabel: 'Post Message',
      action: async () => {
        const token = await ensureWorkspaceToken();
        await sendGoogleChatMessage(token, selectedSpace, chatDraft.trim());
        setChatDraft('');
        const msgs = await listSpaceMessages(token, selectedSpace);
        setChatMessages(msgs);
        setBanner({ type: 'ok', text: `Posted update to ${spaceLabel}.` });
      },
    });
  };

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'catalog', label: 'Services & Catalog', icon: <Layers className="w-4 h-4" /> },
    { id: 'leads', label: 'Quotations & Leads', icon: <Inbox className="w-4 h-4" /> },
    { id: 'projects', label: 'Projects & Milestones', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'commercial', label: 'Quotes & Invoices', icon: <FileText className="w-4 h-4" /> },
    { id: 'support', label: 'Support Requests', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'cms', label: 'CMS & Audit Logs', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'admins', label: 'Manage Admins', icon: <Users className="w-4 h-4" /> },
    { id: 'workspace', label: 'Google Workspace', icon: <Mail className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D] p-5">
        <div className="space-y-6">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="font-display text-xl font-extrabold tracking-tight"
            >
              GrowMore
            </button>
            <p className="mt-1 font-mono text-[11px] text-[#777F89]">
              Operations Hub · {sessionUser.role}
            </p>
          </div>

          <nav aria-label="Admin sections" className="space-y-1">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                    active
                      ? 'gm-accent-bg'
                      : 'text-[#4B5563] dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4 pt-4 border-t border-neutral-200 dark:border-neutral-800">
          <div className="text-xs text-[#777F89] truncate">{sessionUser.email}</div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex-1 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('/');
              }}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Strip with Top-Right Theme Controls */}
        <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D] px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold">
              {navItems.find((i) => i.id === section)?.label}
            </h1>
            <p className="text-xs text-[#777F89]">
              {siteSettings.companyName} Internal Operations · INR / Asia/Kolkata (IST)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 lg:hidden">
              <select
                aria-label="Select dashboard section"
                value={section}
                onChange={(e) => setSection(e.target.value as AdminSection)}
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-xs"
              >
                {navItems.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium"
              >
                Site
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSection('workspace')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Mail className="w-3.5 h-3.5" />
              {workspaceToken ? 'Workspace Connected' : 'Connect Google Workspace'}
            </button>

            {/* Top-Right Theme Controls */}
            <div className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleLightDark}
                aria-label={
                  resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
                }
                data-testid="admin-theme-mode-toggle"
                className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#20252B] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-[#4B5563]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen((p) => !p)}
                aria-label="Choose accent color theme"
                data-testid="admin-accent-palette-toggle"
                className="relative p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#20252B] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <Palette className="w-4 h-4" />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#16191D]"
                  style={{ backgroundColor: activePreset.swatch }}
                />
              </button>

              {paletteOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-11 w-52 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1B1F24] shadow-xl p-2 z-50 space-y-0.5"
                >
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#777F89]">
                    Accent Theme
                  </p>
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setAccent(preset.id);
                        setPaletteOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium ${
                        preset.id === accent
                          ? 'bg-neutral-100 dark:bg-neutral-800 font-semibold'
                          : 'hover:bg-neutral-100/70 dark:hover:bg-neutral-800/60'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: preset.swatch }}
                        />
                        {preset.label}
                      </span>
                      {preset.id === accent && <Check className="w-3.5 h-3.5 gm-accent-text" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 space-y-6 max-w-6xl w-full mx-auto">
          {(permissionWarning || catalogWarning) && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-4"
            >
              <span>{permissionWarning || catalogWarning}</span>
              <button
                type="button"
                onClick={() => {
                  setPermissionWarning(null);
                  dismissCatalogWarning();
                }}
                className="font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {banner && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-4 ${
                banner.type === 'ok'
                  ? 'gm-accent-border gm-accent-soft text-[#101214] dark:text-[#F8FAFC]'
                  : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
              }`}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="text-xs font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5">
                  <p className="text-xs font-medium text-[#777F89]">Verified Revenue</p>
                  <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
                    {formatCurrency(verifiedRevenueTotal, 'INR')}
                  </p>
                  <p className="mt-1 text-xs text-[#777F89]">Calculated from verified payments</p>
                </div>
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5">
                  <p className="text-xs font-medium text-[#777F89]">Outstanding Receivables</p>
                  <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
                    {formatCurrency(outstandingBalanceTotal, 'INR')}
                  </p>
                  <p className="mt-1 text-xs text-[#777F89]">
                    Across {invoices.length} invoice(s)
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5">
                  <p className="text-xs font-medium text-[#777F89]">Active Leads</p>
                  <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
                    {leads.filter((l) => l.status !== 'Converted' && l.status !== 'Lost').length}
                  </p>
                  <p className="mt-1 text-xs text-[#777F89]">{leads.length} total inquiries</p>
                </div>
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5">
                  <p className="text-xs font-medium text-[#777F89]">Active Projects</p>
                  <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
                    {projects.filter((p) => p.status !== 'Completed').length}
                  </p>
                  <p className="mt-1 text-xs text-[#777F89]">
                    {supportRequests.filter((s) => s.status !== 'Resolved').length} open support tickets
                  </p>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold">Recent Quotations & Leads</h2>
                    <button
                      type="button"
                      onClick={() => setSection('leads')}
                      className="text-xs font-semibold text-[#3B82F6] hover:underline"
                    >
                      Open Pipeline
                    </button>
                  </div>
                  <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {leads.slice(0, 4).map((lead) => (
                      <div key={lead.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {lead.contactName} · {lead.companyName || lead.division}
                          </p>
                          <p className="text-xs text-[#777F89] font-mono">
                            {lead.referenceNumber} · {lead.estimatedCost || lead.budgetRange}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#4B5563] dark:text-neutral-300 shrink-0">
                          {lead.status}
                        </span>
                      </div>
                    ))}
                    {leads.length === 0 && (
                      <p className="py-4 text-xs text-[#777F89]">
                        No public quotation requests submitted yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold">Active Delivery Projects</h2>
                    <button
                      type="button"
                      onClick={() => setSection('projects')}
                      className="text-xs font-semibold text-[#3B82F6] hover:underline"
                    >
                      Manage Delivery
                    </button>
                  </div>
                  <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {projects.slice(0, 4).map((proj) => (
                      <div key={proj.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{proj.name}</p>
                          <p className="text-xs text-[#777F89]">
                            {proj.clientName} · {proj.division} · {proj.status}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold tabular-nums shrink-0">
                          {proj.progressPercent}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SERVICES, PORTFOLIO, PACKAGES, INDUSTRIES, FAQS & INSIGHTS CATALOG */}
          {section === 'catalog' && (
            <AdminCatalogManager
              uid={sessionUser.uid}
              email={sessionUser.email}
              cmsEntries={cmsEntries}
              onBanner={setBanner}
            />
          )}

          {/* QUOTATIONS & LEADS PIPELINE (Firestore `quotations` real-time) */}
          {section === 'leads' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold">
                    Incoming Quotations & Leads ({leads.length})
                  </h2>
                  <button
                    type="button"
                    onClick={loadServerLeads}
                    disabled={leadsLoading}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B82F6]"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${leadsLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="search"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Search ref, name, service..."
                    className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <select
                    value={leadFilter}
                    onChange={(e) => setLeadFilter(e.target.value)}
                    className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  >
                    <option value="ALL">All Statuses</option>
                    {QUOTATION_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                  {filteredLeads.map((lead) => {
                    const active = lead.id === selectedLeadId;
                    return (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                          active
                            ? 'gm-accent-border gm-accent-soft'
                            : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-bold gm-accent-text">
                            {lead.referenceNumber}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[11px] font-semibold text-[#4B5563] dark:text-neutral-300">
                            {lead.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold truncate">{lead.contactName}</p>
                        <p className="text-xs text-[#777F89] truncate">
                          {lead.division} · {lead.service} · {lead.estimatedCost || lead.budgetRange}
                        </p>
                      </button>
                    );
                  })}
                  {filteredLeads.length === 0 && (
                    <p className="text-xs text-[#777F89] py-6 text-center">
                      No matching quotation inquiries found yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-5">
                {selectedLead ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
                      <div>
                        <p className="font-mono text-xs gm-accent-text">
                          {selectedLead.referenceNumber} · {selectedLead.source}
                        </p>
                        <h3 className="mt-1 font-display text-xl font-bold">
                          {selectedLead.contactName}{' '}
                          {selectedLead.companyName ? `— ${selectedLead.companyName}` : ''}
                        </h3>
                        <p className="mt-1 text-xs text-[#777F89]">
                          {selectedLead.contactEmail} · {selectedLead.contactPhone || 'No phone'} ·{' '}
                          {formatISTDateTime(selectedLead.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {selectedLead.contactPhone && (
                          <a
                            href={formatWhatsAppUrl(
                              selectedLead.contactPhone,
                              `Hello ${selectedLead.contactName}, thank you for submitting quotation request ${selectedLead.referenceNumber} for ${selectedLead.service} with ${siteSettings.companyName}.`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-xs font-semibold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp Client
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleTriageLead(selectedLead)}
                          disabled={triageLoading}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <Sparkles className="w-3.5 h-3.5 gm-accent-text" />
                          {triageLoading ? 'Analyzing...' : 'AI Triage'}
                        </button>
                        {selectedLead.status !== 'Converted' && (
                          <button
                            type="button"
                            data-testid="convert-to-project-btn"
                            onClick={() => openConvertLeadModal(selectedLead)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Convert to Project
                          </button>
                        )}
                        {renderInlineDelete(
                          `lead:${selectedLead.id}`,
                          selectedLead.referenceNumber,
                          () => handleDeleteLead(selectedLead)
                        )}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 text-xs">
                      <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-3">
                        <span className="text-[#777F89]">Category & Service</span>
                        <p className="mt-1 font-semibold">
                          {selectedLead.division} · {selectedLead.service}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-3">
                        <span className="text-[#777F89]">Estimated Cost & Timeline</span>
                        <p className="mt-1 font-semibold">
                          {selectedLead.estimatedCost || selectedLead.budgetRange} ·{' '}
                          {selectedLead.timeline}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-sm">
                      <p className="text-xs font-semibold text-[#777F89]">Project Brief</p>
                      <p className="text-[#4B5563] dark:text-neutral-200 leading-relaxed">
                        {selectedLead.summary}
                      </p>
                      {selectedLead.objectives && (
                        <p className="text-xs text-[#777F89] pt-1">
                          Objectives: {selectedLead.objectives}
                        </p>
                      )}
                      {selectedLead.aiSummary && (
                        <p className="text-xs gm-accent-text pt-1">
                          Auto-Summary: {selectedLead.aiSummary}
                        </p>
                      )}
                    </div>

                    {triageByLead[selectedLead.id] && (
                      <div className="rounded-xl border gm-accent-border gm-accent-soft p-4 space-y-2 text-xs">
                        <p className="font-bold">
                          AI Triage: {triageByLead[selectedLead.id].priority} Priority · Suggested Lead:{' '}
                          {triageByLead[selectedLead.id].recommendedOwnerRole}
                        </p>
                        <p className="text-[#4B5563] dark:text-neutral-200">
                          {triageByLead[selectedLead.id].qualificationSummary}
                        </p>
                        <ul className="list-disc pl-4 space-y-1">
                          {triageByLead[selectedLead.id].discoveryQuestions?.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                      <div>
                        <label className="block text-xs font-medium mb-1">Pipeline Status</label>
                        <select
                          value={selectedLead.status}
                          onChange={(e) =>
                            handleUpdateLead(selectedLead.id, {
                              status: e.target.value as LeadStatus,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                        >
                          {QUOTATION_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Owner</label>
                        <input
                          key={`owner-${selectedLead.id}`}
                          type="text"
                          defaultValue={selectedLead.assignedTo}
                          onBlur={(e) => {
                            if (e.target.value !== selectedLead.assignedTo) {
                              void handleUpdateLead(selectedLead.id, { assignedTo: e.target.value });
                            }
                          }}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Follow-up Date</label>
                        <input
                          type="date"
                          value={selectedLead.followUpDate || ''}
                          onChange={(e) =>
                            handleUpdateLead(selectedLead.id, { followUpDate: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Internal Notes (Never visible to clients)
                      </label>
                      <textarea
                        key={`notes-${selectedLead.id}`}
                        rows={3}
                        defaultValue={selectedLead.internalNotes}
                        onBlur={(e) => {
                          if (e.target.value !== selectedLead.internalNotes) {
                            void handleUpdateLead(selectedLead.id, {
                              internalNotes: e.target.value,
                            });
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-[#777F89]">
                    Select a quotation inquiry from the left list to view client details, reply on WhatsApp, or update pipeline status.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* PROJECTS, MILESTONES, APPROVALS & MESSAGES */}
          {section === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <select
                    aria-label="Select active project"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B]"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.progressPercent}%)
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewProjectForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  New Project
                </button>
              </div>

              {showNewProjectForm && (
                <form
                  onSubmit={handleCreateProject}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 grid sm:grid-cols-2 gap-4"
                >
                  <input
                    required
                    placeholder="Project Name"
                    value={newProject.name}
                    onChange={(e) => setNewProject((p) => ({ ...p, name: e.target.value }))}
                    className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <input
                    required
                    placeholder="Client Name"
                    value={newProject.clientName}
                    onChange={(e) => setNewProject((p) => ({ ...p, clientName: e.target.value }))}
                    className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <input
                    placeholder="Client Company"
                    value={newProject.clientCompany}
                    onChange={(e) => setNewProject((p) => ({ ...p, clientCompany: e.target.value }))}
                    className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <select
                    value={newProject.division}
                    onChange={(e) => setNewProject((p) => ({ ...p, division: e.target.value }))}
                    className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  >
                    {(divisions.length > 0 ? divisions : SERVICE_DIVISIONS).map((d) => (
                      <option key={d.slug} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Client Firebase UID (optional, defaults to owner)"
                    value={newProject.clientId}
                    onChange={(e) => setNewProject((p) => ({ ...p, clientId: e.target.value }))}
                    className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <input
                    type="date"
                    value={newProject.targetDate}
                    onChange={(e) => setNewProject((p) => ({ ...p, targetDate: e.target.value }))}
                    className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Project scope summary..."
                    value={newProject.scope}
                    onChange={(e) => setNewProject((p) => ({ ...p, scope: e.target.value }))}
                    className="sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewProjectForm(false)}
                      className="px-4 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold rounded-lg gm-btn-primary"
                    >
                      Create Project
                    </button>
                  </div>
                </form>
              )}

              {activeProject && (
                <div className="grid lg:grid-cols-12 gap-6">
                  {/* Milestones */}
                  <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold">{activeProject.name}</h3>
                        <p className="text-xs text-[#777F89]">
                          {activeProject.clientName} · {activeProject.division} · Progress{' '}
                          <span className="font-mono font-bold tabular-nums">
                            {activeProject.progressPercent}%
                          </span>
                        </p>
                      </div>
                      {renderInlineDelete(`proj:${activeProject.id}`, activeProject.name, () =>
                        handleDeleteProject(activeProject)
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {milestones.map((ms) => (
                        <div
                          key={ms.id}
                          className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-xs font-mono gm-accent-text">
                              {ms.stage} · Due {ms.targetDate}
                            </p>
                            <p className="text-sm font-semibold">{ms.title}</p>
                            {ms.description && (
                              <p className="text-xs text-[#777F89] mt-0.5">{ms.description}</p>
                            )}
                          </div>
                          <select
                            value={ms.status}
                            onChange={(e) =>
                              handleMilestoneStatusChange(
                                ms,
                                e.target.value as MilestoneRecord['status']
                              )
                            }
                            className="px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Approvals & Messages */}
                  <div className="lg:col-span-5 space-y-6">
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-4">
                      <h3 className="font-display text-base font-bold">Deliverable Approvals</h3>
                      <div className="space-y-2">
                        {approvals.map((ap) => (
                          <div
                            key={ap.id}
                            className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold">
                              <span className="truncate">
                                {ap.title} ({ap.version})
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="gm-accent-text">{ap.status}</span>
                                {renderInlineDelete(`apr:${ap.id}`, ap.title, () =>
                                  handleDeleteApproval(ap)
                                )}
                              </div>
                            </div>
                            <p className="text-[#777F89]">{ap.deliverableType}</p>
                            {ap.clientComment && (
                              <p className="text-[#4B5563] dark:text-neutral-300">
                                Client note: {ap.clientComment}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleCreateApproval} className="space-y-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                        <p className="text-xs font-semibold">Request New Client Sign-Off</p>
                        <input
                          required
                          placeholder="Deliverable title"
                          value={newApproval.title}
                          onChange={(e) =>
                            setNewApproval((a) => ({ ...a, title: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            placeholder="Type (UI/UX, Video, Copy)"
                            value={newApproval.deliverableType}
                            onChange={(e) =>
                              setNewApproval((a) => ({ ...a, deliverableType: e.target.value }))
                            }
                            className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                          />
                          <input
                            placeholder="Version (v1.0)"
                            value={newApproval.version}
                            onChange={(e) =>
                              setNewApproval((a) => ({ ...a, version: e.target.value }))
                            }
                            className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                        >
                          Submit for Client Approval
                        </button>
                      </form>
                    </div>

                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-4">
                      <h3 className="font-display text-base font-bold">Project Messages</h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {messages.map((m) => (
                          <div
                            key={m.id}
                            className="rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold">{m.senderName}</span>
                              <span className="font-mono text-[10px] text-[#777F89]">
                                {m.visibility === 'internal' ? 'Internal Note' : 'Client Visible'}
                              </span>
                            </div>
                            <p className="text-[#4B5563] dark:text-neutral-300">{m.content}</p>
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleSendProjectMessage} className="space-y-2">
                        <div className="flex items-center gap-2 text-xs">
                          <label className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              checked={msgVisibility === 'client'}
                              onChange={() => setMsgVisibility('client')}
                            />
                            Client Visible
                          </label>
                          <label className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              checked={msgVisibility === 'internal'}
                              onChange={() => setMsgVisibility('internal')}
                            />
                            Internal Only
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <input
                            value={msgText}
                            onChange={(e) => setMsgText(e.target.value)}
                            placeholder="Write project update..."
                            className="flex-1 px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                          />
                          <button
                            type="submit"
                            className="px-3.5 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                          >
                            Send
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* COMMERCIAL: QUOTES, INVOICES & PAYMENTS */}
          {section === 'commercial' && (
            <div className="space-y-6">
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Create Quotation */}
                <form
                  onSubmit={handleCreateQuotation}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4"
                >
                  <h2 className="font-display text-base font-bold">
                    Create INR Quotation (Configurable GST)
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <select
                      value={quoteForm.projectId}
                      onChange={(e) => {
                        const proj = projects.find((p) => p.id === e.target.value);
                        setQuoteForm((q) => ({
                          ...q,
                          projectId: e.target.value,
                          clientId: proj?.clientId || q.clientId,
                        }));
                      }}
                      className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    >
                      <option value="">Select Project</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      placeholder="Quotation Title"
                      value={quoteForm.title}
                      onChange={(e) => setQuoteForm((q) => ({ ...q, title: e.target.value }))}
                      className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                  </div>

                  {/* Line Items */}
                  <div className="space-y-2">
                    {quoteForm.items.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2">
                        <input
                          className="col-span-6 px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                          value={item.description}
                          onChange={(e) => {
                            const items = [...quoteForm.items];
                            items[idx].description = e.target.value;
                            setQuoteForm((q) => ({ ...q, items }));
                          }}
                          placeholder="Line item"
                        />
                        <input
                          type="number"
                          min={1}
                          className="col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] tabular-nums"
                          value={item.quantity}
                          onChange={(e) => {
                            const items = [...quoteForm.items];
                            items[idx].quantity = Number(e.target.value) || 1;
                            setQuoteForm((q) => ({ ...q, items }));
                          }}
                        />
                        <input
                          type="number"
                          min={0}
                          className="col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] tabular-nums"
                          value={item.rate}
                          onChange={(e) => {
                            const items = [...quoteForm.items];
                            items[idx].rate = Number(e.target.value) || 0;
                            setQuoteForm((q) => ({ ...q, items }));
                          }}
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setQuoteForm((q) => ({
                          ...q,
                          items: [...q.items, { description: 'Implementation Sprint', quantity: 1, rate: 50000 }],
                        }))
                      }
                      className="text-xs font-semibold text-[#3B82F6]"
                    >
                      + Add Line Item
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs items-center">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={quoteForm.gstApplicable}
                        onChange={(e) =>
                          setQuoteForm((q) => ({ ...q, gstApplicable: e.target.checked }))
                        }
                      />
                      Apply GST (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!quoteForm.gstApplicable}
                      value={quoteForm.taxRatePercent}
                      onChange={(e) =>
                        setQuoteForm((q) => ({ ...q, taxRatePercent: Number(e.target.value) || 0 }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Discount ₹"
                      value={quoteForm.discountAmount}
                      onChange={(e) =>
                        setQuoteForm((q) => ({ ...q, discountAmount: Number(e.target.value) || 0 }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] tabular-nums"
                    />
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={aiProposalBrief}
                      onChange={(e) => setAiProposalBrief(e.target.value)}
                      placeholder="Brief for AI scope estimate..."
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                    <button
                      type="button"
                      onClick={handleAiDraftScope}
                      disabled={aiDraftingScope}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5 gm-accent-text" />
                      {aiDraftingScope ? 'Drafting...' : 'AI Draft Scope'}
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    value={quoteForm.terms}
                    onChange={(e) => setQuoteForm((q) => ({ ...q, terms: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />

                  <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-3 flex items-center justify-between text-xs">
                    <span>
                      Subtotal {formatCurrency(quotePreview.subtotal, 'INR')} · Tax{' '}
                      {formatCurrency(quotePreview.taxAmount, 'INR')}
                    </span>
                    <span className="font-mono font-bold text-sm tabular-nums">
                      Total: {formatCurrency(quotePreview.totalAmount, 'INR')}
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
                  >
                    Create & Send Quotation
                  </button>
                </form>

                {/* Record Payment */}
                <form
                  onSubmit={handleRecordPayment}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4"
                >
                  <h2 className="font-display text-base font-bold">
                    Record Verified Payment Against Invoice
                  </h2>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Invoice</label>
                      <select
                        value={paymentForm.invoiceId}
                        onChange={(e) => {
                          const inv = invoices.find((i) => i.id === e.target.value);
                          setPaymentForm((p) => ({
                            ...p,
                            invoiceId: e.target.value,
                            amount: inv ? Math.max(0, inv.totalAmount - inv.paidAmount) : 0,
                          }));
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      >
                        {invoices.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.invoiceNumber} — {inv.status} (Due:{' '}
                            {formatCurrency(Math.max(0, inv.totalAmount - inv.paidAmount), inv.currency)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Amount (INR)</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={paymentForm.amount}
                          onChange={(e) =>
                            setPaymentForm((p) => ({ ...p, amount: Number(e.target.value) || 0 }))
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Method</label>
                        <select
                          value={paymentForm.method}
                          onChange={(e) =>
                            setPaymentForm((p) => ({
                              ...p,
                              method: e.target.value as PaymentRecord['method'],
                            }))
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                        >
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="UPI">UPI</option>
                          <option value="Razorpay">Razorpay</option>
                          <option value="Cheque">Cheque</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        placeholder="Gateway / UTR Reference"
                        value={paymentForm.gatewayReference}
                        onChange={(e) =>
                          setPaymentForm((p) => ({ ...p, gatewayReference: e.target.value }))
                        }
                        className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      />
                      <input
                        type="date"
                        value={paymentForm.paidAt}
                        onChange={(e) => setPaymentForm((p) => ({ ...p, paidAt: e.target.value }))}
                        className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
                  >
                    Record Verified Payment
                  </button>

                  <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#777F89]">
                        Website Quotation Requests ({firestoreLeadQuotes.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSection('leads')}
                        className="text-[11px] font-semibold text-[#3B82F6] hover:underline"
                      >
                        Manage All
                      </button>
                    </div>
                    {firestoreLeadQuotes.slice(0, 4).map((lq) => (
                      <div
                        key={lq.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">
                            {lq.referenceNumber} · {lq.contactName} ({lq.service})
                          </p>
                          <p className="text-[#777F89] truncate">
                            {lq.estimatedCost || lq.budgetRange} · Status: {lq.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLeadId(lq.id);
                            setSection('leads');
                          }}
                          className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 font-semibold shrink-0"
                        >
                          Inspect
                        </button>
                      </div>
                    ))}
                    {firestoreLeadQuotes.length === 0 && (
                      <p className="text-xs text-[#777F89]">No public quotation requests yet.</p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                    <h3 className="text-xs font-bold text-[#777F89]">Commercial GST Quotations</h3>
                    {quotations.map((q) => (
                      <div
                        key={q.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">
                            {q.quoteNumber || q.id} · {q.title || 'Commercial Quotation'}
                          </p>
                          <p className="text-[#777F89] tabular-nums">
                            {formatCurrency(q.totalAmount ?? 0, q.currency || 'INR')} · {q.status}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleConvertQuoteToInvoice(q)}
                            className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 font-semibold"
                          >
                            Issue Invoice
                          </button>
                          {renderInlineDelete(`quote:${q.id}`, q.quoteNumber || q.id, () =>
                            handleDeleteQuotation(q)
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                    <h3 className="text-xs font-bold text-[#777F89]">Issued Invoices</h3>
                    {invoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">
                            {inv.invoiceNumber} · {inv.title}
                          </p>
                          <p className="text-[#777F89] tabular-nums">
                            {formatCurrency(inv.totalAmount, inv.currency)} · Paid{' '}
                            {formatCurrency(inv.paidAmount, inv.currency)} · {inv.status}
                          </p>
                        </div>
                        {renderInlineDelete(`inv:${inv.id}`, inv.invoiceNumber, () =>
                          handleDeleteInvoice(inv)
                        )}
                      </div>
                    ))}
                    {invoices.length === 0 && (
                      <p className="text-xs text-[#777F89]">No invoices issued yet.</p>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* SUPPORT REQUESTS */}
          {section === 'support' && (
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
              <h2 className="font-display text-base font-bold">Client Support Requests</h2>
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {supportRequests.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="py-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{ticket.subject}</p>
                      <p className="text-xs text-[#777F89]">
                        {ticket.category} · {ticket.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={ticket.status}
                        onChange={(e) =>
                          handleSupportStatus(
                            ticket,
                            e.target.value as SupportRequestRecord['status']
                          )
                        }
                        className="px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      {renderInlineDelete(`sup:${ticket.id}`, ticket.subject, () =>
                        handleDeleteSupportRequest(ticket)
                      )}
                    </div>
                  </div>
                ))}
                {supportRequests.length === 0 && (
                  <p className="text-sm text-[#777F89] py-4">No client support requests yet.</p>
                )}
              </div>
            </div>
          )}

          {/* CMS & AUDIT LOGS */}
          {section === 'cms' && (
            <div className="space-y-6">
              <div className="rounded-xl border gm-accent-border gm-accent-soft p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold">
                    Looking for Global Branding, Hero, Contact Details, WhatsApp, or Service Cover Images?
                  </p>
                  <p className="text-xs text-[#4B5563] dark:text-neutral-300">
                    All website-wide visuals, 18+ service offerings, pricing ranges, and global settings live in the full Live CMS Manager.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSection('catalog')}
                  className="px-3.5 py-2 rounded-lg gm-btn-primary text-xs font-semibold shrink-0"
                >
                  Open Global & Service CMS
                </button>
              </div>
              <div className="grid lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveCms}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4"
              >
                <h2 className="font-display text-base font-bold">Website CMS Content Editor</h2>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={cmsForm.slug}
                    onChange={(e) => setCmsForm((c) => ({ ...c, slug: e.target.value }))}
                    placeholder="Slug (e.g. hero-headline)"
                    className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                  <input
                    required
                    value={cmsForm.section}
                    onChange={(e) => setCmsForm((c) => ({ ...c, section: e.target.value }))}
                    placeholder="Section"
                    className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
                <input
                  required
                  value={cmsForm.title}
                  onChange={(e) => setCmsForm((c) => ({ ...c, title: e.target.value }))}
                  placeholder="Title"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
                <input
                  value={cmsForm.subtitle}
                  onChange={(e) => setCmsForm((c) => ({ ...c, subtitle: e.target.value }))}
                  placeholder="Subtitle"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
                <textarea
                  rows={3}
                  value={cmsForm.body}
                  onChange={(e) => setCmsForm((c) => ({ ...c, body: e.target.value }))}
                  placeholder="Body copy..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={cmsForm.published}
                    onChange={(e) => setCmsForm((c) => ({ ...c, published: e.target.checked }))}
                  />
                  Published on public site
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
                >
                  Save CMS Entry
                </button>
                <div className="text-xs text-[#777F89] pt-2">
                  Stored entries: {cmsEntries.map((c) => c.slug).join(', ') || 'None yet'}
                </div>
              </form>

              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
                <h2 className="font-display text-base font-bold">Immutable Audit Logs</h2>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-bold">{log.action}</span>
                        <span className="gm-accent-text">{log.outcome}</span>
                      </div>
                      <p className="text-[#777F89]">
                        {log.actorEmail || log.actorUid} · {log.entity}/{log.entityId}
                      </p>
                      {log.details && <p>{log.details}</p>}
                    </div>
                  ))}
                  {auditLogs.length === 0 && (
                    <p className="text-xs text-[#777F89]">
                      {isSuperAdmin
                        ? 'No audit log entries recorded yet.'
                        : 'Audit log listing is restricted to SUPER_ADMIN.'}
                    </p>
                  )}
                </div>
              </div>
            </div>
            </div>
          )}

          {/* MANAGE ADMINS */}
          {section === 'admins' && sessionUser && (
            <AdminManagersPanel
              admins={adminsList}
              currentUser={{
                uid: sessionUser.uid,
                email: sessionUser.email,
                role: sessionUser.role,
              }}
              onBanner={setBanner}
            />
          )}

          {/* GOOGLE WORKSPACE HUB */}
          {section === 'workspace' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold">
                    Google Workspace Hub (Gmail, Calendar, Chat)
                  </h2>
                  <p className="text-xs text-[#777F89]">
                    OAuth access tokens stay strictly in memory. External actions require confirmation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setWorkspaceErr(null);
                    try {
                      await connectWorkspace();
                      setBanner({ type: 'ok', text: 'Google Workspace permissions connected in memory.' });
                    } catch (err: any) {
                      setWorkspaceErr(err?.message || 'Workspace authorization cancelled.');
                    }
                  }}
                  className="px-4 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                >
                  {workspaceToken ? 'Reconnect Google Workspace' : 'Connect Google Workspace'}
                </button>
              </div>

              {workspaceErr && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300 space-y-2">
                  <p className="font-semibold">{workspaceErr}</p>
                  <p>
                    Note: Google Chat API requires a Business/Enterprise Google Workspace account and one-time Chat app setup in Google Cloud Console:{' '}
                    <a
                      href={CHAT_CONFIG_CONSOLE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-semibold"
                    >
                      Open Google Chat API Console
                    </a>
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
                {(
                  [
                    { id: 'gmail', label: 'Gmail Inbox & Compose', icon: <Mail className="w-3.5 h-3.5" /> },
                    { id: 'calendar', label: 'Google Calendar', icon: <Calendar className="w-3.5 h-3.5" /> },
                    { id: 'chat', label: 'Google Chat Spaces', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWorkspaceTab(t.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${
                      workspaceTab === t.id
                        ? 'gm-accent-bg'
                        : 'border border-neutral-200 dark:border-neutral-700'
                    }`}
                  >
                    {t.icon}
                    {t.label}
                  </button>
                ))}
              </div>

              {workspaceTab === 'gmail' && (
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold">Recent Messages</h3>
                      <button
                        type="button"
                        onClick={handleLoadGmail}
                        disabled={workspaceBusy}
                        className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold"
                      >
                        {workspaceBusy ? 'Loading...' : 'Load Inbox'}
                      </button>
                    </div>
                    <div className="space-y-2.5 max-h-96 overflow-y-auto">
                      {gmailList.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 text-xs space-y-1.5"
                        >
                          <p className="font-semibold">{m.subject}</p>
                          <p className="text-[#777F89] truncate">{m.from}</p>
                          <p className="text-[#4B5563] dark:text-neutral-300 line-clamp-2">
                            {m.snippet}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleAiReplyToEmail(m)}
                            disabled={aiDraftingEmail}
                            className="inline-flex items-center gap-1 text-[#3B82F6] font-semibold"
                          >
                            <Sparkles className="w-3 h-3" />
                            {aiDraftingEmail ? 'Drafting...' : 'AI Draft Reply'}
                          </button>
                        </div>
                      ))}
                      {gmailList.length === 0 && (
                        <p className="text-xs text-[#777F89]">
                          Click "Load Inbox" to fetch recent Gmail threads.
                        </p>
                      )}
                    </div>
                  </div>

                  <form
                    onSubmit={requestSendEmail}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-3"
                  >
                    <h3 className="font-display text-sm font-bold">Compose & Send Email</h3>
                    <input
                      required
                      type="email"
                      placeholder="Recipient email"
                      value={emailDraft.to}
                      onChange={(e) => setEmailDraft((d) => ({ ...d, to: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                    <input
                      required
                      placeholder="Subject"
                      value={emailDraft.subject}
                      onChange={(e) => setEmailDraft((d) => ({ ...d, subject: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                    <textarea
                      required
                      rows={6}
                      placeholder="Email body..."
                      value={emailDraft.body}
                      onChange={(e) => setEmailDraft((d) => ({ ...d, body: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Review & Send Email
                    </button>
                  </form>
                </div>
              )}

              {workspaceTab === 'calendar' && (
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold">Upcoming Events</h3>
                      <button
                        type="button"
                        onClick={handleLoadCalendar}
                        disabled={workspaceBusy}
                        className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold"
                      >
                        {workspaceBusy ? 'Loading...' : 'Load Calendar'}
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {calendarList.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 text-xs space-y-1"
                        >
                          <p className="font-semibold">{ev.summary}</p>
                          <p className="text-[#777F89]">{formatISTDateTime(ev.start)}</p>
                        </div>
                      ))}
                      {calendarList.length === 0 && (
                        <p className="text-xs text-[#777F89]">
                          Click "Load Calendar" to inspect upcoming events.
                        </p>
                      )}
                    </div>
                  </div>

                  <form
                    onSubmit={requestScheduleEvent}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-3"
                  >
                    <h3 className="font-display text-sm font-bold">Schedule Discovery Call (IST)</h3>
                    <input
                      required
                      value={eventDraft.summary}
                      onChange={(e) => setEventDraft((ev) => ({ ...ev, summary: e.target.value }))}
                      placeholder="Event title"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                    <input
                      type="email"
                      value={eventDraft.attendeeEmail}
                      onChange={(e) =>
                        setEventDraft((ev) => ({ ...ev, attendeeEmail: e.target.value }))
                      }
                      placeholder="Client attendee email (optional)"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="date"
                        value={eventDraft.date}
                        onChange={(e) => setEventDraft((ev) => ({ ...ev, date: e.target.value }))}
                        className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      />
                      <input
                        type="time"
                        value={eventDraft.startTime}
                        onChange={(e) =>
                          setEventDraft((ev) => ({ ...ev, startTime: e.target.value }))
                        }
                        className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      />
                      <input
                        type="number"
                        min={15}
                        max={240}
                        value={eventDraft.durationMins}
                        onChange={(e) =>
                          setEventDraft((ev) => ({
                            ...ev,
                            durationMins: Number(e.target.value) || 30,
                          }))
                        }
                        className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={eventDraft.description}
                      onChange={(e) =>
                        setEventDraft((ev) => ({ ...ev, description: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                    >
                      Review & Schedule Event
                    </button>
                  </form>
                </div>
              )}

              {workspaceTab === 'chat' && (
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-bold">Google Chat Spaces</h3>
                      <p className="text-xs text-[#777F89]">
                        Requires Business/Enterprise Google Workspace + Chat App configured in Google Cloud Console.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadChat}
                      disabled={workspaceBusy}
                      className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold"
                    >
                      {workspaceBusy ? 'Loading...' : 'Load Chat Spaces'}
                    </button>
                  </div>

                  {chatSpaces.length > 0 && (
                    <div className="grid lg:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        {chatSpaces.map((sp) => (
                          <button
                            key={sp.name}
                            type="button"
                            onClick={async () => {
                              setSelectedSpace(sp.name);
                              const token = await ensureWorkspaceToken();
                              setChatMessages(await listSpaceMessages(token, sp.name));
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold border ${
                              selectedSpace === sp.name
                                ? 'gm-accent-border gm-accent-soft'
                                : 'border-neutral-200 dark:border-neutral-800'
                            }`}
                          >
                            {sp.displayName}
                          </button>
                        ))}
                      </div>
                      <div className="lg:col-span-2 space-y-3">
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {chatMessages.map((msg) => (
                            <div
                              key={msg.name}
                              className="rounded-lg bg-[#F8FAFC] dark:bg-[#101214] p-2.5 text-xs"
                            >
                              <span className="font-semibold">{msg.senderName}: </span>
                              <span>{msg.text}</span>
                            </div>
                          ))}
                        </div>
                        <form onSubmit={requestSendChat} className="flex gap-2">
                          <input
                            value={chatDraft}
                            onChange={(e) => setChatDraft(e.target.value)}
                            placeholder="Write message to Chat space..."
                            className="flex-1 px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                          >
                            Review & Post
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <ConfirmationDialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        details={pendingConfirm?.details}
        confirmLabel={pendingConfirm?.confirmLabel}
        loading={confirmRunning}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={async () => {
          if (!pendingConfirm) return;
          setConfirmRunning(true);
          setWorkspaceErr(null);
          try {
            await pendingConfirm.action();
            setPendingConfirm(null);
          } catch (err: any) {
            setWorkspaceErr(err?.message || 'Workspace action failed.');
            setPendingConfirm(null);
          } finally {
            setConfirmRunning(false);
          }
        }}
      />

      {/* Step 1: Convert Lead to Project Confirmation Modal */}
      {convertDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="convert-project-modal-title"
        >
          <form
            onSubmit={handleConfirmConvertProject}
            className="w-full max-w-xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono gm-accent-text">
                  Confirm Project Conversion · {convertDraft.lead.referenceNumber}
                </p>
                <h3
                  id="convert-project-modal-title"
                  className="font-display text-lg font-bold mt-0.5"
                >
                  Confirm & Convert Lead to Project
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConvertDraft(null)}
                aria-label="Close convert modal"
                className="p-1.5 rounded-lg text-[#777F89] hover:text-[#101214] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Project ID</label>
                <input
                  required
                  value={convertDraft.projectCode}
                  onChange={(e) =>
                    setConvertDraft((d) => (d ? { ...d, projectCode: e.target.value } : d))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <input
                  required
                  value={convertDraft.division}
                  onChange={(e) =>
                    setConvertDraft((d) => (d ? { ...d, division: e.target.value } : d))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Confirmed Project Title</label>
                <input
                  required
                  value={convertDraft.title}
                  onChange={(e) =>
                    setConvertDraft((d) => (d ? { ...d, title: e.target.value } : d))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Agreed Price (INR ₹)</label>
                <input
                  required
                  value={convertDraft.agreedPrice}
                  onChange={(e) =>
                    setConvertDraft((d) => (d ? { ...d, agreedPrice: e.target.value } : d))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Client Email</label>
                <input
                  required
                  type="email"
                  value={convertDraft.clientEmail}
                  onChange={(e) =>
                    setConvertDraft((d) => (d ? { ...d, clientEmail: e.target.value } : d))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Client WhatsApp / Phone</label>
                <input
                  value={convertDraft.clientPhone}
                  onChange={(e) =>
                    setConvertDraft((d) => (d ? { ...d, clientPhone: e.target.value } : d))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Start Date</label>
                  <input
                    type="date"
                    value={convertDraft.startDate}
                    onChange={(e) =>
                      setConvertDraft((d) => (d ? { ...d, startDate: e.target.value } : d))
                    }
                    className="w-full px-2 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Target Launch</label>
                  <input
                    type="date"
                    value={convertDraft.targetDate}
                    onChange={(e) =>
                      setConvertDraft((d) => (d ? { ...d, targetDate: e.target.value } : d))
                    }
                    className="w-full px-2 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Confirmed Scope Summary</label>
                <textarea
                  required
                  rows={3}
                  value={convertDraft.scope}
                  onChange={(e) =>
                    setConvertDraft((d) => (d ? { ...d, scope: e.target.value } : d))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConvertDraft(null)}
                className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={convertingProject}
                data-testid="confirm-convert-project-btn"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {convertingProject ? 'Creating Project...' : 'Confirm & Create Project'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Step 2: Client Onboarding Notification Suite Modal */}
      {convertedNotice && (() => {
        const waMsg = buildOnboardingWhatsAppMessage({
          companyName: siteSettings.companyName,
          clientName: convertedNotice.lead.contactName,
          projectCode: convertedNotice.projectCode,
          projectTitle: convertedNotice.title,
          division: convertedNotice.division,
          agreedPrice: convertedNotice.agreedPriceLabel,
          startDate: convertedNotice.startDate,
          targetDate: convertedNotice.targetDate,
          scope: convertedNotice.scope,
          contactPhone: siteSettings.contactPhone,
        });
        const waHref = formatWhatsAppUrl(
          convertedNotice.clientPhone || siteSettings.whatsappNumber,
          waMsg
        );
        const emailHtml = buildOnboardingEmailHtml({
          companyName: siteSettings.companyName,
          tagline: siteSettings.tagline,
          logoUrl: siteSettings.logoUrl,
          clientName: convertedNotice.lead.contactName,
          clientCompany: convertedNotice.lead.companyName,
          projectCode: convertedNotice.projectCode,
          projectTitle: convertedNotice.title,
          division: convertedNotice.division,
          agreedPrice: convertedNotice.agreedPriceLabel,
          startDate: convertedNotice.startDate,
          targetDate: convertedNotice.targetDate,
          scope: convertedNotice.scope,
          contactEmail: siteSettings.contactEmail,
          contactPhone: siteSettings.contactPhone,
        });
        const mailtoHref = `mailto:${encodeURIComponent(
          convertedNotice.clientEmail
        )}?subject=${encodeURIComponent(
          `Welcome to ${siteSettings.companyName} — Project ${convertedNotice.projectCode} Confirmed`
        )}&body=${encodeURIComponent(waMsg)}`;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="onboarding-suite-title"
          >
            <div className="w-full max-w-3xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 shadow-2xl space-y-5 my-8">
              <div className="flex items-start justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
                <div>
                  <p className="text-[11px] font-mono gm-accent-text">
                    Project Confirmed · {convertedNotice.projectCode}
                  </p>
                  <h3 id="onboarding-suite-title" className="font-display text-lg font-bold mt-0.5">
                    Client Onboarding Notification Suite
                  </h3>
                  <p className="text-xs text-[#777F89]">
                    Notify {convertedNotice.lead.contactName} via WhatsApp and send a branded HTML confirmation email.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConvertedNotice(null);
                    setSection('projects');
                  }}
                  aria-label="Go to Projects"
                  className="p-1.5 rounded-lg text-[#777F89] hover:text-[#101214] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {/* Option 1: WhatsApp Client */}
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#101214] p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                        <MessageCircle className="w-4 h-4" /> Option 1: WhatsApp Onboarding
                      </span>
                      <span className="font-mono text-[11px] text-[#777F89]">
                        {convertedNotice.clientPhone || siteSettings.whatsappNumber}
                      </span>
                    </div>
                    <pre className="whitespace-pre-wrap text-[11px] leading-relaxed text-[#4B5563] dark:text-neutral-300 bg-white dark:bg-[#16191D] rounded-lg p-3 border border-neutral-200 dark:border-neutral-800 max-h-56 overflow-y-auto font-sans">
                      {waMsg}
                    </pre>
                  </div>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    data-testid="onboarding-whatsapp-client-btn"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#065F46] hover:bg-[#047857] dark:bg-[#059669] dark:hover:bg-[#047857] text-white text-xs font-bold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send WhatsApp Welcome to Client
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Option 2: Branded HTML Email */}
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#101214] p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold flex items-center gap-1.5 gm-accent-text">
                        <Mail className="w-4 h-4" /> Option 2: Branded HTML Email
                      </span>
                      <span className="text-[11px] text-[#777F89] truncate max-w-[160px]">
                        {convertedNotice.clientEmail}
                      </span>
                    </div>
                    <iframe
                      srcDoc={emailHtml}
                      sandbox=""
                      title="Client Onboarding Email Preview"
                      className="w-full h-56 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white"
                    />
                  </div>

                  {convertedNotice.emailResultText && (
                    <p className="text-[11px] font-medium gm-accent-text">
                      {convertedNotice.emailResultText}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={convertedNotice.emailSending}
                      onClick={() => void handleSendOnboardingEmail(false)}
                      data-testid="onboarding-send-email-btn"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg gm-btn-primary text-xs font-semibold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {convertedNotice.emailSending ? 'Sending...' : 'Send Branded Email'}
                    </button>
                    {workspaceToken && (
                      <button
                        type="button"
                        disabled={convertedNotice.emailSending}
                        onClick={() => void handleSendOnboardingEmail(true)}
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-xs font-semibold"
                      >
                        <Mail className="w-3.5 h-3.5" /> Gmail Send
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(emailHtml).catch(() => {});
                        setConvertedNotice((p) => (p ? { ...p, copiedHtml: true } : p));
                      }}
                      className="inline-flex items-center gap-1 py-2 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-xs font-semibold"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {convertedNotice.copiedHtml ? 'Copied' : 'Copy HTML'}
                    </button>
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-1 py-2 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-xs font-semibold"
                    >
                      Mail App
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConvertedNotice(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium"
                >
                  Stay in Leads Pipeline
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConvertedNotice(null);
                    setSection('projects');
                  }}
                  className="px-4 py-2 rounded-lg gm-btn-primary text-xs font-semibold"
                >
                  Open Project Workspace
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
