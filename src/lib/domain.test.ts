import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOnboardingEmailHtml,
  buildOnboardingWhatsAppMessage,
  buildQuotationWhatsAppMessage,
  calculateCommercialTotals,
  calculateInvoiceBalance,
  calculateProjectProgress,
  escapeHtmlText,
  formatCurrency,
  formatWhatsAppUrl,
  generateInquiryRef,
  normalizeEmail,
  normalizeWhatsAppDigits,
  projectInquirySchema,
  resolveAccountDestination,
  resolveQuotationPreselect,
  resolveRoleFromAllowlist,
  sanitizeMediaUrl,
} from './domain';

test('normalizeEmail trims whitespace and lowercases consistently', () => {
  assert.equal(normalizeEmail('  AnupamTestbook9555@Gmail.COM  '), 'anupamtestbook9555@gmail.com');
});

test('resolveRoleFromAllowlist enforces verified emails and server-controlled roles', () => {
  assert.equal(
    resolveRoleFromAllowlist('anupamtestbook9555@gmail.com', true, []),
    'SUPER_ADMIN'
  );
  assert.equal(
    resolveRoleFromAllowlist('anupamtestbook9555@gmail.com', false, []),
    'CLIENT'
  );
  assert.equal(
    resolveRoleFromAllowlist('ops@growmore.in', true, ['ops@growmore.in']),
    'ADMIN'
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
