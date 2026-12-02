import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, LogOut, Menu, Moon, Palette, Sun, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ACCENT_PRESETS, useTheme } from '../context/ThemeContext';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { isPrivilegedRole, sanitizeMediaUrl } from '../lib/domain';
import { WindFlowBackdrop } from './WindFlowBackdrop';

interface SiteHeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function SiteHeader({ currentPath, onNavigate }: SiteHeaderProps) {
  const { sessionUser, logout } = useAuth();
  const { resolvedTheme, toggleLightDark, accent, setAccent, activePreset } = useTheme();
  const { siteSettings } = useSiteCatalog();
  const logoSrc = siteSettings.logoUrl ? sanitizeMediaUrl(siteSettings.logoUrl, '') : '';
  const brandName = siteSettings.companyName || 'GrowMore';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const paletteRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const isStaffAdmin = Boolean(sessionUser && isPrivilegedRole(sessionUser.role));
  const isRegularClient = Boolean(sessionUser && !isStaffAdmin);

  const baseNavItems = [
    { label: 'Services', href: '/services' },
    { label: 'Work', href: '/work' },
    { label: 'Process', href: '/process' },
    { label: 'Industries', href: '/industries' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Insights', href: '/insights' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
  ];

  const desktopNavItems = !sessionUser
    ? [...baseNavItems, { label: 'Login', href: '/login' }]
    : isStaffAdmin
    ? [...baseNavItems, { label: 'Admin', href: '/admin/dashboard' }]
    : baseNavItems;

  useEffect(() => {
    if (!paletteOpen && !profileOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [paletteOpen, profileOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    setPaletteOpen(false);
    setProfileOpen(false);
    onNavigate(href);
  };

  const handleSignOut = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await logout();
    onNavigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 dark:border-neutral-800/90 bg-[#F8FAFC]/86 dark:bg-[#101214]/86 backdrop-blur-xl transition-colors duration-200">
      <WindFlowBackdrop variant="header" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Zone 1: Brand wordmark + optional CMS logo */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-2 font-display text-lg xl:text-xl font-extrabold tracking-tight text-[#101214] dark:text-[#FFFFFF] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B82F6]"
        >
          {logoSrc && (
            <img
              src={logoSrc}
              alt={`${brandName} logo`}
              className="h-7 w-auto max-w-[110px] object-contain rounded"
            />
          )}
          <span>{brandName}</span>
        </a>

        {/* Zone 2: Single-line section links on desktop */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 text-xs xl:text-[13px] font-medium text-[#4B5563] dark:text-neutral-300"
        >
          {desktopNavItems.map((item) => {
            const active =
              currentPath === item.href ||
              (item.href !== '/' && currentPath.startsWith(item.href));
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                className={`group relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-all duration-150 hover:text-[#101214] dark:hover:text-white hover:bg-neutral-200/55 dark:hover:bg-white/5 ${
                  active
                    ? 'text-[#101214] dark:text-white font-semibold gm-accent-soft'
                    : ''
                }`}
              >
                <span className="relative z-10">{item.label}</span>
                {!active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0.5 h-0.5 origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-200 rounded-full gm-accent-bg opacity-70"
                  />
                )}
                {active && (
                  <motion.span
                    layoutId="header-active-underline"
                    aria-hidden="true"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--gm-accent)' }}
                  />
                )}
              </a>
            );
          })}

          {isRegularClient && sessionUser && (
            <div className="relative shrink-0" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((p) => !p)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                data-testid="client-account-menu-toggle"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200/90 dark:border-neutral-700/90 bg-white/75 dark:bg-[#20252B]/75 text-[#101214] dark:text-white text-xs font-medium hover:bg-white dark:hover:bg-[#20252B] transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 gm-accent-text shrink-0" />
                <span className="max-w-[110px] truncate">{sessionUser.email}</span>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-11 w-60 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white/95 dark:bg-[#1B1F24]/95 backdrop-blur-xl shadow-xl p-2 z-50 space-y-1.5"
                  >
                    <div className="px-2.5 py-1.5 border-b border-neutral-100 dark:border-neutral-800">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#777F89]">
                        Signed In Account
                      </p>
                      <p className="text-xs font-medium text-[#101214] dark:text-white truncate mt-0.5">
                        {sessionUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      data-testid="client-sign-out-btn"
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </nav>

        {/* Zone 3: Primary CTA + Theme controls (after CTA) + mobile drawer toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href="/start-project"
            onClick={(e) => handleLinkClick(e, '/start-project')}
            data-testid="header-quotation-cta"
            className="hidden sm:inline-flex items-center justify-center px-3 xl:px-3.5 py-2 text-xs font-semibold rounded-lg gm-btn-primary whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            {siteSettings.heroCtaLabel || 'Get Quotation for Your Project'}
          </a>

          {/* Theme controls group directly after CTA */}
          <div className="relative flex items-center gap-1.5 shrink-0" ref={paletteRef}>
            <button
              type="button"
              onClick={() => setPaletteOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={paletteOpen}
              aria-label="Choose accent color theme"
              title={`Theme color: ${activePreset.label}`}
              data-testid="accent-palette-toggle"
              className="relative p-2 rounded-lg border border-neutral-200/90 dark:border-neutral-700/90 bg-white/75 dark:bg-[#20252B]/75 text-[#101214] dark:text-[#F8FAFC] hover:bg-white dark:hover:bg-[#20252B] transition-all h-9 w-9 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
            >
              <Palette className="w-4 h-4" />
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#F8FAFC] dark:ring-[#101214]"
                style={{ backgroundColor: activePreset.swatch }}
              />
            </button>

            <button
              type="button"
              onClick={toggleLightDark}
              aria-label={
                resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={
                resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              data-testid="theme-mode-toggle"
              className="p-2 rounded-lg border border-neutral-200/90 dark:border-neutral-700/90 bg-white/75 dark:bg-[#20252B]/75 text-[#101214] dark:text-[#F8FAFC] hover:bg-white dark:hover:bg-[#20252B] transition-all h-9 w-9 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#4B5563]" />
              )}
            </button>

            <AnimatePresence>
              {paletteOpen && (
                <motion.div
                  role="menu"
                  aria-label="Accent color presets"
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-11 w-52 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white/95 dark:bg-[#1B1F24]/95 backdrop-blur-xl shadow-xl p-2 z-50"
                >
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#777F89]">
                    Accent Theme
                  </p>
                  <div className="space-y-0.5">
                    {ACCENT_PRESETS.map((preset) => {
                      const selected = preset.id === accent;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          data-testid={`accent-option-${preset.id}`}
                          onClick={() => {
                            setAccent(preset.id);
                            setPaletteOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                            selected
                              ? 'bg-neutral-100 dark:bg-neutral-800 text-[#101214] dark:text-white font-semibold'
                              : 'text-[#4B5563] dark:text-neutral-300 hover:bg-neutral-100/70 dark:hover:bg-neutral-800/70'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-black/15 dark:ring-white/20"
                              style={{ backgroundColor: preset.swatch }}
                            />
                            <span>{preset.label}</span>
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 gm-accent-text shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-lg text-[#101214] dark:text-[#F8FAFC] hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors h-9 w-9 flex items-center justify-center shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden relative z-10 border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#101214]/95 backdrop-blur-xl px-4 py-4 space-y-2.5">
          <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-1.5">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#101214] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Home
            </a>
            {desktopNavItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#101214] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {item.label}
              </a>
            ))}
            <a
              href="/faq"
              onClick={(e) => handleLinkClick(e, '/faq')}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#101214] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              FAQ
            </a>
          </nav>

          {isRegularClient && sessionUser && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#20252B]">
              <div className="flex items-center gap-2 min-w-0">
                <User className="w-4 h-4 gm-accent-text shrink-0" />
                <span className="text-xs font-medium truncate">{sessionUser.email}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          )}

          <a
            href="/start-project"
            onClick={(e) => handleLinkClick(e, '/start-project')}
            className="mt-2 w-full inline-flex items-center justify-center text-center px-4 py-2.5 text-sm font-semibold rounded-lg gm-btn-primary"
          >
            Get Quotation for Your Project
          </a>
        </div>
      )}
    </header>
  );
}
