import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import {
  GROWMORE_EASE,
  RevealBlock,
} from '../components/MotionPrimitives';

interface InsightsPageProps {
  slug?: string;
  onNavigate: (path: string) => void;
}

export function InsightsPage({ slug, onNavigate }: InsightsPageProps) {
  const { insights } = useSiteCatalog();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const reduced = useReducedMotion();

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    insights.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [insights]);

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  if (slug) {
    const article = insights.find((a) => a.slug === slug);
    if (!article) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-20 space-y-4">
          <h1 className="font-display text-2xl font-bold">Article not found</h1>
          <button
            type="button"
            onClick={() => onNavigate('/insights')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg gm-btn-primary text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Insights
          </button>
        </div>
      );
    }

    const paragraphs = article.body.split(/\n\n+/).filter(Boolean);

    return (
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <a
          href="/insights"
          onClick={(e) => go(e, '/insights')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#777F89] hover:text-[#101214] dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> All Insights & Playbooks
        </a>

        <header className="space-y-3 border-b border-neutral-200 dark:border-neutral-800 pb-8">
          <p className="text-xs font-mono text-[#777F89]">
            {article.category} · {article.readTime} · {article.publishedDate}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight [text-wrap:balance]">
            {article.title}
          </h1>
          <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            {article.summary}
          </p>
        </header>

        <div className="space-y-5 text-base text-[#101214] dark:text-neutral-200 leading-relaxed">
          {paragraphs.map((para, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>

        <div className="rounded-2xl bg-[#101214] text-white p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Applying this to your roadmap?</h2>
            <p className="text-sm text-neutral-300 mt-0.5">
              Share your objectives to receive a custom architecture & quotation brief.
            </p>
          </div>
          <a
            href="/start-project"
            onClick={(e) => go(e, '/start-project')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gm-btn-primary text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Get Quotation for Your Project <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </article>
    );
  }

  const filtered =
    selectedCategory === 'All'
      ? insights
      : insights.filter((p) => p.category === selectedCategory);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <RevealBlock className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-[#777F89]">Insights & Playbooks</p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
          Engineering, Brand & Growth Notes
        </h1>
        <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
          Practical guides from our software, branding, AI automation, and B2B operations teams.
        </p>
      </RevealBlock>

      <div
        role="group"
        aria-label="Filter insights by topic"
        className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#20252B] border border-neutral-200 dark:border-neutral-800 w-fit"
      >
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'gm-accent-bg shadow-sm'
                : 'text-[#4B5563] dark:text-neutral-300 hover:text-[#101214] dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedCategory}
          initial={reduced ? false : { opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, scale: 0.985 }}
          transition={{ duration: 0.2, ease: GROWMORE_EASE }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {filtered.map((article) => (
            <article
              key={article.slug}
              className="gm-interactive-card h-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#777F89]">
                  <span>{article.category}</span>
                  <span>{article.readTime}</span>
                </div>
                <h2 className="font-display text-xl font-bold leading-snug">
                  {article.title}
                </h2>
                <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                  {article.summary}
                </p>
              </div>
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                <span className="text-xs text-[#777F89] font-mono">
                  {article.publishedDate}
                </span>
                <a
                  href={`/insights/${article.slug}`}
                  onClick={(e) => go(e, `/insights/${article.slug}`)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold gm-accent-text hover:underline"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Read Guide
                </a>
              </div>
            </article>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
