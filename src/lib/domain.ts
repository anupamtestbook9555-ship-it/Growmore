import { z } from 'zod';

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'TEAM_MEMBER' | 'CLIENT';
export type ThemeMode = 'light' | 'dark' | 'system';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export const LEAD_STATUSES = [
  'New',
  'Under Review',
  'Contacted',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const PROJECT_STAGES = [
  'Discover',
  'Plan',
  'Design',
  'Develop',
  'Launch',
  'Grow',
] as const;

export type ProjectStage = (typeof PROJECT_STAGES)[number];

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isPrivilegedRole(role: UserRole): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'TEAM_MEMBER';
}

export function resolveAccountDestination(role: UserRole): '/admin/dashboard' | '/' {
  return isPrivilegedRole(role) ? '/admin/dashboard' : '/';
}

/**
 * Sanitizes an image or external media URL so javascript: or malformed data URIs
 * cannot be injected through CMS fields.
 */
export function sanitizeMediaUrl(
  rawUrl: string | undefined | null,
  fallback = '/src/assets/images/service_websites_studio_1796165203554.jpg'
): string {
  const val = (rawUrl || '').trim();
  if (!val) return fallback;
  if (val.startsWith('/')) return val;
  if (val.startsWith('https://') || val.startsWith('http://')) return val;
  if (
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(val)
  ) {
    return val;
  }
  return fallback;
}

/**
 * Normalizes a phone number into digits suitable for https://wa.me/<digits> links.
 * Defaults 10-digit Indian numbers to country code 91.
 */
