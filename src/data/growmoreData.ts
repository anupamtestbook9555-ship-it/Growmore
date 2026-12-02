export interface SiteSettingsConfig {
  companyName: string;
  logoUrl: string;
  tagline: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  heroCtaLabel: string;
  heroImageUrl: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  officeAddress: string;
  consultationHours: string;
  socialLinks: {
    linkedin: string;
    instagram: string;
    youtube: string;
    x: string;
  };
  footerAbout: string;
  footerLocationLabel: string;
  footerCopyright: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsConfig = {
  companyName: 'GrowMore',
  logoUrl: '',
  tagline: 'Technology. Creativity. Growth.',
  heroEyebrow: 'Digital Solutions & Software Engineering · India & Global',
  heroTitle: 'Technology. Creativity. Growth.',
  heroSubtitle:
    'Your complete digital partner — from the first idea to business growth. We engineer high-converting websites, custom web & mobile applications, and automated business software under one accountable roof.',
  heroDescription:
    'GrowMore builds fast websites, scalable web applications, native/cross-platform mobile apps, and intelligent business automation in transparent INR pricing.',
  heroCtaLabel: 'Get Quotation for Your Project',
  heroImageUrl: '/src/assets/images/hero_agency_studio_1796000065761.jpg',
  contactEmail: 'hello@growmore.in',
  contactPhone: '+91 98765 43210',
  whatsappNumber: '919876543210',
  officeAddress: 'Indiranagar, Bengaluru, Karnataka, India',
  consultationHours: 'Mon–Sat · 10:00 AM – 7:00 PM IST',
  socialLinks: {
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
    x: 'https://x.com',
  },
  footerAbout:
    'Digital Solutions & Software Engineering Studio. Websites, Web Applications, Mobile Apps, and Software Automation — built for startups, SMBs, and growing enterprises across India and globally.',
  footerLocationLabel: 'Bengaluru, India · IST (Asia/Kolkata) · INR Default',
  footerCopyright: 'GrowMore Digital Solutions & Creative Technology.',
};

export interface ServiceCatalogItem {
  id: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  title: string;
  shortDesc: string;
  priceRange: string;
  timeline: string;
  image: string;
  features: string[];
  order: number;
  published: boolean;
}

export interface ServiceDivision {
  slug: string;
  index: string;
  name: string;
  accentHex: string;
  accentLabel: string;
  image: string;
  shortDesc: string;
  problemStatement: string;
  services: string[];
  deliverables: string[];
  suitableFor: string[];
  faqs: Array<{ q: string; a: string }>;
  startingPriceLabel?: string;
}

export const DIVISION_STARTING_PRICES: Record<string, string> = {
  websites: 'From ₹5,000',
  'web-applications': 'From ₹20,000',
  'mobile-applications': 'From ₹30,000',
  'software-automation': 'From ₹12,000',
};

export type PortfolioCategory =
  | 'All'
  | 'Custom Software'
  | 'Branding'
  | 'Video Production'
  | 'E-Commerce'
  | 'AI & Automation'
  | 'Cloud & Security';

export interface PortfolioCaseStudy {
  slug: string;
  title: string;
  category: PortfolioCategory | string;
  divisionSlug: string;
  clientLabel: string;
  location: string;
  year: string;
  isConceptSample: boolean;
  image: string;
  summary: string;
  tools: string[];
  challenge: string;
  approach: string;
  solution: string;
  deliverables: string[];
  outcomes: string[];
}

export interface InsightArticle {
  slug: string;
  title: string;
  category: string;
  readTime: string;
  publishedDate: string;
  summary: string;
  body: string;
}

export const DEFAULT_SERVICE_ITEMS: ServiceCatalogItem[] = [
  // Category 1: Websites (5)
  {
    id: 'srv-static-business-website',
    slug: 'static-business-website',
    categorySlug: 'websites',
    categoryName: 'Websites',
    title: 'Static Business Website',
    shortDesc:
      'Fast, mobile-first corporate presence built for Indian networks with direct WhatsApp inquiry capture and technical SEO foundations.',
    priceRange: '₹5,000 – ₹12,000',
    timeline: '5–7 days',
    image: '/src/assets/images/service_websites_studio_1796165203554.jpg',
    features: [
      'Up to 5 responsive custom pages',
      'Direct WhatsApp & quote form integration',
      'On-page SEO meta tags & SSL domain setup',
      'Sub-second static performance & 30-day support',
    ],
    order: 1,
    published: true,
  },
  {
    id: 'srv-dynamic-cms-website',
    slug: 'dynamic-cms-website',
    categorySlug: 'websites',
    categoryName: 'Websites',
    title: 'Dynamic CMS Website',
    shortDesc:
      'Live admin-managed corporate site allowing your team to update copy, blogs, case studies, and imagery without touching code.',
    priceRange: '₹12,000 – ₹25,000',
    timeline: '10–14 days',
    image: '/src/assets/images/hero_agency_studio_1796000065761.jpg',
    features: [
      'Live Admin CMS for pages, blogs & media',
      'Dynamic route SEO & XML sitemap generation',
      'Role-based editor controls & preview mode',
      'Analytics & conversion funnel tracking',
    ],
    order: 2,
    published: true,
  },
  {
    id: 'srv-ecommerce-store',
    slug: 'ecommerce-store',
    categorySlug: 'websites',
    categoryName: 'Websites',
    title: 'E-Commerce Store',
    shortDesc:
      'High-converting D2C & wholesale online storefront featuring Indian UPI/Razorpay checkout, inventory sync, and GST invoices.',
    priceRange: '₹18,000 – ₹45,000',
    timeline: '2–3 weeks',
    image: '/src/assets/images/work_ecommerce_growth_1796000067940.jpg',
    features: [
      'Mobile-optimized catalog, filters & cart UX',
      'Razorpay, Cashfree & UPI checkout flows',
      'Order management & GST invoice receipts',
      'Shipping aggregator & stock alerts',
    ],
    order: 3,
    published: true,
  },
  {
    id: 'srv-high-converting-landing-page',
    slug: 'high-converting-landing-page',
    categorySlug: 'websites',
    categoryName: 'Websites',
    title: 'High-Converting Landing Page',
    shortDesc:
      'Single-purpose campaign landing page engineered for Meta & Google Ads traffic with rapid load speed and instant lead capture.',
    priceRange: '₹5,000 – ₹10,000',
    timeline: '4–5 days',
    image: '/src/assets/images/work_brand_identity_1796000066109.jpg',
    features: [
      'Conversion-focused hero & proof hierarchy',
      'GA4 & Meta Pixel event instrumentation',
      'WhatsApp & calendar booking embeds',
      'A/B-ready modular section blocks',
    ],
    order: 4,
    published: true,
  },
  {
    id: 'srv-portfolio-personal-brand-site',
    slug: 'portfolio-personal-brand-site',
    categorySlug: 'websites',
    categoryName: 'Websites',
    title: 'Portfolio / Personal Brand Site',
    shortDesc:
      'Editorial personal brand, studio showcase, or consultant hub designed for high recall, media reels, and consultation bookings.',
    priceRange: '₹6,000 – ₹15,000',
    timeline: '5–8 days',
    image: '/src/assets/images/people_leadership_team_1796034881539.jpg',
    features: [
      'Filterable case study & media gallery',
      'Typography-first editorial layout',
      'Direct consultation request workflow',
      'Social profiles & schema enrichment',
    ],
    order: 5,
    published: true,
  },

  // Category 2: Web Applications (5)
  {
    id: 'srv-custom-saas-platform',
    slug: 'custom-saas-platform',
    categorySlug: 'web-applications',
    categoryName: 'Web Applications',
    title: 'Custom SaaS Platform',
    shortDesc:
      'Multi-tenant cloud SaaS architecture with isolated workspace permissions, subscription plans, and scalable REST APIs.',
    priceRange: '₹45,000 – ₹1,80,000',
    timeline: '4–8 weeks',
    image: '/src/assets/images/work_fintech_platform_1796000066423.jpg',
    features: [
      'Multi-tenant RBAC & verified authentication',
      'Subscription billing & usage metering',
      'Modular React/TypeScript frontend + APIs',
      'Automated test coverage & cloud deployment',
    ],
    order: 6,
    published: true,
  },
  {
    id: 'srv-admin-dashboards-analytics',
    slug: 'admin-dashboards-analytics-portals',
    categorySlug: 'web-applications',
    categoryName: 'Web Applications',
    title: 'Admin Dashboards & Analytics Portals',
    shortDesc:
      'High-density internal command centers turning operational logs and financial metrics into actionable role-scoped views.',
    priceRange: '₹25,000 – ₹65,000',
    timeline: '2–4 weeks',
    image: '/src/assets/images/work_custom_software_crm_1796034882743.jpg',
    features: [
      'Real-time KPI scorecards & ledger tables',
      'Granular staff roles & immutable audit logs',
      'One-click CSV/PDF operational exports',
      'Responsive light & dark executive UI',
    ],
    order: 7,
    published: true,
  },
  {
    id: 'srv-custom-crm-erp-software',
    slug: 'custom-crm-erp-software',
    categorySlug: 'web-applications',
    categoryName: 'Web Applications',
    title: 'Custom CRM / ERP Software',
    shortDesc:
      'Bespoke sales pipeline, lead qualification, INR/GST quotation builder, inventory, and team workflow engine tailored to your process.',
    priceRange: '₹25,000 – ₹90,000',
    timeline: '3–5 weeks',
    image: '/src/assets/images/work_custom_software_crm_1796034882743.jpg',
    features: [
      'Custom deal stages & follow-up alerts',
      'Automated INR + GST quotation workflow',
      'Distributor / dealer order & stock sync',
      'WhatsApp & email customer triggers',
    ],
    order: 8,
    published: true,
  },
  {
    id: 'srv-booking-appointment-systems',
    slug: 'booking-appointment-systems',
    categorySlug: 'web-applications',
    categoryName: 'Web Applications',
    title: 'Booking & Appointment Systems',
    shortDesc:
      'Multi-branch scheduling console for clinics, salons, consultants, and service centers with automated slot locking & reminders.',
    priceRange: '₹20,000 – ₹50,000',
    timeline: '2–4 weeks',
    image: '/src/assets/images/hero_agency_studio_1796000065761.jpg',
    features: [
      'Real-time availability & double-booking locks',
      'Google Calendar sync & IST timezone support',
      'UPI advance booking payments',
      'Automated WhatsApp & email reminders',
    ],
    order: 9,
    published: true,
  },
  {
    id: 'srv-learning-management-system',
    slug: 'learning-management-system-lms',
    categorySlug: 'web-applications',
    categoryName: 'Web Applications',
    title: 'Learning Management System (LMS)',
    shortDesc:
      'Interactive cohort and self-paced education portal with structured video modules, assessments, progress tracking, and certificates.',
    priceRange: '₹35,000 – ₹95,000',
    timeline: '3–6 weeks',
    image: '/src/assets/images/work_media_production_1796000067058.jpg',
    features: [
      'Course modules, drips & protected video lessons',
      'Quizzes, assignments & learner progress KPIs',
      'Razorpay fee checkout & GST receipts',
      'Automated completion certificates',
    ],
    order: 10,
    published: true,
  },

  // Category 3: Mobile Applications (4)
  {
    id: 'srv-android-app-development',
    slug: 'android-app-development',
    categorySlug: 'mobile-applications',
    categoryName: 'Mobile Applications',
    title: 'Android App Development',
    shortDesc:
      'Fast, battery-efficient native Android apps engineered with Material 3 ergonomics, offline caching, and Google Play release support.',
    priceRange: '₹30,000 – ₹85,000',
    timeline: '3–6 weeks',
    image: '/src/assets/images/service_mobile_apps_1796165204375.jpg',
    features: [
      'Material 3 responsive interface across devices',
      'Firebase push notifications & OTP/Google auth',
      'Offline-resilient sync for Indian networks',
      'Play Console bundling & store submission',
    ],
    order: 11,
    published: true,
  },
  {
    id: 'srv-ios-app-development',
    slug: 'ios-app-development',
    categorySlug: 'mobile-applications',
    categoryName: 'Mobile Applications',
    title: 'iOS App Development',
    shortDesc:
      'Refined native iPhone & iPad applications adhering strictly to Apple Human Interface Guidelines and App Store review standards.',
    priceRange: '₹35,000 – ₹95,000',
    timeline: '3–6 weeks',
    image: '/src/assets/images/service_mobile_apps_1796165204375.jpg',
    features: [
      'Clean SwiftUI / native iOS interactions',
      'FaceID / TouchID & secure keychain storage',
      'TestFlight beta staging & App Store compliance',
      'Real-time crash monitoring & telemetry',
    ],
    order: 12,
    published: true,
  },
  {
    id: 'srv-cross-platform-apps',
    slug: 'cross-platform-apps-flutter-react-native',
    categorySlug: 'mobile-applications',
    categoryName: 'Mobile Applications',
    title: 'Cross-Platform Apps (Flutter / React Native)',
    shortDesc:
      'Ship simultaneously to Android and iOS from one clean codebase without compromising 60fps animations or native device capabilities.',
    priceRange: '₹40,000 – ₹1,10,000',
    timeline: '4–7 weeks',
    image: '/src/assets/images/service_mobile_apps_1796165204375.jpg',
    features: [
      'Unified Android & iOS production builds',
      'Shared REST/Firestore backend synchronization',
      'Deep linking, camera, GPS & biometric hooks',
      'Reduced maintenance cost across stores',
    ],
    order: 13,
    published: true,
  },
  {
    id: 'srv-ecommerce-on-demand-apps',
    slug: 'ecommerce-on-demand-service-apps',
    categorySlug: 'mobile-applications',
    categoryName: 'Mobile Applications',
    title: 'E-Commerce & On-Demand Service Apps',
    shortDesc:
      'Customer ordering, live booking tracking, UPI checkout, and partner/delivery companion apps for retail and home-service startups.',
    priceRange: '₹45,000 – ₹1,30,000',
    timeline: '4–8 weeks',
    image: '/src/assets/images/work_ecommerce_growth_1796000067940.jpg',
    features: [
      'Live order & technician status tracking',
      'UPI / Razorpay mobile SDK checkout',
      'Dedicated partner / rider dispatch console',
      'Push alerts & WhatsApp order notifications',
    ],
    order: 14,
    published: true,
  },

  // Category 4: Software & Automation (4)
  {
    id: 'srv-custom-desktop-software',
    slug: 'custom-desktop-software',
    categorySlug: 'software-automation',
    categoryName: 'Software & Automation',
    title: 'Custom Desktop Software',
    shortDesc:
      'Reliable Windows & macOS desktop applications with local-first SQLite/cloud sync for POS counters, labs, and factory floors.',
    priceRange: '₹22,000 – ₹75,000',
    timeline: '3–5 weeks',
    image: '/src/assets/images/service_software_automation_1796165203544.jpg',
    features: [
      'Works offline with automatic cloud sync',
      'Barcode scanner, thermal printer & CSV support',
      'Local database backups & license controls',
      'Cross-platform Windows & macOS installers',
    ],
    order: 15,
    published: true,
  },
  {
    id: 'srv-api-integration-backend-systems',
    slug: 'api-integration-backend-systems',
    categorySlug: 'software-automation',
    categoryName: 'Software & Automation',
    title: 'API Integration & Backend Systems',
    shortDesc:
      'Secure Node.js/TypeScript backend services connecting payment gateways, ERPs, CRMs, shipping partners, and cloud databases.',
    priceRange: '₹12,000 – ₹45,000',
    timeline: '1–3 weeks',
    image: '/src/assets/images/work_cloud_security_infra_1796034883367.jpg',
    features: [
      'REST / webhook API orchestration & rate limits',
      'Payment, ERP, shipping & WhatsApp bridges',
      'PostgreSQL / Firestore schema hardening',
      'Automated health checks & audit trails',
    ],
    order: 16,
    published: true,
  },
  {
    id: 'srv-business-workflow-automation',
    slug: 'business-workflow-automation',
    categorySlug: 'software-automation',
    categoryName: 'Software & Automation',
    title: 'Business Workflow Automation',
    shortDesc:
      'Eliminate manual copy-pasting by automating lead routing, WhatsApp alerts, Google Sheets/Calendar triggers, and PDF document parsing.',
    priceRange: '₹12,000 – ₹35,000',
    timeline: '1–2 weeks',
    image: '/src/assets/images/service_software_automation_1796165203544.jpg',
    features: [
      'Instant WhatsApp & email lead notifications',
      'CRM, Gmail, Calendar & Spreadsheet sync',
      'Automated PDF & invoice data extraction',
      'Error alerts & human approval gates',
    ],
    order: 17,
    published: true,
  },
  {
    id: 'srv-ai-chatbot-tool-integration',
    slug: 'ai-chatbot-tool-integration',
    categorySlug: 'software-automation',
    categoryName: 'Software & Automation',
    title: 'AI Chatbot & Tool Integration',
    shortDesc:
      'Grounded Gemini AI assistants anchored to your verified knowledge base with instant lead qualification and zero hallucinated promises.',
    priceRange: '₹15,000 – ₹50,000',
    timeline: '1–3 weeks',
    image: '/src/assets/images/work_ai_automation_hub_1796034882971.jpg',
    features: [
      'Strictly grounded knowledge-base responses',
      'Server-side Gemini API proxy & key isolation',
      'Consented lead capture & CRM handoff',
      'Human-in-the-loop escalation workflows',
    ],
    order: 18,
    published: true,
  },
];

export const SERVICE_DIVISIONS: ServiceDivision[] = [
  {
    slug: 'websites',
    index: '01',
    name: 'Websites',
    accentHex: '#065F46',
    accentLabel: 'Web Presence',
    image: '/src/assets/images/service_websites_studio_1796165203554.jpg',
    startingPriceLabel: 'From ₹5,000',
    shortDesc:
      'Static Business Websites, Dynamic CMS Websites, E-Commerce Stores, High-Converting Landing Pages, and Portfolio Sites built for speed and conversions.',
    problemStatement:
      'Slow template websites, weak mobile typography, and missing WhatsApp/quotation hooks quietly turn qualified visitors away.',
    services: [
      'Static Business Website',
      'Dynamic CMS Website',
      'E-Commerce Store',
      'High-Converting Landing Page',
      'Portfolio / Personal Brand Site',
    ],
    deliverables: [
      'Responsive UI tuned for mobile & desktop Core Web Vitals',
      'Live CMS controls & direct WhatsApp/quotation lead routing',
      'Technical SEO meta tags, Open Graph & schema markup',
      'SSL domain setup & 30-day launch warranty',
    ],
    suitableFor: [
      'Startups & local Indian businesses launching from ₹5,000',
      'D2C retail brands scaling UPI/Razorpay e-commerce stores',
      'Founders & studios needing high-impact editorial portfolios',
    ],
    faqs: [
      {
        q: 'Can we update website text, pricing, and images ourselves after launch?',
        a: 'Yes. Dynamic CMS Websites and E-Commerce Stores include our live Admin CMS panel so your team can edit copy, pricing, and images anytime without touching code.',
      },
      {
        q: 'How fast can a Static Business Website go live?',
        a: 'Starter 5-page business websites typically move from discovery brief to live custom domain deployment in 5–7 business days.',
      },
    ],
  },
  {
    slug: 'web-applications',
    index: '02',
    name: 'Web Applications',
    accentHex: '#3B82F6',
    accentLabel: 'Cloud Platforms',
    image: '/src/assets/images/work_custom_software_crm_1796034882743.jpg',
    startingPriceLabel: 'From ₹20,000',
    shortDesc:
      'Custom SaaS Platforms, Admin Dashboards, Custom CRM/ERP Software, Booking Systems, and Learning Management Systems (LMS).',
    problemStatement:
      'Outgrowing spreadsheets and off-the-shelf SaaS subscriptions creates manual handoffs, security blind spots, and rising per-seat costs.',
    services: [
      'Custom SaaS Platform',
      'Admin Dashboards & Analytics Portals',
      'Custom CRM / ERP Software',
      'Booking & Appointment Systems',
      'Learning Management System (LMS)',
    ],
    deliverables: [
      'Role-based access control & verified authentication',
      'Scalable PostgreSQL / Firestore schema & REST APIs',
      'Automated INR/GST quotation & ledger reporting modules',
      'Full source code ownership & deployment runbooks',
    ],
    suitableFor: [
      'SaaS founders building multi-tenant commercial platforms',
      'Sales & operations teams replacing spreadsheets with custom CRM/ERP',
      'Clinics, educators & academies launching booking or LMS portals',
    ],
    faqs: [
      {
        q: 'Who retains ownership of the web application source code and database?',
        a: 'Upon milestone completion, you retain 100% ownership of the source repository, database schemas, and cloud infrastructure accounts.',
      },
      {
        q: 'Can our custom CRM or dashboard generate INR/GST quotations automatically?',
        a: 'Yes. We routinely build configurable INR/GST calculation engines, PDF exports, and WhatsApp/email client onboarding notifications directly into custom portals.',
      },
    ],
  },
  {
    slug: 'mobile-applications',
    index: '03',
    name: 'Mobile Applications',
    accentHex: '#8B5CF6',
    accentLabel: 'iOS & Android',
    image: '/src/assets/images/service_mobile_apps_1796165204375.jpg',
    startingPriceLabel: 'From ₹30,000',
    shortDesc:
      'Native Android & iOS apps, Cross-Platform Flutter/React Native apps, and full E-Commerce & On-Demand Service mobile suites.',
    problemStatement:
      'Laggy web-wrappers and buggy checkouts kill retention on mobile devices, especially across fluctuating cellular networks.',
    services: [
      'Android App Development',
      'iOS App Development',
      'Cross-Platform Apps (Flutter / React Native)',
      'E-Commerce & On-Demand Service Apps',
    ],
    deliverables: [
      'Native-feel UI/UX prototypes & component architecture',
      'Offline-resilient API caching, push notifications & OTP login',
      'UPI / Razorpay mobile payment SDK integration',
      'Google Play Store & Apple App Store release submission',
    ],
    suitableFor: [
      'Consumer & D2C brands launching sticky mobile shopping experiences',
      'On-demand logistics, booking, and hyperlocal startups',
      'Enterprises equipping field teams with offline-first mobile apps',
    ],
    faqs: [
      {
        q: 'Should we choose native Android/iOS or Cross-Platform (Flutter/React Native)?',
        a: 'For most startups and SMBs launching on both stores, Flutter or React Native cuts build time and maintenance cost by ~35–40% while preserving smooth 60fps performance.',
      },
      {
        q: 'Do you assist with Play Store and App Store publishing?',
        a: 'Yes. We prepare signed release builds, store screenshots, privacy declarations, and walk through store review guidelines until approval.',
      },
    ],
  },
  {
    slug: 'software-automation',
    index: '04',
    name: 'Software & Automation',
    accentHex: '#0EA5E9',
    accentLabel: 'Systems & AI',
    image: '/src/assets/images/service_software_automation_1796165203544.jpg',
    startingPriceLabel: 'From ₹12,000',
    shortDesc:
      'Custom Desktop Software, API Integration & Backend Systems, Business Workflow Automation, and grounded AI Chatbot integrations.',
    problemStatement:
      'Repetitive manual data entry, disconnected ERPs, and ungrounded chatbots cost teams dozens of hours every single week.',
    services: [
      'Custom Desktop Software',
      'API Integration & Backend Systems',
      'Business Workflow Automation',
      'AI Chatbot & Tool Integration',
    ],
    deliverables: [
      'Windows/macOS desktop builds or resilient cloud APIs',
      'Automated WhatsApp, Gmail, CRM & Calendar orchestration',
      'Grounded Gemini AI assistants with strict safety rules',
      'Observability logs, rate limiting & team handover training',
    ],
    suitableFor: [
      'Retail & warehouse teams needing offline-capable desktop software',
      'Operations leaders connecting legacy tools via custom APIs',
      'Support & sales desks automating lead qualification with AI',
    ],
    faqs: [
      {
        q: 'How do you prevent AI chatbots from inventing false pricing or terms?',
        a: 'We anchor every assistant to a curated server-side knowledge base with strict output validation and mandatory human confirmation before external actions.',
      },
      {
        q: 'Can you automate WhatsApp and email follow-ups when a website lead arrives?',
        a: 'Yes—our workflow automation bridges website quote forms directly to your Admin CRM, admin email notifications, and structured WhatsApp handoffs.',
      },
    ],
  },
];

export const PORTFOLIO_ITEMS: PortfolioCaseStudy[] = [
  {
    slug: 'fintech-payments-core',
    title: 'FinLedger B2B Treasury & GST Console',
    category: 'Custom Software',
    divisionSlug: 'web-applications',
    clientLabel: 'Concept Sample Project',
    location: 'Bengaluru, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_fintech_platform_1796000066423.jpg',
    summary:
      'Unified treasury visibility, GST invoice reconciliation, and role-based approval workflows for mid-market Indian finance teams.',
    tools: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'Tailwind CSS'],
    challenge:
      'Finance controllers were reconciling vendor payouts across four separate bank portals and manual spreadsheets every Friday.',
    approach:
      'Mapped approval hierarchies and GST compliance touchpoints first, then engineered a high-density ledger interface with strict server-side role verification.',
    solution:
      'Built a multi-entity dashboard with tabular financial ledgers, automated invoice matching, and real-time audit logs.',
    deliverables: [
      'Role-based web application & approval workflow engine',
      'GST-ready invoice ledger & exportable audit trails',
      'Design system with accessible dark and light modes',
    ],
    outcomes: [
      'Concept benchmark: reduces manual reconciliation steps from 14 screens to 1 unified approval queue',
      '100% server-validated financial state transitions',
    ],
  },
  {
    slug: 'nexus-b2b-crm-suite',
    title: 'Nexus Industrial Sales CRM & Quote Engine',
    category: 'Custom Software',
    divisionSlug: 'web-applications',
    clientLabel: 'Concept Sample Project',
    location: 'Ahmedabad, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_custom_software_crm_1796034882743.jpg',
    summary:
      'Custom deal pipeline, territory quota tracking, and instant PDF quotation generator built for B2B manufacturing distributors.',
    tools: ['TypeScript', 'React', 'PostgreSQL', 'Express', 'Tailwind CSS'],
    challenge:
      'Regional sales reps were creating inconsistent Excel quotes with outdated GST rates and zero visibility for management.',
    approach:
      'Centralized SKU pricing rules and approval thresholds inside one fast pipeline view with real-time margin calculation.',
    solution:
      'Built role-scoped deal stages, one-click INR quotation exports, and automated follow-up reminders.',
    deliverables: [
      'Pipeline & territory management web app',
      'Automated INR + GST quotation engine',
      'Management conversion & cycle-time reporting',
    ],
    outcomes: [
      'Concept benchmark: cuts quote turnaround from 48 hours to under 12 minutes',
      '100% centralized discount & tax governance',
    ],
  },
  {
    slug: 'medgrid-clinic-portal',
    title: 'MedGrid Multi-Clinic Patient & Slot Portal',
    category: 'Custom Software',
    divisionSlug: 'mobile-applications',
    clientLabel: 'Concept Sample Project',
    location: 'Kochi, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/service_mobile_apps_1796165204375.jpg',
    summary:
      'Accessible appointment booking, doctor schedule management, and digital prescription archive for specialty clinic networks.',
    tools: ['Flutter', 'TypeScript', 'Firebase Auth', 'Firestore'],
    challenge:
      'Patients waited in crowded phone queues while receptionists manually juggled doctor shift spreadsheets across three branches.',
    approach:
      'Designed a high-contrast mobile booking flow paired with a single receptionist triage board.',
    solution:
      'Launched real-time slot locking, WhatsApp reminder triggers, and isolated patient record portals.',
    deliverables: [
      'Patient self-service web & mobile app',
      'Branch-level doctor roster console',
      'WCAG 2.2 AA accessible form & booking flows',
    ],
    outcomes: [
      'Concept benchmark: eliminates double-booked clinic slots across multi-branch desks',
    ],
  },
  {
    slug: 'nordest-brand-system',
    title: 'Vana Atelier Website & Identity System',
    category: 'Branding',
    divisionSlug: 'websites',
    clientLabel: 'Concept Sample Project',
    location: 'Mumbai, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_brand_identity_1796000066109.jpg',
    summary:
      'Typography-led corporate website, visual identity, and digital product showcase for an artisanal fragrance house.',
    tools: ['React', 'Figma', 'Tailwind CSS', 'CMS Engine'],
    challenge:
      'The founder needed a cohesive visual language across physical packaging and a fast editorial storefront without generic templates.',
    approach:
      'Developed an understated editorial grid paired with live CMS updates and responsive mobile ergonomics.',
    solution:
      'Delivered complete digital design tokens, custom web layout, and reusable storefront components.',
    deliverables: [
      'Editorial Dynamic CMS Website',
      'Typography & color token architecture',
      'E-commerce UI kit & campaign landing pages',
    ],
    outcomes: [
      'Concept benchmark: unified 18 physical and digital touchpoints under one documented web system',
    ],
  },
  {
    slug: 'kaveri-fintech-identity',
    title: 'Kaveri Capital Institutional Web Portal & Deck System',
    category: 'Branding',
    divisionSlug: 'websites',
    clientLabel: 'Concept Sample Project',
    location: 'Bengaluru, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/service_websites_studio_1796165203554.jpg',
    summary:
      'Executive brand positioning, high-trust corporate web architecture, and modular UI library for a B2B credit platform.',
    tools: ['TypeScript', 'Next.js', 'Figma', 'Design Tokens'],
    challenge:
      'Early product screens and marketing pages looked disconnected, slowing enterprise procurement trust during Series A discussions.',
    approach:
      'Standardized typography, tabular financial styling, and clear geometric iconography across web, product, and client collateral.',
    solution:
      'Shipped a high-speed corporate site paired with reusable UI tokens across engineering teams.',
    deliverables: [
      'Corporate web presence & CMS architecture',
      'Enterprise conversion landing pages',
      'Developer-ready component & dark/light tokens',
    ],
    outcomes: [
      'Concept benchmark: cut landing page iteration time by 65% across product teams',
    ],
  },
  {
    slug: 'commercial-film-launch',
    title: 'Kinetix Hardware Launch Portal & Motion Suite',
    category: 'Video Production',
    divisionSlug: 'websites',
    clientLabel: 'Concept Sample Project',
    location: 'Hyderabad, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_media_production_1796000067058.jpg',
    summary:
      'Interactive launch landing page paired with a 90-second flagship product video and 12 modular vertical cuts.',
    tools: ['React', 'DaVinci Resolve', 'After Effects', 'Sound Design'],
    challenge:
      'An industrial hardware team needed to explain a complex modular device to enterprise buyers directly on their launch site.',
    approach:
      'Scripted an outcome-first product funnel pairing crisp studio cinematography with instant demo quote capture.',
    solution:
      'Produced a high-converting launch page alongside localized vertical social deliverables.',
    deliverables: [
      'High-Converting Launch Landing Page',
      '90-second 4K hero product film',
      'Multi-channel social video reels pack',
    ],
    outcomes: [
      'Concept benchmark: single launch sprint repurposed across web funnels and a full quarter of outreach',
    ],
  },
  {
    slug: 'aurora-founders-docuseries',
    title: 'Aurora CleanTech Interactive Portal & Explainer',
    category: 'Video Production',
    divisionSlug: 'websites',
    clientLabel: 'Concept Sample Project',
    location: 'Chennai, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/people_leadership_team_1796034881539.jpg',
    summary:
      'On-location leadership showcase combined with interactive web diagrams for B2B solar storage partners.',
    tools: ['Next.js', 'DaVinci Resolve', '2D Motion Graphics', 'SEO'],
    challenge:
      'Prospective enterprise partners struggled to grasp on-site solar storage reliability from static whitepapers alone.',
    approach:
      'Paired candid plant-floor interviews with concise animated telemetry callouts embedded inside a clean CMS website.',
    solution:
      'Delivered a flagship story portal, executive LinkedIn cuts, and instant ROI quote forms.',
    deliverables: [
      'Interactive corporate showcase site',
      '3-minute B2B documentary & explainer',
      'Custom 2D animated engineering diagrams',
    ],
    outcomes: [
      'Concept benchmark: 3x higher landing-page engagement vs static brochure downloads',
    ],
  },
  {
    slug: 'ora-commerce-growth',
    title: 'Ora Botanicals D2C Storefront & Mobile App',
    category: 'E-Commerce',
    divisionSlug: 'mobile-applications',
    clientLabel: 'Concept Sample Project',
    location: 'Delhi NCR, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_ecommerce_growth_1796000067940.jpg',
    summary:
      'Conversion-focused storefront architecture paired with a React Native shopping app, UPI checkout, and structured SEO.',
    tools: ['Next.js', 'React Native', 'Razorpay', 'Technical SEO'],
    challenge:
      'High cart drop-off on mobile connections and slow repeat-order flows across paid social campaigns.',
    approach:
      'Paired lightweight mobile-first product pages with a native-feel loyalty app and 1-tap UPI checkout.',
    solution:
      'Redesigned collection & checkout UX alongside automated WhatsApp order confirmations.',
    deliverables: [
      'Mobile-optimized storefront & shopping app',
      'Razorpay & UPI instant checkout pipeline',
      'Automated order tracking notifications',
    ],
    outcomes: [
      'Concept benchmark: streamlined mobile checkout flow to 3 clear steps',
    ],
  },
  {
    slug: 'karigar-wholesale-storefront',
    title: 'Karigar Craft B2B Dealer & GST Storefront',
    category: 'E-Commerce',
    divisionSlug: 'websites',
    clientLabel: 'Concept Sample Project',
    location: 'Jaipur, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_brand_identity_1796000066109.jpg',
    summary:
      'Tiered wholesale pricing portal with MOQ rules, Cashfree UPI/NEFT reconciliation, and automated GST credit-note exports.',
    tools: ['React', 'Cashfree', 'Node.js', 'GST Webhook Sync'],
    challenge:
      'Retail stockists had to call account managers for tiered bulk pricing and wait days for GST-compliant proforma invoices.',
    approach:
      'Built authenticated dealer login tiers that dynamically compute bulk slabs, HSN tax splits, and freight charges.',
    solution:
      'Deployed self-serve wholesale re-ordering with instant GST proforma PDFs and ERP stock reservation.',
    deliverables: [
      'Tiered B2B dealer storefront & MOQ engine',
      'Automated HSN/GST proforma & invoice sync',
      'One-click repeat order workflows for retail buyers',
    ],
    outcomes: [
      'Concept benchmark: shifts 70%+ of routine dealer re-orders from phone calls to self-serve checkout',
    ],
  },
  {
    slug: 'sahyadri-ai-ops-copilot',
    title: 'Sahyadri Logistics Automated Triage & Dispatch Hub',
    category: 'AI & Automation',
    divisionSlug: 'software-automation',
    clientLabel: 'Concept Sample Project',
    location: 'Pune, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/service_software_automation_1796165203544.jpg',
    summary:
      'Grounded Gemini intake triage and Google Workspace dispatch workflow turning unstructured email RFQs into structured dealer quotes.',
    tools: ['Gemini API', 'TypeScript', 'Node.js', 'Gmail API', 'Firestore'],
    challenge:
      'Regional sales coordinators spent three hours every morning reading unstructured quote requests across shared inboxes.',
    approach:
      'Introduced schema-validated AI summarization paired with mandatory human confirmation before any client email leaves the desk.',
    solution:
      'Delivered an internal triage queue linking Gmail drafts, Calendar discovery slots, and INR quotation templates.',
    deliverables: [
      'Schema-validated AI lead triage endpoint',
      'Human-confirmed Gmail & WhatsApp dispatch workflow',
      'Immutable audit trail for external communications',
    ],
    outcomes: [
      'Concept benchmark: standardizes RFQ capture into validated line-item drafts in seconds',
    ],
  },
  {
    slug: 'veda-support-concierge',
    title: 'Veda SaaS Grounded Knowledge & Ticket Triage Bot',
    category: 'AI & Automation',
    divisionSlug: 'software-automation',
    clientLabel: 'Concept Sample Project',
    location: 'Bengaluru, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_ai_automation_hub_1796034882971.jpg',
    summary:
      'Zero-hallucination customer guidance assistant anchored strictly to verified documentation with instant human ticket escalation.',
    tools: ['Gemini API', 'TypeScript', 'Express', 'Zod Validation'],
    challenge:
      'Support agents repeated the same onboarding answers daily while generic bots risked inventing unsupported SLA promises.',
    approach:
      'Constrained model responses to curated knowledge-base facts with strict schema validation and one-click lead/ticket handoff.',
    solution:
      'Integrated a clean assistant drawer with automatic escalation tags and zero ungrounded pricing claims.',
    deliverables: [
      'Grounded knowledge-base prompt & proxy architecture',
      'Consented ticket/lead capture inside chat',
      'Server-side rate limiting & abuse throttling',
    ],
    outcomes: [
      'Concept benchmark: resolves Tier-1 onboarding questions in under 8 seconds with full auditability',
    ],
  },
  {
    slug: 'meridian-cloud-hardening',
    title: 'Meridian Health Multi-Tenant Portal & Rules Hardening',
    category: 'Cloud & Security',
    divisionSlug: 'web-applications',
    clientLabel: 'Concept Sample Project',
    location: 'Chennai, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_cloud_security_infra_1796034883367.jpg',
    summary:
      'Zero-trust Firestore permission architecture, split PII storage, and automated regression testing for a multi-clinic booking web app.',
    tools: ['Google Cloud Run', 'Firestore Rules', 'Firebase Auth', 'Node Test Runner'],
    challenge:
      'Clinical operators needed rapid portal iteration without exposing patient contact details across clinic tenants.',
    approach:
      'Separated public identity from private PII subcollections and wrote automated invariant checks validating every rule deployment.',
    solution:
      'Deployed verified role-based routing, immutable audit logging, and CI rule linting checks.',
    deliverables: [
      'Hardened multi-tenant security rules & ESLint suite',
      'Split PII profile data model',
      'Automated backend verification tests',
    ],
    outcomes: [
      'Concept benchmark: deterministic test coverage verifying cross-tenant read isolation',
    ],
  },
  {
    slug: 'crestline-cicd-observability',
    title: 'Crestline Cloud Run Zero-Downtime & API Stack',
    category: 'Cloud & Security',
    divisionSlug: 'software-automation',
    clientLabel: 'Concept Sample Project',
    location: 'Pune, India',
    year: '2026',
    isConceptSample: true,
    image: '/src/assets/images/work_ai_automation_hub_1796034882971.jpg',
    summary:
      'Containerized Cloud Run deployment pipeline, secret isolation, API rate limiting, and structured alerting for SaaS teams.',
    tools: ['Google Cloud Run', 'Docker', 'GitHub Actions', 'Cloud Monitoring'],
    challenge:
      'Manual SSH deployments caused recurring Friday downtime and exposed inconsistent environment secrets.',
    approach:
      'Standardized immutable Docker builds with pre-deploy typecheck, unit tests, and automated health checks.',
    solution:
      'Delivered one-command zero-downtime rollouts, centralized secret injection, and clean audit dashboards.',
    deliverables: [
      'Automated CI/CD build & verification workflow',
      'Least-privilege IAM & Secret Manager setup',
      'Latency, error-rate & Core Web Vitals runbooks',
    ],
    outcomes: [
      'Concept benchmark: repeatable staging-to-production releases with zero manual server SSH',
    ],
  },
];

