import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CONFIGURABLE_PACKAGES,
  DEFAULT_SERVICE_ITEMS,
  DEFAULT_SITE_SETTINGS,
  DIVISION_STARTING_PRICES,
  GENERAL_FAQS,
  INSIGHTS_ARTICLES,
  InsightArticle,
  PACKAGE_PRESELECT_MAP,
  PORTFOLIO_ITEMS,
  PortfolioCaseStudy,
  SERVICE_DIVISIONS,
  ServiceCatalogItem,
  ServiceDivision,
  SiteSettingsConfig,
  TARGET_INDUSTRIES,
} from '../data/growmoreData';
import {
  AdminPreferenceRecord,
  CatalogFaqRecord,
  CatalogIndustryRecord,
  CmsContentRecord,
  InsightPostRecord,
  PortfolioItemRecord,
  PricingPackageRecord,
  ServiceDivisionRecord,
  ServiceItemRecord,
  SiteSettingsRecord,
  subscribeAdminCatalog,
  subscribeAdminPreferences,
  subscribePublicCatalog,
  subscribeSiteSettings,
  toSafeDocId,
} from '../lib/firestoreRepo';
import { sanitizeMediaUrl } from '../lib/domain';
import { useAuth } from './AuthContext';

export interface CatalogFaqItem {
  id: string;
  q: string;
  a: string;
  category?: string;
  order: number;
}

export interface CatalogIndustryItem {
  id: string;
  name: string;
  focus: string;
  summary: string;
  order: number;
}

export interface CatalogPackageItem {
  id: string;
  tier: string;
  audience: string;
  priceLabel: string;
  cadence: string;
  summary: string;
  highlights: string[];
  divisionName?: string;
  serviceName?: string;
  order: number;
}

export interface AdminPreferencesState {
  adminNotificationEmail: string;
  adminWhatsappNumber: string;
}

interface SiteCatalogContextValue {
  siteSettings: SiteSettingsConfig;
  adminPrefs: AdminPreferencesState;
  divisions: ServiceDivision[];
  serviceItems: ServiceCatalogItem[];
  portfolio: PortfolioCaseStudy[];
  packages: CatalogPackageItem[];
  industries: CatalogIndustryItem[];
  faqs: CatalogFaqItem[];
  insights: InsightArticle[];
  cmsBlocks: CmsContentRecord[];
  hiddenBaselineKeys: string[];
  catalogWarning: string | null;
  dismissCatalogWarning: () => void;
  // Admin lists (all docs in Firestore, including unpublished)
  adminDivisions: ServiceDivisionRecord[];
  adminServiceItems: ServiceItemRecord[];
  adminPortfolio: PortfolioItemRecord[];
  adminPackages: PricingPackageRecord[];
  adminIndustries: CatalogIndustryRecord[];
  adminFaqs: CatalogFaqRecord[];
  adminInsights: InsightPostRecord[];
}

const SiteCatalogContext = createContext<SiteCatalogContextValue | undefined>(undefined);

const DEFAULT_PACKAGES: CatalogPackageItem[] = CONFIGURABLE_PACKAGES.map((pkg, i) => ({
  id: toSafeDocId(pkg.tier, 'pkg'),
  tier: pkg.tier,
  audience: pkg.audience,
  priceLabel: pkg.priceLabel,
  cadence: pkg.cadence,
  summary: pkg.summary,
  highlights: pkg.highlights,
  divisionName: pkg.divisionName,
  serviceName: pkg.serviceName,
  order: i + 1,
}));

const DEFAULT_INDUSTRIES: CatalogIndustryItem[] = TARGET_INDUSTRIES.map((ind, i) => ({
  id: toSafeDocId(ind.name, 'ind'),
  name: ind.name,
  focus: ind.focus,
  summary: ind.summary,
  order: i + 1,
}));

const DEFAULT_FAQS: CatalogFaqItem[] = GENERAL_FAQS.map((f, i) => ({
  id: `faq-${i + 1}`,
  q: f.q,
  a: f.a,
  category: f.category,
  order: i + 1,
}));