export function normalizeWhatsAppDigits(phone: string | undefined | null): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '919876543210';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function formatWhatsAppUrl(
  phone: string | undefined | null,
  message: string
): string {
  const digits = normalizeWhatsAppDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildQuotationWhatsAppMessage(params: {
  companyName?: string;
  referenceNumber: string;
  division: string;
  service: string;
  estimatedCost?: string;
  budgetRange: string;
  timeline: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  clientCompany?: string;
  summary: string;
}): string {
  const brand = params.companyName?.trim() || 'GrowMore';
  const lines = [
    `Hello ${brand} Team,`,
    `I just submitted a project quotation request on your website.`,
    ``,
    `Reference: ${params.referenceNumber}`,
    `Category: ${params.division}`,
    `Service: ${params.service}`,
    params.estimatedCost ? `Estimated Cost: ${params.estimatedCost}` : null,
    `Budget Range: ${params.budgetRange}`,
    `Timeline: ${params.timeline}`,
    `Name: ${params.contactName}`,
    params.clientCompany ? `Company: ${params.clientCompany}` : null,
    `Email: ${params.contactEmail}`,
    `Phone: ${params.contactPhone}`,
    `Scope Summary: ${params.summary}`,
  ].filter(Boolean);
  return lines.join('\n');
}

export function buildOnboardingWhatsAppMessage(params: {
  companyName: string;
  clientName: string;
  projectCode: string;
  projectTitle: string;
  division: string;
  agreedPrice: string;
  startDate: string;
  targetDate: string;
  scope: string;
  contactPhone?: string;
}): string {
  return [
    `Hello ${params.clientName},`,
    ``,
    `Welcome aboard! Your project with *${params.companyName}* has been officially confirmed and scheduled.`,
    ``,
    `*Project ID:* ${params.projectCode}`,
    `*Project Title:* ${params.projectTitle}`,
    `*Category:* ${params.division}`,
    `*Agreed Investment:* ${params.agreedPrice}`,
    `*Timeline:* ${params.startDate || 'Immediate Start'} to ${params.targetDate || 'As per milestones'}`,
    `*Scope:* ${params.scope.slice(0, 260)}`,
    ``,
    `*Next Steps:*`,
    `1. Kickoff & discovery alignment call`,
    `2. Architecture & UI milestone preview`,
    `3. Weekly delivery updates directly on WhatsApp & Email`,
    ``,
    `Reply here anytime if you have questions — ${params.companyName}`,
  ].join('\n');
}

export function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildOnboardingEmailHtml(params: {
  companyName: string;
  tagline: string;
  logoUrl?: string;
  clientName: string;
  clientCompany?: string;
  projectCode: string;
  projectTitle: string;
  division: string;
  agreedPrice: string;
  startDate: string;
  targetDate: string;
  scope: string;
  contactEmail: string;
  contactPhone: string;
}): string {
  const safeCompany = escapeHtmlText(params.companyName || 'GrowMore');
  const safeTagline = escapeHtmlText(params.tagline || 'Technology. Creativity. Growth.');
  const safeClient = escapeHtmlText(params.clientName);
  const safeProjectCode = escapeHtmlText(params.projectCode);
  const safeTitle = escapeHtmlText(params.projectTitle);
  const safeDivision = escapeHtmlText(params.division);
  const safePrice = escapeHtmlText(params.agreedPrice);
  const safeTimeline = escapeHtmlText(
    `${params.startDate || 'Immediate Kickoff'} → ${params.targetDate || 'Milestone Schedule'}`
  );
  const safeScope = escapeHtmlText(params.scope);
  const safeEmail = escapeHtmlText(params.contactEmail);
  const safePhone = escapeHtmlText(params.contactPhone);
  const safeLogo =
    params.logoUrl && /^https?:\/\//i.test(params.logoUrl)
      ? `<img src="${escapeHtmlText(params.logoUrl)}" alt="${safeCompany}" style="height:32px;margin-bottom:8px;border-radius:6px;" />`
      : '';

  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#101214;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="background:#065F46;color:#FFFFFF;padding:24px 28px;">
        ${safeLogo}
        <h1 style="margin:0;font-size:20px;font-weight:800;letter-spacing:-0.02em;">${safeCompany}</h1>
        <p style="margin:4px 0 0;font-size:12px;opacity:0.88;">${safeTagline}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <p style="margin:0 0 12px;font-size:15px;">Hello <strong>${safeClient}</strong>,</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4B5563;">
          Your project has been officially confirmed in our delivery studio. Below is your onboarding summary and kickoff schedule.
        </p>
        <table width="100%" cellpadding="10" cellspacing="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;font-size:13px;">
          <tr><td style="color:#64748B;width:36%;">Project ID</td><td style="font-weight:700;font-family:monospace;">${safeProjectCode}</td></tr>
          <tr><td style="color:#64748B;">Project Title</td><td style="font-weight:700;">${safeTitle}</td></tr>
          <tr><td style="color:#64748B;">Category</td><td>${safeDivision}</td></tr>
          <tr><td style="color:#64748B;">Agreed Price</td><td style="font-weight:700;color:#065F46;">${safePrice}</td></tr>
          <tr><td style="color:#64748B;">Timeline</td><td>${safeTimeline}</td></tr>
        </table>
        <div style="margin:20px 0;padding:14px 16px;border-left:3px solid #065F46;background:#F8FAFC;font-size:13px;line-height:1.6;color:#334155;">
          <strong>Confirmed Scope:</strong><br/>${safeScope}
        </div>
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;">Next Steps</p>
        <ol style="margin:0 0 20px;padding-left:18px;font-size:13px;line-height:1.7;color:#4B5563;">
          <li>Discovery alignment &amp; technical environment verification</li>
          <li>Design / architecture preview sign-off</li>
          <li>Weekly milestone check-ins until launch</li>
        </ol>
        <p style="margin:0;font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:16px;">
          Need anything? Reply to <a href="mailto:${safeEmail}" style="color:#065F46;">${safeEmail}</a> or reach us at ${safePhone}.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function resolveQuotationPreselect<
  T extends { slug: string; name: string; services: string[] }
>(
  divisions: T[],
  queryDivision?: string | null,
  queryService?: string | null
): { divisionName: string; serviceName: string; matched: boolean } {
  if (!divisions.length) {
    return {
      divisionName: queryDivision || 'Websites',
      serviceName: queryService || 'Static Business Website',
      matched: false,
    };
  }

  const divQuery = (queryDivision || '').trim().toLowerCase();
  const svcQuery = (queryService || '').trim().toLowerCase();

  const matchedDiv =
    divisions.find(
      (d) => d.name.toLowerCase() === divQuery || d.slug.toLowerCase() === divQuery
    ) ||
    (svcQuery
      ? divisions.find((d) =>
          d.services.some(
            (s) =>
              s.toLowerCase() === svcQuery ||
              s.toLowerCase().includes(svcQuery) ||
              svcQuery.includes(s.toLowerCase())
          )
        )
      : undefined);

  const resolvedDiv = matchedDiv || divisions[0];
  let resolvedService = resolvedDiv.services[0] || '';

  if (svcQuery) {
    const exactSvc = resolvedDiv.services.find((s) => s.toLowerCase() === svcQuery);
    const partialSvc = resolvedDiv.services.find(
      (s) =>
        s.toLowerCase().includes(svcQuery) || svcQuery.includes(s.toLowerCase())
    );
    resolvedService = exactSvc || partialSvc || (queryService || '').trim() || resolvedService;
  }

  return {
    divisionName: resolvedDiv.name,
    serviceName: resolvedService,
    matched: Boolean(divQuery || svcQuery),
  };
}

export function resolveRoleFromAllowlist(
  email: string | undefined | null,
  emailVerified: boolean,
  allowlistEmails: string[],
  superAdminEmail = 'anupamtestbook9555@gmail.com'
): UserRole {
  if (!email || !emailVerified) return 'CLIENT';
  const normalized = normalizeEmail(email);
  if (normalized === normalizeEmail(superAdminEmail)) {
    return 'SUPER_ADMIN';
  }
  const normalizedAllowlist = allowlistEmails.map(normalizeEmail).filter(Boolean);
  if (normalizedAllowlist.includes(normalized)) {
    return 'ADMIN';
  }
  return 'CLIENT';
}

export function classifySessionVerificationResponse(
  status: number,
  contentType: string | null
): 'ok' | 'unauthorized' | 'unavailable' {
  const isJson = Boolean(contentType && contentType.toLowerCase().includes('application/json'));
  if (status >= 200 && status < 300 && isJson) {
    return 'ok';
  }
  if ((status === 401 || status === 403) && isJson) {
    return 'unauthorized';
  }
  return 'unavailable';
}

export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: string | null;
}

export function detectInAppBrowser(userAgent: string | undefined | null): InAppBrowserInfo {
  const ua = userAgent || '';
  if (!ua) return { isInApp: false, appName: null };

  if (/WhatsApp/i.test(ua)) return { isInApp: true, appName: 'WhatsApp' };
  if (/Instagram/i.test(ua)) return { isInApp: true, appName: 'Instagram' };
  if (/FBAN|FBAV|FB_IAB|FBIOS|Facebook/i.test(ua)) return { isInApp: true, appName: 'Facebook' };
  if (/LinkedInApp/i.test(ua)) return { isInApp: true, appName: 'LinkedIn' };
  if (/Twitter/i.test(ua)) return { isInApp: true, appName: 'X / Twitter' };
  if (/Snapchat/i.test(ua)) return { isInApp: true, appName: 'Snapchat' };
  if (/Line\//i.test(ua)) return { isInApp: true, appName: 'LINE' };
  if (/\bwv\b/i.test(ua) && /Android/i.test(ua)) {
    return { isInApp: true, appName: 'In-App WebView' };
  }

  return { isInApp: false, appName: null };
}

export function isMobileUserAgent(userAgent: string | undefined | null): boolean {
  const ua = userAgent || '';
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
}

export function shouldFallbackToRedirect(
  errorCode: string,
  userAgent: string | undefined | null,
  isTopLevelWindow: boolean
): boolean {
  if (!isTopLevelWindow) return false;

  const nonRedirectableErrors = new Set([
    'auth/unauthorized-domain',
    'auth/disallowed-useragent',
    'auth/network-request-failed',
    'auth/operation-not-allowed',
    'auth/invalid-api-key',
    'auth/app-not-authorized',
    'auth/configuration-not-found',
  ]);
  if (nonRedirectableErrors.has(errorCode)) {
    return false;
  }

  const popupFailureCodes = new Set([
    'auth/popup-blocked',
    'auth/popup-closed-by-user',
    'auth/cancelled-popup-request',
    'auth/operation-not-supported-in-this-environment',
    'auth/internal-error',
    'auth/web-storage-unsupported',
  ]);
  if (popupFailureCodes.has(errorCode)) {
    return true;
  }

  return isMobileUserAgent(userAgent);
}

export function getExternalLoginUrl(origin?: string): string {
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '');
  if (
    cleanOrigin &&
    !cleanOrigin.includes('localhost') &&
    !cleanOrigin.includes('127.0.0.1')
  ) {
    return `${cleanOrigin}/login`;
  }
  return 'https://growmoreshop.vercel.app/login';
}

export interface FormattedAuthError {
  code: string;
  message: string;
  unauthorizedHostname?: string;
  consoleUrl?: string;
}

export function formatAuthErrorDetails(
  error: unknown,
  currentHostname = '',
  firebaseProjectId = ''
): FormattedAuthError {
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error && typeof (error as any).code === 'string'
      ? (error as any).code.trim()
      : '';
  const rawMsg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as any).message)
      : String(error || 'Sign-in failed.');

  const matchedCode = rawMsg.match(/\(?(auth\/[a-z0-9-]+)\)?/i)?.[1];
  const code =
    rawCode ||
    matchedCode ||
    (/disallowed_useragent/i.test(rawMsg) ? 'auth/disallowed-useragent' : 'auth/unknown');

  if (code === 'auth/unauthorized-domain') {
    const cleanHost = currentHostname.trim();
    const consoleUrl = firebaseProjectId
      ? `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`
      : undefined;
    return {
      code,
      unauthorizedHostname: cleanHost || undefined,
      consoleUrl,
      message: cleanHost
        ? `Domain "${cleanHost}" is not authorized in Firebase Authentication. Add "${cleanHost}" in Firebase Console > Authentication > Settings > Authorized domains.`
        : 'This domain is not authorized in Firebase Authentication. Add your deployment domain in Firebase Console > Authentication > Settings > Authorized domains.',
    };
  }

  if (code === 'auth/disallowed-useragent') {
    return {
      code,
      message:
        'Google blocks sign-in inside in-app browsers such as WhatsApp, Instagram, or Facebook. Tap the three-dot menu and choose "Open in Chrome" or "Open in Safari", or copy the login link below.',
    };
  }

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      code,
      message: 'Google sign-in popup was closed before completing login. Please try again.',
    };
  }

  if (code === 'auth/popup-blocked') {
    return {
      code,
      message:
        'Your browser blocked the Google sign-in popup. Please allow popups for this site or try again.',
    };
  }

  if (code === 'auth/operation-not-supported-in-this-environment') {
    return {
      code,
      message:
        'Google sign-in is not supported in this embedded browser environment. Open https://growmoreshop.vercel.app/login directly in Chrome or Safari.',
    };
  }

  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      message:
        'Google Sign-In provider is not enabled in Firebase Authentication (auth/operation-not-allowed). Enable Google in Firebase Console > Authentication > Sign-in method.',
    };
  }

  if (code === 'auth/invalid-api-key' || code === 'auth/app-not-authorized') {
    return {
      code,
      message: `Firebase configuration error (${code}). Verify your client Firebase API key and project configuration.`,
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      code,
      message:
        'Network connection error while contacting Google Sign-In (auth/network-request-failed). Check your internet connection and retry.',
    };
  }

  const baseMessage = rawMsg || 'Google sign-in failed.';
  return {
    code,
    message: baseMessage.includes(code) ? baseMessage : `${baseMessage} (${code})`,
  };
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'INR' ? 0 : 2,
  }).format(safe);
}

