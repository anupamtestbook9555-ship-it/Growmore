import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PORTFOLIO_CATEGORIES } from '../data/growmoreData';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import {
  GROWMORE_EASE,
  RevealBlock,
  StaggerContainer,
  StaggerItem,
} from '../components/MotionPrimitives';

interface WorkPageProps {
  slug?: string;
  onNavigate: (path: string) => void;
}

export function WorkPage({ slug, onNavigate }: WorkPageProps) {
  const { portfolio } = useSiteCatalog();
  const [category, setCategory] = useState<string>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const reduced = useReducedMotion();

  const categories = useMemo(() => {
    const base = new Set<string>(PORTFOLIO_CATEGORIES);
    portfolio.forEach((p) => {
      if (p.category) base.add(p.category);
    });
    return Array.from(base);
  }, [portfolio]);

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  if (slug) {
    const item = portfolio.find((p) => p.slug === slug);
    if (!item) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-20 space-y-4">
          <h1 className="font-display text-2xl font-bold">Case study not found</h1>
          <button
            type="button"
            onClick={() => onNavigate('/work')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg gm-btn-primary text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Portfolio
          </button>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <RevealBlock className="space-y-4">
          <a
            href="/work"
            onClick={(e) => go(e, '/work')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#777F89] hover:text-[#101214] dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> All Portfolio Work
          </a>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#777F89]">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span>{item.location}</span>
            <span aria-hidden="true">·</span>
            <span>{item.year}</span>
            <span aria-hidden="true">·</span>
            <span>{item.clientLabel}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight [text-wrap:balance]">
            {item.title}
          </h1>
          <p className="text-base sm:text-lg text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            {item.summary}
          </p>
        </RevealBlock>

        <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-[#20252B]">
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full aspect-[16/10] object-cover"
          />
        </div>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StaggerItem className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold">Challenge</h2>
            <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              {item.challenge}
            </p>
          </StaggerItem>
          <StaggerItem className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold">Approach</h2>
            <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              {item.approach}
            </p>
          </StaggerItem>
          <StaggerItem className="gm-interactive-card rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold">Solution</h2>
            <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
              {item.solution}
            </p>
          </StaggerItem>
        </StaggerContainer>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold">Deliverables & Tools</h2>
            <ul className="space-y-2 text-sm">
              {item.deliverables.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 gm-accent-text mt-0.5 shrink-0" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
            <p className="pt-2 text-xs text-[#777F89]">Tools: {item.tools.join(' · ')}</p>
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold">Verified / Benchmark Outcomes</h2>
            <ul className="space-y-2 text-sm">
              {item.outcomes.map((o) => (
                <li key={o} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 gm-accent-text mt-0.5 shrink-0" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-2xl bg-[#101214] text-white p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-xl font-bold">Planning a similar engagement?</h2>
            <p className="text-sm text-neutral-300 mt-1">
              Start a scoped inquiry and get a formal quotation tailored to your goals.
            </p>
          </div>
          <a
            href={`/start-project?division=${encodeURIComponent(item.category)}`}
            onClick={(e) =>
              go(e, `/start-project?division=${encodeURIComponent(item.category)}`)
            }
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl gm-btn-primary text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Get Quotation for Your Project <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  const filtered =
    category === 'All'
      ? portfolio
      : portfolio.filter((p) => p.category === category);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <RevealBlock className="space-y-3 max-w-3xl">
        <p className="text-xs font-medium text-[#777F89]">Portfolio & Case Studies</p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
          Crafted Systems, Brands & Campaigns
        </h1>
        <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
          Browse capability showcases across all GrowMore categories. Demonstration case studies are clearly marked as Concept Sample Projects.
        </p>
      </RevealBlock>

      <div
        role="group"
        aria-label="Filter portfolio by category"
        className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#20252B] border border-neutral-200 dark:border-neutral-800 w-fit"
      >
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'gm-accent-bg shadow-sm'
                  : 'text-[#4B5563] dark:text-neutral-300 hover:text-[#101214] dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold">
            No published samples under {category} yet
          </p>
          <p className="text-sm text-[#777F89]">
            We deliver custom projects in this category on request. View all showcases or request a tailored portfolio walkthrough.
          </p>
          <button
            type="button"
            onClick={() => setCategory('All')}
            className="px-4 py-2 text-sm font-semibold rounded-lg gm-btn-primary"
          >
            Show All Work
          </button>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={category}
            initial={reduced ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.2, ease: GROWMORE_EASE }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            {filtered.map((item) => (
              <article
                key={item.slug}
                data-testid="work-page-card"
                className="gm-interactive-card h-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] overflow-hidden flex flex-col"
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
                  <div className="space-y-2">
                    <div className="text-xs text-[#777F89]">
                      {item.location} · {item.year} · {item.clientLabel}
                    </div>
                    <h2 className="font-display text-xl font-bold leading-snug">{item.title}</h2>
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
                      className="inline-flex items-center gap-1.5 text-sm font-semibold gm-accent-text hover:underline whitespace-nowrap shrink-0"
                    >
                      Inspect Case Study <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