export function SiteCatalogProvider({ children }: { children: React.ReactNode }) {
  const { sessionUser, firebaseUser, loading: authLoading } = useAuth();
  const isAdminUser =
    Boolean(sessionUser) &&
    (sessionUser?.role === 'SUPER_ADMIN' || sessionUser?.role === 'ADMIN');
  const isStaffMember = Boolean(sessionUser && sessionUser.role === 'TEAM_MEMBER');

  const [pubSiteSettings, setPubSiteSettings] = useState<SiteSettingsRecord | null>(null);
  const [adminPrefsDoc, setAdminPrefsDoc] = useState<AdminPreferenceRecord | null>(null);
  const [pubDivisions, setPubDivisions] = useState<ServiceDivisionRecord[]>([]);
  const [pubServiceItems, setPubServiceItems] = useState<ServiceItemRecord[]>([]);
  const [pubPortfolio, setPubPortfolio] = useState<PortfolioItemRecord[]>([]);
  const [pubPackages, setPubPackages] = useState<PricingPackageRecord[]>([]);
  const [pubIndustries, setPubIndustries] = useState<CatalogIndustryRecord[]>([]);
  const [pubFaqs, setPubFaqs] = useState<CatalogFaqRecord[]>([]);
  const [pubInsights, setPubInsights] = useState<InsightPostRecord[]>([]);
  const [pubCms, setPubCms] = useState<CmsContentRecord[]>([]);

  const [adminDivisions, setAdminDivisions] = useState<ServiceDivisionRecord[]>([]);
  const [adminServiceItems, setAdminServiceItems] = useState<ServiceItemRecord[]>([]);
  const [adminPortfolio, setAdminPortfolio] = useState<PortfolioItemRecord[]>([]);
  const [adminPackages, setAdminPackages] = useState<PricingPackageRecord[]>([]);
  const [adminIndustries, setAdminIndustries] = useState<CatalogIndustryRecord[]>([]);
  const [adminFaqs, setAdminFaqs] = useState<CatalogFaqRecord[]>([]);
  const [adminInsights, setAdminInsights] = useState<InsightPostRecord[]>([]);
  const [catalogWarning, setCatalogWarning] = useState<string | null>(null);

  useEffect(() => {
    const unsubs = [
      subscribeSiteSettings(setPubSiteSettings),
      subscribePublicCatalog<ServiceDivisionRecord>('serviceDivisions', setPubDivisions),
      subscribePublicCatalog<ServiceItemRecord>('serviceItems', setPubServiceItems),
      subscribePublicCatalog<PortfolioItemRecord>('portfolioItems', setPubPortfolio),
      subscribePublicCatalog<PricingPackageRecord>('pricingPackages', setPubPackages),
      subscribePublicCatalog<CatalogIndustryRecord>('catalogIndustries', setPubIndustries),
      subscribePublicCatalog<CatalogFaqRecord>('catalogFaqs', setPubFaqs),
      subscribePublicCatalog<InsightPostRecord>('insightsPosts', setPubInsights),
      subscribePublicCatalog<CmsContentRecord>('cmsContent', setPubCms),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    if (authLoading || !firebaseUser || !isAdminUser) {
      setAdminDivisions([]);
      setAdminServiceItems([]);
      setAdminPortfolio([]);
      setAdminPackages([]);
      setAdminIndustries([]);
      setAdminFaqs([]);
      setAdminInsights([]);
      setAdminPrefsDoc(null);
      return;
    }

    const handleListenerWarn = (err: Error) => {
      const msg = err?.message || 'Permission or sync warning while loading admin catalog.';
      if (msg.toLowerCase().includes('permission')) {
        setCatalogWarning(
          'Live Firestore catalog sync paused for one or more admin collections; built-in catalog defaults remain active.'
        );
      }
    };

    const unsubs = [
      subscribeAdminPreferences(setAdminPrefsDoc, handleListenerWarn),
      subscribeAdminCatalog<ServiceDivisionRecord>('serviceDivisions', setAdminDivisions, handleListenerWarn),
      subscribeAdminCatalog<ServiceItemRecord>('serviceItems', setAdminServiceItems, handleListenerWarn),
      subscribeAdminCatalog<PortfolioItemRecord>('portfolioItems', setAdminPortfolio, handleListenerWarn),
      subscribeAdminCatalog<PricingPackageRecord>('pricingPackages', setAdminPackages, handleListenerWarn),
      subscribeAdminCatalog<CatalogIndustryRecord>('catalogIndustries', setAdminIndustries, handleListenerWarn),
      subscribeAdminCatalog<CatalogFaqRecord>('catalogFaqs', setAdminFaqs, handleListenerWarn),
      subscribeAdminCatalog<InsightPostRecord>('insightsPosts', setAdminInsights, handleListenerWarn),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isAdminUser, authLoading, firebaseUser]);

  const siteSettings = useMemo<SiteSettingsConfig>(() => {
    if (!pubSiteSettings) return DEFAULT_SITE_SETTINGS;
    return {
      companyName: pubSiteSettings.companyName || DEFAULT_SITE_SETTINGS.companyName,
      logoUrl: sanitizeMediaUrl(pubSiteSettings.logoUrl, ''),
      tagline: pubSiteSettings.tagline || DEFAULT_SITE_SETTINGS.tagline,
      heroEyebrow: pubSiteSettings.heroEyebrow || DEFAULT_SITE_SETTINGS.heroEyebrow,
      heroTitle: pubSiteSettings.heroTitle || DEFAULT_SITE_SETTINGS.heroTitle,
      heroSubtitle: pubSiteSettings.heroSubtitle || DEFAULT_SITE_SETTINGS.heroSubtitle,
      heroDescription: pubSiteSettings.heroDescription || DEFAULT_SITE_SETTINGS.heroDescription,
      heroCtaLabel: pubSiteSettings.heroCtaLabel || DEFAULT_SITE_SETTINGS.heroCtaLabel,
      heroImageUrl: sanitizeMediaUrl(
        pubSiteSettings.heroImageUrl,
        DEFAULT_SITE_SETTINGS.heroImageUrl
      ),
      contactEmail: pubSiteSettings.contactEmail || DEFAULT_SITE_SETTINGS.contactEmail,
      contactPhone: pubSiteSettings.contactPhone || DEFAULT_SITE_SETTINGS.contactPhone,
      whatsappNumber: pubSiteSettings.whatsappNumber || DEFAULT_SITE_SETTINGS.whatsappNumber,
      officeAddress: pubSiteSettings.officeAddress || DEFAULT_SITE_SETTINGS.officeAddress,
      consultationHours:
        pubSiteSettings.consultationHours || DEFAULT_SITE_SETTINGS.consultationHours,
      socialLinks: {
        linkedin:
          pubSiteSettings.socialLinks?.linkedin ?? DEFAULT_SITE_SETTINGS.socialLinks.linkedin,
        instagram:
          pubSiteSettings.socialLinks?.instagram ?? DEFAULT_SITE_SETTINGS.socialLinks.instagram,
        youtube:
          pubSiteSettings.socialLinks?.youtube ?? DEFAULT_SITE_SETTINGS.socialLinks.youtube,
        x: pubSiteSettings.socialLinks?.x ?? DEFAULT_SITE_SETTINGS.socialLinks.x,
      },
      footerAbout: pubSiteSettings.footerAbout || DEFAULT_SITE_SETTINGS.footerAbout,
      footerLocationLabel:
        pubSiteSettings.footerLocationLabel || DEFAULT_SITE_SETTINGS.footerLocationLabel,
      footerCopyright:
        pubSiteSettings.footerCopyright || DEFAULT_SITE_SETTINGS.footerCopyright,
    };
  }, [pubSiteSettings]);

  const adminPrefs = useMemo<AdminPreferencesState>(
    () => ({
      adminNotificationEmail:
        adminPrefsDoc?.adminNotificationEmail || siteSettings.contactEmail,
      adminWhatsappNumber:
        adminPrefsDoc?.adminWhatsappNumber || siteSettings.whatsappNumber,
    }),
    [adminPrefsDoc, siteSettings]
  );

  const hiddenBaselineKeys = useMemo(() => {
    const tombstoneDoc = pubCms.find((c) => c.slug === 'catalog-hidden-slugs');
    if (!tombstoneDoc?.body) return [];
    return tombstoneDoc.body
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [pubCms]);

  const hiddenSet = useMemo(() => new Set(hiddenBaselineKeys), [hiddenBaselineKeys]);

  const serviceItems = useMemo<ServiceCatalogItem[]>(() => {
    const map = new Map<string, ServiceCatalogItem>();
    for (const def of DEFAULT_SERVICE_ITEMS) {
      if (!hiddenSet.has(`service-item:${def.slug}`)) {
        map.set(def.slug, def);
      }
    }
    for (const docItem of pubServiceItems) {
      const existing = map.get(docItem.slug);
      map.set(docItem.slug, {
        id: docItem.id,
        slug: docItem.slug,
        categorySlug: docItem.categorySlug,
        categoryName: docItem.categoryName,
        title: docItem.title,
        shortDesc: docItem.shortDesc,
        priceRange: docItem.priceRange,
        timeline: docItem.timeline,
        image: sanitizeMediaUrl(
          docItem.image,
          existing?.image || '/src/assets/images/service_websites_studio_1796165203554.jpg'
        ),
        features: docItem.features?.length ? docItem.features : existing?.features || [],
        order: docItem.order ?? existing?.order ?? 99,
        published: docItem.published,
      });
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [pubServiceItems, hiddenSet]);

  const divisions = useMemo<ServiceDivision[]>(() => {
    const map = new Map<string, ServiceDivision>();
    for (const def of SERVICE_DIVISIONS) {
      if (!hiddenSet.has(`division:${def.slug}`)) {
        map.set(def.slug, def);
      }
    }
    for (const docItem of pubDivisions) {
      const existing = map.get(docItem.slug);
      map.set(docItem.slug, {
        slug: docItem.slug,
        index: docItem.index,
        name: docItem.name,
        accentHex: docItem.accentHex,
        accentLabel: docItem.accentLabel,
        image: sanitizeMediaUrl(
          docItem.image,
          existing?.image || '/src/assets/images/service_websites_studio_1796165203554.jpg'
        ),
        shortDesc: docItem.shortDesc,
        startingPriceLabel:
          docItem.startingPriceLabel ||
          existing?.startingPriceLabel ||
          DIVISION_STARTING_PRICES[docItem.slug] ||
          'From ₹5,000',
        problemStatement: docItem.problemStatement || existing?.problemStatement || '',
        services: docItem.services?.length ? docItem.services : existing?.services || [],
        deliverables: docItem.deliverables?.length
          ? docItem.deliverables
          : existing?.deliverables || ['Scope specification & staged release'],
        suitableFor: docItem.suitableFor?.length
          ? docItem.suitableFor
          : existing?.suitableFor || ['Startups, SMBs & growing organizations'],
        faqs: existing?.faqs || [
          {
            q: `How do we begin a ${docItem.name} engagement?`,
            a: 'Start with a brief scope submission on /start-project so our team can schedule discovery and issue a formal quotation.',
          },
        ],
      });
    }

    // Ensure any live serviceItems belonging to a category show up seamlessly in division.services
    for (const div of map.values()) {
      const linkedTitles = serviceItems
        .filter((s) => s.categorySlug === div.slug)
        .map((s) => s.title);
      if (linkedTitles.length > 0) {
        const merged = Array.from(new Set([...linkedTitles, ...div.services]));
        div.services = merged;
      }
    }

    return Array.from(map.values()).sort((a, b) => a.index.localeCompare(b.index));
  }, [pubDivisions, serviceItems, hiddenSet]);

  const portfolio = useMemo<PortfolioCaseStudy[]>(() => {
    const map = new Map<string, PortfolioCaseStudy>();
    for (const def of PORTFOLIO_ITEMS) {
      if (!hiddenSet.has(`portfolio:${def.slug}`)) {
        map.set(def.slug, def);
      }
    }
    for (const item of pubPortfolio) {
      const existing = map.get(item.slug);
      map.set(item.slug, {
        slug: item.slug,
        title: item.title,
        category: item.category,
        divisionSlug: item.divisionSlug,
        clientLabel: item.clientLabel || 'Concept Sample Project',
        location: item.location || 'India & Global',
        year: item.year || '2026',
        isConceptSample: item.isConceptSample ?? true,
        image: sanitizeMediaUrl(
          item.image,
          existing?.image || '/src/assets/images/work_fintech_platform_1796000066423.jpg'
        ),
        summary: item.summary,
        tools: item.tools?.length ? item.tools : existing?.tools || ['TypeScript', 'React'],
        challenge: item.challenge || existing?.challenge || item.summary,
        approach: item.approach || existing?.approach || 'Discovery-led iterative delivery.',
        solution: item.solution || existing?.solution || item.summary,
        deliverables: item.deliverables?.length
          ? item.deliverables
          : existing?.deliverables || ['Production release & handover docs'],
        outcomes: item.outcomes?.length
          ? item.outcomes
          : existing?.outcomes || ['Verified against project acceptance criteria'],
      });
    }
    return Array.from(map.values());
  }, [pubPortfolio, hiddenSet]);

  const packages = useMemo<CatalogPackageItem[]>(() => {
    const map = new Map<string, CatalogPackageItem>();
    for (const def of DEFAULT_PACKAGES) {
      if (!hiddenSet.has(`package:${def.id}`)) {
        map.set(def.id, def);
      }
    }
    for (const item of pubPackages) {
      const existing = map.get(item.id);
      const preset = PACKAGE_PRESELECT_MAP[item.tier.toLowerCase()];
      map.set(item.id, {
        id: item.id,
        tier: item.tier,
        audience: item.audience || 'For growing businesses',
        priceLabel: item.priceLabel,
        cadence: item.cadence || 'Quote-based',
        summary: item.summary,
        highlights: item.highlights || [],
        divisionName: preset?.divisionName || existing?.divisionName,
        serviceName: preset?.serviceName || existing?.serviceName,
        order: item.order ?? 99,
      });
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [pubPackages, hiddenSet]);

  const industries = useMemo<CatalogIndustryItem[]>(() => {
    const map = new Map<string, CatalogIndustryItem>();
    for (const def of DEFAULT_INDUSTRIES) {
      if (!hiddenSet.has(`industry:${def.id}`)) {
        map.set(def.id, def);
      }
    }
    for (const item of pubIndustries) {
      map.set(item.id, {
        id: item.id,
        name: item.name,
        focus: item.focus,
        summary: item.summary,
        order: item.order ?? 99,
      });
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [pubIndustries, hiddenSet]);

  const faqs = useMemo<CatalogFaqItem[]>(() => {
    const map = new Map<string, CatalogFaqItem>();
    for (const def of DEFAULT_FAQS) {
      if (!hiddenSet.has(`faq:${def.id}`)) {
        map.set(def.id, def);
      }
    }
    for (const item of pubFaqs) {
      map.set(item.id, {
        id: item.id,
        q: item.q,
        a: item.a,
        category: item.category || 'General',
        order: item.order ?? 99,
      });
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [pubFaqs, hiddenSet]);

  const insights = useMemo<InsightArticle[]>(() => {
    const map = new Map<string, InsightArticle>();
    for (const def of INSIGHTS_ARTICLES) {
      if (!hiddenSet.has(`insight:${def.slug}`)) {
        map.set(def.slug, def);
      }
    }
    for (const post of pubInsights) {
      map.set(post.slug, {
        slug: post.slug,
        title: post.title,
        category: post.category,
        readTime: post.readTime || '4 min read',
        publishedDate: post.publishedDate || '2026-11-29',
        summary: post.summary,
        body: post.body,
      });
    }
    return Array.from(map.values());
  }, [pubInsights, hiddenSet]);

  const cmsBlocks = useMemo(
    () => pubCms.filter((c) => c.slug !== 'catalog-hidden-slugs'),
    [pubCms]
  );

  const effectiveAdminDivisions = isAdminUser
    ? adminDivisions
    : isStaffMember
    ? pubDivisions
    : [];
  const effectiveAdminServiceItems = isAdminUser
    ? adminServiceItems
    : isStaffMember
    ? pubServiceItems
    : [];
  const effectiveAdminPortfolio = isAdminUser
    ? adminPortfolio
    : isStaffMember
    ? pubPortfolio
    : [];
  const effectiveAdminPackages = isAdminUser ? adminPackages : isStaffMember ? pubPackages : [];
  const effectiveAdminIndustries = isAdminUser
    ? adminIndustries
    : isStaffMember
    ? pubIndustries
    : [];
  const effectiveAdminFaqs = isAdminUser ? adminFaqs : isStaffMember ? pubFaqs : [];
  const effectiveAdminInsights = isAdminUser ? adminInsights : isStaffMember ? pubInsights : [];

  return (
    <SiteCatalogContext.Provider
      value={{
        siteSettings,
        adminPrefs,
        divisions,
        serviceItems,
        portfolio,
        packages,
        industries,
        faqs,
        insights,
        cmsBlocks,
        hiddenBaselineKeys,
        catalogWarning,
        dismissCatalogWarning: () => setCatalogWarning(null),
        adminDivisions: effectiveAdminDivisions,
        adminServiceItems: effectiveAdminServiceItems,
        adminPortfolio: effectiveAdminPortfolio,
        adminPackages: effectiveAdminPackages,
        adminIndustries: effectiveAdminIndustries,
        adminFaqs: effectiveAdminFaqs,
        adminInsights: effectiveAdminInsights,
      }}
    >
      {children}
    </SiteCatalogContext.Provider>
  );
}

export function useSiteCatalog() {
  const ctx = useContext(SiteCatalogContext);
  if (!ctx) {
    throw new Error('useSiteCatalog must be used within SiteCatalogProvider');
  }
  return ctx;
}
