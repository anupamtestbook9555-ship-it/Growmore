import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Globe,
  ImagePlus,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_SERVICE_ITEMS,
  DEFAULT_SITE_SETTINGS,
  GENERAL_FAQS,
  INSIGHTS_ARTICLES,
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_ITEMS,
  CONFIGURABLE_PACKAGES,
  SERVICE_DIVISIONS,
  TARGET_INDUSTRIES,
} from '../data/growmoreData';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import {
  CmsContentRecord,
  deleteCatalogDocument,
  recordAuditLog,
  saveHiddenBaselineKeys,
  toSafeDocId,
  upsertAdminPreferences,
  upsertCatalogFaq,
  upsertCatalogIndustry,
  upsertInsightPost,
  upsertPortfolioItem,
  upsertPricingPackage,
  upsertServiceDivision,
  upsertServiceItem,
  upsertSiteSettings,
} from '../lib/firestoreRepo';
import { sanitizeMediaUrl } from '../lib/domain';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

type CatalogTab =
  | 'settings'
  | 'serviceItems'
  | 'services'
  | 'portfolio'
  | 'packages'
  | 'industries'
  | 'faqs'
  | 'insights'
  | 'cms';

interface AdminCatalogManagerProps {
  uid: string;
  email: string;
  cmsEntries: CmsContentRecord[];
  onBanner: (banner: { type: 'ok' | 'err'; text: string }) => void;
}

const IMAGE_PRESETS = [
  {
    label: 'Websites Studio',
    url: '/src/assets/images/service_websites_studio_1796165203554.jpg',
  },
  {
    label: 'Custom CRM & Web Apps',
    url: '/src/assets/images/work_custom_software_crm_1796034882743.jpg',
  },
  {
    label: 'Mobile Apps Studio',
    url: '/src/assets/images/service_mobile_apps_1796165204375.jpg',
  },
  {
    label: 'Software & Automation',
    url: '/src/assets/images/service_software_automation_1796165203544.jpg',
  },
  {
    label: 'Agency Studio Hero',
    url: '/src/assets/images/hero_agency_studio_1796000065761.jpg',
  },
  {
    label: 'Leadership & People Team',
    url: '/src/assets/images/people_leadership_team_1796034881539.jpg',
  },
  {
    label: 'AI Automation Hub',
    url: '/src/assets/images/work_ai_automation_hub_1796034882971.jpg',
  },
  {
    label: 'Cloud & Security Infra',
    url: '/src/assets/images/work_cloud_security_infra_1796034883367.jpg',
  },
  {
    label: 'Fintech Console',
    url: '/src/assets/images/work_fintech_platform_1796000066423.jpg',
  },
  {
    label: 'Brand Identity',
    url: '/src/assets/images/work_brand_identity_1796000066109.jpg',
  },
  {
    label: 'Media Production',
    url: '/src/assets/images/work_media_production_1796000067058.jpg',
  },
  {
    label: 'E-Commerce Growth',
    url: '/src/assets/images/work_ecommerce_growth_1796000067940.jpg',
  },
];

const splitLines = (raw: string) =>
  raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

const INPUT_CLS =
  'w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]/40';

