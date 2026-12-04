import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOnboardingEmailHtml,
  buildOnboardingWhatsAppMessage,
  buildPublicQuotationPayload,
  buildQuotationWhatsAppMessage,
  calculateCommercialTotals,
  calculateInvoiceBalance,
  calculateProjectProgress,
  classifySessionVerificationResponse,
  detectInAppBrowser,
  escapeHtmlText,
  formatAuthErrorDetails,
  formatCurrency,
  formatWhatsAppUrl,
  generateInquiryRef,
  getExternalLoginUrl,
  normalizeEmail,
  normalizeWhatsAppDigits,
  projectInquirySchema,
  resolveAccountDestination,
  resolveQuotationPreselect,
  resolveRoleFromAllowlist,
  safeReadJsonResponse,
  sanitizeMediaUrl,
  shouldFallbackToRedirect,
} from './domain';

test('normalizeEmail trims whitespace and lowercases consistently', () => {
  assert.equal(normalizeEmail('  AnupamTestbook9555@Gmail.COM  '), 'anupamtestbook9555@gmail.com');
});

test('resolveRoleFromAllowlist enforces strict single verified super-admin whitelist', () => {
  assert.equal(
    resolveRoleFromAllowlist('anupamtestbook9555@gmail.com', true, []),
    'SUPER_ADMIN'
  );
  assert.equal(
    resolveRoleFromAllowlist('ANUPAMTESTBOOK9555@GMAIL.COM', true, []),
    'SUPER_ADMIN'
  );
  assert.equal(
    resolveRoleFromAllowlist('anupamtestbook9555@gmail.com', false, []),
    'CLIENT'
  );
  assert.equal(
    resolveRoleFromAllowlist('ops@growmore.in', true, ['ops@growmore.in']),
    'CLIENT'
  );
  assert.equal(
    resolveRoleFromAllowlist('visitor@company.com', true, ['ops@growmore.in']),
    'CLIENT'
  );
});

test('resolveAccountDestination maps roles to correct destination route', () => {
  assert.equal(resolveAccountDestination('SUPER_ADMIN'), '/admin/dashboard');
  assert.equal(resolveAccountDestination('ADMIN'), '/admin/dashboard');
  assert.equal(resolveAccountDestination('TEAM_MEMBER'), '/admin/dashboard');
  assert.equal(resolveAccountDestination('CLIENT'), '/');
});

test('resolveQuotationPreselect matches category and service cleanly', () => {
  const sampleDivs = [
    {
      slug: 'websites',
      name: 'Websites',
      services: ['Static Business Website', 'Dynamic CMS Website', 'E-Commerce Store'],
    },
    {
      slug: 'web-applications',
      name: 'Web Applications',
      services: ['Custom SaaS Platform', 'Custom CRM / ERP Software'],
    },
  ];

  assert.deepEqual(
    resolveQuotationPreselect(sampleDivs, 'Websites', 'Static Business Website'),
    {
      divisionName: 'Websites',
      serviceName: 'Static Business Website',
      matched: true,
    }
  );
  assert.deepEqual(
    resolveQuotationPreselect(sampleDivs, 'web-applications', 'Custom CRM / ERP Software'),
    {
      divisionName: 'Web Applications',
      serviceName: 'Custom CRM / ERP Software',
      matched: true,
    }
  );
});

test('sanitizeMediaUrl blocks javascript/data XSS payloads and allows safe image paths', () => {
  assert.equal(
    sanitizeMediaUrl('/src/assets/images/service_websites_studio_1796165203554.jpg'),
    '/src/assets/images/service_websites_studio_1796165203554.jpg'
  );
  assert.equal(
    sanitizeMediaUrl('https://cdn.example.com/banner.webp'),
    'https://cdn.example.com/banner.webp'
  );
  assert.equal(
    sanitizeMediaUrl('data:image/png;base64,iVBORw0KGgo='),
    'data:image/png;base64,iVBORw0KGgo='
  );
  assert.equal(
    sanitizeMediaUrl('javascript:alert(1)', '/fallback.jpg'),
    '/fallback.jpg'
  );
  assert.equal(
    sanitizeMediaUrl('data:text/html,<script>alert(1)</script>', '/fallback.jpg'),
    '/fallback.jpg'
  );
});