export const PORTFOLIO_CATEGORIES: readonly PortfolioCategory[] = [
  'All',
  'Custom Software',
  'Branding',
  'Video Production',
  'E-Commerce',
  'AI & Automation',
  'Cloud & Security',
] as const;

export const TECHNOLOGY_STACK = [
  { name: 'TypeScript', group: 'Engineering' },
  { name: 'React & Next.js', group: 'Websites & Apps' },
  { name: 'Flutter & React Native', group: 'Mobile Apps' },
  { name: 'Node.js & Express', group: 'Backend APIs' },
  { name: 'PostgreSQL & Firestore', group: 'Data' },
  { name: 'Tailwind CSS', group: 'UI Systems' },
  { name: 'Google Cloud & Auth', group: 'Infrastructure' },
  { name: 'Gemini AI & Automation', group: 'Workflows' },
];

export const DELIVERY_PROCESS = [
  {
    step: '01',
    name: 'Discover',
    color: '#3B82F6',
    detail: 'Audit business goals, user constraints, existing systems, and measurable success criteria.',
    deliverable: 'Discovery Brief & Risk Register',
    clientAction: 'Share business objectives, brand context & access requirements.',
  },
  {
    step: '02',
    name: 'Plan',
    color: '#8B5CF6',
    detail: 'Define technical architecture, milestone schedule, deliverables, and transparent INR quotation.',
    deliverable: 'Architecture Spec & Line-Item Quotation',
    clientAction: 'Review and formally accept quotation & milestone roadmap.',
  },
  {
    step: '03',
    name: 'Design',
    color: '#FB923C',
    detail: 'Craft visual language, wireframes, prototypes, and responsive UI systems for approval.',
    deliverable: 'Design System & Interactive Wireframes',
    clientAction: 'Review visual prototypes and submit feedback directly with your project lead.',
  },
  {
    step: '04',
    name: 'Develop',
    color: '#059669',
    detail: 'Build production websites, web/mobile apps, and automation workflows with automated validation.',
    deliverable: 'Staging Application, APIs & Integrations',
    clientAction: 'Track milestone completion percentages in real time.',
  },
  {
    step: '05',
    name: 'Launch',
    color: '#101214',
    detail: 'Verify security, Core Web Vitals, SEO metadata, backups, and execute controlled rollout.',
    deliverable: 'Production Release, Audit Checks & Handover Docs',
    clientAction: 'Final launch verification & team handover sign-off.',
  },
  {
    step: '06',
    name: 'Grow',
    color: '#065F46',
    detail: 'Iterate from real usage analytics, workflow optimizations, feature upgrades, and ongoing support.',
    deliverable: 'Performance Review & Feature Sprints',
    clientAction: 'Review channel KPIs & prioritize next-quarter roadmap.',
  },
];

