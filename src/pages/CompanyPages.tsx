import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import { DELIVERY_PROCESS } from '../data/growmoreData';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import {
  GROWMORE_EASE,
  RevealBlock,
  StaggerContainer,
  StaggerItem,
} from '../components/MotionPrimitives';

interface CompanyPagesProps {
  page: 'about' | 'pricing' | 'industries' | 'faq' | 'privacy' | 'terms';
  onNavigate: (path: string) => void;
}

export function CompanyPages({ page, onNavigate }: CompanyPagesProps) {
  const { packages, industries, faqs, divisions, cmsBlocks, siteSettings } = useSiteCatalog();
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const brandName = siteSettings.companyName || 'GrowMore';
  const aboutCms = cmsBlocks.find((c) => c.slug === 'about-overview');

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  if (page === 'about') {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <RevealBlock className="space-y-4">
          <p className="text-xs font-medium text-[#777F89]">About {brandName}</p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight [text-wrap:balance]">
            {aboutCms?.title || 'One Partner for Websites, Apps & Business Automation'}
          </h1>
          <p className="text-base sm:text-lg text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            {aboutCms?.subtitle ||
              `${brandName} is a digital solutions and software engineering studio spanning ${divisions.length} specialized categories—serving startups, SMBs, and growing enterprises across India and globally.`}
          </p>
        </RevealBlock>

        <RevealBlock className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-[#20252B] relative">
          <img
            src="/src/assets/images/people_leadership_team_1796034881539.jpg"
            alt="GrowMore leadership, engineering, creative, and growth specialists in a studio planning session"
            referrerPolicy="no-referrer"
            className="w-full aspect-[16/9] object-cover"
          />
          <div className="inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white sm:absolute">
            <p className="font-display text-base font-bold">
              Multidisciplinary Studio Collaboration · Bengaluru & Remote
            </p>
            <p className="text-xs text-neutral-200 mt-0.5">
              Engineers, product designers, commercial media editors, and growth strategists aligned in one team.
            </p>
          </div>
        </RevealBlock>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StaggerItem className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold">Our Mission</h2>
            <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              Eliminate the friction between software development, visual branding, AI automation, and measurable digital marketing.
            </p>
          </StaggerItem>
          <StaggerItem className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold">How We Work</h2>
            <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              Transparent milestones, direct project lead reviews, and honest INR quotation-first scoping.
            </p>
          </StaggerItem>
          <StaggerItem className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold">Regional Grounding</h2>
            <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              India-first operations (INR default, Asia/Kolkata timezone, configurable GST billing) built to serve global teams.
            </p>
          </StaggerItem>
        </StaggerContainer>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">Our Delivery Architecture</h2>
            <a
              href="/process"
              onClick={(e) => go(e, '/process')}
              className="text-sm font-semibold gm-accent-text hover:underline"
            >
              Interactive walkthrough
            </a>
          </div>
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DELIVERY_PROCESS.map((p) => (
              <StaggerItem
                key={p.step}
                className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-2"
              >
                <span className="font-mono text-xs text-[#777F89]">
                  {p.step} · {p.name}
                </span>
                <p className="text-sm text-[#4B5563] dark:text-neutral-300">{p.detail}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    );
  }

  if (page === 'pricing') {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <RevealBlock className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-[#777F89]">Indian Market Pricing Catalog (INR ₹)</p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Transparent INR Starting Prices & Custom Quotations
          </h1>
          <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            Clear starting prices designed for Indian startups, SMBs, and growing enterprises. Final line-item quotations and applicable GST are confirmed after a quick scope review.
          </p>
        </RevealBlock>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages.map((pkg) => {
            const quoteParams = new URLSearchParams();
            if (pkg.divisionName) quoteParams.set('division', pkg.divisionName);
            if (pkg.serviceName) quoteParams.set('service', pkg.serviceName);
            quoteParams.set('tier', pkg.tier);
            const quoteHref = `/start-project?${quoteParams.toString()}`;

            return (
              <StaggerItem key={pkg.id}>
                <div
                  data-testid="pricing-package-card"
                  className="gm-interactive-card h-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-7 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#777F89]">{pkg.audience}</p>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold gm-accent-soft gm-accent-text whitespace-nowrap shrink-0">
                        INR Pricing
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-bold">{pkg.tier}</h2>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider font-semibold text-[#777F89]">
                        Starting Price
                      </p>
                      <p className="font-display text-3xl font-extrabold tabular-nums gm-accent-text mt-0.5">
                        {pkg.priceLabel}
                      </p>
                      <p className="text-xs text-[#777F89] mt-0.5">{pkg.cadence}</p>
                    </div>
                    <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                      {pkg.summary}
                    </p>
                    <ul className="space-y-2.5 pt-3 border-t border-neutral-100 dark:border-neutral-800 text-sm">
                      {pkg.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <CheckCircle2 className="gm-card-icon w-4 h-4 gm-accent-text mt-0.5 shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={quoteHref}
                    onClick={(e) => go(e, quoteHref)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl gm-btn-primary text-xs sm:text-sm font-semibold text-center"
                  >
                    Get Quotation for Your Project <ArrowRight className="w-4 h-4 shrink-0" />
                  </a>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    );
  }

  if (page === 'industries') {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <RevealBlock className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-[#777F89]">Industries</p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Sectors We Partner With
          </h1>
          <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            Tailored digital engineering, visual identity, and acquisition systems built around each sector’s operational constraints.
          </p>
        </RevealBlock>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {industries.map((ind) => (
            <StaggerItem
              key={ind.id}
              className="gm-interactive-card rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
            >
              <p className="text-xs text-[#777F89]">{ind.focus}</p>
              <h2 className="font-display text-xl font-bold">{ind.name}</h2>
              <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                {ind.summary}
              </p>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    );
  }

  if (page === 'faq') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <RevealBlock className="space-y-3">
          <p className="text-xs font-medium text-[#777F89]">FAQ</p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Frequently Asked Questions
          </h1>
        </RevealBlock>
        <div className="space-y-3">
          {faqs.map((item) => {
            const expanded = openFaqId === null || openFaqId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setOpenFaqId((prev) => (prev === item.id ? '' : item.id))
                  }
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-neutral-50/70 dark:hover:bg-[#16191D]/60 transition-colors"
                >
                  <div>
                    {item.category && (
                      <span className="block text-[11px] font-mono text-[#777F89] mb-1">
                        {item.category}
                      </span>
                    )}
                    <h2 className="font-display text-base sm:text-lg font-bold">{item.q}</h2>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[#777F89] transition-transform duration-200 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={reduced ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={reduced ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: GROWMORE_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-1 text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed border-t border-neutral-100 dark:border-neutral-800/70">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (page === 'privacy') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Privacy Notice</h1>
        <p className="text-xs text-[#777F89]">
          Draft baseline notice — subject to formal legal review before commercial launch.
        </p>
        <div className="space-y-4 text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
          <p>
            GrowMore collects only the personal and business details necessary to respond to project quotation requests, deliver contracted services, and operate authenticated admin workflows.
          </p>
          <p>
            <strong>Project Inquiries & Chat Lead Capture:</strong> Contact details submitted through Get Quotation for Your Project, Contact, or the optional GrowMore Assistant inquiry card are stored only with explicit user consent and timestamped for follow-up.
          </p>
          <p>
            <strong>Workspace Data:</strong> Google Workspace integrations (Gmail, Google Calendar, Google Chat) access authorized data solely in-session after explicit user permission and confirmation before any message or event mutation.
          </p>
          <p>
            <strong>Data Access & Deletion:</strong> Clients may request inquiry updates or deletion through the support channel or by contacting {siteSettings.contactEmail}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Service Terms</h1>
      <p className="text-xs text-[#777F89]">
        Draft baseline terms — subject to qualified legal and tax counsel review prior to commercial execution.
      </p>
      <div className="space-y-4 text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
        <p>
          All custom software, branding, media production, and marketing engagements are governed by an accepted line-item quotation or statement of work specifying deliverables, milestones, currency (default INR), and applicable GST.
        </p>
        <p>
          <strong>Quotation Acceptance:</strong> Receiving an initial estimate or quotation brief does not constitute binding acceptance. Formal acceptance requires an explicit written confirmation recorded with timestamp and version.
        </p>
        <p>
          <strong>Deliverable Approvals:</strong> Milestones and staging links shared for review are approved or revised directly with your GrowMore delivery lead before final rollout.
        </p>
      </div>
    </div>
  );
}