test('WhatsApp helpers normalize Indian mobile numbers and build valid wa.me URLs', () => {
  assert.equal(normalizeWhatsAppDigits('9876543210'), '919876543210');
  assert.equal(normalizeWhatsAppDigits('+91 98765-43210'), '919876543210');

  const quoteMsg = buildQuotationWhatsAppMessage({
    companyName: 'GrowMore',
    referenceNumber: 'GM-2026-XYZ1',
    division: 'Websites',
    service: 'Static Business Website',
    budgetRange: '₹5,000 – ₹12,000',
    timeline: '5–7 days',
    contactName: 'Ananya',
    contactEmail: 'ananya@example.in',
    contactPhone: '9876543210',
    summary: 'Need a fast landing page with WhatsApp chat.',
  });
  assert.ok(quoteMsg.includes('GM-2026-XYZ1'));
  assert.ok(quoteMsg.includes('Static Business Website'));

  const waUrl = formatWhatsAppUrl('9876543210', quoteMsg);
  assert.ok(waUrl.startsWith('https://wa.me/919876543210?text='));

  const onboardMsg = buildOnboardingWhatsAppMessage({
    companyName: 'GrowMore',
    clientName: 'Ananya',
    projectCode: 'PRJ-2026-01',
    projectTitle: 'Kaveri Business Website',
    division: 'Websites',
    agreedPrice: '₹12,000',
    startDate: '2026-12-02',
    targetDate: '2026-12-12',
    scope: 'Responsive 5-page business site',
  });
  assert.ok(onboardMsg.includes('PRJ-2026-01'));
  assert.ok(onboardMsg.includes('₹12,000'));
});