export const TARGET_INDUSTRIES = [
  {
    name: 'Startups & SaaS Products',
    summary: 'Zero-to-one MVP architecture, multi-tenant web apps, and launch websites built to scale cleanly.',
    focus: 'Web Apps · SaaS · Mobile',
  },
  {
    name: 'Fintech & B2B Commerce',
    summary: 'High-trust web portals, GST-ready ERP/CRM workflows, and secure role-isolated customer dashboards.',
    focus: 'Custom Software · APIs',
  },
  {
    name: 'D2C & Consumer Retail',
    summary: 'Storefront performance engineering, Razorpay/UPI mobile apps, and automated order notifications.',
    focus: 'E-Commerce · Mobile Apps',
  },
  {
    name: 'Healthcare & EdTech',
    summary: 'Accessible multi-device LMS portals and clinic appointment systems built with WCAG 2.2 AA discipline.',
    focus: 'Booking · LMS · Mobile',
  },
  {
    name: 'Manufacturing & Logistics',
    summary: 'Internal operations dashboards, custom desktop software, dealer portals, and workflow automation.',
    focus: 'Desktop · CRM/ERP · Automation',
  },
  {
    name: 'Professional Services',
    summary: 'Credible business websites, personal brand showcases, and automated WhatsApp/email lead pipelines.',
    focus: 'Websites · Workflow Automation',
  },
];

