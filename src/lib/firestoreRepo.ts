import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { CurrencyCode, PublicQuotationPayload, UserRole } from './domain';

export interface ProjectRecord {
  id: string;
  clientId: string;
  clientName: string;
  clientCompany?: string;
  name: string;
  division: string;
  scope: string;
  status: 'Discovery' | 'Planning' | 'Design' | 'Development' | 'Launch' | 'Growth' | 'Completed';
  progressMethod: 'tasks' | 'milestones';
  progressPercent: number;
  ownerUid: string;
  startDate?: string;
  targetDate?: string;
  agreedPrice?: number;
  leadId?: string;
  clientEmail?: string;
  clientPhone?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface MilestoneRecord {
  id: string;
  projectId: string;
  clientId: string;
  title: string;
  description?: string;
  stage: 'Discover' | 'Plan' | 'Design' | 'Develop' | 'Launch' | 'Grow';
  targetDate: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  order: number;
  completionNotes?: string;
}

export interface ApprovalRecord {
  id: string;
  projectId: string;
  clientId: string;
  title: string;
  description?: string;
  deliverableType: string;
  version: string;
  status: 'Pending' | 'Approved' | 'Revision Requested' | 'Rejected';
  clientComment?: string;
  reviewedBy?: string;
}

export interface ProjectMessageRecord {
  id: string;
  projectId: string;
  clientId: string;
  senderUid: string;
  senderName: string;
  senderRole: string;
  content: string;
  visibility: 'client' | 'internal';
  createdAt?: any;
}

export interface QuotationRecord {
  id: string;
  clientId?: string;
  projectId?: string;
  quoteNumber?: string;
  title?: string;
  currency?: CurrencyCode;
  subtotal?: number;
  taxRatePercent?: number;
  taxAmount?: number;
  discountAmount?: number;
  totalAmount?: number;
  gstApplicable?: boolean;
  status: string;
  issueDate?: string;
  expiryDate?: string;
  terms?: string;
  acceptedVersion?: string;
  // Public quotation request fields (saved directly from Get Quotation without auth)
  source?: string;
  referenceNumber?: string;
  division?: string;
  service?: string;
  estimatedCost?: string;
  budgetRange?: string;
  timeline?: string;
  objectives?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  companyName?: string;
  summary?: string;
  consentAccepted?: boolean;
  internalNotes?: string;
  assignedTo?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface PublicQuotationRequestRecord {
  id: string;
  source: string;
  referenceNumber: string;
  division: string;
  service: string;
  estimatedCost: string;
  budgetRange: string;
  timeline: string;
  objectives: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  companyName: string;
  summary: string;
  consentAccepted: boolean;
  status: string;
  internalNotes: string;
  assignedTo: string;
  createdAt: any;
  updatedAt: any;
}

export interface InvoiceRecord {
  id: string;
  clientId: string;
  projectId?: string;
  invoiceNumber: string;
  title: string;
  currency: CurrencyCode;
  subtotal: number;
  taxRatePercent?: number;
  taxAmount?: number;
  totalAmount: number;
  paidAmount: number;
  gstin?: string;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Refunded';
  issueDate: string;
  dueDate: string;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  clientId: string;
  amount: number;
  currency: CurrencyCode;
  method: 'Razorpay' | 'Bank Transfer' | 'UPI' | 'Cheque';
  gatewayReference?: string;
  status: 'Verified' | 'Pending' | 'Refunded';
  paidAt: string;
}

export interface SupportRequestRecord {
  id: string;
  clientId: string;
  projectId?: string;
  category: string;
  subject: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved';
}

export interface CmsContentRecord {
  id: string;
  slug: string;
  section: string;
  title: string;
  subtitle?: string;
  body?: string;
  published: boolean;
  updatedBy: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId: string;
  outcome: 'success' | 'denied' | 'error';
  details?: string;
  createdAt?: any;
}

const cleanId = (raw: string) => raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);

export async function syncUserProfileToFirestore(params: {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  companyName?: string;
}) {
  const userPath = `users/${params.uid}`;
  const privatePath = `users/${params.uid}/private/info`;
  try {
    const userRef = doc(db, 'users', params.uid);
    const existingSnap = await getDoc(userRef);

    if (!existingSnap.exists()) {
      const safeRole: UserRole =
        params.role === 'SUPER_ADMIN' || params.role === 'ADMIN' ? params.role : 'CLIENT';
      await setDoc(userRef, {
        uid: params.uid,
        displayName: params.displayName.slice(0, 120),
        role: safeRole,
        companyName: (params.companyName || '').slice(0, 160),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName: params.displayName.slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    }

    const privateRef = doc(db, 'users', params.uid, 'private', 'info');
    await setDoc(
      privateRef,
      {
        uid: params.uid,
        email: params.email.slice(0, 200),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} / ${privatePath}`);
  }
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId: string;
  outcome: 'success' | 'denied' | 'error';
  details?: string;
}) {
  const id = cleanId(`audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid: params.actorUid,
      actorEmail: (params.actorEmail || '').slice(0, 200),
      action: params.action.slice(0, 120),
      entity: params.entity.slice(0, 80),
      entityId: params.entityId.slice(0, 128),
      outcome: params.outcome,
      details: (params.details || '').slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error: any) {
    // Non-fatal: audit log failures must never block lead/CMS operations
    console.warn('Audit log write skipped:', error?.message || error, path);
  }
}

export async function seedDemoWorkspaceIfEmpty(ownerUid: string, ownerEmail: string) {
  const projectsRef = collection(db, 'projects');
  try {
    const existing = await getDocs(projectsRef);
    if (!existing.empty) return false;

    const batch = writeBatch(db);
    const projectId = 'proj-finledger-2026';

    batch.set(doc(db, 'projects', projectId), {
      clientId: ownerUid,
      clientName: 'Anupam (Demo Client)',
      clientCompany: 'Kaveri Industrial Supply',
      name: 'FinLedger B2B Portal & Brand System',
      division: 'Technology & Software',
      scope: 'Dealer ordering portal, GST invoicing, and unified design system.',
      status: 'Development',
      progressMethod: 'milestones',
      progressPercent: 58,
      ownerUid,
      startDate: '2026-10-15',
      targetDate: '2026-12-20',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const milestones: Array<Omit<MilestoneRecord, 'id'> & { id: string }> = [
      {
        id: 'ms-1',
        projectId,
        clientId: ownerUid,
        title: 'Discovery & Architecture Spec',
        description: 'Finalize GST billing rules and distributor permission matrix.',
        stage: 'Discover',
        targetDate: '2026-10-25',
        status: 'Completed',
        order: 1,
        completionNotes: 'Signed off by finance controller.',
      },
      {
        id: 'ms-2',
        projectId,
        clientId: ownerUid,
        title: 'UI/UX System & Prototypes',
        description: 'High-contrast light/dark component kit and dealer portal flows.',
        stage: 'Design',
        targetDate: '2026-11-12',
        status: 'Completed',
        order: 2,
        completionNotes: 'Approved v1.2 design tokens.',
      },
      {
        id: 'ms-3',
        projectId,
        clientId: ownerUid,
        title: 'Core Order & Invoice APIs',
        description: 'Role-verified REST endpoints and INR invoice generation.',
        stage: 'Develop',
        targetDate: '2026-12-08',
        status: 'In Progress',
        order: 3,
      },
      {
        id: 'ms-4',
        projectId,
        clientId: ownerUid,
        title: 'Staging QA & Launch',
        description: 'Security verification, Core Web Vitals audit, and production rollout.',
        stage: 'Launch',
        targetDate: '2026-12-20',
        status: 'Pending',
        order: 4,
      },
    ];

    for (const ms of milestones) {
      batch.set(doc(db, 'projects', projectId, 'milestones', ms.id), {
        projectId: ms.projectId,
        clientId: ms.clientId,
        title: ms.title,
        description: ms.description || '',
        stage: ms.stage,
        targetDate: ms.targetDate,
        status: ms.status,
        order: ms.order,
        completionNotes: ms.completionNotes || '',
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'projects', projectId, 'approvals', 'apr-brand-v2'), {
      projectId,
      clientId: ownerUid,
      title: 'Dealer Portal Dashboard UI v2.1',
      description: 'Updated ledger table with tabular INR formatting and mobile drawer navigation.',
      deliverableType: 'UI/UX Prototype',
      version: 'v2.1',
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'projects', projectId, 'messages', 'msg-welcome-1'), {
      projectId,
      clientId: ownerUid,
      senderUid: ownerUid,
      senderName: 'GrowMore Delivery Team',
      senderRole: 'ADMIN',
      content: 'Welcome to your project workspace. Milestone 3 API integration is underway; please review the v2.1 dashboard UI in Approvals.',
      visibility: 'client',
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'quotations', 'quote-2026-014'), {
      clientId: ownerUid,
      projectId,
      quoteNumber: 'QT-2026-014',
      title: 'Phase 2 Analytics & WhatsApp Alerts Add-on',
      currency: 'INR',
      subtotal: 120000,
      taxRatePercent: 18,
      taxAmount: 21600,
      discountAmount: 0,
      totalAmount: 141600,
      gstApplicable: true,
      status: 'Sent',
      issueDate: '2026-11-20',
      expiryDate: '2026-12-20',
      terms: '50% upon acceptance, 50% upon staging delivery. GST applied at 18%.',
      acceptedVersion: 'v1.0',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'invoices', 'inv-2026-009'), {
      clientId: ownerUid,
      projectId,
      invoiceNumber: 'INV-2026-009',
      title: 'Milestone 1 & 2 — Discovery & UI System',
      currency: 'INR',
      subtotal: 200000,
      taxRatePercent: 18,
      taxAmount: 36000,
      totalAmount: 236000,
      paidAmount: 118000,
      gstin: '29AABCG1234K1Z5',
      status: 'Partially Paid',
      issueDate: '2026-11-05',
      dueDate: '2026-12-05',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'payments', 'pay-2026-001'), {
      invoiceId: 'inv-2026-009',
      clientId: ownerUid,
      amount: 118000,
      currency: 'INR',
      method: 'Bank Transfer',
      gatewayReference: 'NEFT-HDFC-8841209',
      status: 'Verified',
      paidAt: '2026-11-07',
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'cmsContent', 'hero-headline'), {
      slug: 'hero-headline',
      section: 'homepage_hero',
      title: 'Technology. Creativity. Growth.',
      subtitle: 'Your complete digital partner — from the first idea to business growth.',
      body: 'GrowMore unites software engineering, creative branding, media production, and digital marketing under one accountable partner.',
      published: true,
      updatedBy: ownerUid,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    await recordAuditLog({
      actorUid: ownerUid,
      actorEmail: ownerEmail,
      action: 'SEED_WORKSPACE',
      entity: 'system',
      entityId: projectId,
      outcome: 'success',
      details: 'Initialized GrowMore sample project, milestones, quote, invoice, and CMS baseline.',
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'projects');
  }
}

export function subscribeProjects(
  isAdmin: boolean,
  uid: string,
  onData: (items: ProjectRecord[]) => void,
  onError?: (err: Error) => void
) {
  const ref = isAdmin
    ? query(collection(db, 'projects'), orderBy('createdAt', 'desc'))
    : query(collection(db, 'projects'), where('clientId', '==', uid));

  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
    },
    (err) => {
      console.warn('Projects listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export async function submitPublicQuotationRequest(
  payload: PublicQuotationPayload
): Promise<string> {
  const docRef = await addDoc(collection(db, 'quotations'), {
    ...payload,
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updatePublicQuotationRequest(
  quotationId: string,
  patch: Partial<
    Pick<PublicQuotationRequestRecord, 'status' | 'internalNotes' | 'assignedTo' | 'estimatedCost'>
  >
): Promise<void> {
  await updateDoc(doc(db, 'quotations', quotationId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export function subscribeQuotations(
  isAdmin: boolean,
  uid: string,
  onData: (items: QuotationRecord[]) => void,
  onError?: (err: Error) => void
) {
  const ref = isAdmin
    ? query(collection(db, 'quotations'), orderBy('createdAt', 'desc'))
    : query(collection(db, 'quotations'), where('clientId', '==', uid));
  return onSnapshot(
    ref,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
    (err) => {
      console.warn('Quotations listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export function subscribeInvoices(
  isAdmin: boolean,
  uid: string,
  onData: (items: InvoiceRecord[]) => void,
  onError?: (err: Error) => void
) {
  const ref = isAdmin
    ? collection(db, 'invoices')
    : query(collection(db, 'invoices'), where('clientId', '==', uid));
  return onSnapshot(
    ref,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
    (err) => {
      console.warn('Invoices listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export function subscribePayments(
  isAdmin: boolean,
  uid: string,
  onData: (items: PaymentRecord[]) => void,
  onError?: (err: Error) => void
) {
  const ref = isAdmin
    ? collection(db, 'payments')
    : query(collection(db, 'payments'), where('clientId', '==', uid));
  return onSnapshot(
    ref,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
    (err) => {
      console.warn('Payments listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export function subscribeSupportRequests(
  isAdmin: boolean,
  uid: string,
  onData: (items: SupportRequestRecord[]) => void,
  onError?: (err: Error) => void
) {
  const ref = isAdmin
    ? collection(db, 'supportRequests')
    : query(collection(db, 'supportRequests'), where('clientId', '==', uid));
  return onSnapshot(
    ref,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
    (err) => {
      console.warn('Support requests listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export function subscribeProjectSubcollection<T>(
  projectId: string,
  sub: 'milestones' | 'approvals' | 'messages',
  clientOnlyFilter: { clientId: string; isClient: boolean },
  onData: (items: T[]) => void,
  onError?: (err: Error) => void
) {
  const baseCol = collection(db, 'projects', projectId, sub);
  const q =
    sub === 'messages' && clientOnlyFilter.isClient
      ? query(
          baseCol,
          where('visibility', '==', 'client'),
          where('projectId', '==', projectId),
          where('clientId', '==', clientOnlyFilter.clientId)
        )
      : clientOnlyFilter.isClient
      ? query(
          baseCol,
          where('projectId', '==', projectId),
          where('clientId', '==', clientOnlyFilter.clientId)
        )
      : baseCol;

  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
    (err) => {
      console.warn(`Subcollection listener warning (${projectId}/${sub}):`, err?.message || err);
      onError?.(err);
    }
  );
}

// ============================================================
// Dynamic Catalog & Content Records + Admin Add / Edit / Delete
// ============================================================

export interface ServiceDivisionRecord {
  id: string;
  slug: string;
  index: string;
  name: string;
  accentHex: string;
  accentLabel: string;
  image?: string;
  startingPriceLabel?: string;
  shortDesc: string;
  problemStatement?: string;
  services: string[];
  deliverables?: string[];
  suitableFor?: string[];
  published: boolean;
  updatedBy: string;
}

export interface ServiceItemRecord {
  id: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  title: string;
  shortDesc: string;
  priceRange: string;
  timeline: string;
  image?: string;
  features: string[];
  order: number;
  published: boolean;
  updatedBy: string;
}

export interface SiteSettingsRecord {
  id: string;
  companyName: string;
  logoUrl?: string;
  tagline: string;
  heroEyebrow?: string;
  heroTitle: string;
  heroSubtitle?: string;
  heroDescription?: string;
  heroCtaLabel?: string;
  heroImageUrl?: string;
  contactEmail: string;
  contactPhone?: string;
  whatsappNumber: string;
  officeAddress?: string;
  consultationHours?: string;
  socialLinks?: {
    linkedin?: string;
    instagram?: string;
    youtube?: string;
    x?: string;
  };
  footerAbout?: string;
  footerLocationLabel?: string;
  footerCopyright?: string;
  published: boolean;
  updatedBy: string;
}

export interface AdminPreferenceRecord {
  id: string;
  adminNotificationEmail: string;
  adminWhatsappNumber: string;
  updatedBy: string;
}

export interface PortfolioItemRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  divisionSlug: string;
  clientLabel?: string;
  location?: string;
  year?: string;
  isConceptSample?: boolean;
  image?: string;
  summary: string;
  tools?: string[];
  challenge?: string;
  approach?: string;
  solution?: string;
  deliverables?: string[];
  outcomes?: string[];
  published: boolean;
  updatedBy: string;
}

export interface PricingPackageRecord {
  id: string;
  tier: string;
  audience?: string;
  priceLabel: string;
  cadence?: string;
  summary: string;
  highlights: string[];
  order: number;
  published: boolean;
  updatedBy: string;
}

export interface CatalogFaqRecord {
  id: string;
  q: string;
  a: string;
  category?: string;
  order: number;
  published: boolean;
  updatedBy: string;
}

export interface CatalogIndustryRecord {
  id: string;
  name: string;
  focus: string;
  summary: string;
  order: number;
  published: boolean;
  updatedBy: string;
}

export interface InsightPostRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  readTime?: string;
  publishedDate?: string;
  summary: string;
  body: string;
  published: boolean;
  updatedBy: string;
}

export const toSafeDocId = (raw: string, fallbackPrefix = 'item') => {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  return normalized.length >= 1 ? normalized : `${fallbackPrefix}-${Date.now()}`;
};

export function subscribePublicCatalog<T>(
  collectionName: string,
  onData: (items: T[]) => void
) {
  const q = query(collection(db, collectionName), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
    (err) => {
      console.warn(`Public catalog listener warning (${collectionName}):`, err?.message || err);
    }
  );
}

export function subscribeAdminCatalog<T>(
  collectionName: string,
  onData: (items: T[]) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    collection(db, collectionName),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
    (err) => {
      console.warn(`Admin catalog listener warning (${collectionName}):`, err?.message || err);
      onError?.(err);
    }
  );
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettingsRecord | null) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'siteSettings'), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const globalDoc = snap.docs.find((d) => d.id === 'global') || snap.docs[0];
      onData(globalDoc ? ({ id: globalDoc.id, ...(globalDoc.data() as any) } as SiteSettingsRecord) : null);
    },
    (err) => {
      console.warn('Site settings listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export function subscribeAdminPreferences(
  onData: (prefs: AdminPreferenceRecord | null) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    doc(db, 'adminPreferences', 'notifications'),
    (snap) => {
      onData(snap.exists() ? ({ id: snap.id, ...(snap.data() as any) } as AdminPreferenceRecord) : null);
    },
    (err) => {
      console.warn('Admin preferences listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export async function upsertSiteSettings(
  uid: string,
  input: Omit<SiteSettingsRecord, 'id' | 'updatedBy' | 'published'> & { published?: boolean }
) {
  const payload = {
    companyName: (input.companyName || 'GrowMore').trim().slice(0, 120),
    logoUrl: (input.logoUrl || '').trim().slice(0, 250000),
    tagline: (input.tagline || '').trim().slice(0, 200),
    heroEyebrow: (input.heroEyebrow || '').trim().slice(0, 200),
    heroTitle: (input.heroTitle || 'Technology. Creativity. Growth.').trim().slice(0, 200),
    heroSubtitle: (input.heroSubtitle || '').trim().slice(0, 1000),
    heroDescription: (input.heroDescription || '').trim().slice(0, 1000),
    heroCtaLabel: (input.heroCtaLabel || 'Get Quotation for Your Project').trim().slice(0, 120),
    heroImageUrl: (input.heroImageUrl || '').trim().slice(0, 250000),
    contactEmail: (input.contactEmail || 'hello@growmore.in').trim().slice(0, 200),
    contactPhone: (input.contactPhone || '').trim().slice(0, 40),
    whatsappNumber: (input.whatsappNumber || '919876543210').trim().slice(0, 40),
    officeAddress: (input.officeAddress || '').trim().slice(0, 300),
    consultationHours: (input.consultationHours || '').trim().slice(0, 120),
    socialLinks: {
      linkedin: (input.socialLinks?.linkedin || '').trim().slice(0, 300),
      instagram: (input.socialLinks?.instagram || '').trim().slice(0, 300),
      youtube: (input.socialLinks?.youtube || '').trim().slice(0, 300),
      x: (input.socialLinks?.x || '').trim().slice(0, 300),
    },
    footerAbout: (input.footerAbout || '').trim().slice(0, 800),
    footerLocationLabel: (input.footerLocationLabel || '').trim().slice(0, 200),
    footerCopyright: (input.footerCopyright || '').trim().slice(0, 200),
    published: input.published ?? true,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'siteSettings', 'global'), payload);
  return 'global';
}

export async function upsertAdminPreferences(
  uid: string,
  input: { adminNotificationEmail: string; adminWhatsappNumber: string }
) {
  await setDoc(doc(db, 'adminPreferences', 'notifications'), {
    adminNotificationEmail: (input.adminNotificationEmail || '').trim().slice(0, 200),
    adminWhatsappNumber: (input.adminWhatsappNumber || '').trim().slice(0, 40),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
  return 'notifications';
}

export async function upsertServiceDivision(
  uid: string,
  input: Omit<ServiceDivisionRecord, 'id' | 'updatedBy'> & { id?: string }
) {
  const slug = toSafeDocId(input.slug || input.name, 'div');
  const id = toSafeDocId(input.id || slug, 'div');
  const payload = {
    slug: slug.slice(0, 100),
    index: (input.index || '01').slice(0, 10),
    name: input.name.trim().slice(0, 120),
    accentHex: (input.accentHex || '#065F46').slice(0, 20),
    accentLabel: (input.accentLabel || 'Category').slice(0, 40),
    image: (input.image || '').trim().slice(0, 250000),
    startingPriceLabel: (input.startingPriceLabel || '').trim().slice(0, 60),
    shortDesc: input.shortDesc.trim().slice(0, 600),
    problemStatement: (input.problemStatement || '').trim().slice(0, 1200),
    services: input.services.map((s) => s.trim()).filter(Boolean).slice(0, 25),
    deliverables: (input.deliverables || []).map((s) => s.trim()).filter(Boolean).slice(0, 25),
    suitableFor: (input.suitableFor || []).map((s) => s.trim()).filter(Boolean).slice(0, 15),
    published: Boolean(input.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  if (payload.services.length === 0) {
    payload.services = ['Custom Consultation & Delivery'];
  }
  await setDoc(doc(db, 'serviceDivisions', id), payload);
  return id;
}

export async function upsertServiceItem(
  uid: string,
  input: Omit<ServiceItemRecord, 'id' | 'updatedBy'> & { id?: string }
) {
  const slug = toSafeDocId(input.slug || input.title, 'srv');
  const id = toSafeDocId(input.id || `srv-${slug}`, 'srv');
  const features = input.features.map((f) => f.trim()).filter(Boolean).slice(0, 15);
  const payload = {
    slug: slug.slice(0, 100),
    categorySlug: toSafeDocId(input.categorySlug || input.categoryName, 'websites').slice(0, 100),
    categoryName: (input.categoryName || 'Websites').trim().slice(0, 120),
    title: input.title.trim().slice(0, 160),
    shortDesc: input.shortDesc.trim().slice(0, 600),
    priceRange: input.priceRange.trim().slice(0, 80),
    timeline: input.timeline.trim().slice(0, 80),
    image: (input.image || '/src/assets/images/service_websites_studio_1796165203554.jpg')
      .trim()
      .slice(0, 250000),
    features: features.length > 0 ? features : ['Custom engineering & scope quotation'],
    order: Math.min(1000, Math.max(0, Number(input.order) || 1)),
    published: Boolean(input.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'serviceItems', id), payload);
  return id;
}

export async function deleteCatalogDocument(collectionName: string, docId: string) {
  const path = `${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertPortfolioItem(
  uid: string,
  input: Omit<PortfolioItemRecord, 'id' | 'updatedBy'> & { id?: string }
) {
  const slug = toSafeDocId(input.slug || input.title, 'work');
  const id = toSafeDocId(input.id || slug, 'work');
  const payload = {
    slug: slug.slice(0, 100),
    title: input.title.trim().slice(0, 180),
    category: (input.category || 'Custom Software').trim().slice(0, 80),
    divisionSlug: (input.divisionSlug || 'web-applications').trim().slice(0, 100),
    clientLabel: (input.clientLabel || 'Concept Sample Project').trim().slice(0, 80),
    location: (input.location || 'Bengaluru, India').trim().slice(0, 80),
    year: (input.year || '2026').trim().slice(0, 10),
    isConceptSample: Boolean(input.isConceptSample),
    image: (input.image || '/src/assets/images/work_fintech_platform_1796000066423.jpg')
      .trim()
      .slice(0, 250000),
    summary: input.summary.trim().slice(0, 1000),
    tools: (input.tools || []).map((s) => s.trim()).filter(Boolean).slice(0, 15),
    challenge: (input.challenge || '').trim().slice(0, 1500),
    approach: (input.approach || '').trim().slice(0, 1500),
    solution: (input.solution || '').trim().slice(0, 1500),
    deliverables: (input.deliverables || []).map((s) => s.trim()).filter(Boolean).slice(0, 15),
    outcomes: (input.outcomes || []).map((s) => s.trim()).filter(Boolean).slice(0, 15),
    published: Boolean(input.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'portfolioItems', id), payload);
  return id;
}

export async function upsertPricingPackage(
  uid: string,
  input: Omit<PricingPackageRecord, 'id' | 'updatedBy'> & { id?: string }
) {
  const id = toSafeDocId(input.id || input.tier, 'pkg');
  const highlights = input.highlights.map((h) => h.trim()).filter(Boolean).slice(0, 15);
  const payload = {
    tier: input.tier.trim().slice(0, 120),
    audience: (input.audience || '').trim().slice(0, 160),
    priceLabel: input.priceLabel.trim().slice(0, 80),
    cadence: (input.cadence || 'Quote-based').trim().slice(0, 120),
    summary: input.summary.trim().slice(0, 600),
    highlights: highlights.length > 0 ? highlights : ['Custom scope & quotation'],
    order: Math.min(1000, Math.max(0, Number(input.order) || 1)),
    published: Boolean(input.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'pricingPackages', id), payload);
  return id;
}

export async function upsertCatalogFaq(
  uid: string,
  input: Omit<CatalogFaqRecord, 'id' | 'updatedBy'> & { id?: string }
) {
  const id = toSafeDocId(input.id || `faq-${Date.now()}`, 'faq');
  await setDoc(doc(db, 'catalogFaqs', id), {
    q: input.q.trim().slice(0, 300),
    a: input.a.trim().slice(0, 2000),
    category: (input.category || 'General').trim().slice(0, 80),
    order: Math.min(1000, Math.max(0, Number(input.order) || 1)),
    published: Boolean(input.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function upsertCatalogIndustry(
  uid: string,
  input: Omit<CatalogIndustryRecord, 'id' | 'updatedBy'> & { id?: string }
) {
  const id = toSafeDocId(input.id || input.name, 'ind');
  await setDoc(doc(db, 'catalogIndustries', id), {
    name: input.name.trim().slice(0, 120),
    focus: (input.focus || 'Technology · Growth').trim().slice(0, 120),
    summary: input.summary.trim().slice(0, 800),
    order: Math.min(1000, Math.max(0, Number(input.order) || 1)),
    published: Boolean(input.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function upsertInsightPost(
  uid: string,
  input: Omit<InsightPostRecord, 'id' | 'updatedBy'> & { id?: string }
) {
  const slug = toSafeDocId(input.slug || input.title, 'post');
  const id = toSafeDocId(input.id || slug, 'post');
  await setDoc(doc(db, 'insightsPosts', id), {
    slug: slug.slice(0, 100),
    title: input.title.trim().slice(0, 200),
    category: (input.category || 'Product Strategy').trim().slice(0, 80),
    readTime: (input.readTime || '4 min read').trim().slice(0, 40),
    publishedDate: (input.publishedDate || new Date().toISOString().slice(0, 10)).trim().slice(0, 40),
    summary: input.summary.trim().slice(0, 600),
    body: input.body.trim().slice(0, 8000),
    published: Boolean(input.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function saveHiddenBaselineKeys(uid: string, hiddenKeys: string[]) {
  const cleanBody = Array.from(new Set(hiddenKeys.map((k) => k.trim()).filter(Boolean)))
    .join(',')
    .slice(0, 19500);
  await setDoc(doc(db, 'cmsContent', 'catalog-hidden-slugs'), {
    slug: 'catalog-hidden-slugs',
    section: 'system_tombstones',
    title: 'Catalog Hidden Baseline Items',
    subtitle: 'Managed automatically when built-in defaults are removed in Admin',
    body: cleanBody,
    published: true,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProjectWithSubdocs(projectId: string) {
  try {
    const msSnap = await getDocs(collection(db, 'projects', projectId, 'milestones'));
    const apSnap = await getDocs(collection(db, 'projects', projectId, 'approvals'));
    const batch = writeBatch(db);
    msSnap.docs.forEach((d) => batch.delete(d.ref));
    apSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'projects', projectId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}`);
  }
}

// ============================================================
// Authorized Administrators Management (Cloud Synced)
// ============================================================

export interface AdminAccessRecord {
  id: string;
  uid: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'TEAM_MEMBER';
  status: 'active' | 'suspended';
  createdAt?: any;
  updatedAt?: any;
}

export function subscribeAdmins(
  onData: (admins: AdminAccessRecord[]) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    collection(db, 'admins'),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as AdminAccessRecord)));
    },
    (err) => {
      console.warn('Admins listener warning:', err?.message || err);
      onError?.(err);
    }
  );
}

export async function ensureBootstrappedAdminRecord(uid: string, email: string): Promise<void> {
  const ref = doc(db, 'admins', uid);
  const existingSnap = await getDoc(ref);
  const cleanEmail = email.trim().toLowerCase().slice(0, 200);
  if (existingSnap.exists()) {
    const data = existingSnap.data();
    if (data?.status !== 'active' || data?.role !== 'SUPER_ADMIN') {
      await updateDoc(ref, {
        email: cleanEmail,
        role: 'SUPER_ADMIN',
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    }
    return;
  }
  await setDoc(ref, {
    uid,
    email: cleanEmail,
    role: 'SUPER_ADMIN',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function upsertAdminRecord(params: {
  uid: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'TEAM_MEMBER';
}): Promise<void> {
  const ref = doc(db, 'admins', params.uid);
  const existingSnap = await getDoc(ref);
  const cleanEmail = params.email.trim().toLowerCase().slice(0, 200);
  if (existingSnap.exists()) {
    await updateDoc(ref, {
      email: cleanEmail,
      role: params.role,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(ref, {
      uid: params.uid,
      email: cleanEmail,
      role: params.role,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function deleteAdminRecord(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'admins', uid));
}


