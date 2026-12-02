import React, { createContext, useContext, useEffect, useState } from 'react';
import { ThemeMode } from '../lib/domain';

export type AccentThemeId = 'emerald' | 'ocean' | 'indigo' | 'crimson' | 'amber';

export interface AccentPreset {
  id: AccentThemeId;
  label: string;
  swatch: string;
  lightAccent: string;
  lightHover: string;
  lightText: string;
  darkAccent: string;
  darkHover: string;
  darkText: string;
  softLight: string;
  softDark: string;
  glow: string;
  shimmerA: string;
  shimmerB: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'emerald',
    label: 'Dark Emerald',
    swatch: '#065F46',
    lightAccent: '#065F46',
    lightHover: '#047857',
    lightText: '#065F46',
    darkAccent: '#059669',
    darkHover: '#047857',
    darkText: '#34D399',
    softLight: 'rgba(6, 95, 70, 0.10)',
    softDark: 'rgba(16, 185, 129, 0.14)',
    glow: 'rgba(6, 95, 70, 0.28)',
    shimmerA: 'rgba(6, 95, 70, 0.06)',
    shimmerB: 'rgba(16, 185, 129, 0.09)',
  },
  {
    id: 'ocean',
    label: 'Ocean Blue',
    swatch: '#1D4ED8',
    lightAccent: '#1D4ED8',
    lightHover: '#1E40AF',
    lightText: '#1D4ED8',
    darkAccent: '#2563EB',
    darkHover: '#1D4ED8',
    darkText: '#60A5FA',
    softLight: 'rgba(29, 78, 216, 0.10)',
    softDark: 'rgba(59, 130, 246, 0.15)',
    glow: 'rgba(29, 78, 216, 0.28)',
    shimmerA: 'rgba(29, 78, 216, 0.06)',
    shimmerB: 'rgba(59, 130, 246, 0.09)',
  },
  {
    id: 'indigo',
    label: 'Royal Indigo',
    swatch: '#4338CA',
    lightAccent: '#4338CA',
    lightHover: '#3730A3',
    lightText: '#4338CA',
    darkAccent: '#4F46E5',
    darkHover: '#4338CA',
    darkText: '#A5B4FC',
    softLight: 'rgba(67, 56, 202, 0.10)',
    softDark: 'rgba(99, 102, 241, 0.16)',
    glow: 'rgba(67, 56, 202, 0.28)',
    shimmerA: 'rgba(67, 56, 202, 0.06)',
    shimmerB: 'rgba(99, 102, 241, 0.09)',
  },
  {
    id: 'crimson',
    label: 'Crimson Coral',
    swatch: '#BE123C',
    lightAccent: '#BE123C',
    lightHover: '#9F1239',
    lightText: '#BE123C',
    darkAccent: '#E11D48',
    darkHover: '#BE123C',
    darkText: '#FDA4AF',
    softLight: 'rgba(190, 18, 60, 0.10)',
    softDark: 'rgba(225, 29, 72, 0.15)',
    glow: 'rgba(190, 18, 60, 0.28)',
    shimmerA: 'rgba(190, 18, 60, 0.06)',
    shimmerB: 'rgba(244, 63, 94, 0.09)',
  },
  {
    id: 'amber',
    label: 'Amber Gold',
    swatch: '#B45309',
    lightAccent: '#B45309',
    lightHover: '#92400E',
    lightText: '#B45309',
    darkAccent: '#D97706',
    darkHover: '#B45309',
    darkText: '#FCD34D',
    softLight: 'rgba(180, 83, 9, 0.10)',
    softDark: 'rgba(217, 119, 6, 0.16)',
    glow: 'rgba(180, 83, 9, 0.28)',
    shimmerA: 'rgba(180, 83, 9, 0.06)',
    shimmerB: 'rgba(245, 158, 11, 0.09)',
  },
];

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setMode: (mode: ThemeMode) => void;
  toggleLightDark: () => void;
  accent: AccentThemeId;
  setAccent: (accent: AccentThemeId) => void;
  activePreset: AccentPreset;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'growmore-theme';
const ACCENT_STORAGE_KEY = 'growmore-accent';

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'light';
  });

  const [accent, setAccentState] = useState<AccentThemeId>(() => {
    if (typeof window === 'undefined') return 'emerald';
    const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY);
    if (ACCENT_PRESETS.some((p) => p.id === saved)) {
      return saved as AccentThemeId;
    }
    return 'emerald';
  });

  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' = mode === 'system' ? systemTheme : mode;
  const activePreset =
    ACCENT_PRESETS.find((p) => p.id === accent) || ACCENT_PRESETS[0];

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(STORAGE_KEY, mode);
  }, [mode, resolvedTheme]);

  useEffect(() => {
    const root = document.documentElement;
    const isDark = resolvedTheme === 'dark';
    root.style.setProperty(
      '--gm-accent',
      isDark ? activePreset.darkAccent : activePreset.lightAccent
    );
    root.style.setProperty(
      '--gm-accent-hover',
      isDark ? activePreset.darkHover : activePreset.lightHover
    );
    root.style.setProperty(
      '--gm-accent-text',
      isDark ? activePreset.darkText : activePreset.lightText
    );
    root.style.setProperty('--gm-accent-fg', '#FFFFFF');
    root.style.setProperty(
      '--gm-accent-soft',
      isDark ? activePreset.softDark : activePreset.softLight
    );
    root.style.setProperty('--gm-accent-glow', activePreset.glow);
    root.style.setProperty('--gm-shimmer-a', activePreset.shimmerA);
    root.style.setProperty('--gm-shimmer-b', activePreset.shimmerB);
    window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  }, [accent, activePreset, resolvedTheme]);

  const toggleLightDark = () => {
    setModeState(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider
      value={{
        mode,
        resolvedTheme,
        setMode: setModeState,
        toggleLightDark,
        accent,
        setAccent: setAccentState,
        activePreset,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
