import { SiteSettingsConfig } from '../data/growmoreData';

export interface RouteSeoMeta {
  title: string;
  description: string;
  keywords: string[];
  canonicalPath: string;
  schemaType: 'Organization' | 'Service' | 'WebPage';
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(url: string) {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function setJsonLd(id: string, payload: Record<string, unknown>) {
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function resolveRouteMeta(
  currentPath: string,
  settings: SiteSettingsConfig,
  serviceMeta?: { name: string; description: string }
): RouteSeoMeta {
  const brand = settings.companyName || 'GrowMore';
  const baseKeywords = [
    brand,
    'web development India',
    'custom web applications',
    'mobile app development',
    'software automation',
    'INR quotation',
  ];

  if (currentPath === '/') {
    return {
      title: `${brand} — ${settings.tagline || 'Technology. Creativity. Growth.'}`,
      description:
        settings.heroDescription ||
        `${brand} builds high-performing websites, web applications, mobile apps, and business automation software in transparent INR pricing.`,
      keywords: [...baseKeywords, 'websites India', 'SaaS platform', 'Flutter React Native'],
      canonicalPath: '/',
      schemaType: 'Organization',
    };
  }
  if (currentPath === '/services') {
    return {
      title: `Services & INR Pricing Catalog | ${brand}`,
      description: `Explore Websites, Web Applications, Mobile Applications, and Software & Automation solutions built by ${brand} with clear INR pricing and delivery timelines.`,
      keywords: [...baseKeywords, 'static business website', 'custom CRM', 'AI chatbot'],
      canonicalPath: '/services',
      schemaType: 'Service',
    };
  }
  if (currentPath.startsWith('/services/') && serviceMeta) {
    return {
      title: `${serviceMeta.name} Services | ${brand}`,
      description: serviceMeta.description,
      keywords: [...baseKeywords, serviceMeta.name],
      canonicalPath: currentPath,
      schemaType: 'Service',
    };
  }
  if (currentPath === '/work' || currentPath.startsWith('/work/')) {
    return {
      title: `Featured Work & Case Studies | ${brand}`,
      description: `Inspect representative software architecture, brand design, and automation work crafted by ${brand}.`,
      keywords: [...baseKeywords, 'case studies', 'software portfolio'],
      canonicalPath: currentPath,
      schemaType: 'WebPage',
    };
  }
  if (currentPath === '/pricing') {
    return {
      title: `Transparent INR Pricing & Packages | ${brand}`,
      description: `Compare transparent INR starting prices and delivery timelines for websites, web apps, mobile apps, and business automation.`,
      keywords: [...baseKeywords, 'website cost India', 'app development cost INR'],
      canonicalPath: '/pricing',
      schemaType: 'Service',
    };
  }
  if (currentPath === '/start-project') {
    return {
      title: `Get Quotation for Your Project | ${brand}`,
      description: `Scope your website, web application, mobile app, or automation project in 6 brief steps and receive an instant reference ID.`,
      keywords: [...baseKeywords, 'project quotation', 'software estimate INR'],
      canonicalPath: '/start-project',
      schemaType: 'WebPage',
    };
  }
  if (currentPath === '/process') {
    return {
      title: `6-Stage Delivery Process | ${brand}`,
      description: `Discover how ${brand} delivers reliable websites, software, and mobile apps from Discover to Grow.`,
      keywords: [...baseKeywords, 'agile delivery process'],
      canonicalPath: '/process',
      schemaType: 'WebPage',
    };
  }
  if (currentPath === '/industries') {
    return {
      title: `Industries We Serve | ${brand}`,
      description: `Tailored websites, web portals, mobile apps, and automation software for Indian startups, retail, healthcare, fintech, and B2B teams.`,
      keywords: [...baseKeywords, 'B2B software India'],
      canonicalPath: '/industries',
      schemaType: 'WebPage',
    };
  }
  if (currentPath === '/insights' || currentPath.startsWith('/insights/')) {
    return {
      title: `Insights & Playbooks | ${brand}`,
      description: `Engineering guides and digital product notes from ${brand}.`,
      keywords: [...baseKeywords, 'software engineering guides'],
      canonicalPath: currentPath,
      schemaType: 'WebPage',
    };
  }
  if (currentPath === '/about') {
    return {
      title: `About ${brand} — Technology, Creativity & Growth`,
      description: `Learn about ${brand}'s multidisciplinary engineering, creative, and automation studio.`,
      keywords: [...baseKeywords, 'digital agency India'],
      canonicalPath: '/about',
      schemaType: 'Organization',
    };
  }
  if (currentPath === '/contact') {
    return {
      title: `Contact ${brand} | Start a Conversation`,
      description: `Reach ${brand} in Bengaluru or remotely via form, email, or WhatsApp for website, app, and automation quotes.`,
      keywords: [...baseKeywords, 'contact digital agency'],
      canonicalPath: '/contact',
      schemaType: 'WebPage',
    };
  }
  if (currentPath === '/faq') {
    return {
      title: `Frequently Asked Questions | ${brand}`,
      description: `Answers on INR pricing, project ownership, timelines, GST invoicing, and CMS controls at ${brand}.`,
      keywords: [...baseKeywords, 'agency FAQ'],
      canonicalPath: '/faq',
      schemaType: 'WebPage',
    };
  }
  if (currentPath === '/admin/dashboard') {
    return {
      title: `Admin Operations Console | ${brand}`,
      description: `${brand} internal administration and CMS workspace.`,
      keywords: [brand],
      canonicalPath: '/admin/dashboard',
      schemaType: 'WebPage',
    };
  }

  return {
    title: `${brand} — ${settings.tagline || 'Technology. Creativity. Growth.'}`,
    description: settings.heroDescription || `Digital Solutions & Software Engineering by ${brand}.`,
    keywords: baseKeywords,
    canonicalPath: currentPath || '/',
    schemaType: 'WebPage',
  };
}

export function applyRouteSeo(
  currentPath: string,
  settings: SiteSettingsConfig,
  serviceMeta?: { name: string; description: string }
) {
  const meta = resolveRouteMeta(currentPath, settings, serviceMeta);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://growmore.in';
  const canonicalUrl = `${origin}${meta.canonicalPath}`;

  document.title = meta.title;
  setMetaTag('name', 'description', meta.description);
  setMetaTag('name', 'keywords', meta.keywords.join(', '));
  setMetaTag(
    'name',
    'robots',
    currentPath.startsWith('/admin') ? 'noindex, nofollow' : 'index, follow'
  );
  setMetaTag('property', 'og:title', meta.title);
  setMetaTag('property', 'og:description', meta.description);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:site_name', settings.companyName || 'GrowMore');
  setMetaTag('name', 'twitter:title', meta.title);
  setMetaTag('name', 'twitter:description', meta.description);
  setCanonicalLink(canonicalUrl);

  const sameAs = [
    settings.socialLinks?.linkedin,
    settings.socialLinks?.instagram,
    settings.socialLinks?.youtube,
    settings.socialLinks?.x,
  ].filter((u): u is string => Boolean(u && u.startsWith('http')));

  setJsonLd('gm-org-schema', {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: settings.companyName || 'GrowMore',
    description: meta.description,
    url: origin,
    email: settings.contactEmail,
    telephone: settings.contactPhone,
    areaServed: ['IN', 'Global'],
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.officeAddress,
      addressCountry: 'IN',
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  });

  if (meta.schemaType === 'Service' && serviceMeta) {
    setJsonLd('gm-service-schema', {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: serviceMeta.name,
      description: serviceMeta.description,
      provider: {
        '@type': 'Organization',
        name: settings.companyName || 'GrowMore',
        url: origin,
      },
      areaServed: 'India',
    });
  }
}