export function AdminCatalogManager({
  uid,
  email,
  cmsEntries,
  onBanner,
}: AdminCatalogManagerProps) {
  const {
    siteSettings,
    adminPrefs,
    divisions,
    serviceItems,
    portfolio,
    packages,
    industries,
    faqs,
    insights,
    hiddenBaselineKeys,
    adminDivisions,
    adminServiceItems,
    adminPortfolio,
    adminPackages,
    adminIndustries,
    adminFaqs,
    adminInsights,
  } = useSiteCatalog();

  const [tab, setTab] = useState<CatalogTab>('settings');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState<string>('ALL');

  // Merged lists (live published + admin drafts)
  const allDivisions = useMemo(() => {
    const map = new Map<string, any>();
    divisions.forEach((d) => map.set(d.slug, { ...d, published: true }));
    adminDivisions.forEach((d) => map.set(d.slug, { ...map.get(d.slug), ...d }));
    return Array.from(map.values()).sort((a, b) => a.index.localeCompare(b.index));
  }, [divisions, adminDivisions]);

  const allServiceItems = useMemo(() => {
    const map = new Map<string, any>();
    serviceItems.forEach((item) => map.set(item.slug, { ...item, published: true }));
    adminServiceItems.forEach((item) => map.set(item.slug, { ...map.get(item.slug), ...item }));
    return Array.from(map.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [serviceItems, adminServiceItems]);

  const filteredServiceItems = useMemo(() => {
    if (serviceCategoryFilter === 'ALL') return allServiceItems;
    return allServiceItems.filter((item) => item.categorySlug === serviceCategoryFilter);
  }, [allServiceItems, serviceCategoryFilter]);

  const allPortfolio = useMemo(() => {
    const map = new Map<string, any>();
    portfolio.forEach((p) => map.set(p.slug, { ...p, published: true }));
    adminPortfolio.forEach((p) => map.set(p.slug, { ...map.get(p.slug), ...p }));
    return Array.from(map.values());
  }, [portfolio, adminPortfolio]);

  const allPackages = useMemo(() => {
    const map = new Map<string, any>();
    packages.forEach((p) => map.set(p.id, { ...p, published: true }));
    adminPackages.forEach((p) => map.set(p.id, { ...map.get(p.id), ...p }));
    return Array.from(map.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [packages, adminPackages]);

  const allIndustries = useMemo(() => {
    const map = new Map<string, any>();
    industries.forEach((i) => map.set(i.id, { ...i, published: true }));
    adminIndustries.forEach((i) => map.set(i.id, { ...map.get(i.id), ...i }));
    return Array.from(map.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [industries, adminIndustries]);

  const allFaqs = useMemo(() => {
    const map = new Map<string, any>();
    faqs.forEach((f) => map.set(f.id, { ...f, published: true }));
    adminFaqs.forEach((f) => map.set(f.id, { ...map.get(f.id), ...f }));
    return Array.from(map.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [faqs, adminFaqs]);

  const allInsights = useMemo(() => {
    const map = new Map<string, any>();
    insights.forEach((a) => map.set(a.slug, { ...a, published: true }));
    adminInsights.forEach((a) => map.set(a.slug, { ...map.get(a.slug), ...a }));
    return Array.from(map.values());
  }, [insights, adminInsights]);

  const visibleCms = useMemo(
    () => cmsEntries.filter((c) => c.slug !== 'catalog-hidden-slugs'),
    [cmsEntries]
  );

  // Global Settings & Admin Notification State
  const [settingsForm, setSettingsForm] = useState({
    companyName: siteSettings.companyName || DEFAULT_SITE_SETTINGS.companyName,
    logoUrl: siteSettings.logoUrl || '',
    tagline: siteSettings.tagline || DEFAULT_SITE_SETTINGS.tagline,
    heroEyebrow: siteSettings.heroEyebrow || DEFAULT_SITE_SETTINGS.heroEyebrow,
    heroTitle: siteSettings.heroTitle || DEFAULT_SITE_SETTINGS.heroTitle,
    heroSubtitle: siteSettings.heroSubtitle || DEFAULT_SITE_SETTINGS.heroSubtitle,
    heroDescription: siteSettings.heroDescription || DEFAULT_SITE_SETTINGS.heroDescription,
    heroCtaLabel: siteSettings.heroCtaLabel || DEFAULT_SITE_SETTINGS.heroCtaLabel,
    heroImageUrl: siteSettings.heroImageUrl || DEFAULT_SITE_SETTINGS.heroImageUrl,
    contactEmail: siteSettings.contactEmail || DEFAULT_SITE_SETTINGS.contactEmail,
    contactPhone: siteSettings.contactPhone || DEFAULT_SITE_SETTINGS.contactPhone,
    whatsappNumber: siteSettings.whatsappNumber || DEFAULT_SITE_SETTINGS.whatsappNumber,
    officeAddress: siteSettings.officeAddress || DEFAULT_SITE_SETTINGS.officeAddress,
    consultationHours: siteSettings.consultationHours || DEFAULT_SITE_SETTINGS.consultationHours,
    linkedin: siteSettings.socialLinks?.linkedin || '',
    instagram: siteSettings.socialLinks?.instagram || '',
    youtube: siteSettings.socialLinks?.youtube || '',
    x: siteSettings.socialLinks?.x || '',
    footerAbout: siteSettings.footerAbout || DEFAULT_SITE_SETTINGS.footerAbout,
    footerLocationLabel:
      siteSettings.footerLocationLabel || DEFAULT_SITE_SETTINGS.footerLocationLabel,
    footerCopyright: siteSettings.footerCopyright || DEFAULT_SITE_SETTINGS.footerCopyright,
  });

  const [prefsForm, setPrefsForm] = useState({
    adminNotificationEmail: adminPrefs.adminNotificationEmail || email,
    adminWhatsappNumber: adminPrefs.adminWhatsappNumber || siteSettings.whatsappNumber,
  });

  useEffect(() => {
    setSettingsForm({
      companyName: siteSettings.companyName,
      logoUrl: siteSettings.logoUrl,
      tagline: siteSettings.tagline,
      heroEyebrow: siteSettings.heroEyebrow,
      heroTitle: siteSettings.heroTitle,
      heroSubtitle: siteSettings.heroSubtitle,
      heroDescription: siteSettings.heroDescription,
      heroCtaLabel: siteSettings.heroCtaLabel,
      heroImageUrl: siteSettings.heroImageUrl,
      contactEmail: siteSettings.contactEmail,
      contactPhone: siteSettings.contactPhone,
      whatsappNumber: siteSettings.whatsappNumber,
      officeAddress: siteSettings.officeAddress,
      consultationHours: siteSettings.consultationHours,
      linkedin: siteSettings.socialLinks?.linkedin || '',
      instagram: siteSettings.socialLinks?.instagram || '',
      youtube: siteSettings.socialLinks?.youtube || '',
      x: siteSettings.socialLinks?.x || '',
      footerAbout: siteSettings.footerAbout,
      footerLocationLabel: siteSettings.footerLocationLabel,
      footerCopyright: siteSettings.footerCopyright,
    });
  }, [siteSettings]);

  useEffect(() => {
    setPrefsForm({
      adminNotificationEmail: adminPrefs.adminNotificationEmail,
      adminWhatsappNumber: adminPrefs.adminWhatsappNumber,
    });
  }, [adminPrefs]);

  // Individual Service Item Form (18+ items)
  const [svcItemForm, setSvcItemForm] = useState({
    id: '',
    slug: '',
    categorySlug: allDivisions[0]?.slug || 'websites',
    categoryName: allDivisions[0]?.name || 'Websites',
    title: '',
    shortDesc: '',
    priceRange: '₹10,000 – ₹22,000',
    timeline: '10–14 days',
    image: IMAGE_PRESETS[0].url,
    featuresText: 'Responsive Mobile-First UI\nClean SEO Setup\nPost-Launch Handover',
    order: 19,
    published: true,
  });

  // Category (Division) Form (4 core categories)
  const [divForm, setDivForm] = useState({
    id: '',
    slug: '',
    index: '05',
    name: '',
    accentHex: '#065F46',
    accentLabel: 'Deep Emerald',
    image: IMAGE_PRESETS[0].url,
    startingPriceLabel: 'From ₹10,000',
    shortDesc: '',
    problemStatement: '',
    servicesText: 'Custom Strategy\nFull-Stack Implementation',
    deliverablesText: 'Architecture Blueprint\nProduction Launch',
    suitableForText: 'Startups & Growing SMBs',
    published: true,
  });

  const [workForm, setWorkForm] = useState({
    id: '',
    slug: '',
    title: '',
    category: 'Custom Software',
    divisionSlug: divisions[0]?.slug || 'web-applications',
    clientLabel: 'Concept Sample Project',
    location: 'Bengaluru, India',
    year: '2026',
    isConceptSample: true,
    image: IMAGE_PRESETS[1].url,
    summary: '',
    toolsText: 'TypeScript\nReact\nNode.js',
    challenge: '',
    approach: '',
    solution: '',
    deliverablesText: 'Production Release\nHandover Documentation',
    outcomesText: 'Verified workflow efficiency improvement',
    published: true,
  });

  const [pkgForm, setPkgForm] = useState({
    id: '',
    tier: '',
    audience: 'For growing businesses',
    priceLabel: '₹75,000+',
    cadence: 'Milestone-based · Indicative range',
    summary: '',
    highlightsText: 'Custom UI/UX & Responsive Build\nRole-Based Portal Access',
    order: 5,
    published: true,
  });

  const [indForm, setIndForm] = useState({
    id: '',
    name: '',
    focus: 'Technology · Growth',
    summary: '',
    order: 7,
    published: true,
  });

  const [faqForm, setFaqForm] = useState({
    id: '',
    q: '',
    a: '',
    category: 'General',
    order: 6,
    published: true,
  });

  const [insightForm, setInsightForm] = useState({
    id: '',
    slug: '',
    title: '',
    category: 'Product Strategy',
    readTime: '4 min read',
    publishedDate: new Date().toISOString().slice(0, 10),
    summary: '',
    body: '',
    published: true,
  });

  const [cmsForm, setCmsForm] = useState({
    slug: 'hero-headline',
    section: 'homepage_hero',
    title: 'Technology. Creativity. Growth.',
    subtitle: 'Your complete digital partner — from the first idea to business growth.',
    body: '',
    published: true,
  });

  const handleImageUpload = async (
    file: File | null | undefined,
    onLoaded: (dataUrl: string) => void,
    options?: { maxWidth?: number; maxHeight?: number }
  ) => {
    if (!file) return;
    setSaving(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, options);
      onLoaded(dataUrl);
      onBanner({ type: 'ok', text: `Compressed "${file.name}" for live CMS preview. Click Save to publish.` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Image upload failed.' });
    } finally {
      setSaving(false);
    }
  };

  const hideBaselineKey = async (key: string) => {
    await saveHiddenBaselineKeys(uid, [...hiddenBaselineKeys, key]);
  };

  const restoreAllDefaults = async () => {
    setSaving(true);
    try {
      await saveHiddenBaselineKeys(uid, []);
      onBanner({ type: 'ok', text: 'Restored all built-in default GrowMore catalog items.' });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to restore defaults.' });
    } finally {
      setSaving(false);
    }
  };

  // SAVE GLOBAL SITE SETTINGS & PRIVATE ADMIN NOTIFICATION PREFS
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertSiteSettings(uid, {
        companyName: settingsForm.companyName,
        logoUrl: settingsForm.logoUrl,
        tagline: settingsForm.tagline,
        heroEyebrow: settingsForm.heroEyebrow,
        heroTitle: settingsForm.heroTitle,
        heroSubtitle: settingsForm.heroSubtitle,
        heroDescription: settingsForm.heroDescription,
        heroCtaLabel: settingsForm.heroCtaLabel,
        heroImageUrl: settingsForm.heroImageUrl,
        contactEmail: settingsForm.contactEmail,
        contactPhone: settingsForm.contactPhone,
        whatsappNumber: settingsForm.whatsappNumber,
        officeAddress: settingsForm.officeAddress,
        consultationHours: settingsForm.consultationHours,
        socialLinks: {
          linkedin: settingsForm.linkedin,
          instagram: settingsForm.instagram,
          youtube: settingsForm.youtube,
          x: settingsForm.x,
        },
        footerAbout: settingsForm.footerAbout,
        footerLocationLabel: settingsForm.footerLocationLabel,
        footerCopyright: settingsForm.footerCopyright,
        published: true,
      });

      await upsertAdminPreferences(uid, {
        adminNotificationEmail: prefsForm.adminNotificationEmail,
        adminWhatsappNumber: prefsForm.adminWhatsappNumber,
      });

      await recordAuditLog({
        actorUid: uid,
        actorEmail: email,
        action: 'SAVE_GLOBAL_SETTINGS',
        entity: 'siteSettings',
        entityId: 'global',
        outcome: 'success',
        details: `Updated global branding, hero, contact, footer & notification preferences for "${settingsForm.companyName}"`,
      });
      onBanner({
        type: 'ok',
        text: 'Global website settings & admin notification preferences saved live.',
      });
    } catch (err: any) {
      onBanner({
        type: 'err',
        text: err?.message || 'Could not save global settings to Firestore.',
      });
    } finally {
      setSaving(false);
    }
  };

  // SAVE INDIVIDUAL SERVICE ITEM
  const handleSaveServiceItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcItemForm.title.trim() || !svcItemForm.shortDesc.trim()) return;
    setSaving(true);
    try {
      const slug = toSafeDocId(svcItemForm.slug || svcItemForm.title, 'srv');
      const matchedDiv = allDivisions.find((d) => d.slug === svcItemForm.categorySlug);
      const id = await upsertServiceItem(uid, {
        id: svcItemForm.id || `srv-${slug}`,
        slug,
        categorySlug: svcItemForm.categorySlug,
        categoryName: matchedDiv?.name || svcItemForm.categoryName,
        title: svcItemForm.title,
        shortDesc: svcItemForm.shortDesc,
        priceRange: svcItemForm.priceRange,
        timeline: svcItemForm.timeline,
        image: svcItemForm.image,
        features: splitLines(svcItemForm.featuresText),
        order: Number(svcItemForm.order) || 1,
        published: svcItemForm.published,
      });

      await recordAuditLog({
        actorUid: uid,
        actorEmail: email,
        action: 'SAVE_SERVICE_ITEM',
        entity: 'serviceItems',
        entityId: id,
        outcome: 'success',
        details: `Saved service offering "${svcItemForm.title}" (${svcItemForm.priceRange})`,
      });

      setSvcItemForm((prev) => ({
        ...prev,
        id: '',
        slug: '',
        title: '',
        shortDesc: '',
        priceRange: '₹15,000 – ₹35,000',
        timeline: '2–3 weeks',
        order: allServiceItems.length + 1,
        published: true,
      }));
      onBanner({ type: 'ok', text: `Saved service "${svcItemForm.title}". Live on public catalog.` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Could not save service offering.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteServiceItem = async (item: any) => {
    setSaving(true);
    try {
      const isBaseline = DEFAULT_SERVICE_ITEMS.some((s) => s.slug === item.slug);
      await deleteCatalogDocument('serviceItems', item.id || `srv-${item.slug}`);
      if (isBaseline) {
        await hideBaselineKey(`service-item:${item.slug}`);
      }
      await recordAuditLog({
        actorUid: uid,
        actorEmail: email,
        action: 'DELETE_SERVICE_ITEM',
        entity: 'serviceItems',
        entityId: item.slug,
        outcome: 'success',
        details: `Removed service offering "${item.title}"`,
      });
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: `Deleted service "${item.title}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Delete failed.' });
    } finally {
      setSaving(false);
    }
  };

  // SAVE SERVICE CATEGORY (DIVISION)
  const handleSaveDivision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!divForm.name.trim() || !divForm.shortDesc.trim()) return;
    setSaving(true);
    try {
      const slug = toSafeDocId(divForm.slug || divForm.name, 'div');
      const id = await upsertServiceDivision(uid, {
        id: divForm.id || slug,
        slug,
        index: divForm.index.trim() || '05',
        name: divForm.name,
        accentHex: divForm.accentHex,
        accentLabel: divForm.accentLabel,
        image: divForm.image,
        startingPriceLabel: divForm.startingPriceLabel,
        shortDesc: divForm.shortDesc,
        problemStatement: divForm.problemStatement,
        services: splitLines(divForm.servicesText),
        deliverables: splitLines(divForm.deliverablesText),
        suitableFor: splitLines(divForm.suitableForText),
        published: divForm.published,
      });
      await recordAuditLog({
        actorUid: uid,
        actorEmail: email,
        action: 'SAVE_SERVICE_DIVISION',
        entity: 'serviceDivisions',
        entityId: id,
        outcome: 'success',
        details: `Saved service category "${divForm.name}"`,
      });
      setDivForm({
        id: '',
        slug: '',
        index: String(allDivisions.length + 1).padStart(2, '0'),
        name: '',
        accentHex: '#065F46',
        accentLabel: 'Deep Emerald',
        image: IMAGE_PRESETS[0].url,
        startingPriceLabel: 'From ₹10,000',
        shortDesc: '',
        problemStatement: '',
        servicesText: 'Custom Strategy\nFull-Stack Implementation',
        deliverablesText: 'Architecture Blueprint\nProduction Launch',
        suitableForText: 'Startups & Growing SMBs',
        published: true,
      });
      onBanner({ type: 'ok', text: `Saved service category "${divForm.name}". Live on site.` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Could not save service category.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDivision = async (slug: string, name: string) => {
    setSaving(true);
    try {
      const isBaseline = SERVICE_DIVISIONS.some((d) => d.slug === slug);
      await deleteCatalogDocument('serviceDivisions', toSafeDocId(slug, 'div'));
      if (isBaseline) {
        await hideBaselineKey(`division:${slug}`);
      }
      await recordAuditLog({
        actorUid: uid,
        actorEmail: email,
        action: 'DELETE_SERVICE_DIVISION',
        entity: 'serviceDivisions',
        entityId: slug,
        outcome: 'success',
        details: `Removed service category "${name}"`,
      });
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: `Deleted service category "${name}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Delete failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workForm.title.trim() || !workForm.summary.trim()) return;
    setSaving(true);
    try {
      const slug = toSafeDocId(workForm.slug || workForm.title, 'work');
      const id = await upsertPortfolioItem(uid, {
        id: workForm.id || slug,
        slug,
        title: workForm.title,
        category: workForm.category,
        divisionSlug: workForm.divisionSlug,
        clientLabel: workForm.clientLabel,
        location: workForm.location,
        year: workForm.year,
        isConceptSample: workForm.isConceptSample,
        image: workForm.image,
        summary: workForm.summary,
        tools: splitLines(workForm.toolsText),
        challenge: workForm.challenge,
        approach: workForm.approach,
        solution: workForm.solution,
        deliverables: splitLines(workForm.deliverablesText),
        outcomes: splitLines(workForm.outcomesText),
        published: workForm.published,
      });
      await recordAuditLog({
        actorUid: uid,
        actorEmail: email,
        action: 'SAVE_PORTFOLIO_ITEM',
        entity: 'portfolioItems',
        entityId: id,
        outcome: 'success',
        details: `Saved portfolio case study "${workForm.title}"`,
      });
      setWorkForm((prev) => ({
        ...prev,
        id: '',
        slug: '',
        title: '',
        summary: '',
        challenge: '',
        approach: '',
        solution: '',
      }));
      onBanner({ type: 'ok', text: `Saved portfolio item "${workForm.title}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to save portfolio item.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePortfolio = async (slug: string, title: string) => {
    setSaving(true);
    try {
      const isBaseline = PORTFOLIO_ITEMS.some((p) => p.slug === slug);
      await deleteCatalogDocument('portfolioItems', toSafeDocId(slug, 'work'));
      if (isBaseline) await hideBaselineKey(`portfolio:${slug}`);
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: `Deleted portfolio case study "${title}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to delete portfolio item.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgForm.tier.trim() || !pkgForm.priceLabel.trim()) return;
    setSaving(true);
    try {
      await upsertPricingPackage(uid, {
        id: pkgForm.id || toSafeDocId(pkgForm.tier, 'pkg'),
        tier: pkgForm.tier,
        audience: pkgForm.audience,
        priceLabel: pkgForm.priceLabel,
        cadence: pkgForm.cadence,
        summary: pkgForm.summary,
        highlights: splitLines(pkgForm.highlightsText),
        order: Number(pkgForm.order) || 1,
        published: pkgForm.published,
      });
      setPkgForm({
        id: '',
        tier: '',
        audience: 'For growing businesses',
        priceLabel: '',
        cadence: 'Quote-based',
        summary: '',
        highlightsText: 'Custom UI/UX\nRole-Based Portal',
        order: allPackages.length + 1,
        published: true,
      });
      onBanner({ type: 'ok', text: 'Saved pricing package.' });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to save package.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePackage = async (id: string, tier: string) => {
    setSaving(true);
    try {
      const isBaseline = CONFIGURABLE_PACKAGES.some((p) => toSafeDocId(p.tier, 'pkg') === id);
      await deleteCatalogDocument('pricingPackages', id);
      if (isBaseline) await hideBaselineKey(`package:${id}`);
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: `Deleted pricing package "${tier}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to delete package.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIndustry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!indForm.name.trim() || !indForm.summary.trim()) return;
    setSaving(true);
    try {
      await upsertCatalogIndustry(uid, {
        id: indForm.id || toSafeDocId(indForm.name, 'ind'),
        name: indForm.name,
        focus: indForm.focus,
        summary: indForm.summary,
        order: Number(indForm.order) || 1,
        published: indForm.published,
      });
      setIndForm({
        id: '',
        name: '',
        focus: 'Technology · Growth',
        summary: '',
        order: allIndustries.length + 1,
        published: true,
      });
      onBanner({ type: 'ok', text: 'Saved industry vertical.' });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to save industry.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteIndustry = async (id: string, name: string) => {
    setSaving(true);
    try {
      const isBaseline = TARGET_INDUSTRIES.some((i) => toSafeDocId(i.name, 'ind') === id);
      await deleteCatalogDocument('catalogIndustries', id);
      if (isBaseline) await hideBaselineKey(`industry:${id}`);
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: `Deleted industry "${name}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to delete industry.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqForm.q.trim() || !faqForm.a.trim()) return;
    setSaving(true);
    try {
      await upsertCatalogFaq(uid, {
        id: faqForm.id || undefined,
        q: faqForm.q,
        a: faqForm.a,
        category: faqForm.category,
        order: Number(faqForm.order) || 1,
        published: faqForm.published,
      });
      setFaqForm({
        id: '',
        q: '',
        a: '',
        category: 'General',
        order: allFaqs.length + 1,
        published: true,
      });
      onBanner({ type: 'ok', text: 'Saved FAQ entry.' });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to save FAQ.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFaq = async (id: string) => {
    setSaving(true);
    try {
      const isBaseline = GENERAL_FAQS.some((_, idx) => `faq-${idx + 1}` === id);
      await deleteCatalogDocument('catalogFaqs', id);
      if (isBaseline) await hideBaselineKey(`faq:${id}`);
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: 'Deleted FAQ entry.' });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to delete FAQ.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInsight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!insightForm.title.trim() || !insightForm.body.trim()) return;
    setSaving(true);
    try {
      const slug = toSafeDocId(insightForm.slug || insightForm.title, 'post');
      await upsertInsightPost(uid, {
        id: insightForm.id || slug,
        slug,
        title: insightForm.title,
        category: insightForm.category,
        readTime: insightForm.readTime,
        publishedDate: insightForm.publishedDate,
        summary: insightForm.summary || insightForm.body.slice(0, 140),
        body: insightForm.body,
        published: insightForm.published,
      });
      setInsightForm({
        id: '',
        slug: '',
        title: '',
        category: 'Product Strategy',
        readTime: '4 min read',
        publishedDate: new Date().toISOString().slice(0, 10),
        summary: '',
        body: '',
        published: true,
      });
      onBanner({ type: 'ok', text: 'Saved Insights article.' });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to save article.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteInsight = async (slug: string, title: string) => {
    setSaving(true);
    try {
      const isBaseline = INSIGHTS_ARTICLES.some((a) => a.slug === slug);
      await deleteCatalogDocument('insightsPosts', toSafeDocId(slug, 'post'));
      if (isBaseline) await hideBaselineKey(`insight:${slug}`);
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: `Deleted insight "${title}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to delete insight.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCmsBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = toSafeDocId(cmsForm.slug, 'cms');
    setSaving(true);
    try {
      await setDoc(doc(db, 'cmsContent', id), {
        slug: cmsForm.slug.trim(),
        section: cmsForm.section.trim(),
        title: cmsForm.title.trim(),
        subtitle: cmsForm.subtitle.trim(),
        body: cmsForm.body.trim(),
        published: cmsForm.published,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: uid,
        actorEmail: email,
        action: 'SAVE_CMS_CONTENT',
        entity: 'cmsContent',
        entityId: id,
        outcome: 'success',
        details: `Updated CMS entry ${cmsForm.slug}`,
      });
      onBanner({ type: 'ok', text: `Saved CMS entry "${cmsForm.slug}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to save CMS block.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCmsBlock = async (id: string) => {
    setSaving(true);
    try {
      await deleteCatalogDocument('cmsContent', id);
      setConfirmDeleteKey(null);
      onBanner({ type: 'ok', text: `Deleted CMS entry "${id}".` });
    } catch (err: any) {
      onBanner({ type: 'err', text: err?.message || 'Failed to delete CMS entry.' });
    } finally {
      setSaving(false);
    }
  };

  const renderDeleteButton = (key: string, label: string, onConfirm: () => void) => {
    if (confirmDeleteKey === key) {
      return (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={saving}
            onClick={onConfirm}
            aria-label={`Confirm delete ${label}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
          >
            <Check className="w-3 h-3" /> Confirm
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteKey(null)}
            aria-label="Cancel delete"
            className="p-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px]"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setConfirmDeleteKey(key)}
        aria-label={`Delete ${label}`}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-[11px] font-medium hover:bg-red-50 dark:hover:bg-red-950/30"
      >
        <Trash2 className="w-3 h-3" /> Delete
      </button>
    );
  };

  const renderImageControl = (
    label: string,
    currentUrl: string,
    onChange: (nextUrl: string) => void,
    inputId: string,
    uploadOpts?: { maxWidth?: number; maxHeight?: number }
  ) => (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-[#101214] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold flex items-center gap-1.5">
          <ImagePlus className="w-3.5 h-3.5 gm-accent-text" /> {label}
        </span>
        <label
          htmlFor={inputId}
          className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-[11px] font-semibold hover:border-[var(--gm-accent)]"
        >
          <Upload className="w-3 h-3" /> Upload File
          <input
            id={inputId}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              void handleImageUpload(file, onChange, uploadOpts);
              e.currentTarget.value = '';
            }}
          />
        </label>
      </div>

      <div className="grid sm:grid-cols-2 gap-2">
        <select
          aria-label={`${label} preset`}
          value={IMAGE_PRESETS.some((p) => p.url === currentUrl) ? currentUrl : ''}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          className={INPUT_CLS}
        >
          <option value="">Choose Preset Visual...</option>
          {IMAGE_PRESETS.map((img) => (
            <option key={img.url} value={img.url}>
              {img.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={currentUrl}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste https:// image URL"
          className={INPUT_CLS}
        />
      </div>

      {currentUrl && (
        <div className="flex items-center gap-3 pt-1">
          <img
            src={sanitizeMediaUrl(currentUrl)}
            alt={`${label} preview`}
            className="w-24 h-16 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-[#4B5563] dark:text-neutral-300 truncate">
              {currentUrl.startsWith('data:image/')
                ? `Uploaded image (${Math.round(currentUrl.length / 1024)} KB compressed)`
                : currentUrl}
            </p>
            <button
              type="button"
              onClick={() => onChange('')}
              className="mt-1 text-[11px] text-red-600 dark:text-red-400 hover:underline"
            >
              Clear image
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const tabs: Array<{ id: CatalogTab; label: string; count?: number }> = [
    { id: 'settings', label: 'Global Settings' },
    { id: 'serviceItems', label: 'Service Offerings', count: allServiceItems.length },
    { id: 'services', label: 'Core Categories', count: allDivisions.length },
    { id: 'portfolio', label: 'Portfolio', count: allPortfolio.length },
    { id: 'packages', label: 'Pricing Tiers', count: allPackages.length },
    { id: 'industries', label: 'Industries', count: allIndustries.length },
    { id: 'faqs', label: 'FAQs', count: allFaqs.length },
    { id: 'insights', label: 'Insights', count: allInsights.length },
    { id: 'cms', label: 'CMS Blocks', count: visibleCms.length },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold gm-accent-text mb-1">
            <Globe className="w-3.5 h-3.5" /> Live Headless Website CMS
          </div>
          <h2 className="font-display text-lg font-bold">
            Live Catalog, Global Branding & Content Manager
          </h2>
          <p className="text-xs text-[#777F89]">
            Edit every visual, company detail, hero section, service offering, cover image, INR price range, and page block without touching code.
          </p>
        </div>
        {hiddenBaselineKeys.length > 0 && (
          <button
            type="button"
            disabled={saving}
            onClick={restoreAllDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restore Hidden Defaults ({hiddenBaselineKeys.length})
          </button>
        )}
      </div>

      {/* Category Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setConfirmDeleteKey(null);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              tab === t.id
                ? 'gm-accent-bg shadow-xs'
                : 'bg-white dark:bg-[#20252B] border border-neutral-200 dark:border-neutral-800 text-[#4B5563] dark:text-neutral-300 hover:border-neutral-400'
            }`}
          >
            {t.label}
            {typeof t.count === 'number' ? ` (${t.count})` : ''}
          </button>
        ))}
      </div>

      {/* 0. GLOBAL WEBSITE & NOTIFICATION SETTINGS */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Brand & Hero */}
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
              <h3 className="font-display text-base font-bold">Brand Identity & Hero Copy</h3>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Company Name</label>
                  <input
                    required
                    value={settingsForm.companyName}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, companyName: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Brand Tagline</label>
                  <input
                    required
                    value={settingsForm.tagline}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, tagline: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              {renderImageControl(
                'Header Brand Logo (Optional)',
                settingsForm.logoUrl,
                (url) => setSettingsForm((s) => ({ ...s, logoUrl: url })),
                'cms-logo-upload',
                { maxWidth: 420, maxHeight: 160 }
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Hero Eyebrow Label</label>
                  <input
                    value={settingsForm.heroEyebrow}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, heroEyebrow: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Primary CTA Button Text</label>
                  <input
                    required
                    value={settingsForm.heroCtaLabel}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, heroCtaLabel: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Hero Main Headline</label>
                <input
                  required
                  value={settingsForm.heroTitle}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, heroTitle: e.target.value }))
                  }
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Hero Lead Subtitle</label>
                <textarea
                  rows={2}
                  value={settingsForm.heroSubtitle}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, heroSubtitle: e.target.value }))
                  }
                  className={INPUT_CLS}
                />
              </div>

              {renderImageControl(
                'Hero Feature Banner Image',
                settingsForm.heroImageUrl,
                (url) => setSettingsForm((s) => ({ ...s, heroImageUrl: url })),
                'cms-hero-image-upload'
              )}
            </div>

            {/* Contact, WhatsApp, Footer, Socials & Admin Notifications */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-4">
                <h3 className="font-display text-base font-bold">
                  Public Contact, WhatsApp & Footer Details
                </h3>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Public Email</label>
                    <input
                      required
                      type="email"
                      value={settingsForm.contactEmail}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, contactEmail: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Public Phone</label>
                    <input
                      value={settingsForm.contactPhone}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, contactPhone: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      WhatsApp Receiving Number (digits w/ code)
                    </label>
                    <input
                      required
                      placeholder="919876543210"
                      value={settingsForm.whatsappNumber}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, whatsappNumber: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Consultation Hours</label>
                    <input
                      value={settingsForm.consultationHours}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, consultationHours: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Office Address</label>
                  <input
                    value={settingsForm.officeAddress}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, officeAddress: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">LinkedIn URL</label>
                    <input
                      value={settingsForm.linkedin}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, linkedin: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Instagram URL</label>
                    <input
                      value={settingsForm.instagram}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, instagram: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">YouTube URL</label>
                    <input
                      value={settingsForm.youtube}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, youtube: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">X / Twitter URL</label>
                    <input
                      value={settingsForm.x}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, x: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Footer Bio Text</label>
                  <textarea
                    rows={2}
                    value={settingsForm.footerAbout}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, footerAbout: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Footer Location Tag</label>
                    <input
                      value={settingsForm.footerLocationLabel}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, footerLocationLabel: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Footer Copyright Text</label>
                    <input
                      value={settingsForm.footerCopyright}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, footerCopyright: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
              </div>

              {/* Admin Private Notification Settings */}
              <div className="rounded-2xl border gm-accent-border gm-accent-soft p-5 space-y-3">
                <h3 className="font-display text-sm font-bold">
                  Private Admin Quotation Alert Settings
                </h3>
                <p className="text-xs text-[#4B5563] dark:text-neutral-300">
                  Stored privately in Firestore (only readable by verified admins). Used for instant lead alerts and onboarding references.
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Alert Notification Email
                    </label>
                    <input
                      type="email"
                      value={prefsForm.adminNotificationEmail}
                      onChange={(e) =>
                        setPrefsForm((p) => ({ ...p, adminNotificationEmail: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Alert WhatsApp Number
                    </label>
                    <input
                      value={prefsForm.adminWhatsappNumber}
                      onChange={(e) =>
                        setPrefsForm((p) => ({ ...p, adminWhatsappNumber: e.target.value }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              data-testid="cms-save-global-settings"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gm-btn-primary text-xs font-bold shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Global CMS...' : 'Save Global Website & Notification Settings'}
            </button>
          </div>
        </form>
      )}

      {/* 1. INDIVIDUAL SERVICE OFFERINGS (18+) WITH PER-ITEM IMAGE UPLOAD */}
      {tab === 'serviceItems' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setServiceCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                serviceCategoryFilter === 'ALL'
                  ? 'gm-accent-bg'
                  : 'bg-white dark:bg-[#20252B] border border-neutral-200 dark:border-neutral-800'
              }`}
            >
              All ({allServiceItems.length})
            </button>
            {allDivisions.map((div) => (
              <button
                key={div.slug}
                type="button"
                onClick={() => setServiceCategoryFilter(div.slug)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  serviceCategoryFilter === div.slug
                    ? 'gm-accent-bg'
                    : 'bg-white dark:bg-[#20252B] border border-neutral-200 dark:border-neutral-800'
                }`}
              >
                {div.name}
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-2.5 max-h-[780px] overflow-y-auto pr-1">
              {filteredServiceItems.map((item) => (
                <div
                  key={item.slug}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <img
                      src={sanitizeMediaUrl(item.image)}
                      alt={item.title}
                      className="w-16 h-12 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded gm-accent-soft gm-accent-text">
                          {item.categoryName}
                        </span>
                        <p className="font-display text-sm font-bold truncate">{item.title}</p>
                        {item.published === false && (
                          <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                            Draft
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#101214] dark:text-neutral-200 tabular-nums">
                        {item.priceRange} · {item.timeline}
                      </p>
                      <p className="text-xs text-[#777F89] line-clamp-1">{item.shortDesc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit service ${item.title}`}
                      onClick={() =>
                        setSvcItemForm({
                          id: item.id || `srv-${item.slug}`,
                          slug: item.slug,
                          categorySlug: item.categorySlug,
                          categoryName: item.categoryName,
                          title: item.title,
                          shortDesc: item.shortDesc,
                          priceRange: item.priceRange,
                          timeline: item.timeline,
                          image: item.image || IMAGE_PRESETS[0].url,
                          featuresText: (item.features || []).join('\n'),
                          order: item.order || 1,
                          published: item.published !== false,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    {renderDeleteButton(`srv:${item.slug}`, item.title, () =>
                      handleDeleteServiceItem(item)
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSaveServiceItem}
              className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-5 space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold flex items-center gap-1.5">
                  <Layers className="w-4 h-4 gm-accent-text" />
                  {svcItemForm.id ? `Edit Service (${svcItemForm.slug})` : 'Add New Service Offering'}
                </h3>
                {svcItemForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setSvcItemForm({
                        id: '',
                        slug: '',
                        categorySlug: allDivisions[0]?.slug || 'websites',
                        categoryName: allDivisions[0]?.name || 'Websites',
                        title: '',
                        shortDesc: '',
                        priceRange: '₹15,000 – ₹35,000',
                        timeline: '2–3 weeks',
                        image: IMAGE_PRESETS[0].url,
                        featuresText: 'Responsive Design\nSEO Ready\nPost-Launch Support',
                        order: allServiceItems.length + 1,
                        published: true,
                      })
                    }
                    className="text-xs gm-accent-text font-semibold"
                  >
                    + New Service
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">Core Category *</label>
                  <select
                    value={svcItemForm.categorySlug}
                    onChange={(e) => {
                      const div = allDivisions.find((d) => d.slug === e.target.value);
                      setSvcItemForm((f) => ({
                        ...f,
                        categorySlug: e.target.value,
                        categoryName: div?.name || f.categoryName,
                      }));
                    }}
                    className={INPUT_CLS}
                  >
                    {allDivisions.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Order</label>
                  <input
                    type="number"
                    min={1}
                    value={svcItemForm.order}
                    onChange={(e) =>
                      setSvcItemForm((f) => ({ ...f, order: Number(e.target.value) || 1 }))
                    }
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Service Title *</label>
                <input
                  required
                  placeholder="e.g. Static Business Website"
                  value={svcItemForm.title}
                  onChange={(e) => setSvcItemForm((f) => ({ ...f, title: e.target.value }))}
                  className={INPUT_CLS}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">INR Price Range *</label>
                  <input
                    required
                    placeholder="₹5,000 – ₹12,000"
                    value={svcItemForm.priceRange}
                    onChange={(e) => setSvcItemForm((f) => ({ ...f, priceRange: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Delivery Timeline *</label>
                  <input
                    required
                    placeholder="5–7 days"
                    value={svcItemForm.timeline}
                    onChange={(e) => setSvcItemForm((f) => ({ ...f, timeline: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              {renderImageControl(
                'Service Cover Image',
                svcItemForm.image,
                (url) => setSvcItemForm((f) => ({ ...f, image: url })),
                'cms-service-item-image-upload'
              )}

              <div>
                <label className="block text-[11px] font-semibold mb-1">Short Description *</label>
                <textarea
                  required
                  rows={2}
                  value={svcItemForm.shortDesc}
                  onChange={(e) => setSvcItemForm((f) => ({ ...f, shortDesc: e.target.value }))}
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Deliverables / Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={svcItemForm.featuresText}
                  onChange={(e) => setSvcItemForm((f) => ({ ...f, featuresText: e.target.value }))}
                  className={INPUT_CLS}
                />
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={svcItemForm.published}
                  onChange={(e) => setSvcItemForm((f) => ({ ...f, published: e.target.checked }))}
                />
                Published on website Services & Quote wizard
              </label>

              <button
                type="submit"
                disabled={saving}
                data-testid="cms-save-service-item"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Save Service Offering
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. CORE CATEGORIES (DIVISIONS) CRUD */}
      {tab === 'services' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            {allDivisions.map((div) => (
              <div
                key={div.slug}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {div.image && (
                    <img
                      src={sanitizeMediaUrl(div.image)}
                      alt={div.name}
                      className="w-14 h-12 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: div.accentHex }}
                      />
                      <span className="font-mono text-xs text-[#777F89]">{div.index}</span>
                      <p className="font-display text-sm font-bold truncate">{div.name}</p>
                      {!div.published && (
                        <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                          Draft
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#777F89] line-clamp-2">{div.shortDesc}</p>
                    <p className="text-[11px] text-[#4B5563] dark:text-neutral-400">
                      {div.startingPriceLabel || 'Custom INR'} · {div.services?.length || 0} offerings · /{div.slug}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit ${div.name}`}
                    onClick={() =>
                      setDivForm({
                        id: div.id || div.slug,
                        slug: div.slug,
                        index: div.index,
                        name: div.name,
                        accentHex: div.accentHex,
                        accentLabel: div.accentLabel,
                        image: div.image || IMAGE_PRESETS[0].url,
                        startingPriceLabel: div.startingPriceLabel || 'From ₹5,000',
                        shortDesc: div.shortDesc,
                        problemStatement: div.problemStatement || '',
                        servicesText: (div.services || []).join('\n'),
                        deliverablesText: (div.deliverables || []).join('\n'),
                        suitableForText: (div.suitableFor || []).join('\n'),
                        published: div.published !== false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  {renderDeleteButton(`div:${div.slug}`, div.name, () =>
                    handleDeleteDivision(div.slug, div.name)
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveDivision}
            className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">
                {divForm.id ? `Edit Category (${divForm.slug})` : 'Add New Service Category'}
              </h3>
              {divForm.id && (
                <button
                  type="button"
                  onClick={() =>
                    setDivForm({
                      id: '',
                      slug: '',
                      index: String(allDivisions.length + 1).padStart(2, '0'),
                      name: '',
                      accentHex: '#065F46',
                      accentLabel: 'Deep Emerald',
                      image: IMAGE_PRESETS[0].url,
                      startingPriceLabel: 'From ₹10,000',
                      shortDesc: '',
                      problemStatement: '',
                      servicesText: 'Custom Strategy\nFull-Stack Implementation',
                      deliverablesText: 'Architecture Blueprint\nProduction Launch',
                      suitableForText: 'Startups & Growing SMBs',
                      published: true,
                    })
                  }
                  className="text-xs gm-accent-text font-semibold"
                >
                  + New Blank
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <input
                required
                placeholder="Order (05)"
                value={divForm.index}
                onChange={(e) => setDivForm((f) => ({ ...f, index: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                required
                placeholder="Category Name *"
                value={divForm.name}
                onChange={(e) => setDivForm((f) => ({ ...f, name: e.target.value }))}
                className={`col-span-2 ${INPUT_CLS}`}
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <input
                placeholder="URL slug (auto)"
                value={divForm.slug}
                onChange={(e) => setDivForm((f) => ({ ...f, slug: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                placeholder="Starting Price (e.g. From ₹5,000)"
                value={divForm.startingPriceLabel}
                onChange={(e) =>
                  setDivForm((f) => ({ ...f, startingPriceLabel: e.target.value }))
                }
                className={INPUT_CLS}
              />
              <input
                placeholder="Hex (#065F46)"
                value={divForm.accentHex}
                onChange={(e) => setDivForm((f) => ({ ...f, accentHex: e.target.value }))}
                className={INPUT_CLS}
              />
            </div>
            {renderImageControl(
              'Category Cover Image',
              divForm.image,
              (url) => setDivForm((f) => ({ ...f, image: url })),
              'cms-division-image-upload'
            )}
            <textarea
              required
              rows={2}
              placeholder="Short summary description *"
              value={divForm.shortDesc}
              onChange={(e) => setDivForm((f) => ({ ...f, shortDesc: e.target.value }))}
              className={INPUT_CLS}
            />
            <textarea
              rows={3}
              placeholder="Service Titles (one per line) *"
              value={divForm.servicesText}
              onChange={(e) => setDivForm((f) => ({ ...f, servicesText: e.target.value }))}
              className={INPUT_CLS}
            />
            <textarea
              rows={2}
              placeholder="Core deliverables (one per line)"
              value={divForm.deliverablesText}
              onChange={(e) => setDivForm((f) => ({ ...f, deliverablesText: e.target.value }))}
              className={INPUT_CLS}
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={divForm.published}
                onChange={(e) => setDivForm((f) => ({ ...f, published: e.target.checked }))}
              />
              Published on public site & Get Quotation for Your Project wizard
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Save Service Category
            </button>
          </form>
        </div>
      )}

      {/* 3. PORTFOLIO CRUD */}
      {tab === 'portfolio' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            {allPortfolio.map((item) => (
              <div
                key={item.slug}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={sanitizeMediaUrl(item.image)}
                    alt={item.title}
                    className="w-14 h-12 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="text-[11px] font-mono text-[#777F89]">
                      {item.category} · {item.location}
                    </p>
                    <p className="font-display text-sm font-bold truncate">{item.title}</p>
                    <p className="text-xs text-[#777F89] line-clamp-2">{item.summary}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setWorkForm({
                        id: item.id || item.slug,
                        slug: item.slug,
                        title: item.title,
                        category: item.category,
                        divisionSlug: item.divisionSlug,
                        clientLabel: item.clientLabel || 'Concept Sample Project',
                        location: item.location || 'India',
                        year: item.year || '2026',
                        isConceptSample: Boolean(item.isConceptSample),
                        image: item.image || IMAGE_PRESETS[0].url,
                        summary: item.summary,
                        toolsText: (item.tools || []).join('\n'),
                        challenge: item.challenge || '',
                        approach: item.approach || '',
                        solution: item.solution || '',
                        deliverablesText: (item.deliverables || []).join('\n'),
                        outcomesText: (item.outcomes || []).join('\n'),
                        published: item.published !== false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  {renderDeleteButton(`work:${item.slug}`, item.title, () =>
                    handleDeletePortfolio(item.slug, item.title)
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSavePortfolio}
            className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
          >
            <h3 className="font-display text-sm font-bold">
              {workForm.id ? 'Edit Portfolio Case Study' : 'Add Portfolio Case Study'}
            </h3>
            <input
              required
              placeholder="Project Title *"
              value={workForm.title}
              onChange={(e) => setWorkForm((f) => ({ ...f, title: e.target.value }))}
              className={INPUT_CLS}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={workForm.category}
                onChange={(e) => setWorkForm((f) => ({ ...f, category: e.target.value }))}
                className={INPUT_CLS}
              >
                {PORTFOLIO_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={workForm.divisionSlug}
                onChange={(e) => setWorkForm((f) => ({ ...f, divisionSlug: e.target.value }))}
                className={INPUT_CLS}
              >
                {allDivisions.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Client Label"
                value={workForm.clientLabel}
                onChange={(e) => setWorkForm((f) => ({ ...f, clientLabel: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                placeholder="Location"
                value={workForm.location}
                onChange={(e) => setWorkForm((f) => ({ ...f, location: e.target.value }))}
                className={INPUT_CLS}
              />
            </div>
            {renderImageControl(
              'Case Study Cover Image',
              workForm.image,
              (url) => setWorkForm((f) => ({ ...f, image: url })),
              'cms-portfolio-image-upload'
            )}
            <textarea
              required
              rows={2}
              placeholder="Summary *"
              value={workForm.summary}
              onChange={(e) => setWorkForm((f) => ({ ...f, summary: e.target.value }))}
              className={INPUT_CLS}
            />
            <textarea
              rows={2}
              placeholder="Challenge / Problem"
              value={workForm.challenge}
              onChange={(e) => setWorkForm((f) => ({ ...f, challenge: e.target.value }))}
              className={INPUT_CLS}
            />
            <textarea
              rows={2}
              placeholder="Tools (one per line)"
              value={workForm.toolsText}
              onChange={(e) => setWorkForm((f) => ({ ...f, toolsText: e.target.value }))}
              className={INPUT_CLS}
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={workForm.published}
                onChange={(e) => setWorkForm((f) => ({ ...f, published: e.target.checked }))}
              />
              Published on public portfolio
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
            >
              Save Case Study
            </button>
          </form>
        </div>
      )}

      {/* 4. PACKAGES CRUD */}
      {tab === 'packages' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            {allPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <p className="font-display text-sm font-bold">{pkg.tier}</p>
                  <p className="text-xs font-semibold gm-accent-text">{pkg.priceLabel}</p>
                  <p className="text-xs text-[#777F89]">{pkg.summary}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setPkgForm({
                        id: pkg.id,
                        tier: pkg.tier,
                        audience: pkg.audience || '',
                        priceLabel: pkg.priceLabel,
                        cadence: pkg.cadence || '',
                        summary: pkg.summary,
                        highlightsText: (pkg.highlights || []).join('\n'),
                        order: pkg.order || 1,
                        published: pkg.published !== false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px]"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  {renderDeleteButton(`pkg:${pkg.id}`, pkg.tier, () =>
                    handleDeletePackage(pkg.id, pkg.tier)
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSavePackage}
            className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
          >
            <h3 className="font-display text-sm font-bold">Add / Edit Pricing Tier</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Tier Name *"
                value={pkgForm.tier}
                onChange={(e) => setPkgForm((f) => ({ ...f, tier: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                required
                placeholder="Price Label (e.g. From ₹5,000) *"
                value={pkgForm.priceLabel}
                onChange={(e) => setPkgForm((f) => ({ ...f, priceLabel: e.target.value }))}
                className={INPUT_CLS}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Audience"
                value={pkgForm.audience}
                onChange={(e) => setPkgForm((f) => ({ ...f, audience: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                type="number"
                placeholder="Order"
                value={pkgForm.order}
                onChange={(e) => setPkgForm((f) => ({ ...f, order: Number(e.target.value) || 1 }))}
                className={INPUT_CLS}
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="Package Summary *"
              value={pkgForm.summary}
              onChange={(e) => setPkgForm((f) => ({ ...f, summary: e.target.value }))}
              className={INPUT_CLS}
            />
            <textarea
              rows={3}
              placeholder="Highlights (one per line) *"
              value={pkgForm.highlightsText}
              onChange={(e) => setPkgForm((f) => ({ ...f, highlightsText: e.target.value }))}
              className={INPUT_CLS}
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
            >
              Save Package
            </button>
          </form>
        </div>
      )}

      {/* 5. INDUSTRIES CRUD */}
      {tab === 'industries' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            {allIndustries.map((ind) => (
              <div
                key={ind.id}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-[11px] text-[#777F89]">{ind.focus}</p>
                  <p className="font-display text-sm font-bold">{ind.name}</p>
                  <p className="text-xs text-[#777F89]">{ind.summary}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setIndForm({
                        id: ind.id,
                        name: ind.name,
                        focus: ind.focus,
                        summary: ind.summary,
                        order: ind.order || 1,
                        published: ind.published !== false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px]"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  {renderDeleteButton(`ind:${ind.id}`, ind.name, () =>
                    handleDeleteIndustry(ind.id, ind.name)
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveIndustry}
            className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
          >
            <h3 className="font-display text-sm font-bold">Add / Edit Industry Vertical</h3>
            <input
              required
              placeholder="Industry Name *"
              value={indForm.name}
              onChange={(e) => setIndForm((f) => ({ ...f, name: e.target.value }))}
              className={INPUT_CLS}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Focus Disciplines *"
                value={indForm.focus}
                onChange={(e) => setIndForm((f) => ({ ...f, focus: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                type="number"
                placeholder="Order"
                value={indForm.order}
                onChange={(e) => setIndForm((f) => ({ ...f, order: Number(e.target.value) || 1 }))}
                className={INPUT_CLS}
              />
            </div>
            <textarea
              required
              rows={3}
              placeholder="Industry Summary *"
              value={indForm.summary}
              onChange={(e) => setIndForm((f) => ({ ...f, summary: e.target.value }))}
              className={INPUT_CLS}
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
            >
              Save Industry
            </button>
          </form>
        </div>
      )}

      {/* 6. FAQS CRUD */}
      {tab === 'faqs' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            {allFaqs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-[11px] font-mono text-[#777F89]">{faq.category || 'General'}</p>
                  <p className="font-display text-sm font-bold">{faq.q}</p>
                  <p className="text-xs text-[#777F89] line-clamp-2">{faq.a}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setFaqForm({
                        id: faq.id,
                        q: faq.q,
                        a: faq.a,
                        category: faq.category || 'General',
                        order: faq.order || 1,
                        published: faq.published !== false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px]"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  {renderDeleteButton(`faq:${faq.id}`, faq.q, () => handleDeleteFaq(faq.id))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveFaq}
            className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
          >
            <h3 className="font-display text-sm font-bold">Add / Edit FAQ</h3>
            <input
              required
              placeholder="Question *"
              value={faqForm.q}
              onChange={(e) => setFaqForm((f) => ({ ...f, q: e.target.value }))}
              className={INPUT_CLS}
            />
            <textarea
              required
              rows={4}
              placeholder="Answer *"
              value={faqForm.a}
              onChange={(e) => setFaqForm((f) => ({ ...f, a: e.target.value }))}
              className={INPUT_CLS}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Category"
                value={faqForm.category}
                onChange={(e) => setFaqForm((f) => ({ ...f, category: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                type="number"
                placeholder="Order"
                value={faqForm.order}
                onChange={(e) => setFaqForm((f) => ({ ...f, order: Number(e.target.value) || 1 }))}
                className={INPUT_CLS}
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
            >
              Save FAQ
            </button>
          </form>
        </div>
      )}

      {/* 7. INSIGHTS CRUD */}
      {tab === 'insights' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            {allInsights.map((post) => (
              <div
                key={post.slug}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-[11px] font-mono text-[#777F89]">
                    {post.category} · {post.publishedDate}
                  </p>
                  <p className="font-display text-sm font-bold">{post.title}</p>
                  <p className="text-xs text-[#777F89] line-clamp-2">{post.summary}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setInsightForm({
                        id: post.id || post.slug,
                        slug: post.slug,
                        title: post.title,
                        category: post.category,
                        readTime: post.readTime || '4 min read',
                        publishedDate: post.publishedDate || '2026-11-29',
                        summary: post.summary,
                        body: post.body,
                        published: post.published !== false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px]"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  {renderDeleteButton(`post:${post.slug}`, post.title, () =>
                    handleDeleteInsight(post.slug, post.title)
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveInsight}
            className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
          >
            <h3 className="font-display text-sm font-bold">Add / Edit Insights Guide</h3>
            <input
              required
              placeholder="Article Title *"
              value={insightForm.title}
              onChange={(e) => setInsightForm((f) => ({ ...f, title: e.target.value }))}
              className={INPUT_CLS}
            />
            <div className="grid grid-cols-3 gap-2.5">
              <input
                required
                placeholder="Category"
                value={insightForm.category}
                onChange={(e) => setInsightForm((f) => ({ ...f, category: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                placeholder="Read time"
                value={insightForm.readTime}
                onChange={(e) => setInsightForm((f) => ({ ...f, readTime: e.target.value }))}
                className={INPUT_CLS}
              />
              <input
                placeholder="Slug (auto)"
                value={insightForm.slug}
                onChange={(e) => setInsightForm((f) => ({ ...f, slug: e.target.value }))}
                className={INPUT_CLS}
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="Summary *"
              value={insightForm.summary}
              onChange={(e) => setInsightForm((f) => ({ ...f, summary: e.target.value }))}
              className={INPUT_CLS}
            />
            <textarea
              required
              rows={5}
              placeholder="Article body (separate paragraphs with blank line) *"
              value={insightForm.body}
              onChange={(e) => setInsightForm((f) => ({ ...f, body: e.target.value }))}
              className={INPUT_CLS}
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
            >
              Save Insights Article
            </button>
          </form>
        </div>
      )}

      {/* 8. CMS BLOCKS CRUD */}
      {tab === 'cms' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            {visibleCms.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="font-mono text-[11px] text-[#777F89]">
                    {c.slug} · {c.section}
                  </p>
                  <p className="font-display text-sm font-bold">{c.title}</p>
                  {c.subtitle && <p className="text-xs text-[#777F89]">{c.subtitle}</p>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setCmsForm({
                        slug: c.slug,
                        section: c.section,
                        title: c.title,
                        subtitle: c.subtitle || '',
                        body: c.body || '',
                        published: c.published,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px]"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  {renderDeleteButton(`cms:${c.id}`, c.slug, () => handleDeleteCmsBlock(c.id))}
                </div>
              </div>
            ))}
            {visibleCms.length === 0 && (
              <p className="text-xs text-[#777F89] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B]">
                No custom CMS blocks yet. Use "hero-headline" or "about-overview" on the right to override copy live.
              </p>
            )}
          </div>

          <form
            onSubmit={handleSaveCmsBlock}
            className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 space-y-3"
          >
            <h3 className="font-display text-sm font-bold">Add / Edit CMS Content Block</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                value={cmsForm.slug}
                onChange={(e) => setCmsForm((c) => ({ ...c, slug: e.target.value }))}
                placeholder="Slug (hero-headline / about-overview)"
                className={INPUT_CLS}
              />
              <input
                required
                value={cmsForm.section}
                onChange={(e) => setCmsForm((c) => ({ ...c, section: e.target.value }))}
                placeholder="Section"
                className={INPUT_CLS}
              />
            </div>
            <input
              required
              value={cmsForm.title}
              onChange={(e) => setCmsForm((c) => ({ ...c, title: e.target.value }))}
              placeholder="Headline / Title"
              className={INPUT_CLS}
            />
            <input
              value={cmsForm.subtitle}
              onChange={(e) => setCmsForm((c) => ({ ...c, subtitle: e.target.value }))}
              placeholder="Subtitle"
              className={INPUT_CLS}
            />
            <textarea
              rows={3}
              value={cmsForm.body}
              onChange={(e) => setCmsForm((c) => ({ ...c, body: e.target.value }))}
              placeholder="Body copy..."
              className={INPUT_CLS}
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={cmsForm.published}
                onChange={(e) => setCmsForm((c) => ({ ...c, published: e.target.checked }))}
              />
              Published on public site
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg gm-btn-primary text-xs font-semibold"
            >
              Save CMS Block
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