export const CONFIGURABLE_PACKAGES = [
  {
    tier: 'Static Business Website',
    audience: 'Local businesses, clinics, consultants & startups',
    priceLabel: '₹5,000 – ₹12,000',
    cadence: 'Starting from ₹5,000 · 5–7 days delivery',
    divisionName: 'Websites',
    serviceName: 'Static Business Website',
    summary:
      'Fast, mobile-responsive business website crafted for Indian networks with direct WhatsApp and quotation lead capture.',
    highlights: [
      'Up to 5 custom responsive pages',
      'WhatsApp & quotation inquiry integration',
      'Basic on-page SEO & SSL domain setup',
      'Fast cloud hosting & 30-day support',
    ],
  },
  {
    tier: 'Dynamic CMS Website',
    audience: 'Growing firms publishing updates & case studies',
    priceLabel: '₹12,000 – ₹25,000',
    cadence: 'Starting from ₹12,000 · 10–14 days delivery',
    divisionName: 'Websites',
    serviceName: 'Dynamic CMS Website',
    summary:
      'Live CMS-powered company site where your team can update text, service pricing, blogs, and imagery anytime.',
    highlights: [
      'Full Live Admin CMS & image manager',
      'Insights blog & portfolio case study engine',
      'Dynamic route SEO & schema tags',
      'Conversion analytics & lead routing',
    ],
  },
  {
    tier: 'E-Commerce Store',
    audience: 'D2C consumer brands & wholesale stores',
    priceLabel: '₹18,000 – ₹45,000',
    cadence: 'Starting from ₹18,000 · 2–3 weeks delivery',
    divisionName: 'Websites',
    serviceName: 'E-Commerce Store',
    summary:
      'High-converting online store with mobile UPI/Razorpay checkout, inventory controls, and GST-ready order receipts.',
    highlights: [
      'Mobile-first catalog, search & cart UX',
      'Razorpay / Cashfree / UPI checkout integration',
      'Admin inventory & order status management',
      'Automated GST invoice & shipping hooks',
    ],
  },
  {
    tier: 'Custom CRM / ERP Software',
    audience: 'Sales teams, B2B agencies & service enterprises',
    priceLabel: '₹25,000 – ₹90,000',
    cadence: 'Starting from ₹25,000 · 3–5 weeks delivery',
    divisionName: 'Web Applications',
    serviceName: 'Custom CRM / ERP Software',
    summary:
      'Tailored lead management, follow-up pipelines, automated INR quotation builder, and role-based team dashboards.',
    highlights: [
      'Custom deal stages & follow-up reminders',
      'Automated INR + GST quotation workflow',
      'Role-based access & manager overview',
      'WhatsApp onboarding & progress tracking',
    ],
  },
  {
    tier: 'Custom SaaS Platform',
    audience: 'Founders & B2B product teams launching SaaS',
    priceLabel: '₹45,000 – ₹1,80,000',
    cadence: 'Starting from ₹45,000 · 4–8 weeks delivery',
    divisionName: 'Web Applications',
    serviceName: 'Custom SaaS Platform',
    summary:
      'Multi-tenant SaaS web application featuring isolated workspaces, subscription billing, and production REST APIs.',
    highlights: [
      'Multi-tenant auth & RBAC permission rules',
      'Subscription checkout & team seats',
      'Admin analytics & customer portal views',
      'Full repository & cloud handover',
    ],
  },
  {
    tier: 'Cross-Platform Mobile App',
    audience: 'Startups launching on Android & iOS together',
    priceLabel: '₹40,000 – ₹1,10,000',
    cadence: 'Starting from ₹40,000 · 4–7 weeks delivery',
    divisionName: 'Mobile Applications',
    serviceName: 'Cross-Platform Apps (Flutter / React Native)',
    summary:
      'High-performance Flutter or React Native app shipped cleanly to Google Play Store and Apple App Store.',
    highlights: [
      'Single codebase for Android & iOS',
      'Push notifications, OTP & biometric auth',
      'Offline-ready local cache & REST sync',
      'Store submission & launch assistance',
    ],
  },
  {
    tier: 'Business Workflow Automation',
    audience: 'Operations, sales & support desks scaling fast',
    priceLabel: '₹12,000 – ₹35,000',
    cadence: 'Starting from ₹12,000 · 1–2 weeks setup',
    divisionName: 'Software & Automation',
    serviceName: 'Business Workflow Automation',
    summary:
      'End manual data entry by connecting quote forms, CRM pipelines, WhatsApp notifications, and email dispatches.',
    highlights: [
      'Instant WhatsApp & email lead triggers',
      'Google Workspace, Sheets & Calendar sync',
      'Automated PDF & invoice parsing workflows',
      'Error alerts & audit trail logging',
    ],
  },
  {
    tier: 'AI Chatbot & Tool Integration',
    audience: 'Support desks & SaaS platforms embedding AI',
    priceLabel: '₹15,000 – ₹50,000',
    cadence: 'Starting from ₹15,000 · 1–3 weeks delivery',
    divisionName: 'Software & Automation',
    serviceName: 'AI Chatbot & Tool Integration',
    summary:
      'Grounded Gemini AI assistant anchored to verified documentation with instant lead capture and strict guardrails.',
    highlights: [
      'Knowledge-grounded AI chat assistant',
      'Server-side API key proxy & rate limiting',
      'Automated lead qualification & CRM sync',
      'Human-in-the-loop escalation triggers',
    ],
  },
];

