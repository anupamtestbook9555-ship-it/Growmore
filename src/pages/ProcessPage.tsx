import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { DELIVERY_PROCESS, TECHNOLOGY_STACK } from '../data/growmoreData';
import {
  GROWMORE_EASE,
  RevealBlock,
  StaggerContainer,
  StaggerItem,
} from '../components/MotionPrimitives';

interface ProcessPageProps {
  onNavigate: (path: string) => void;
}

export function ProcessPage({ onNavigate }: ProcessPageProps) {
  const [selectedStep, setSelectedStep] = useState(DELIVERY_PROCESS[0].step);
  const reduced = useReducedMotion();

  const activeStage =
    DELIVERY_PROCESS.find((d) => d.step === selectedStep) || DELIVERY_PROCESS[0];

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <RevealBlock className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-[#777F89]">Delivery Architecture</p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight [text-wrap:balance]">
          Six Structured Stages from Idea to Measurable Growth
        </h1>
        <p className="text-base sm:text-lg text-[#4B5563] dark:text-neutral-300 leading-relaxed">
          Every website, web application, mobile app, custom CRM, or workflow automation engagement runs inside this transparent milestone framework—with deliverables and reviews managed directly with your project lead.
        </p>
      </RevealBlock>

      {/* Interactive Stage Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {DELIVERY_PROCESS.map((stage) => {
            const active = stage.step === selectedStep;
            return (
              <button
                key={stage.step}
                type="button"
                onClick={() => setSelectedStep(stage.step)}
                className={`w-full text-left rounded-xl border p-4 transition-all flex items-center justify-between gap-4 ${
                  active
                    ? 'gm-accent-border bg-white dark:bg-[#20252B] shadow-sm'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white/60 dark:bg-[#16191D] hover:bg-white dark:hover:bg-[#20252B]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: stage.color }}
                  />
                  <div>
                    <p className="font-mono text-xs text-[#777F89] tabular-nums">
                      Stage {stage.step}
                    </p>
                    <p className="font-display text-base font-bold">{stage.name}</p>
                  </div>
                </div>
                <ArrowRight
                  className={`w-4 h-4 transition-transform ${
                    active ? 'translate-x-0.5 gm-accent-text' : 'text-[#777F89]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStage.step}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: GROWMORE_EASE }}
              className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-8 space-y-6"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#777F89] tabular-nums">
                  Stage {activeStage.step} · {activeStage.name}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-12 rounded-full"
                  style={{ backgroundColor: activeStage.color }}
                />
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                {activeStage.name}
              </h2>

              <p className="text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                {activeStage.detail}
              </p>

              <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#101214] p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#777F89]">Primary Deliverable</p>
                  <p className="text-sm font-semibold flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 gm-accent-text mt-0.5 shrink-0" />
                    <span>{activeStage.deliverable}</span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#101214] p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#777F89]">Client Touchpoint</p>
                  <p className="text-sm text-[#4B5563] dark:text-neutral-300">
                    {activeStage.clientAction}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href="/start-project"
                  onClick={(e) => go(e, '/start-project')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl gm-btn-primary text-sm font-semibold"
                >
                  Get Quotation for Your Project <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/services"
                  onClick={(e) => go(e, '/services')}
                  className="gm-btn-secondary inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-semibold hover:bg-neutral-50 dark:hover:bg-[#16191D]"
                >
                  Explore Capabilities
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Verified Engineering & Creative Stack */}
      <div className="space-y-6 pt-4 border-t border-neutral-200 dark:border-neutral-800">
        <RevealBlock>
          <h2 className="font-display text-2xl font-bold">Core Production Stack</h2>
          <p className="text-sm text-[#777F89] mt-1">
            Modern, maintainable tooling shared across software engineering, cloud security, AI automation, and media teams.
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
    </div>
  );
}