export function formatISTDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export interface LineItemInput {
  description: string;
  quantity: number;
  rate: number;
}

export interface CommercialTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
}

export function calculateCommercialTotals(
  items: LineItemInput[],
  discountAmount = 0,
  gstApplicable = true,
  taxRatePercent = 18
): CommercialTotals {
  const subtotal = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    return sum + qty * rate;
  }, 0);

  const clampedDiscount = Math.min(Math.max(0, discountAmount), subtotal);
  const taxableAmount = Math.max(0, subtotal - clampedDiscount);
  const safeRate = gstApplicable ? Math.min(Math.max(0, taxRatePercent), 100) : 0;
  const taxAmount = Math.round((taxableAmount * safeRate) / 100);
  const totalAmount = Math.round(taxableAmount + taxAmount);

  return {
    subtotal: Math.round(subtotal),
    discountAmount: Math.round(clampedDiscount),
    taxableAmount: Math.round(taxableAmount),
    taxAmount,
    totalAmount,
  };
}

export function calculateInvoiceBalance(totalAmount: number, paidAmount: number): {
  balanceDue: number;
  derivedStatus: 'Issued' | 'Partially Paid' | 'Paid';
} {
  const safeTotal = Math.max(0, totalAmount);
  const safePaid = Math.max(0, paidAmount);
  const balanceDue = Math.max(0, safeTotal - safePaid);
  if (safeTotal > 0 && safePaid >= safeTotal) {
    return { balanceDue: 0, derivedStatus: 'Paid' };
  }
  if (safePaid > 0) {
    return { balanceDue, derivedStatus: 'Partially Paid' };
  }
  return { balanceDue: safeTotal, derivedStatus: 'Issued' };
}

