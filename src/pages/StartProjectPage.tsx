import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, MailCheck, MessageCircle } from 'lucide-react';
import {
  BUDGET_RANGES_INR,
  PACKAGE_PRESELECT_MAP,
  TIMELINE_OPTIONS,
} from '../data/growmoreData';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import {
  buildPublicQuotationPayload,
  buildQuotationWhatsAppMessage,
  formatWhatsAppUrl,
  generateInquiryRef,
  isMobileUserAgent,
  projectInquirySchema,
  resolveQuotationPreselect,
} from '../lib/domain';
import { submitPublicQuotationRequest } from '../lib/firestoreRepo';
import { GROWMORE_EASE } from '../components/MotionPrimitives';

interface StartProjectPageProps {
  onNavigate: (path: string) => void;
}

export function StartProjectPage({ onNavigate }: StartProjectPageProps) {
  const { divisions, serviceItems, siteSettings } = useSiteCatalog();
  const reduced = useReducedMotion();

  const resolveInitialPreselect = () => {
    const params = new URLSearchParams(window.location.search);
    const tierParam = (params.get('tier') || '').trim().toLowerCase();
    const tierPreset = tierParam ? PACKAGE_PRESELECT_MAP[tierParam] : undefined;
    const rawDiv = params.get('division') || tierPreset?.divisionName;
    const rawSvc = params.get('service') || tierPreset?.serviceName;
    return resolveQuotationPreselect(divisions, rawDiv, rawSvc);
  };

  const initialPreselect = resolveInitialPreselect();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(1);
  const [division, setDivision] = useState(initialPreselect.divisionName);
  const [service, setService] = useState(initialPreselect.serviceName);
  const [summary, setSummary] = useState('');
  const [objectives, setObjectives] = useState('');
  const [budgetRange, setBudgetRange] = useState(BUDGET_RANGES_INR[1]);
  const [timeline, setTimeline] = useState(TIMELINE_OPTIONS[1]);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [websiteTrap, setWebsiteTrap] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);
  const [emailDispatchNote, setEmailDispatchNote] = useState<string | null>(null);
  const [whatsAppUrl, setWhatsAppUrl] = useState<string | null>(null);
  const [idempotencyKey] = useState(
    () => `inq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  useEffect(() => {
    const syncFromSearch = () => {
      const params = new URLSearchParams(window.location.search);
      const tierParam = (params.get('tier') || '').trim().toLowerCase();
      const tierPreset = tierParam ? PACKAGE_PRESELECT_MAP[tierParam] : undefined;
      const rawDiv = params.get('division') || tierPreset?.divisionName;
      const rawSvc = params.get('service') || tierPreset?.serviceName;
      if (rawDiv || rawSvc) {
        const resolved = resolveQuotationPreselect(divisions, rawDiv, rawSvc);
        setDivision(resolved.divisionName);
        setService(resolved.serviceName);
        return;
      }
      if (divisions.length > 0 && !divisions.some((d) => d.name === division)) {
        setDivision(divisions[0].name);
        setService(divisions[0].services[0] || '');
      }
    };
    syncFromSearch();
    window.addEventListener('popstate', syncFromSearch);
    return () => window.removeEventListener('popstate', syncFromSearch);
  }, [divisions]);

  const activeDivision = divisions.find((d) => d.name === division) || divisions[0];

  const availableServices = useMemo(() => {
    const list = activeDivision?.services || [];
    if (service && !list.includes(service)) {
      return [service, ...list];
    }
    return list;
  }, [activeDivision, service]);

  const selectedServiceItem = useMemo(
    () =>
      serviceItems.find(
        (item) =>
          item.title.toLowerCase() === service.toLowerCase() &&
          (item.categoryName.toLowerCase() === division.toLowerCase() ||
            item.categorySlug === activeDivision?.slug)
      ) || serviceItems.find((item) => item.title.toLowerCase() === service.toLowerCase()),
    [serviceItems, service, division, activeDivision]
  );

  const handleDivisionSelect = (divName: string) => {
    setDivision(divName);
    const found = divisions.find((d) => d.name === divName);
    if (found && found.services.length) {
      setService(found.services[0]);
    }
  };

  const validateCurrentStep = (): boolean => {
    setError(null);
    if (step === 2 && summary.trim().length < 15) {
      setError('Please describe your project scope (at least 15 characters).');
      return false;
    }
    if (step === 5) {
      if (contactName.trim().length < 2) {
        setError('Please enter your full name.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
        setError('Please enter a valid email address.');
        return false;
      }
      if (!/^[+\d\s\-()]{7,40}$/.test(contactPhone.trim())) {
        setError('Please enter a valid phone number (e.g. +91 98765 43210).');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (!validateCurrentStep()) return;
    if (step < 6) setStep((s) => (s + 1) as any);
  };

  const prevStep = () => {
    setError(null);
    if (step > 1 && step < 7) setStep((s) => (s - 1) as any);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = projectInquirySchema.safeParse({
      division,
      service,
      summary,
      objectives,
      budgetRange,
      timeline,
      contactName,
      contactEmail,
      contactPhone,
      companyName,
      source: 'public_quotation',
      consentAccepted,
      websiteTrap,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const ref = generateInquiryRef();
      const estimatedCost = selectedServiceItem?.priceRange || parsed.data.budgetRange;
      const quotationPayload = buildPublicQuotationPayload({
        referenceNumber: ref,
        division: parsed.data.division,
        service: parsed.data.service,
        estimatedCost,
        budgetRange: parsed.data.budgetRange,
        timeline: parsed.data.timeline,
        objectives: parsed.data.objectives,
        contactName: parsed.data.contactName,
        contactEmail: parsed.data.contactEmail,
        contactPhone: parsed.data.contactPhone,
        companyName: parsed.data.companyName,
        summary: parsed.data.summary,
        source: 'public_quotation',
      });

      let savedToFirestore = false;
      try {
        await submitPublicQuotationRequest(quotationPayload);
        savedToFirestore = true;
      } catch (firestoreErr) {
        console.warn('Firestore quotation save warning (WhatsApp flow continues):', firestoreErr);
      }

      const waMsg = buildQuotationWhatsAppMessage({
        companyName: siteSettings.companyName,
        referenceNumber: ref,
        division: parsed.data.division,
        service: parsed.data.service,
        estimatedCost,
        budgetRange: parsed.data.budgetRange,
        timeline: parsed.data.timeline,
        contactName: parsed.data.contactName,
        contactEmail: parsed.data.contactEmail,
        contactPhone: parsed.data.contactPhone,
        clientCompany: parsed.data.companyName,
        summary: parsed.data.summary,
      });
      const waLink = formatWhatsAppUrl(siteSettings.whatsappNumber, waMsg);

      setReferenceNumber(ref);
      setWhatsAppUrl(waLink);
      setEmailDispatchNote(
        savedToFirestore
          ? 'Quotation saved directly to our Admin Quotations Panel & ready on WhatsApp.'
          : 'Your quotation summary is ready on WhatsApp. Tap the button below if WhatsApp did not open automatically.'
      );
      setStep(7);

      // Automatically launch WhatsApp (direct redirect on mobile to prevent popup blocking; new tab on desktop)
      try {
        if (typeof navigator !== 'undefined' && isMobileUserAgent(navigator.userAgent)) {
          window.setTimeout(() => {
            window.location.href = waLink;
          }, 100);
        } else {
          window.open(waLink, '_blank', 'noopener,noreferrer');
        }
      } catch {
        // Ignore popup restrictions; fallback button stays visible on Step 7
      }
    } catch (err: any) {
      setError(err?.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = ['Service', 'Details', 'Budget', 'Timeline', 'Contact', 'Review'];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#777F89]">Quotation & Project Scoping</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          {siteSettings.heroCtaLabel || 'Get Quotation for Your Project'}
        </h1>
        <p className="text-sm sm:text-base text-[#4B5563] dark:text-neutral-300">
          Complete six brief steps across our {divisions.length} service categories to generate a quotation reference, notify our studio desk, and open WhatsApp chat directly.
        </p>
      </div>

      {/* Stepper Indicator */}
      {step <= 6 && (
        <nav aria-label="Inquiry steps" className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {stepLabels.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const completed = step > num;
            return (
              <button
                key={label}
                type="button"
                disabled={num > step}
                onClick={() => {
                  if (num < step) setStep(num as any);
                }}
                className={`text-left px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? 'gm-accent-border gm-accent-bg'
                    : completed
                    ? 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-[#101214] dark:text-neutral-200'
                    : 'border-neutral-200 dark:border-neutral-800 text-[#777F89] opacity-60 cursor-not-allowed'
                }`}
              >
                <span className="font-mono mr-1.5">0{num}</span>
                {label}
              </button>
            );
          })}
        </nav>
      )}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 sm:p-8 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={reduced ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -10 }}
            transition={{ duration: 0.2, ease: GROWMORE_EASE }}
          >
            {step === 1 && (
              <div className="space-y-6">
                <h2 className="font-display text-xl font-bold">
                  1. Select Service Category ({divisions.length} Available)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {divisions.map((div) => (
                    <button
                      key={div.slug}
                      type="button"
                      onClick={() => handleDivisionSelect(div.name)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        division === div.name
                          ? 'gm-accent-border gm-accent-soft'
                          : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-[#777F89]">{div.index}</span>
                        <div className="flex items-center gap-2">
                          {div.startingPriceLabel && (
                            <span className="text-[11px] font-semibold gm-accent-text tabular-nums">
                              {div.startingPriceLabel}
                            </span>
                          )}
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-6 rounded-full"
                            style={{ backgroundColor: div.accentHex }}
                          />
                        </div>
                      </div>
                      <p className="font-display font-bold text-base mt-1">{div.name}</p>
                    </button>
                  ))}
                </div>

                {activeDivision && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="wizard-service" className="block text-xs font-medium mb-1.5">
                        Specific Service
                      </label>
                      <select
                        id="wizard-service"
                        value={service}
                        onChange={(e) => setService(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                      >
                        {availableServices.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedServiceItem && (
                      <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#101214] dark:text-white">
                          Indicative Investment:{' '}
                          <span className="gm-accent-text">{selectedServiceItem.priceRange}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#777F89]">
                          <Clock className="w-3.5 h-3.5" /> Typical Timeline:{' '}
                          {selectedServiceItem.timeline}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold">2. Project Details & Objectives</h2>
                <div>
                  <label htmlFor="wizard-summary" className="block text-xs font-medium mb-1.5">
                    Project Summary *
                  </label>
                  <textarea
                    id="wizard-summary"
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Describe what you are building, who it serves, and key features required..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
                <div>
                  <label htmlFor="wizard-objectives" className="block text-xs font-medium mb-1.5">
                    Business Objectives or Reference Links (Optional)
                  </label>
                  <textarea
                    id="wizard-objectives"
                    rows={3}
                    value={objectives}
                    onChange={(e) => setObjectives(e.target.value)}
                    placeholder="Target outcomes, integrations needed, or reference URLs..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold">3. Indicative Budget Range (INR)</h2>
                <p className="text-sm text-[#777F89]">
                  Helps us recommend the right architecture and delivery phasing.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BUDGET_RANGES_INR.map((range) => (
                    <button
                      key={range}
                      type="button"
                      onClick={() => setBudgetRange(range)}
                      className={`text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors ${
                        budgetRange === range
                          ? 'gm-accent-border gm-accent-soft'
                          : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      {range}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold">4. Target Timeline</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {TIMELINE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTimeline(opt)}
                      className={`text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors ${
                        timeline === opt
                          ? 'gm-accent-border gm-accent-soft'
                          : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold">5. Your Contact Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="wizard-name" className="block text-xs font-medium mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="wizard-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Rohan Mehta"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                  </div>
                  <div>
                    <label htmlFor="wizard-email" className="block text-xs font-medium mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="wizard-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="rohan@company.in"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                  </div>
                  <div>
                    <label htmlFor="wizard-phone" className="block text-xs font-medium mb-1.5">
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="wizard-phone"
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                  </div>
                  <div>
                    <label htmlFor="wizard-company" className="block text-xs font-medium mb-1.5">
                      Company / Organization (Optional)
                    </label>
                    <input
                      id="wizard-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Acme Technologies Pvt Ltd"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                  className="hidden"
                />
              </div>
            )}

            {step === 6 && (
              <form onSubmit={handleSubmit} className="space-y-6">
                <h2 className="font-display text-xl font-bold">6. Review & Submit Inquiry</h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] p-5 text-sm">
                  <div>
                    <dt className="text-xs text-[#777F89]">Service Category</dt>
                    <dd className="font-semibold mt-0.5">{division}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#777F89]">Specific Service</dt>
                    <dd className="font-semibold mt-0.5">{service}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#777F89]">Budget Range</dt>
                    <dd className="font-semibold mt-0.5">{budgetRange}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#777F89]">Timeline</dt>
                    <dd className="font-semibold mt-0.5">{timeline}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#777F89]">Contact</dt>
                    <dd className="font-semibold mt-0.5">
                      {contactName} · {contactEmail} · {contactPhone}
                      {companyName ? ` · ${companyName}` : ''}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#777F89]">Project Summary</dt>
                    <dd className="mt-0.5 text-[#4B5563] dark:text-neutral-300">{summary}</dd>
                  </div>
                </dl>

                <label className="flex items-start gap-2.5 text-xs text-[#4B5563] dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I consent to {siteSettings.companyName} storing this inquiry and contacting me via email or WhatsApp regarding project scoping and quotation.
                  </span>
                </label>

                {error && (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gm-btn-primary text-sm font-semibold disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Submit & Open WhatsApp Quote'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {step === 7 && referenceNumber && (
              <div className="py-4 space-y-5">
                <div className="flex items-center gap-3 gm-accent-text">
                  <CheckCircle2 className="w-7 h-7 shrink-0" />
                  <h2 className="font-display text-2xl font-bold">Project Inquiry Confirmed</h2>
                </div>
                <p className="text-sm sm:text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                  Your quotation inquiry has been logged in our pipeline with reference number{' '}
                  <strong className="font-mono text-[#101214] dark:text-white">
                    {referenceNumber}
                  </strong>
                  . Our team will review your requirements and reach out shortly.
                </p>

                {emailDispatchNote && (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>{emailDispatchNote}</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  {whatsAppUrl && (
                    <a
                      href={whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="step7-whatsapp-fallback"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#065F46] hover:bg-[#047857] dark:bg-[#059669] dark:hover:bg-[#047857] text-white text-sm font-bold shadow-sm transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 fill-current" />
                      Open WhatsApp Quotation Chat
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="px-5 py-2.5 rounded-xl gm-btn-primary text-sm font-semibold"
                  >
                    Return to Home
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/work')}
                    className="px-5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-semibold"
                  >
                    Explore Case Studies
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {step < 6 && (
          <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-4">
            {error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium">
                {error}
              </p>
            )}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={prevStep}
                disabled={step === 1}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>
              <button
                type="button"
                onClick={nextStep}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gm-btn-primary text-sm font-semibold"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