test('escapeHtmlText and buildOnboardingEmailHtml safely escape untrusted characters', () => {
  assert.equal(escapeHtmlText('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');

  const html = buildOnboardingEmailHtml({
    companyName: 'GrowMore',
    tagline: 'Technology. Creativity. Growth.',
    clientName: 'Rohan <Acme>',
    projectCode: 'PRJ-101',
    projectTitle: 'CRM Portal',
    division: 'Web Applications',
    agreedPrice: '₹55,000',
    startDate: '2026-12-05',
    targetDate: '2027-01-10',
    scope: 'Pipeline CRM & Role Portal',
    contactEmail: 'hello@growmore.in',
    contactPhone: '+91 98765 43210',
  });
  assert.ok(html.includes('Rohan &lt;Acme&gt;'));
  assert.ok(!html.includes('<Acme>'));
  assert.ok(html.includes('PRJ-101'));
  assert.ok(html.includes('₹55,000'));
});

test('calculateCommercialTotals calculates INR subtotal, discount, and configurable GST', () => {
  const gstQuote = calculateCommercialTotals(
    [
      { description: 'Web Platform Architecture', quantity: 1, rate: 120000 },
      { description: 'UI/UX Design System', quantity: 2, rate: 30000 },
    ],
    10000,
    true,
    18
  );
  assert.equal(gstQuote.subtotal, 180000);
  assert.equal(gstQuote.discountAmount, 10000);
  assert.equal(gstQuote.taxableAmount, 170000);
  assert.equal(gstQuote.taxAmount, 30600);
  assert.equal(gstQuote.totalAmount, 200600);

  const exemptQuote = calculateCommercialTotals(
    [{ description: 'Export Software Consulting', quantity: 1, rate: 100000 }],
    0,
    false,
    18
  );
  assert.equal(exemptQuote.taxAmount, 0);
  assert.equal(exemptQuote.totalAmount, 100000);
});

test('calculateInvoiceBalance derives accurate payment status', () => {
  assert.deepEqual(calculateInvoiceBalance(100000, 0), {
    balanceDue: 100000,
    derivedStatus: 'Issued',
  });
  assert.deepEqual(calculateInvoiceBalance(100000, 40000), {
    balanceDue: 60000,
    derivedStatus: 'Partially Paid',
  });
  assert.deepEqual(calculateInvoiceBalance(100000, 100000), {
    balanceDue: 0,
    derivedStatus: 'Paid',
  });
});

test('calculateProjectProgress computes milestone completion percentage', () => {
  assert.equal(calculateProjectProgress([]), 0);
  assert.equal(
    calculateProjectProgress([
      { status: 'Completed' },
      { status: 'In Progress' },
      { status: 'Pending' },
      { status: 'Pending' },
    ]),
    38
  );
});

test('formatCurrency formats INR defaults accurately', () => {
  const formatted = formatCurrency(150000, 'INR');
  assert.ok(formatted.includes('1,50,000'));
  assert.ok(formatted.includes('₹'));
});

test('generateInquiryRef produces standardized GM-YYYY reference numbers', () => {
  const ref = generateInquiryRef(new Date('2026-11-29T10:00:00Z'), 'AB12');
  assert.equal(ref, 'GM-2026-AB12');
});

test('projectInquirySchema rejects missing consent or invalid email', () => {
  const invalid = projectInquirySchema.safeParse({
    division: 'Websites',
    service: 'Static Business Website',
    summary: 'Build a fast business website for our firm.',
    budgetRange: '₹5,000 – ₹12,000',
    timeline: '5–7 days',
    contactName: 'Rohan Mehta',
    contactEmail: 'not-an-email',
    contactPhone: '+91 98765 43210',
    consentAccepted: false,
  });
  assert.equal(invalid.success, false);

  const valid = projectInquirySchema.safeParse({
    division: 'Web Applications',
    service: 'Custom CRM / ERP Software',
    summary: 'Build a customer portal for B2B orders with GST invoicing.',
    budgetRange: '₹2,50,000 – ₹6,00,000',
    timeline: '6–10 weeks',
    contactName: 'Rohan Mehta',
    contactEmail: 'rohan@acme.in',
    contactPhone: '+91 98765 43210',
    companyName: 'Acme Logistics',
    consentAccepted: true,
  });
  assert.equal(valid.success, true);
});

test('classifySessionVerificationResponse distinguishes backend JSON from static SPA fallback', () => {
  assert.equal(classifySessionVerificationResponse(200, 'application/json; charset=utf-8'), 'ok');
  assert.equal(classifySessionVerificationResponse(401, 'application/json'), 'unauthorized');
  assert.equal(classifySessionVerificationResponse(403, 'application/json'), 'unauthorized');
  assert.equal(classifySessionVerificationResponse(404, 'text/html; charset=utf-8'), 'unavailable');
  assert.equal(classifySessionVerificationResponse(200, 'text/html; charset=utf-8'), 'unavailable');
  assert.equal(classifySessionVerificationResponse(500, 'text/plain'), 'unavailable');
});

test('formatAuthErrorDetails surfaces clear unauthorized-domain hostname and Firebase Console link', () => {
  const unauth = formatAuthErrorDetails(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'growmore-web.vercel.app',
    'vibrant-analyzer-m67m6'
  );
  assert.equal(unauth.code, 'auth/unauthorized-domain');
  assert.equal(unauth.unauthorizedHostname, 'growmore-web.vercel.app');
  assert.equal(
    unauth.consoleUrl,
    'https://console.firebase.google.com/project/vibrant-analyzer-m67m6/authentication/settings'
  );
  assert.ok(unauth.message.includes('growmore-web.vercel.app'));

  const closed = formatAuthErrorDetails({ code: 'auth/popup-closed-by-user' });
  assert.equal(closed.code, 'auth/popup-closed-by-user');
  assert.ok(closed.message.toLowerCase().includes('closed'));

  const disallowed = formatAuthErrorDetails({ code: 'auth/disallowed-useragent' });
  assert.equal(disallowed.code, 'auth/disallowed-useragent');
  assert.ok(disallowed.message.includes('Chrome'));

  const opNotAllowed = formatAuthErrorDetails({ code: 'auth/operation-not-allowed' });
  assert.equal(opNotAllowed.code, 'auth/operation-not-allowed');
  assert.ok(opNotAllowed.message.includes('auth/operation-not-allowed'));
  assert.ok(!opNotAllowed.message.toLowerCase().includes('network connection error'));

  const unknownCfg = formatAuthErrorDetails({ code: 'auth/custom-config-error', message: 'Misconfigured' });
  assert.equal(unknownCfg.code, 'auth/custom-config-error');
  assert.ok(unknownCfg.message.includes('auth/custom-config-error'));
});

test('detectInAppBrowser identifies WhatsApp, social webviews, and regular browsers accurately', () => {
  assert.deepEqual(
    detectInAppBrowser('Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 WhatsApp/2.24.1 Mobile'),
    { isInApp: true, appName: 'WhatsApp' }
  );
  assert.deepEqual(
    detectInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Instagram 310.0'),
    { isInApp: true, appName: 'Instagram' }
  );
  assert.deepEqual(
    detectInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) FBAN/FBIOS;FBAV/440.0'),
    { isInApp: true, appName: 'Facebook' }
  );
  assert.deepEqual(
    detectInAppBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36'),
    { isInApp: false, appName: null }
  );
});