export function calculateProjectProgress(
  milestones: Array<{ status: 'Pending' | 'In Progress' | 'Completed' }>
): number {
  if (!milestones.length) return 0;
  const score = milestones.reduce((acc, m) => {
    if (m.status === 'Completed') return acc + 1;
    if (m.status === 'In Progress') return acc + 0.5;
    return acc;
  }, 0);
  return Math.round((score / milestones.length) * 100);
}

export function generateInquiryRef(date = new Date(), randomSuffix?: string): string {
  const year = date.getUTCFullYear();
  const suffix =
    randomSuffix ??
    Math.random().toString(36).substring(2, 6).toUpperCase() +
      String(date.getUTCMilliseconds()).padStart(3, '0');
  return `GM-${year}-${suffix}`;
}

export const projectInquirySchema = z.object({
  division: z.string().min(2, 'Please select a service category.').max(80),
  service: z.string().min(2, 'Please select a specific service.').max(120),
  summary: z.string().min(15, 'Please share at least 15 characters describing your project.').max(2000),
  objectives: z.string().max(2000).optional().default(''),
  budgetRange: z.string().min(2, 'Please choose a budget range or "Not sure yet".').max(80),
  timeline: z.string().min(2, 'Please choose an expected timeline.').max(80),
  contactName: z.string().min(2, 'Full name is required.').max(120),
  contactEmail: z.string().email('Please enter a valid email address.').max(200),
  contactPhone: z
    .string()
    .min(7, 'Please enter a valid phone number.')
    .max(40)
    .regex(/^[+\d\s\-()]{7,40}$/, 'Phone number contains invalid characters.'),
  companyName: z.string().max(160).optional().default(''),
  source: z.string().max(60).optional().default('website_wizard'),
  consentAccepted: z.literal(true, {
    message: 'Consent is required before submitting your project inquiry.',
  }),
  websiteTrap: z.string().max(0).optional(), // Spam honeypot
});

