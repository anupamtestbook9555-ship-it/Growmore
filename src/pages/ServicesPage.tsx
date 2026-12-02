import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Search } from 'lucide-react';
import { DELIVERY_PROCESS } from '../data/growmoreData';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { sanitizeMediaUrl } from '../lib/domain';
import {
  GROWMORE_EASE,
  RevealBlock,
  StaggerContainer,
  StaggerItem,
} from '../components/MotionPrimitives';

interface ServicesPageProps {
  slug?: string;
  onNavigate: (path: string) => void;
}

export function ServicesPage({ slug, onNavigate }: ServicesPageProps) {
  const { divisions, serviceItems, portfolio, siteSettings } = useSiteCatalog();
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const reduced = useReducedMotion();

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return serviceItems.filter((item) => {
      const catMatch = selectedCat === 'all' || item.categorySlug === selectedCat;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        item.features.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [serviceItems, selectedCat, searchTerm]);

  if (slug) {
    const division = divisions.find((d) => d.slug === slug);
    if (!division) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-20 space-y-4">
          <h1 className="font-display text-2xl font-bold">Service category not found</h1>
          <button
            type="button"
            onClick={() => onNavigate('/services')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg gm-btn-primary text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Services
          </button>
        </div>
      );
    }

    const categoryOfferings = serviceItems.filter((s) => s.categorySlug === division.slug);
    const relatedWork = portfolio.filter((w) => w.divisionSlug === division.slug);
    const coverImg = sanitizeMediaUrl(
      division.image,
      '/src/assets/images/service_websites_studio_1796165203554.jpg'
    );

    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <RevealBlock className="space-y-6">
          <a
            href="/services"
            onClick={(e) => go(e, '/services')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#777F89] hover:text-[#101214] dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> All Service Categories
          </a>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-neutral-200 dark:border-neutral-800 pb-10">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  aria-hidden="true"
                  className="w-8 h-1.5 rounded-full"
                  style={{ backgroundColor: division.accentHex }}
                />
                <span className="font-mono text-xs text-[#777F89]">
                  Category {division.index} · {division.accentLabel}
                </span>
                {division.startingPriceLabel && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold gm-accent-soft gm-accent-text tabular-nums">
                    {division.startingPriceLabel}
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
                {division.name}
              </h1>
              <p className="text-base sm:text-lg text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                {division.shortDesc}
              </p>
              <div className="pt-2">
                <a
                  href={`/start-project?division=${encodeURIComponent(division.name)}`}
                  onClick={(e) =>
                    go(e, `/start-project?division=${encodeURIComponent(division.name)}`)
                  }
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl gm-btn-primary text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  {siteSettings.heroCtaLabel || 'Get Quotation for Your Project'}{' '}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-[#20252B] aspect-[16/10]">
                <img
                  src={coverImg}
                  alt={division.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </RevealBlock>

        {/* Individual Service Offerings under this Category */}
        {categoryOfferings.length > 0 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold">
                Solutions in {division.name} ({categoryOfferings.length})
              </h2>
              <p className="text-sm text-[#777F89] mt-1">
                Every offering includes transparent INR estimate bands and predictable delivery timelines.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categoryOfferings.map((item) => {
                const quoteHref = `/start-project?division=${encodeURIComponent(division.name)}&service=${encodeURIComponent(item.title)}`;
                const itemImg = sanitizeMediaUrl(
                  item.image,
                  '/src/assets/images/service_websites_studio_1796165203554.jpg'
                );
                return (
                  <article
                    key={item.id}
                    data-testid="category-service-item-card"
                    className="gm-interactive-card rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[16/10] bg-[#16191D] overflow-hidden">
                        <img
                          src={itemImg}
                          alt={item.title}
                          loading="lazy"
                          className="gm-card-media w-full h-full object-cover"
                        />
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#101214]/80 text-white backdrop-blur-sm">
                          <Clock className="w-3 h-3" /> {item.timeline}
                        </span>
                      </div>
                      <div className="p-6 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-lg font-bold">{item.title}</h3>
                          <span className="font-display text-sm font-extrabold tabular-nums gm-accent-text whitespace-nowrap shrink-0">
                            {item.priceRange}
                          </span>
                        </div>
                        <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                          {item.shortDesc}
                        </p>
                        <ul className="space-y-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                          {item.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <CheckCircle2 className="gm-card-icon w-3.5 h-3.5 gm-accent-text mt-0.5 shrink-0" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="px-6 pb-6">
                      <a
                        href={quoteHref}
                        onClick={(e) => go(e, quoteHref)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl gm-btn-primary text-xs font-semibold"
                      >
                        Get Quotation for Your Project <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Problem & Scope */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-xl font-bold">Business Challenge We Solve</h2>
            <p className="text-sm sm:text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              {division.problemStatement || division.shortDesc}
            </p>
            <h3 className="font-display text-base font-bold pt-4">Ideal For</h3>
            <ul className="space-y-2 text-sm text-[#4B5563] dark:text-neutral-300">
              {division.suitableFor.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 gm-accent-text mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="gm-interactive-card rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold">Capabilities</h2>
              <ul className="space-y-2.5 text-sm text-[#101214] dark:text-neutral-200">
                {division.services.map((srv) => (
                  <li key={srv} className="flex items-start gap-2">
                    <CheckCircle2 className="gm-card-icon w-4 h-4 text-[#3B82F6] mt-0.5 shrink-0" />
                    <span>{srv}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="gm-interactive-card rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold">Core Deliverables</h2>
              <ul className="space-y-2.5 text-sm text-[#101214] dark:text-neutral-200">
                {division.deliverables.map((del) => (
                  <li key={del} className="flex items-start gap-2">
                    <CheckCircle2 className="gm-card-icon w-4 h-4 gm-accent-text mt-0.5 shrink-0" />
                    <span>{del}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Process Stages */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold">Delivery Stages</h2>
              <p className="text-sm text-[#777F89]">
                Exact timelines are confirmed during discovery and documented in your quotation.
              </p>
            </div>
            <a
              href="/process"
              onClick={(e) => go(e, '/process')}
              className="text-xs font-semibold gm-accent-text hover:underline"
            >
              Inspect full process
            </a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {DELIVERY_PROCESS.map((stage) => (
              <div
                key={stage.step}
                className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4"
              >
                <span className="font-mono text-xs text-[#777F89]">{stage.step}</span>
                <p className="font-display font-bold text-sm mt-1">{stage.name}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Related Portfolio */}
        {relatedWork.length > 0 && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-bold">Related Example Work</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedWork.map((item) => (
                <div
                  key={item.slug}
                  className="gm-interactive-card rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] overflow-hidden"
                >
                  <div className="overflow-hidden aspect-[4/3] bg-[#20252B]">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="gm-card-media w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 space-y-2">
                    <p className="text-xs text-[#777F89]">
                      {item.category} · {item.clientLabel}
                    </p>
                    <h3 className="font-display text-lg font-bold">{item.title}</h3>
                    <p className="text-sm text-[#4B5563] dark:text-neutral-300">{item.summary}</p>
                    <a
                      href={`/work/${item.slug}`}
                      onClick={(e) => go(e, `/work/${item.slug}`)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold gm-accent-text pt-2"
                    >
                      View Case Study <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FAQs */}
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {division.faqs.map((faq) => (
              <div
                key={faq.q}
                className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-2"
              >
                <h3 className="font-display font-semibold text-base">{faq.q}</h3>
                <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Services Directory Index (4 Core Categories + 18 Tiered INR Service Cards)
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <RevealBlock className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-[#777F89]">
            Services Directory · {divisions.length} Categories · {serviceItems.length} Offerings
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Websites, Apps, Mobile & Business Automation
          </h1>
          <p className="text-base sm:text-lg text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            Browse transparent INR pricing tiers, expected delivery timelines, and included deliverables across all {divisions.length} specialized categories.
          </p>
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#777F89] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter services, apps, features..."
            aria-label="Filter service offerings"
            className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B]"
          />
        </div>
      </RevealBlock>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Filter by service category"
          className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#20252B] border border-neutral-200 dark:border-neutral-800"
        >
          <button
            type="button"
            aria-pressed={selectedCat === 'all'}
            onClick={() => setSelectedCat('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
              selectedCat === 'all'
                ? 'gm-accent-bg shadow-sm'
                : 'text-[#4B5563] dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            All ({serviceItems.length})
          </button>
          {divisions.map((div) => {
            const count = serviceItems.filter((i) => i.categorySlug === div.slug).length;
            const active = selectedCat === div.slug;
            return (
              <button
                key={div.slug}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCat(div.slug)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                  active
                    ? 'gm-accent-bg shadow-sm'
                    : 'text-[#4B5563] dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {div.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* All Service Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold">
            No service offerings match "{searchTerm}"
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setSelectedCat('all');
            }}
            className="px-4 py-2 rounded-lg gm-btn-primary text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${selectedCat}-${searchTerm}`}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: GROWMORE_EASE }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredItems.map((item) => {
              const quoteHref = `/start-project?division=${encodeURIComponent(item.categoryName)}&service=${encodeURIComponent(item.title)}`;
              const itemImg = sanitizeMediaUrl(
                item.image,
                '/src/assets/images/service_websites_studio_1796165203554.jpg'
              );
              return (
                <article
                  key={item.id}
                  data-testid="service-catalog-card"
                  className="gm-interactive-card rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-[#16191D] overflow-hidden">
                      <img
                        src={itemImg}
                        alt={`${item.title} — ${item.categoryName}`}
                        loading="lazy"
                        className="gm-card-media w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#101214]/80 text-white backdrop-blur-sm">
                        {item.categoryName}
                      </span>
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#101214]/80 text-white backdrop-blur-sm">
                        <Clock className="w-3 h-3" /> {item.timeline}
                      </span>
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="font-display text-lg font-bold leading-snug">
                          {item.title}
                        </h2>
                        <span className="font-display text-sm font-extrabold tabular-nums gm-accent-text whitespace-nowrap shrink-0">
                          {item.priceRange}
                        </span>
                      </div>

                      <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                        {item.shortDesc}
                      </p>

                      <ul className="space-y-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs text-[#101214] dark:text-neutral-200">
                        {item.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <CheckCircle2 className="gm-card-icon w-3.5 h-3.5 gm-accent-text mt-0.5 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-2">
                    <a
                      href={`/services/${item.categorySlug}`}
                      onClick={(e) => go(e, `/services/${item.categorySlug}`)}
                      className="text-xs font-semibold text-[#777F89] hover:text-[#101214] dark:hover:text-white"
                    >
                      Category Info
                    </a>
                    <a
                      href={quoteHref}
                      onClick={(e) => go(e, quoteHref)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg gm-btn-primary text-xs font-semibold whitespace-nowrap"
                    >
                      Get Quotation <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Category Overview Cards */}
      <div className="pt-8 border-t border-neutral-200 dark:border-neutral-800 space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold">Core Practice Areas</h2>
          <p className="text-sm text-[#777F89] mt-1">
            Inspect full deliverables, ideal use cases, and category FAQs for any of our {divisions.length} core categories.
          </p>
        </div>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {divisions.map((div) => {
            const divQuoteHref = `/start-project?division=${encodeURIComponent(div.name)}`;
            return (
              <StaggerItem key={div.slug}>
                <article className="gm-interactive-card h-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-7 flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs text-[#777F89]">
                        {div.index}. {div.accentLabel}
                      </span>
                      {div.startingPriceLabel && (
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold gm-accent-soft gm-accent-text tabular-nums">
                          {div.startingPriceLabel}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-bold">{div.name}</h3>
                    <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                      {div.shortDesc}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                    <a
                      href={`/services/${div.slug}`}
                      onClick={(e) => go(e, `/services/${div.slug}`)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101214] dark:text-white hover:underline"
                    >
                      Deliverables & FAQs <ArrowRight className="w-4 h-4" />
                    </a>
                    <a
                      href={divQuoteHref}
                      onClick={(e) => go(e, divQuoteHref)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg gm-btn-primary text-xs font-semibold whitespace-nowrap"
                    >
                      Get Quotation for Your Project
                    </a>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </div>
  );
}
