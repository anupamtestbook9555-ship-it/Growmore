import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import {
  DELIVERY_PROCESS,
  PORTFOLIO_CATEGORIES,
  TECHNOLOGY_STACK,
} from '../data/growmoreData';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { sanitizeMediaUrl } from '../lib/domain';
import { WindFlowBackdrop } from '../components/WindFlowBackdrop';
import {
  GROWMORE_EASE,
  RevealBlock,
  StaggerContainer,
  StaggerItem,
} from '../components/MotionPrimitives';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const prefersReducedMotion = useReducedMotion();
  const {
    siteSettings,
    divisions,
    serviceItems,
    portfolio,
    industries,
    insights,
    cmsBlocks,
  } = useSiteCatalog();

  const [workFilter, setWorkFilter] = useState<string>('All');
  const [activeCatalogCat, setActiveCatalogCat] = useState<string>('websites');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const heroCms = cmsBlocks.find((c) => c.slug === 'hero-headline');

  const workFilters = useMemo(() => {
    const ordered = new Set<string>(PORTFOLIO_CATEGORIES);
    portfolio.forEach((p) => {
      if (p.category) ordered.add(p.category);
    });
    return Array.from(ordered);
  }, [portfolio]);

  const filteredWork = useMemo(() => {
    if (workFilter === 'All') {
      const seenCategories = new Set<string>();
      const flagship: typeof portfolio = [];
      for (const item of portfolio) {
        if (!seenCategories.has(item.category)) {
          seenCategories.add(item.category);
          flagship.push(item);
        }
        if (flagship.length >= 6) break;
      }
      if (flagship.length < 6) {
        for (const item of portfolio) {
          if (!flagship.some((f) => f.slug === item.slug)) {
            flagship.push(item);
          }
          if (flagship.length >= 6) break;
        }
      }
      return flagship;
    }
    return portfolio.filter((item) => item.category === workFilter);
  }, [portfolio, workFilter]);

  const activeCategoryObj =
    divisions.find((d) => d.slug === activeCatalogCat) || divisions[0];

  const featuredCategoryItems = useMemo(() => {
    const targetSlug = activeCategoryObj?.slug || 'websites';
    return serviceItems.filter((item) => item.categorySlug === targetSlug);
  }, [serviceItems, activeCategoryObj]);

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  const heroImg = sanitizeMediaUrl(
    siteSettings.heroImageUrl,
    '/src/assets/images/hero_agency_studio_1796000065761.jpg'
  );

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-[#F8FAFC] transition-colors duration-200">
      {/* 1. Hero Split Section with Wind-Flow Backdrop */}
      <section className="relative overflow-hidden">
        <WindFlowBackdrop variant="hero" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: GROWMORE_EASE }}
              className="lg:col-span-6 flex flex-col justify-between space-y-8"
            >
              <div className="space-y-6">
                <p className="text-xs sm:text-sm font-medium text-[#777F89] dark:text-neutral-400">
                  {siteSettings.heroEyebrow}
                </p>

                <h1 className="font-display text-[clamp(2.25rem,4.3vw,3.75rem)] font-extrabold tracking-tight leading-[1.08] [text-wrap:balance]">
                  {heroCms?.title || siteSettings.heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-[#4B5563] dark:text-neutral-300 leading-relaxed max-w-xl">
                  {heroCms?.subtitle || siteSettings.heroSubtitle}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href="/start-project"
                    onClick={(e) => go(e, '/start-project')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-xl gm-btn-primary whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                  >
                    {siteSettings.heroCtaLabel || 'Get Quotation for Your Project'}
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="/services"
                    onClick={(e) => go(e, '/services')}
                    className="gm-btn-secondary inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-xl border border-neutral-300 dark:border-neutral-700 text-[#101214] dark:text-white bg-white/75 dark:bg-[#20252B]/70 whitespace-nowrap shrink-0"
                  >
                    Explore Services Catalog
                  </a>
                </div>

                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-3 gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="block font-display font-bold text-lg tabular-nums">
                      {divisions.length} Core
                    </span>
                    <span className="text-[#777F89]">Service Categories</span>
                  </div>
                  <div>
                    <span className="block font-display font-bold text-lg tabular-nums">
                      From ₹5,000
                    </span>
                    <span className="text-[#777F89]">Transparent INR Plans</span>
                  </div>
                  <div>
                    <span className="block font-display font-bold text-lg tabular-nums">
                      {serviceItems.length} Solutions
                    </span>
                    <span className="text-[#777F89]">Tiered Deliverables</span>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.06, ease: GROWMORE_EASE }}
              className="lg:col-span-6"
            >
              <div className="gm-interactive-card relative h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-[#20252B]">
                {!failedImages['hero'] ? (
                  <img
                    src={heroImg}
                    alt={`${siteSettings.companyName} multidisciplinary technology and creative studio workspace`}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((p) => ({ ...p, hero: true }))}
                    className="gm-card-media w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col justify-end p-8 bg-gradient-to-br from-[#101214] to-[#20252B] text-white">
                    <p className="font-display text-2xl font-bold">{siteSettings.companyName} Studio</p>
                    <p className="text-sm text-neutral-300 mt-1">
                      Websites, Web Applications, Mobile Apps & Business Automation
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 p-5 pr-12 sm:pr-5 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                  <p className="text-xs font-medium text-neutral-200 leading-relaxed">
                    Connected Agency Studio · Transparent INR Estimates · Direct WhatsApp & Email Desk
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Studio Leadership & Multidisciplinary Collaboration */}
      <section className="border-y border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D]">
        <RevealBlock className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider gm-accent-text">
              Integrated Engineering & Automation Studio
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Why websites, apps, mobile & automation belong under one roof
            </h2>
            <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              Most businesses lose momentum coordinating fragmented freelancers: one vendor builds the landing page, another codes the CRM or mobile app, and a third manages workflows with zero shared context.
            </p>
            <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              {siteSettings.companyName} brings Websites, Web Applications, Mobile Applications, and Software & Automation together under one transparent milestone roadmap with fixed INR pricing tiers.
            </p>
            <div className="pt-2">
              <a
                href="/about"
                onClick={(e) => go(e, '/about')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold gm-accent-text hover:underline"
              >
                Meet the studio & team model <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-[#20252B] aspect-[16/10]">
              {!failedImages['team'] ? (
                <img
                  src="/src/assets/images/people_leadership_team_1796034881539.jpg"
                  alt="GrowMore engineering, design, mobile, and automation leads collaborating at a studio table"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((p) => ({ ...p, team: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-end p-6 bg-gradient-to-br from-[#101214] to-[#20252B] text-white">
                  <p className="font-display text-lg font-bold">Cross-Functional Studio Leads</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white">
                <p className="text-xs font-medium text-neutral-100">
                  Full-Stack Engineers · Mobile Specialists · UI/UX Architects · AI Automation Leads
                </p>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* 3. Four Core Service Categories + Interactive Catalog Explorer */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
              {divisions.length} Core Digital Service Categories
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563] dark:text-neutral-400 max-w-2xl">
              From fast static business websites to full SaaS platforms, native mobile apps, and AI workflow automation — built with transparent INR pricing and predictable timelines.
            </p>
          </div>
          <a
            href="/services"
            onClick={(e) => go(e, '/services')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold gm-accent-text hover:underline whitespace-nowrap shrink-0"
          >
            Browse all {serviceItems.length} services <ArrowRight className="w-4 h-4" />
          </a>
        </RevealBlock>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {divisions.map((division) => {
            const quoteHref = `/start-project?division=${encodeURIComponent(division.name)}`;
            const divImage = sanitizeMediaUrl(
              division.image,
              '/src/assets/images/service_websites_studio_1796165203554.jpg'
            );
            return (
              <StaggerItem key={division.slug}>
                <article className="gm-interactive-card h-full group rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="relative aspect-[16/10] bg-[#16191D] overflow-hidden">
                      <img
                        src={divImage}
                        alt={`${division.name} services by ${siteSettings.companyName}`}
                        loading="lazy"
                        className="gm-card-media w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[#101214]/80 text-white backdrop-blur-sm">
                        {division.index} · {division.accentLabel}
                      </span>
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg font-bold tracking-tight">
                          {division.name}
                        </h3>
                      </div>

                      {division.startingPriceLabel && (
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold gm-accent-soft gm-accent-text tabular-nums">
                          {division.startingPriceLabel}
                        </span>
                      )}

                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                        {division.shortDesc}
                      </p>

                      <ul className="pt-2 space-y-1.5 border-t border-neutral-100 dark:border-neutral-800 text-xs text-[#101214] dark:text-neutral-200">
                        {division.services.slice(0, 4).map((srv) => (
                          <li key={srv} className="flex items-start gap-2">
                            <CheckCircle2 className="gm-card-icon w-3.5 h-3.5 gm-accent-text mt-0.5 shrink-0" />
                            <span>{srv}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3.5 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                    <a
                      href={`/services/${division.slug}`}
                      onClick={(e) => go(e, `/services/${division.slug}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#101214] dark:text-white group-hover:underline"
                    >
                      Explore
                      <ArrowUpRight className="w-3.5 h-3.5 gm-accent-text" />
                    </a>
                    <a
                      href={quoteHref}
                      onClick={(e) => go(e, quoteHref)}
                      className="inline-flex items-center gap-1 text-xs font-semibold gm-accent-text hover:underline whitespace-nowrap"
                    >
                      Get Quote <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {/* Interactive INR Catalog Explorer Across All 4 Categories */}
        <RevealBlock className="mt-14 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider gm-accent-text">
                <Sparkles className="w-3.5 h-3.5" />
                Transparent INR Pricing & Delivery Timelines
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold mt-1">
                Explore Solutions by Category
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Service catalog categories"
              className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#101214] border border-neutral-200 dark:border-neutral-800"
            >
              {divisions.map((div) => {
                const active = (activeCategoryObj?.slug || '') === div.slug;
                return (
                  <button
                    key={div.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCatalogCat(div.slug)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'gm-accent-bg shadow-sm'
                        : 'text-[#4B5563] dark:text-neutral-300 hover:text-[#101214] dark:hover:text-white'
                    }`}
                  >
                    {div.name}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategoryObj?.slug || 'default'}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: GROWMORE_EASE }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {featuredCategoryItems.map((item) => {
                const quoteHref = `/start-project?division=${encodeURIComponent(item.categoryName)}&service=${encodeURIComponent(item.title)}`;
                const itemImg = sanitizeMediaUrl(
                  item.image,
                  '/src/assets/images/service_websites_studio_1796165203554.jpg'
                );
                return (
                  <div
                    key={item.id}
                    data-testid="home-inr-package-card"
                    className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#20252B] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[16/9] bg-[#16191D] overflow-hidden">
                        <img
                          src={itemImg}
                          alt={`${item.title} — ${item.categoryName}`}
                          loading="lazy"
                          className="gm-card-media w-full h-full object-cover"
                        />
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#101214]/80 text-white backdrop-blur-sm">
                          <Clock className="w-3 h-3" /> {item.timeline}
                        </span>
                      </div>

                      <div className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display text-base font-bold leading-snug">
                            {item.title}
                          </h4>
                          <span className="font-display text-sm font-extrabold tabular-nums gm-accent-text whitespace-nowrap shrink-0">
                            {item.priceRange}
                          </span>
                        </div>
                        <p className="text-xs text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                          {item.shortDesc}
                        </p>
                        <ul className="space-y-1.5 text-xs text-[#4B5563] dark:text-neutral-300 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                          {item.features.slice(0, 3).map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <CheckCircle2 className="gm-card-icon w-3.5 h-3.5 gm-accent-text mt-0.5 shrink-0" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="px-5 pb-5">
                      <a
                        href={quoteHref}
                        onClick={(e) => go(e, quoteHref)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg gm-btn-primary text-xs font-semibold text-center"
                      >
                        {siteSettings.heroCtaLabel || 'Get Quotation for Your Project'}{' '}
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </RevealBlock>
      </section>

      {/* 4. Featured Work & Case Studies */}
      <section
        id="featured-work"
        className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="space-y-6 mb-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                  Featured Work & Case Studies
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#4B5563] dark:text-neutral-400 max-w-2xl">
                  Representative architectural and digital product engagements across websites, custom software, e-commerce, and AI automation.
                </p>
              </div>
              <a
                href="/work"
                onClick={(e) => go(e, '/work')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold gm-accent-text hover:underline whitespace-nowrap shrink-0"
              >
                Explore full portfolio <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div
              role="group"
              aria-label="Filter featured portfolio work"
              className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101214] border border-neutral-200 dark:border-neutral-800 max-w-full"
            >
              {workFilters.map((cat) => {
                const active = workFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWorkFilter(cat)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? 'gm-accent-bg shadow-sm'
                        : 'text-[#4B5563] dark:text-neutral-300 hover:text-[#101214] dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#20252B]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={workFilter}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.985 }}
              transition={{ duration: 0.2, ease: GROWMORE_EASE }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {filteredWork.map((item) => (
                <article
                  key={item.slug}
                  data-testid="featured-work-card"
                  className="gm-interactive-card h-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#20252B] overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#20252B] overflow-hidden">
                    {!failedImages[item.slug] ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((p) => ({ ...p, [item.slug]: true }))}
                        className="gm-card-media w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-6 text-white">
                        <span className="font-display text-lg font-semibold">{item.title}</span>
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#101214]/80 text-white backdrop-blur-sm">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#777F89] dark:text-neutral-400">
                        <span>{item.location}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.year}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.clientLabel}</span>
                      </div>
                      <h3 className="font-display text-lg font-bold tracking-tight leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                        {item.summary}
                      </p>
                      {item.outcomes[0] && (
                        <p className="text-xs font-medium gm-accent-text pt-1">
                          {item.outcomes[0].replace(/^Concept benchmark:\s*/i, '')}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-4">
                      <span className="text-xs text-[#777F89] truncate">
                        {item.tools.slice(0, 3).join(' · ')}
                      </span>
                      <a
                        href={`/work/${item.slug}`}
                        onClick={(e) => go(e, `/work/${item.slug}`)}
                        className="inline-flex items-center gap-1 text-sm font-semibold gm-accent-text hover:underline whitespace-nowrap shrink-0"
                      >
                        Read Study <ArrowRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 5. Technology Expertise & 6-Stage Delivery Process */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-20">
        <div className="space-y-6">
          <RevealBlock className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Verified Technology & Production Stack
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563] dark:text-neutral-400">
              We build exclusively with proven, maintainable frameworks across web, mobile, cloud APIs, and AI workflow automation.
            </p>
          </RevealBlock>
          <StaggerContainer className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {TECHNOLOGY_STACK.map((tool) => (
              <StaggerItem
                key={tool.name}
                className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] px-4 py-4"
              >
                <p className="text-xs text-[#777F89]">{tool.group}</p>
                <p className="mt-1 font-display text-sm font-semibold">{tool.name}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>

        <div className="space-y-8">
          <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Repeatable 6-Stage Delivery Process
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#4B5563] dark:text-neutral-400">
                Every engagement follows transparent milestones shared directly with you at each stage.
              </p>
            </div>
            <a
              href="/process"
              onClick={(e) => go(e, '/process')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold gm-accent-text hover:underline whitespace-nowrap shrink-0"
            >
              Interactive process guide <ArrowRight className="w-4 h-4" />
            </a>
          </RevealBlock>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {DELIVERY_PROCESS.map((stage) => (
              <StaggerItem
                key={stage.step}
                className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#777F89] tabular-nums">
                    {stage.step}
                  </span>
                  <span
                    aria-hidden="true"
                    className="gm-card-icon w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: stage.color }}
                  />
                </div>
                <h3 className="font-display text-base font-bold">{stage.name}</h3>
                <p className="text-xs text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                  {stage.detail}
                </p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 6. Target Industries & Insights Preview */}
      <section className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-16">
          <div>
            <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Industries We Serve
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#4B5563] dark:text-neutral-400">
                  Built for Indian businesses scaling locally and serving international markets.
                </p>
              </div>
              <a
                href="/industries"
                onClick={(e) => go(e, '/industries')}
                className="text-sm font-semibold gm-accent-text hover:underline whitespace-nowrap shrink-0"
              >
                View industry details
              </a>
            </RevealBlock>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {industries.slice(0, 6).map((ind) => (
                <StaggerItem
                  key={ind.id}
                  className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#20252B] p-6 space-y-2"
                >
                  <p className="text-xs text-[#777F89]">{ind.focus}</p>
                  <h3 className="font-display text-lg font-bold">{ind.name}</h3>
                  <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                    {ind.summary}
                  </p>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>

          {insights.length > 0 && (
            <div className="pt-12 border-t border-neutral-200 dark:border-neutral-800">
              <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    Latest Insights & Playbooks
                  </h2>
                  <p className="mt-2 text-sm text-[#4B5563] dark:text-neutral-400">
                    Field notes on web architecture, mobile apps, and AI workflow automation.
                  </p>
                </div>
                <a
                  href="/insights"
                  onClick={(e) => go(e, '/insights')}
                  className="text-sm font-semibold gm-accent-text hover:underline whitespace-nowrap shrink-0"
                >
                  Read all guides
                </a>
              </RevealBlock>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {insights.slice(0, 3).map((post) => (
                  <a
                    key={post.slug}
                    href={`/insights/${post.slug}`}
                    onClick={(e) => go(e, `/insights/${post.slug}`)}
                    className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#20252B] p-6 space-y-2.5"
                  >
                    <p className="text-xs text-[#777F89]">
                      {post.category} · {post.readTime}
                    </p>
                    <h3 className="font-display text-base font-bold leading-snug">{post.title}</h3>
                    <p className="text-xs text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                      {post.summary}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 7. Final Midnight CTA Band */}
      <section className="bg-[#101214] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight [text-wrap:balance]">
              Ready to build your next website, web app, mobile app, or automation workflow?
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              Share your requirements in our guided 6-step inquiry form to receive an instant reference ID, email summary, and direct WhatsApp quotation follow-up.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a
              href="/start-project"
              onClick={(e) => go(e, '/start-project')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl gm-btn-primary text-sm font-semibold whitespace-nowrap shrink-0"
            >
              {siteSettings.heroCtaLabel || 'Get Quotation for Your Project'}
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/contact"
              onClick={(e) => go(e, '/contact')}
              className="gm-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-neutral-700 text-white text-sm font-semibold hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              Contact {siteSettings.companyName}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