test('shouldFallbackToRedirect falls back on popup/mobile errors only in top-level windows', () => {
  const desktopUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0';
  const mobileUa = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1';

  assert.equal(shouldFallbackToRedirect('auth/popup-blocked', desktopUa, true), true);
  assert.equal(shouldFallbackToRedirect('auth/popup-closed-by-user', desktopUa, true), true);
  assert.equal(
    shouldFallbackToRedirect('auth/operation-not-supported-in-this-environment', desktopUa, true),
    true
  );
  assert.equal(shouldFallbackToRedirect('auth/unknown', mobileUa, true), true);

  // Never fall back inside iframes or on non-redirectable configuration/webview errors
  assert.equal(shouldFallbackToRedirect('auth/popup-blocked', desktopUa, false), false);
  assert.equal(shouldFallbackToRedirect('auth/unauthorized-domain', desktopUa, true), false);
  assert.equal(shouldFallbackToRedirect('auth/disallowed-useragent', mobileUa, true), false);
  assert.equal(shouldFallbackToRedirect('auth/network-request-failed', desktopUa, true), false);
});

test('getExternalLoginUrl avoids localhost and returns production Vercel login URL', () => {
  assert.equal(
    getExternalLoginUrl('https://growmoreshop.vercel.app'),
    'https://growmoreshop.vercel.app/login'
  );
  assert.equal(
    getExternalLoginUrl('http://localhost:3000'),
    'https://growmoreshop.vercel.app/login'
  );
});

test('buildPublicQuotationPayload sets status="new", consentAccepted=true, and includes estimatedCost', () => {
  const payload = buildPublicQuotationPayload({
    referenceNumber: 'GM-2026-TEST',
    division: 'Websites',
    service: 'Static Business Website',
    estimatedCost: '₹5,000 – ₹12,000',
    budgetRange: '₹5,000 – ₹15,000',
    timeline: '5–7 days',
    contactName: 'Rohan Mehta',
    contactEmail: 'rohan@company.in',
    contactPhone: '+91 98765 43210',
    companyName: 'Acme Pvt Ltd',
    summary: '5-page business site with WhatsApp quote integration.',
  });
  assert.equal(payload.status, 'new');
  assert.equal(payload.consentAccepted, true);
  assert.equal(payload.estimatedCost, '₹5,000 – ₹12,000');
  assert.equal(payload.source, 'public_quotation');
  assert.equal(payload.internalNotes, '');
  assert.equal(payload.assignedTo, '');

  const wa = buildQuotationWhatsAppMessage({
    companyName: 'GrowMore',
    referenceNumber: payload.referenceNumber,
    division: payload.division,
    service: payload.service,
    estimatedCost: payload.estimatedCost,
    budgetRange: payload.budgetRange,
    timeline: payload.timeline,
    contactName: payload.contactName,
    contactEmail: payload.contactEmail,
    contactPhone: payload.contactPhone,
    clientCompany: payload.companyName,
    summary: payload.summary,
  });
  assert.ok(wa.includes('Estimated Cost: ₹5,000 – ₹12,000'));
});