export type ProjectInquiryInput = z.infer<typeof projectInquirySchema>;

export const contactMessageSchema = z.object({
  name: z.string().min(2, 'Name is required.').max(120),
  email: z.string().email('Valid email address is required.').max(200),
  phone: z.string().max(40).optional().default(''),
  company: z.string().max(160).optional().default(''),
  topic: z.string().min(2, 'Please choose a topic.').max(80),
  message: z.string().min(10, 'Message must be at least 10 characters.').max(2000),
  consentAccepted: z.literal(true, {
    message: 'Please accept the privacy notice to continue.',
  }),
});

export const approvalDecisionSchema = z.object({
  status: z.enum(['Approved', 'Revision Requested', 'Rejected']),
  clientComment: z.string().min(3, 'Please include a short note with your decision.').max(1500),
});

export interface PublicQuotationPayload {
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
  consentAccepted: true;
  status: 'new';
  internalNotes: '';
  assignedTo: '';
}

export function buildPublicQuotationPayload(params: {
  referenceNumber: string;
  division: string;
  service: string;
  estimatedCost?: string;
  budgetRange?: string;
  timeline?: string;
  objectives?: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  companyName?: string;
  summary: string;
  source?: string;
}): PublicQuotationPayload {
  const cleanBudget = (params.budgetRange || '').trim().slice(0, 120);
  const cleanEstimate = (params.estimatedCost || cleanBudget || 'Custom Scope').trim().slice(0, 160);
  return {
    source: (params.source || 'public_quotation').trim().slice(0, 60),
    referenceNumber: params.referenceNumber.trim().slice(0, 40),
    division: params.division.trim().slice(0, 100),
    service: params.service.trim().slice(0, 140),
    estimatedCost: cleanEstimate,
    budgetRange: cleanBudget || cleanEstimate.slice(0, 120),
    timeline: (params.timeline || 'Flexible / Undecided').trim().slice(0, 120),
    objectives: (params.objectives || '').trim().slice(0, 2000),
    contactName: params.contactName.trim().slice(0, 120),
    contactEmail: params.contactEmail.trim().slice(0, 200),
    contactPhone: (params.contactPhone || '').trim().slice(0, 40),
    companyName: (params.companyName || '').trim().slice(0, 160),
    summary: params.summary.trim().slice(0, 3000),
    consentAccepted: true,
    status: 'new',
    internalNotes: '',
    assignedTo: '',
  };
}

