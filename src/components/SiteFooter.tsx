import React from 'react';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { sanitizeMediaUrl } from '../lib/domain';

interface SiteFooterProps {
  onNavigate: (path: string) => void;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  const { divisions, siteSettings } = useSiteCatalog();
  const brandName = siteSettings.companyName || 'GrowMore';
  const logoSrc = siteSettings.logoUrl ? sanitizeMediaUrl(siteSettings.logoUrl, '') : '';

  const link = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  const socialItems = [
    { label: 'LinkedIn', url: siteSettings.socialLinks?.linkedin },
    { label: 'Instagram', url: siteSettings.socialLinks?.instagram },
    { label: 'YouTube', url: siteSettings.socialLinks?.youtube },
    { label: 'X', url: siteSettings.socialLinks?.x },
  ].filter((item): item is { label: string; url: string } =>
    Boolean(item.url && /^https?:\/\//i.test(item.url))
  );

  return (
    <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#101214]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            <a
              href="/"
              onClick={(e) => link(e, '/')}
              className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#101214] dark:text-white"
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
            <p className="text-sm text-[#4B5563] dark:text-neutral-400 leading-relaxed max-w-xs">
              {siteSettings.footerAbout}
            </p>
            <p className="text-xs text-[#777F89] dark:text-neutral-500">
              {siteSettings.footerLocationLabel}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101214] dark:text-white mb-4">
              Service Categories
            </h3>
            <ul className="space-y-2 text-sm text-[#4B5563] dark:text-neutral-400">
              {divisions.map((div) => (
                <li key={div.slug}>
                  <a
                    href={`/services/${div.slug}`}
                    onClick={(e) => link(e, `/services/${div.slug}`)}
                    className="hover:text-[#101214] dark:hover:text-white transition-colors"
                  >
                    {div.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101214] dark:text-white mb-4">
              Company & Architecture
            </h3>
            <ul className="space-y-2 text-sm text-[#4B5563] dark:text-neutral-400">
              <li>
                <a href="/process" onClick={(e) => link(e, '/process')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  Delivery Process
                </a>
              </li>
              <li>
                <a href="/insights" onClick={(e) => link(e, '/insights')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  Insights & Playbooks
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => link(e, '/about')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  About {brandName}
                </a>
              </li>
              <li>
                <a href="/work" onClick={(e) => link(e, '/work')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  Portfolio & Case Studies
                </a>
              </li>
              <li>
                <a href="/industries" onClick={(e) => link(e, '/industries')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  Industries
                </a>
              </li>
              <li>
                <a href="/pricing" onClick={(e) => link(e, '/pricing')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  Packages & INR Pricing
                </a>
              </li>
              <li>
                <a href="/faq" onClick={(e) => link(e, '/faq')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#101214] dark:text-white">
              Connect & Direct Desk
            </h3>
            <ul className="space-y-2 text-sm text-[#4B5563] dark:text-neutral-400">
              <li>
                <a href="/start-project" onClick={(e) => link(e, '/start-project')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  {siteSettings.heroCtaLabel || 'Get Quotation for Your Project'}
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => link(e, '/contact')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="/login" onClick={(e) => link(e, '/login')} className="hover:text-[#101214] dark:hover:text-white transition-colors">
                  Account Login
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteSettings.contactEmail}`}
                  className="text-xs text-[#777F89] hover:text-[#101214] dark:hover:text-white transition-colors"
                >
                  {siteSettings.contactEmail}
                </a>
              </li>
              {siteSettings.contactPhone && (
                <li>
                  <span className="text-xs text-[#777F89]">{siteSettings.contactPhone}</span>
                </li>
              )}
            </ul>

            {socialItems.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-2">
                {socialItems.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#4B5563] dark:text-neutral-300 hover:text-[#101214] dark:hover:text-white transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 pt-6 pb-20 sm:pb-12 border-t border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#777F89]">
          <p>
            © {new Date().getFullYear()} {siteSettings.footerCopyright}
          </p>
          <div className="flex items-center gap-6">
            <a href="/privacy" onClick={(e) => link(e, '/privacy')} className="hover:text-[#101214] dark:hover:text-white">
              Privacy Policy
            </a>
            <a href="/terms" onClick={(e) => link(e, '/terms')} className="hover:text-[#101214] dark:hover:text-white">
              Service Terms
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