export const FEATURED_SOFTWARE_PACKAGES = [
  CONFIGURABLE_PACKAGES[0], // Static Business Website
  CONFIGURABLE_PACKAGES[3], // Custom CRM / ERP Software
  CONFIGURABLE_PACKAGES[5], // Cross-Platform Mobile App
];

export const PACKAGE_PRESELECT_MAP: Record<
  string,
  { divisionName: string; serviceName: string }
> = Object.fromEntries(
  CONFIGURABLE_PACKAGES.map((pkg) => [
    pkg.tier.toLowerCase(),
    { divisionName: pkg.divisionName, serviceName: pkg.serviceName },
  ])
);

export const BUDGET_RANGES_INR = [
  '₹5,000 – ₹15,000',
  '₹15,000 – ₹35,000',
  '₹35,000 – ₹80,000',
  '₹80,000 – ₹2,50,000',
  '₹2,50,000+',
  'Not sure yet — help me scope',
];

export const TIMELINE_OPTIONS = [
  'Urgent (5–10 days)',
  'Standard (2–4 weeks)',
  'Comprehensive (1–3 months)',
  'Ongoing retainer / phase-wise',
  'Flexible / Undecided',
];

export const GENERAL_FAQS = [
  {
    q: 'What are the four core service categories at GrowMore?',
    a: 'We specialize in four integrated engineering and product categories: Websites, Web Applications, Mobile Applications (Android, iOS & Cross-Platform), and Software & Automation (Desktop tools, APIs, Workflow Automation & Grounded AI).',
    category: 'Service Catalog',
  },
  {
    q: 'What happens immediately after I submit "Get Quotation for Your Project"?',
    a: 'Your inquiry is saved immediately to our Admin Leads Pipeline with a unique GM-YYYY reference ID, an email summary is dispatched to our solutions team, and WhatsApp opens with your pre-filled requirements so you can connect directly.',
    category: 'Onboarding & Quotations',
  },
  {
    q: 'Can we edit services, pricing, images, and company settings live?',
    a: 'Yes. Authorized admins can log into the Admin Dashboard to customize the company name, logo, hero headings, WhatsApp/contact numbers, footer text, service pricing ranges, delivery timelines, and per-service cover images in real time.',
    category: 'CMS & Control',
  },
  {
    q: 'Do you support Indian GST billing and international currencies?',
    a: 'Yes. Default quotations and invoicing operate in INR (Asia/Kolkata timezone) with configurable GST support alongside USD, EUR, or GBP options for global clients.',
    category: 'Billing & GST',
  },
  {
    q: 'How are clients notified once a project is approved and kicked off?',
    a: 'When an admin converts an accepted quotation or lead into an active project, the system generates instant one-click WhatsApp onboarding messages and branded HTML welcome emails containing the Project ID, scope, agreed INR price, and timeline.',
    category: 'Project Kickoff',
  },
];