/**
 * Safely parses JSON from a fetch Response, returning null instead of throwing
 * `SyntaxError: Unexpected token '<'` when static SPA hosting returns HTML.
 */
export async function safeReadJsonResponse<T = any>(
  res: Response
): Promise<{ isJson: boolean; data: T | null }> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return { isJson: false, data: null };
  }
  try {
    const data = (await res.json()) as T;
    return { isJson: true, data };
  } catch {
    return { isJson: false, data: null };
  }
}

export const SUPER_ADMIN_EMAIL = 'anupamtestbook9555@gmail.com';

export const newAdminSchema = z.object({
  email: z.string().trim().email('Please enter a valid admin email address.').max(200),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters long.')
    .max(128, 'Password must be 128 characters or fewer.'),
  role: z.enum(['ADMIN', 'SUPER_ADMIN']).default('ADMIN'),
});

export function mapLoginErrorMessage(error: unknown): string {
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error && typeof (error as any).code === 'string'
      ? (error as any).code.trim().toLowerCase()
      : '';
  const rawMsg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as any).message)
      : String(error || '');

  const code =
    rawCode ||
    rawMsg.match(/\(?(auth\/[a-z0-9-]+)\)?/i)?.[1]?.toLowerCase() ||
    '';

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email' ||
    code === 'auth/user-disabled' ||
    code === 'auth/unauthorized-admin'
  ) {
    return 'Invalid email or password';
  }

  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters long.';
  }

  if (code === 'auth/too-many-requests') {
    return 'Too many failed sign-in attempts. Please wait a moment and try again.';
  }

  if (code === 'auth/network-request-failed') {
    return 'Network connection error. Please check your connection and try again.';
  }

  return 'Invalid email or password';
}

export function canRemoveAdmin(
  target: { uid: string; email: string },
  currentUser: { uid: string; email: string },
  primarySuperAdminEmail = SUPER_ADMIN_EMAIL
): boolean {
  if (!target.uid || !currentUser.uid) return false;
  if (target.uid === currentUser.uid) return false;
  const targetEmail = normalizeEmail(target.email || '');
  const currentEmail = normalizeEmail(currentUser.email || '');
  const superEmail = normalizeEmail(primarySuperAdminEmail);
  if (targetEmail && currentEmail && targetEmail === currentEmail) return false;
  if (targetEmail && superEmail && targetEmail === superEmail) return false;
  return true;
}

export function resolveVerifiedAdminRole(params: {
  email?: string | null;
  emailVerified: boolean;
  adminDoc?: { role?: string; status?: string } | null;
  allowlistEmails?: string[];
  superAdminEmail?: string;
}): UserRole {
  const cleanEmail = normalizeEmail(params.email || '');
  const cleanSuper = normalizeEmail(params.superAdminEmail || SUPER_ADMIN_EMAIL);

  if (cleanEmail && cleanSuper && cleanEmail === cleanSuper) {
    return 'SUPER_ADMIN';
  }

  if (params.adminDoc) {
    if (
      params.adminDoc.status === 'active' &&
      (params.adminDoc.role === 'SUPER_ADMIN' ||
        params.adminDoc.role === 'ADMIN' ||
        params.adminDoc.role === 'TEAM_MEMBER')
    ) {
      return params.adminDoc.role;
    }
    return 'CLIENT';
  }

  if (cleanEmail && Array.isArray(params.allowlistEmails)) {
    const normalizedAllowlist = params.allowlistEmails.map(normalizeEmail).filter(Boolean);
    if (normalizedAllowlist.includes(cleanEmail)) {
      return 'ADMIN';
    }
  }

  return 'CLIENT';
}