test('safeReadJsonResponse safely avoids SyntaxError when Vercel returns HTML fallback', async () => {
  const htmlRes = new Response('<!doctype html><html><body>SPA</body></html>', {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
  const parsedHtml = await safeReadJsonResponse(htmlRes);
  assert.deepEqual(parsedHtml, { isJson: false, data: null });

  const jsonRes = new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
  const parsedJson = await safeReadJsonResponse<{ ok: boolean }>(jsonRes);
  assert.deepEqual(parsedJson, { isJson: true, data: { ok: true } });
});

import {
  ADMIN_ACCESS_DENIED_MESSAGE,
  isAllowedAdminEmail,
  mapGoogleLoginErrorMessage,
  resolveVerifiedAdminRole,
} from './domain';

test('isAllowedAdminEmail matches only verified anupamtestbook9555@gmail.com case-insensitively', () => {
  assert.equal(isAllowedAdminEmail('anupamtestbook9555@gmail.com', true), true);
  assert.equal(isAllowedAdminEmail('  ANUPAMTESTBOOK9555@Gmail.com ', true), true);
  assert.equal(isAllowedAdminEmail('anupamtestbook9555@gmail.com', false), false);
  assert.equal(isAllowedAdminEmail('other@gmail.com', true), false);
  assert.equal(isAllowedAdminEmail('', true), false);
});

test('mapGoogleLoginErrorMessage returns exact access denied message and hides internals', () => {
  const denied = mapGoogleLoginErrorMessage({ code: 'auth/unauthorized-admin' });
  assert.equal(denied, ADMIN_ACCESS_DENIED_MESSAGE);
  assert.equal(
    denied,
    'Access Denied: This Google account is not authorized to access the Admin Panel.'
  );

  const cancelled = mapGoogleLoginErrorMessage({ code: 'auth/popup-closed-by-user' });
  assert.ok(cancelled.toLowerCase().includes('cancelled'));

  const blocked = mapGoogleLoginErrorMessage({ code: 'auth/popup-blocked' });
  assert.ok(blocked.toLowerCase().includes('pop-up'));

  const rateLimited = mapGoogleLoginErrorMessage({ code: 'auth/too-many-requests' });
  assert.ok(rateLimited.includes('Too many'));

  for (const msg of [denied, cancelled, blocked, rateLimited]) {
    assert.equal(/firebase|auth\/|console\.firebase/i.test(msg), false);
  }
});

test('resolveVerifiedAdminRole grants SUPER_ADMIN solely to verified anupamtestbook9555@gmail.com', () => {
  assert.equal(
    resolveVerifiedAdminRole({
      email: 'other@gmail.com',
      emailVerified: true,
      adminDoc: { role: 'ADMIN', status: 'active' },
    }),
    'CLIENT'
  );
  assert.equal(
    resolveVerifiedAdminRole({
      email: 'visitor@gmail.com',
      emailVerified: true,
      adminDoc: null,
    }),
    'CLIENT'
  );
  assert.equal(
    resolveVerifiedAdminRole({
      email: 'anupamtestbook9555@gmail.com',
      emailVerified: false,
      adminDoc: null,
    }),
    'CLIENT'
  );
  assert.equal(
    resolveVerifiedAdminRole({
      email: 'ANUPAMTESTBOOK9555@gmail.com',
      emailVerified: true,
      adminDoc: null,
    }),
    'SUPER_ADMIN'
  );
});
