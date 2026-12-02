import React from 'react';

interface WindFlowBackdropProps {
  variant?: 'header' | 'hero';
}

export function WindFlowBackdrop({ variant = 'header' }: WindFlowBackdropProps) {
  if (variant === 'header') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none"
      >
        <div className="gm-header-shimmer-layer absolute inset-y-0 -inset-x-1/2" />
        {/* Wind Stream A (faster, primary ribbon) */}
        <svg
          viewBox="0 0 1440 64"
          preserveAspectRatio="none"
          className="gm-wind-stream-a absolute top-0 left-0 h-full w-[200%] opacity-55 dark:opacity-70"
        >
          <defs>
            <linearGradient id="gm-hdr-wind-1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--gm-accent)" stopOpacity="0" />
              <stop offset="25%" stopColor="var(--gm-accent)" stopOpacity="0.22" />
              <stop offset="50%" stopColor="var(--gm-accent-text)" stopOpacity="0.32" />
              <stop offset="75%" stopColor="var(--gm-accent)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--gm-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,38 C180,14 360,56 540,32 C630,20 675,26 720,38 C900,14 1080,56 1260,32 C1350,20 1395,26 1440,38"
            fill="none"
            stroke="url(#gm-hdr-wind-1)"
            strokeWidth="1.6"
          />
          <path
            d="M0,22 C200,48 400,10 600,28 C660,34 690,26 720,22 C920,48 1120,10 1320,28 C1380,34 1410,26 1440,22"
            fill="none"
            stroke="url(#gm-hdr-wind-1)"
            strokeWidth="1.1"
          />
        </svg>

        {/* Wind Stream B (slower organic wave) */}
        <svg
          viewBox="0 0 1440 64"
          preserveAspectRatio="none"
          className="gm-wind-stream-b absolute top-0 left-0 h-full w-[200%] opacity-40 dark:opacity-55"
        >
          <path
            d="M0,48 C240,24 480,58 720,48 C960,24 1200,58 1440,48"
            fill="none"
            stroke="var(--gm-accent-text)"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-80 sm:h-96 overflow-hidden pointer-events-none select-none gm-hero-wind-mask"
    >
      {/* Subtle drifting ribbon glow */}
      <div className="gm-hero-wind-ribbon absolute inset-y-0 -inset-x-1/2 opacity-70 dark:opacity-90" />

      {/* Organic flowing wind curves across upper hero */}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="gm-wind-stream-a absolute inset-0 h-full w-[200%] opacity-65 dark:opacity-80"
      >
        <defs>
          <linearGradient id="gm-hero-wind-grad-a" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--gm-accent)" stopOpacity="0" />
            <stop offset="22%" stopColor="var(--gm-accent)" stopOpacity="0.16" />
            <stop offset="50%" stopColor="var(--gm-accent-text)" stopOpacity="0.26" />
            <stop offset="78%" stopColor="var(--gm-accent)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--gm-accent)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="gm-hero-wind-fill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--gm-accent)" stopOpacity="0.09" />
            <stop offset="100%" stopColor="var(--gm-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,120 C180,45 360,185 540,105 C640,60 690,85 720,120 C900,45 1080,185 1260,105 C1360,60 1410,85 1440,120 L1440,320 L0,320 Z"
          fill="url(#gm-hero-wind-fill)"
        />
        <path
          d="M0,90 C220,25 460,155 720,90 C940,25 1180,155 1440,90"
          fill="none"
          stroke="url(#gm-hero-wind-grad-a)"
          strokeWidth="1.8"
        />
        <path
          d="M0,155 C180,210 420,90 720,155 C900,210 1140,90 1440,155"
          fill="none"
          stroke="url(#gm-hero-wind-grad-a)"
          strokeWidth="1.2"
        />
      </svg>

      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="gm-wind-stream-b absolute inset-0 h-full w-[200%] opacity-50 dark:opacity-65"
      >
        <path
          d="M0,210 C240,145 480,250 720,210 C960,145 1200,250 1440,210"
          fill="none"
          stroke="var(--gm-accent-text)"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
        <path
          d="M0,56 C200,108 440,18 720,56 C920,108 1160,18 1440,56"
          fill="none"
          stroke="var(--gm-accent)"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