export const INSIGHTS_ARTICLES: InsightArticle[] = [
  {
    slug: 'unifying-websites-apps-and-automation',
    title: 'Why Websites, Web Apps & Automation Belong on One Roadmap',
    category: 'Product Strategy',
    readTime: '4 min read',
    publishedDate: '2026-11-12',
    summary:
      'How connecting your public website, CRM web application, mobile app, and WhatsApp workflows eliminates manual handoffs.',
    body: `When growing businesses hire separate vendors for their marketing website, internal CRM dashboard, mobile app, and WhatsApp automation, critical context gets lost at every handoff.\n\nAt GrowMore, our engineering and design leads architect all four layers together starting in Stage 01 (Discover).\n\nThat means every quotation inquiry on your website flows cleanly into your Admin pipeline, triggers instant WhatsApp & email alerts, and tracks cleanly through milestone delivery without manual spreadsheet reconciliation.`,
  },
  {
    slug: 'designing-inr-gst-ready-client-portals',
    title: 'Designing Transparent B2B Platforms with INR & GST Clarity',
    category: 'Engineering & FinOps',
    readTime: '5 min read',
    publishedDate: '2026-11-18',
    summary:
      'Architectural patterns for role-isolated SaaS portals, approval workflows, and configurable GST invoicing in Indian B2B software.',
    body: `B2B service relationships break down when approvals happen in buried email threads and invoice status lives in disconnected spreadsheets.\n\nA dependable web application needs three structural guarantees:\n1. Strict tenant isolation so users only inspect their own workspace records.\n2. Immutable audit logs capturing approvals, role transitions, and commercial changes.\n3. Configurable tax fields so Indian businesses can issue compliant INR + GST quotations alongside clean USD or EUR invoices for overseas engagements.`,
  },
  {
    slug: 'grounded-ai-workflows-for-operations',
    title: 'Grounded AI Assistants Without Hallucinated Commitments',
    category: 'AI & Automation',
    readTime: '4 min read',
    publishedDate: '2026-11-24',
    summary:
      'Practical rules for deploying Gemini-powered lead triage and workspace copilots with strict schema validation and human confirmation.',
    body: `Public chatbots fail businesses when they invent unsupported pricing, fabricate availability promises, or send external messages automatically without review.\n\nOur Software & Automation framework enforces three guardrails across every deployment:\n• Strict knowledge-base grounding with explicit fallback messaging.\n• Server-side API proxies keeping model credentials isolated from browser clients.\n• Explicit human-in-the-loop confirmation dialogs before sending client onboarding emails or WhatsApp messages.`,
  },
];

export const GROWMORE_KNOWLEDGE_BASE = `
GrowMore — Digital Solutions & Software Engineering Studio
Tagline: Technology. Creativity. Growth.
Positioning: Your complete digital partner — from the first idea to business growth.
Primary market: India-first (default currency INR, timezone Asia/Kolkata), also serving international clients.

Four Core Service Categories & 18 Offerings:
1. Websites (From ₹5,000):
   - Static Business Website (₹5,000 – ₹12,000, 5–7 days)
   - Dynamic CMS Website (₹12,000 – ₹25,000, 10–14 days)
   - E-Commerce Store (₹18,000 – ₹45,000, 2–3 weeks)
   - High-Converting Landing Page (₹5,000 – ₹10,000, 4–5 days)
   - Portfolio / Personal Brand Site (₹6,000 – ₹15,000, 5–8 days)
2. Web Applications (From ₹20,000):
   - Custom SaaS Platform (₹45,000 – ₹1,80,000, 4–8 weeks)
   - Admin Dashboards & Analytics Portals (₹25,000 – ₹65,000, 2–4 weeks)
   - Custom CRM / ERP Software (₹25,000 – ₹90,000, 3–5 weeks)
   - Booking & Appointment Systems (₹20,000 – ₹50,000, 2–4 weeks)
   - Learning Management System (LMS) (₹35,000 – ₹95,000, 3–6 weeks)
3. Mobile Applications (From ₹30,000):
   - Android App Development (₹30,000 – ₹85,000, 3–6 weeks)
   - iOS App Development (₹35,000 – ₹95,000, 3–6 weeks)
   - Cross-Platform Apps (Flutter / React Native) (₹40,000 – ₹1,10,000, 4–7 weeks)
   - E-Commerce & On-Demand Service Apps (₹45,000 – ₹1,30,000, 4–8 weeks)
4. Software & Automation (From ₹12,000):
   - Custom Desktop Software (₹22,000 – ₹75,000, 3–5 weeks)
   - API Integration & Backend Systems (₹12,000 – ₹45,000, 1–3 weeks)
   - Business Workflow Automation (₹12,000 – ₹35,000, 1–2 weeks)
   - AI Chatbot & Tool Integration (₹15,000 – ₹50,000, 1–3 weeks)

Delivery Process (/process): Discover -> Plan -> Design -> Develop -> Launch -> Grow.
Insights & Playbooks (/insights): Engineering, Product Strategy, and AI Ops guides.
Rules:
- Never invent guarantees, unverified metrics, certifications, or private SLA commitments.
- Never expose internal admin notes, private client data, or unpublished records.
- Always guide visitors who want a concrete estimate to Get Quotation for Your Project (/start-project), Contact (/contact), or WhatsApp quick chat.
`;
