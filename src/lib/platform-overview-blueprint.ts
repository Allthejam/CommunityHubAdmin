export type OverviewFeatureItem = {
  id: string;
  icon: string;
  category: string;
  title: string;
  description: string;
};

export type DossierPageEntry = {
  route: string;
  pageTitle: string;
  capabilities: string;
};

export type AccountDossierAccent =
  | 'emerald'
  | 'teal'
  | 'indigo'
  | 'amber'
  | 'sky'
  | 'rose'
  | 'violet'
  | 'slate';

export type AccountDossier = {
  id: string;
  icon: string;
  badge: string;
  accentColor: AccountDossierAccent;
  title: string;
  whoItIsFor: string;
  pricingAndLifecycle: string;
  executiveOverview: string;
  keyHighlights: string[];
  pageByPageBreakdown: DossierPageEntry[];
};

export type PlatformOverviewDocument = {
  blueprintVersion: string;
  heroTitle: string;
  heroSubtitle: string;
  charterPillars: {
    title: string;
    description: string;
  }[];
  features: OverviewFeatureItem[];
  accountDossiers: AccountDossier[];
  updatedAtIso?: string;
};

export const MASTER_BLUEPRINT_VERSION = '2026.12.27-v3';

export const MASTER_PLATFORM_OVERVIEW: PlatformOverviewDocument = {
  blueprintVersion: MASTER_BLUEPRINT_VERSION,
  heroTitle: 'My Community Hub — Complete Ecosystem & Account Architecture Bible',
  heroSubtitle:
    'A sovereign, hyper-local digital town square, zero-commission local commerce network, and ISO 22301 civil resilience platform connecting UK & global communities — built with 100% free registration and zero personal data harvesting.',
  charterPillars: [
    {
      title: '100% Free Registration Across Every Account Tier',
      description:
        'Every account type on My Community Hub is completely free to register. There are no paywalls to join your town, explore local life, or open an account.',
    },
    {
      title: 'Zero Data Harvesting & Zero Surveillance Algorithms',
      description:
        'Unlike global social media platforms, My Community Hub never sells, brokers, or harvests personal data, and never throttles local posts behind manipulative ad algorithms.',
    },
    {
      title: 'Full Personal Account Core + Modular Back-Offices',
      description:
        'Every specialist account (Leader, Business, Enterprise, Advertiser, Courier, Reporter, Staff) includes 100% of the Personal Resident Account underneath, with its dedicated operational Back-Office layered cleanly on top.',
    },
    {
      title: 'Graceful Personal Reversion & Instant Free Re-Upgrade',
      description:
        'A user can register a Business account and never list a business while keeping every Personal Resident benefit. Unfinished onboarding claims (such as the 14-day Leader setup window) or inactive/cancelled commercial roles gracefully revert to a Personal Account and can re-upgrade anytime for free.',
    },
  ],
  features: [
    {
      id: 'feat-geo-registration',
      icon: 'MapPin',
      category: 'Core Infrastructure',
      title: 'Verified Geolocation Registration & Polygon Geofencing',
      description:
        'Hierarchical Country → Nation/State → Region → Community Hub registration with postcode/GPS verification, QR ?community= auto-prefill, custom GeoJSON town boundaries, High Street centre pins, and live GPS "Locate Me" travel detection.',
    },
    {
      id: 'feat-daily-briefing',
      icon: 'Sun',
      category: 'Daily Essentials',
      title: '8:00 AM Daily Morning Briefing Engine',
      description:
        'One clean daily morning bulletin combining boundary-pinned weather & Met Office storm alerts, live 30-mile roadworks & closures, school closures, 5-day holiday countdowns, and temporary 20-hour Community Leader notices.',
    },
    {
      id: 'feat-virtual-highstreet',
      icon: 'ShoppingCart',
      category: 'Local Economy',
      title: 'Virtual High Street & 0% Commission Storefronts',
      description:
        'Full local e-commerce shopping with multi-store basket, Stripe Connect direct payouts, Click & Collect, appointed Local Community Courier doorstep delivery, and 0% commission charged on merchant orders.',
    },
    {
      id: 'feat-public-seo-directory',
      icon: 'Globe',
      category: 'Local Economy',
      title: 'Open Global SEO Public Business Directory',
      description:
        'While civic feeds stay protected behind verified login, subscribed local businesses also receive automatic indexing in the open Global Public Directory (/public-directory) so tourists, visitors, and Google search find them effortlessly.',
    },
    {
      id: 'feat-revenue-share',
      icon: 'DollarSign',
      category: 'Sustainability',
      title: 'Standard Uncapped 70% Community Revenue Share',
      description:
        'Community Leaders earn a standard 70% recurring revenue share on every active Business (£20/mo), Virtual High Street Storefront (+£10/mo), and Enterprise subscription in their town — with zero cap on subscription count.',
    },
    {
      id: 'feat-event-pos',
      icon: 'QrCode',
      category: 'Commerce & Fundraising',
      title: 'Mobile Event Till, QR Fundraising Pots & POS Audit Ledger',
      description:
        'Built-in contactless QR payment pots, cash/card mobile event till for community galas, markets, merchants, and fundraisers (/leader/event-till, /pay-merchant), complete with dual-control Treasurer POS reconciliation (/leader/pos-audit).',
    },
    {
      id: 'feat-travel-roadworks',
      icon: 'Navigation',
      category: 'Daily Essentials',
      title: 'Live 30-Mile Roadworks, Resident Hazard Alerts & Transit Hub',
      description:
        'Combines official roadworks registers within 30 miles of the Town Centre Pin, crowd-sourced resident popup road closure/diversion alerts with Web Push dispatch, and local Bus, Rail, Ferry & Taxi live timetables.',
    },
    {
      id: 'feat-tiered-broadcasts',
      icon: 'Megaphone',
      category: 'Communications',
      title: 'Tiered Community, Regional & National Broadcast System (TGBS)',
      description:
        'Standard, Urgent, and Red-Alert Emergency dispatches across Web Push, in-app Notification Bell, Login Screen bulletins, and strict-BCC Brevo email alerts — locked strictly to verified geographic scopes.',
    },
    {
      id: 'feat-ceap-resilience',
      icon: 'Siren',
      category: 'Civil Resilience',
      title: 'ISO 22301 Emergency & Civil Resilience Engine (CEAP)',
      description:
        'Statutory multi-hazard emergency planning (Flood, Wildfire, Grid Blackout, Water Shortage, Severe Weather, Civil Defence) with SOP checklists, emergency shelters, volunteer 4x4/generator/radio rosters, AED Defibrillator & EV map, and 1-Click A4 Grab-Bag PDF Dossier.',
    },
    {
      id: 'feat-civic-voice',
      icon: 'Vote',
      category: 'Civic Democracy',
      title: 'Polls, Petitions, Consultations, Campaigns & Categorised Forums',
      description:
        'Verified one-resident-one-vote Community Polls ("Have Your Say!"), local Petitions with signature thresholds, structured Public Surveys, Civic Action Campaigns, and moderated local Discussion Forums.',
    },
    {
      id: 'feat-neighbours-exchange',
      icon: 'HeartHandshake',
      category: 'Community Life',
      title: 'Local Jobs & Seeker CVs, Buy/Swap/Sell, Charities & Lost & Found',
      description:
        'Zero-fee neighbour-to-neighbour Marketplace, two-way Local Jobs & Seeker CV profiles, Local Charities & Causes directory, Community Guestbook & Accommodation showcase, and rapid-alert Pet & Property Lost & Found.',
    },
    {
      id: 'feat-networks-regional',
      icon: 'Layers',
      category: 'Multi-Town Scale',
      title: 'Equal-Partner Community Networks & Regional Authority Polygons',
      description:
        'Neighbouring Community Leaders can link towns into peer-to-peer networks (/leader/community-network), while Councils, National Parks, and Tourism Boards operate overarching Regional Polygon Back-Offices (/regional/*).',
    },
    {
      id: 'feat-secure-chat',
      icon: 'MessageSquare',
      category: 'Communications',
      title: 'Role-Aware Direct, Merchant, Courier & Staff Messaging',
      description:
        'Real-time private inquiries between residents and shops, dedicated courier delivery coordination chat, committee leadership channels, and internal platform staff operational channels.',
    },
    {
      id: 'feat-marketing-studios',
      icon: 'Sparkles',
      category: 'Growth & Media',
      title: 'Integrated QR Print Studio, Video/Audio Studios & 1-to-1 Partner Mailer',
      description:
        'Built-in A3/A4/A5 QR Subscribe Poster & Social Ad Studio (with hub-ID QR codes), AI Neural Voice Audio Hub & Podcast Tours (/why-not), Marketing Video Storyboard Studio, and 1-to-1 personalised Partner & Group Direct Mailer.',
    },
    {
      id: 'feat-governance-security',
      icon: 'ShieldCheck',
      category: 'Trust & Safety',
      title: 'AI Content Moderation, Crime Liaison Isolation & Audit Ledger',
      description:
        'Automated AI safety scanning, resident & platform incident reporting, compartmentalised Police Liaison Officer crime-report access, immutable forensic audit logs, and cryptographic Multi-Shard Owner Legacy Continuity.',
    },
    {
      id: 'feat-live-demo-sandbox',
      icon: 'Eye',
      category: 'Onboarding',
      title: 'Interactive No-Login Oakridge Demo Sandbox',
      description:
        'Prospective residents, shopkeepers, councils, and leaders can test-drive the entire ecosystem inside the isolated Oakridge Demo Community (/demo/home) before registering.',
    },
  ],
  accountDossiers: [
    {
      id: 'registration-backbone',
      icon: 'MapPin',
      badge: 'FOUNDATIONAL PLATFORM BACKBONE',
      accentColor: 'teal',
      title: '0. Registration, Identity Verification & Geolocation Architecture',
      whoItIsFor:
        'Every person, business, leader, authority, and partner joining My Community Hub — the vital entry gateway that makes hyper-local accuracy possible.',
      pricingAndLifecycle:
        '100% Free across every account type • Zero Data Harvesting • Mandatory Firebase Email Verification • Permanent Home Community Lock with Optional Visitor Exploration Mode.',
      executiveOverview: `Registration is the structural backbone of My Community Hub. Unlike generic social platforms where anyone anywhere can flood local groups with spam, misinformation, or out-of-area adverts, My Community Hub anchors every account to a verified email identity and an explicit, verified geographic Community Hub.\n\nWithout verified geolocation at registration, targeted Emergency Red Alerts, 8:00 AM Daily Morning Briefings, 30-mile Roadworks, School Closure notices, one-resident-one-vote Community Polls, and the 70% local Community Leader revenue share could not operate with precision.\n\nAt the same time, registration upholds a strict Zero-Data-Harvesting Charter: geographic anchoring is used exclusively to serve the user's own town hub and route local subscription support — never sold to data brokers or fed into manipulative ad-tracking profiles. Every user starts on an equal footing: 100% free to register, with the full Personal Resident experience included inside every account tier, and complete freedom to step down to a Personal Account or upgrade into a Business, Enterprise, or Leadership role at any time for free.`,
      keyHighlights: [
        'Role-Tailored Registration Gateway (/signup/account-type): Clear side-by-side account selection for Personal/Resident, Local Business, Community Leader, Enterprise Partner, Regional Network Authority, and National Advertiser.',
        'QR Code & Deep-Link Hub Auto-Prefill (?community=<hubId>): Scanning a local shop window or town noticeboard QR poster automatically pre-selects and locks the exact Country, Nation/State, Region, and Community Hub during signup.',
        '4-Tier Hierarchical Geographic Verification: Country → State/Nation → Region/County → Community Hub selector with live Firestore verification, plus automatic new-community creation support where permitted.',
        'Claim Existing Seeded Business on Signup: Local shopkeepers arriving from a Public Directory "Claim This Business" link can claim and verify ownership of a pre-seeded local listing right inside the registration flow.',
        'Mandatory Email Verification & Anti-Brute-Force Protection: Firebase cryptographic email verification plus progressive login rate-limiting (cooldown locks after repeated failed password attempts) prevent bot accounts.',
        'Locked Home Hub vs. Dynamic Visitor Mode: Your registered Home Community stays permanently protected while session-based Visitor Mode and live mobile GPS "Locate Me" geofencing let you explore neighbouring towns without ever losing your home hub.',
        'Automatic Default Mailing & Alert Protections: Instantly provisions granular preferences for Standard Updates, Emergency Alerts, and Newsletters — all controllable by the user in Settings.',
        '14-Day Leader Claim Safeguard: New Community Leader registrations automatically activate a 14-day onboarding & Stripe payout verification window (with a mandatory Day-7 halfway reminder) and cleanly revert to a Personal Account if left incomplete so towns are never blocked by dormant claims.',
      ],
      pageByPageBreakdown: [
        {
          route: '/ (Sign-In & Public Bulletin Gateway)',
          pageTitle: 'Platform Sign-In, Public Platform Bulletins & Ecosystem Showcase Links',
          capabilities:
            'Secure email/password authentication with Remember Me persistence, brute-force cooldown protection, one-click verification email resend, pinned live Public Platform Announcements modal, direct link to the "Why Not?" Audio Tour, About Showcase, and Create Account gateway.',
        },
        {
          route: '/signup/account-type',
          pageTitle: 'Account Type Selection & ?community= Referral Gateway',
          capabilities:
            'Explains every account tier transparently (100% free registration, Personal Core included in all accounts), preserves any scanned QR ?community=<hubId> parameter across navigation, and routes the user into the matching onboarding form.',
        },
        {
          route: '/signup/personal • /signup/business • /signup/leader • /signup/enterprise • /signup/regional • /signup/national',
          pageTitle: 'Geolocated Registration, Hub Verification & Terms Acceptance',
          capabilities:
            'Captures name, verified email, organisation/business name (where applicable), hierarchical Country/State/Region/Community verification, checks whether a community already has an active President before allowing a Leader claim, supports instant seeded-business claiming, records T&C acceptance, sends the Firebase verification link, and (for Leaders) dispatches the rich Brevo Leader Welcome & 70% Revenue Guide email.',
        },
        {
          route: '/auth/action & /forgot-password',
          pageTitle: 'Cryptographic Email Verification & Password Recovery',
          capabilities:
            'Handles email verification confirmation links and secure self-service password resets before unlocking authenticated hub routes.',
        },
        {
          route: '/demo & /demo/home',
          pageTitle: 'No-Login Interactive Oakridge Demo Sandbox',
          capabilities:
            'Allows prospective residents, shopkeepers, leaders, and councils to explore a populated live demo hub and test persona dashboards before registering.',
        },
      ],
    },
    {
      id: 'personal-account',
      icon: 'Users',
      badge: '100% FREE FOREVER • INCLUDED IN EVERY ACCOUNT',
      accentColor: 'emerald',
      title: '1. Personal / Resident Account (The Universal Community Core)',
      whoItIsFor:
        'Every local resident, neighbour, shopper, commuter, volunteer, and visitor — and the foundational core automatically included inside every Business, Leader, Enterprise, Courier, Advertiser, and Staff account.',
      pricingAndLifecycle:
        '100% Free Forever • Zero Subscription Fees • Zero Data Harvesting • Never Expires • All Other Account Types Inherit This Complete Feature Set & Revert Cleanly Here If Their Commercial/Leadership Role Ends.',
      executiveOverview: `The Personal Account is the heart of My Community Hub — a calm, trusted, ad- clutter-free digital front door to your town or village. Instead of juggling five noisy social media groups and still missing a road closure, school alert, council poll, or independent shop offer, residents get every daily essential, local store, civic vote, and emergency protocol in one verified place.\n\nCrucially, the Personal Account is not separate from commercial or leadership accounts: every Business Owner, Community Leader, Enterprise Partner, Courier, Reporter, and Staff member gets 100% of these Personal Resident pages for their own home town, plus the ability to visit any other mapped UK community via the interactive map or live mobile GPS.`,
      keyHighlights: [
        '8:00 AM Daily Morning Briefing popup & Notification Center filter combining local weather, 30-mile roadworks, school closures, upcoming bank/school holidays, and 20-hour Leader notices.',
        'Interactive UK Community Boundary Map (/communities) with GeoJSON town perimeters, Regional Network polygons, postcode search, and a floating live GPS "Locate Me" button that welcomes you as you travel.',
        'Full Virtual High Street Shopping (/shopping) with local product search, Favourites, multi-merchant Basket, Stripe checkout, Click & Collect, and doorstep Local Community Courier delivery.',
        'Live 30-Mile Travel & Roadworks Command (/travel) merging official roadworks registers with resident-reported popup closures/diversions and local Bus, Rail, Ferry, and Taxi links.',
        'Complete Local Media & What’s On Suite: Hyperlocal News (/news), Events Calendar with .ics / Google Calendar export (/events), permanent Attractions & What’s On guide (/whatson), and Community Guestbook & Accommodation (/guestbook).',
        'Neighbour-to-Neighbour Economy: Zero-fee Buy, Swap & Sell Marketplace (/marketplace), Local Jobs Board & Job Seeker CV showcase (/jobs), Local Charities (/charities), and rapid Pet/Property Lost & Found (/lost-and-found).',
        'Direct Civic Democracy: Categorised Discussion Forums (/forum), one-resident-one-vote Polls (/polls), local Petitions (/petitions), Public Surveys (/surveys), and Community Campaigns (/campaigns).',
        'Live Civil Resilience & Life-Safety Access: Community Emergency Hub (/community/[id]/emergency) with live Red/Amber threat banners, warm hubs/shelters, and the interactive AED Defibrillator & EV Charger locator (/defibrillators).',
      ],
      pageByPageBreakdown: [
        {
          route: '/home',
          pageTitle: 'Resident Home Hub, Welcome Cards, Noticeboard & 8:00 AM Morning Briefing',
          capabilities:
            'Displays active Red/Amber Emergency Alerts, live Town Weather & Met Office storm warnings, School Closure & Holiday countdown cards, Community Noticeboard carousel, Tiered Community/Regional/Platform Announcements, Special Offers feed, Upcoming Events feed, and the automatic 8:00 AM Daily Morning Briefing popup.',
        },
        {
          route: '/notifications',
          pageTitle: 'Unified Notification Center & Web Push Alert Inbox',
          capabilities:
            'Real-time inbox for Community Announcements, Emergency Alerts, 8:00 AM Daily Briefings (with dedicated filter tab), Roadworks Alerts, Order updates, and Moderation/Report responses, with mark-read and one-tap deep-linking.',
        },
        {
          route: '/communities',
          pageTitle: 'Interactive Geofenced Community Map & Visitor Explorer',
          capabilities:
            'Full-screen Leaflet map displaying active and emerging Community Hub boundaries, Regional Network overlays, radius & nation/county filters, postcode/town search, one-tap GPS "Locate Me", one-click "Visit Community" switching, and "Become the Leader" claiming on leaderless hubs.',
        },
        {
          route: '/travel',
          pageTitle: 'Local Travel, 30-Mile Live Roadworks & Resident Road Hazard Reports',
          capabilities:
            'Live 30-mile roadworks & closures centred on the town High Street pin, resident-submitted popup road closures/works/event traffic notices (triggering instant local push alerts), and verified local Bus, Coach, Rail, Ferry & Taxi operator timetables.',
        },
        {
          route: '/directory & /businesses/[businessId]',
          pageTitle: 'Local Business Directory & Merchant Profiles',
          capabilities:
            'Filterable directory of approved local High Street shops, trades, hospitality, and services with opening hours, contact links, photo galleries, special offers, direct inquiry chat, and storefront links.',
        },
        {
          route: '/shopping • /shopping/highstreet • /shopping/offers • /shopping/favourites/local • /shopping/store/[businessId] • /shopping/basket • /shopping/checkout',
          pageTitle: 'Virtual High Street E-Commerce Marketplace & Checkout',
          capabilities:
            'Browse products across local independent storefronts, filter by 26 master categories and special offers, save favourite local items, add to basket, choose Click & Collect or Local Community Courier delivery, and pay securely via Stripe.',
        },
        {
          route: '/orders',
          pageTitle: 'My Orders & Delivery Tracking',
          capabilities:
            'View complete purchase receipts, Click & Collect readiness statuses, and live Community Courier collection/delivery progress.',
        },
        {
          route: '/news & /news/[storyId]',
          pageTitle: 'Hyperlocal Community Newspaper',
          capabilities:
            'Read verified local news stories written by Community Leaders and local Community Reporters, filterable by category, author, title, and date range in grid or list view.',
        },
        {
          route: '/events & /events/[eventId]',
          pageTitle: 'Community Events Calendar',
          capabilities:
            'Upcoming town events, markets, live music, council meetings, and workshops with date-range picker, rich event details, and one-click Google Calendar / .ics export.',
        },
        {
          route: '/whatson & /whatson/[itemId]',
          pageTitle: 'What’s On, Local Attractions, Walks & Heritage Guide',
          capabilities:
            'Curated permanent guide to local walks, landmarks, clubs, venues, family activities, and visitor highlights.',
        },
        {
          route: '/guestbook',
          pageTitle: 'Community Guestbook & Local Accommodation Showcase',
          capabilities:
            'Verified visitor & resident guestbook reviews alongside local B&Bs, hotels, cottages, and campsites.',
        },
        {
          route: '/marketplace',
          pageTitle: 'Neighbour-to-Neighbour Buy, Swap, Sell & Freebay Board',
          capabilities:
            'Post and browse secondhand items, swaps, and free giveaways within your verified community with photo uploads and direct seller messaging.',
        },
        {
          route: '/jobs • /jobs/[jobId] • /jobs/create-vacancy • /jobs/create-seeker • /jobs/seeker/[seekerId]',
          pageTitle: 'Two-Way Local Jobs Board & Job Seeker Talent Profiles',
          capabilities:
            'Browse local full-time, part-time, seasonal, and volunteer vacancies, post job openings, or publish a local Job Seeker availability profile.',
        },
        {
          route: '/lost-and-found',
          pageTitle: 'Rapid-Response Pet & Property Lost & Found Board',
          capabilities:
            'Post missing or found pets, keys, bikes, and valuables with photo identification, last-seen location, and direct neighbour contact.',
        },
        {
          route: '/charities & /donate/[communityId]',
          pageTitle: 'Local Charities, Community Causes & Fundraising Pots',
          capabilities:
            'Discover registered local charities, volunteer appeals, foodbanks, and community fundraising pots with instant QR/online donation links.',
        },
        {
          route: '/forum • /forum/[categoryId] • /forum/[categoryId]/[topicId] • /forum/[categoryId]/new',
          pageTitle: 'Categorised Town Discussion Forum',
          capabilities:
            'Structured, moderated neighbour discussions organised by local topics — keeping home-community posting locked to real members while visitors can read responsibly.',
        },
        {
          route: '/polls • /petitions • /surveys • /campaigns',
          pageTitle: 'Civic Voice Suite ("Have Your Say!")',
          capabilities:
            'Vote in live Community Polls (strictly 1 vote per verified member), sign or propose local Petitions, complete structured Community & Regional Consultations/Surveys, and join local Action Campaigns.',
        },
        {
          route: '/community/[communityId]/emergency • /community/[communityId]/about • /defibrillators',
          pageTitle: 'Public Civil Resilience Hub, Town About Page & AED Defibrillator Map',
          capabilities:
            'View live community emergency status, rest centres/warm hubs, emergency radio channels, and hazard guidance, explore the town About showcase, and locate nearby 24/7 AED Defibrillators & EV points on an interactive map.',
        },
        {
          route: '/regional-networks & /enterprise-partners',
          pageTitle: 'Regional Authorities & Enterprise Civic Partners Showcases',
          capabilities:
            'Explore overarching Regional Networks (National Parks, Councils) covering your town and regional Enterprise Partners supporting the community.',
        },
        {
          route: '/chat • /search • /report-issue',
          pageTitle: 'Direct Messaging, Ecosystem Search & Confidential Safety Reporting',
          capabilities:
            'Message local merchants or community contacts (/chat), search across the entire hub (/search), and submit confidential community or platform safety/crime/maintenance reports (/report-issue).',
        },
        {
          route: '/profile/[userId] • /settings • /get-the-app • /why-not • /timewaisters',
          pageTitle: 'Personal Profile, Privacy/Alert Settings, PWA Install, Audio Tours & Community Games',
          capabilities:
            'Manage personal details, favourite communities, account upgrades/downgrades, granular email/push/geofence toggles, PWA home-screen installation, the "Why Not?" narrated platform audio podcast, and casual brain-teaser games.',
        },
      ],
    },
    {
      id: 'business-account',
      icon: 'Briefcase',
      badge: '0% ORDER COMMISSION • PERSONAL CORE + BUSINESS BACK-OFFICE',
      accentColor: 'amber',
      title: '2. Local Business & High Street Merchant Account',
      whoItIsFor:
        'Independent High Street shops, cafés, restaurants, tradespeople, B&Bs, market traders, and local service providers.',
      pricingAndLifecycle:
        '100% Free to Register & Keep Forever • Optional Business Directory & Marketing Subscription (£20/mo or £200/yr) • Optional Virtual High Street Storefront Add-on (+£10/mo or £100/yr) • 0% Order Commission • 70% Reinvested Locally • If You Never Subscribe or Cancel Later, You Retain 100% of Your Personal Resident Account & Can Upgrade Again Anytime.',
      executiveOverview: `The Business Account gives independent local businesses their own complete digital marketing, directory, event, POS, and e-commerce Back-Office — layered right on top of their Personal Resident Account.\n\nUnlike national delivery apps and marketplace giants that take 15%–35% commission on every sale, My Community Hub charges **0% commission per order**. Merchants keep 100% of their product margins (minus standard Stripe card processing), while 70% of their low flat monthly subscription stays right inside their local community.\n\nEvery Business Partner also receives automatic dual visibility: inside their local Community Hub behind login AND out on the open, Google-indexed Global Public Directory (/public-directory) so tourists and search engines discover them year-round.`,
      keyHighlights: [
        '100% Free Registration with Zero Obligation: Open a Business Account for free, explore the Business Console, and continue enjoying your full Personal Resident Account even if you never publish a paid business listing.',
        'Rich Business Directory Profile + Automatic Open Global SEO Public Directory inclusion (/public-directory/[businessId]) with no extra fee.',
        'Generous Built-In Marketing Allowances: Standard Business plan includes up to 6 free local adverts, 6 promoted events/year, and 8 showcase gallery photos (with optional low-cost top-up slots).',
        'Full Virtual High Street E-Commerce Storefront (+£10/mo): Unlimited product listings, stock & variant controls, special-offer badges, Click & Collect, and one-tick Local Community Courier delivery integration.',
        '0% Order Commission & Direct Stripe Connect Payouts: Customer payments route straight to the merchant’s own Stripe Connect account.',
        'Built-In Mobile Merchant Event Till & QR Payment Pots (/business/event-till): Accept instant smartphone QR payments in-store, at pop-up stalls, or on callouts without expensive card-terminal leases.',
        'Business Team Delegation (/business/team): Invite staff or co-owners to help manage products, orders, and events without sharing personal passwords.',
        'Private Community Hub HQ Partner Bulletin Box right on /business/dashboard for direct updates and seasonal messages from Platform HQ.',
      ],
      pageByPageBreakdown: [
        {
          route: '/business/dashboard',
          pageTitle: 'Business Command Dashboard & HQ Partner Bulletin Box',
          capabilities:
            'At-a-glance overview of all owned/team businesses, subscription status, Stripe Connect readiness, active adverts, upcoming events, pricing tier breakdown, and private HQ Partner Bulletins.',
        },
        {
          route: '/business/listings • /business/businesses/create • /business/businesses/edit/[businessId]',
          pageTitle: 'Business Profile Builder & SEO Listing Editor',
          capabilities:
            'Configure business name, category (across 26 verticals), opening hours, address/map location, phone/website/social links, description, logo, banner, and live preview.',
        },
        {
          route: '/business/storefront • /business/products • /business/products/create • /business/products/edit/[productId]',
          pageTitle: 'Virtual High Street Storefront & Product Catalogue Manager',
          capabilities:
            'Create and edit physical products, food/drink items, or vouchers with photos, pricing, sale/special-offer pricing, stock counts, category tags, Click & Collect options, and Local Courier eligibility.',
        },
        {
          route: '/business/orders',
          pageTitle: 'Live Customer Order Queue & Fulfillment Console',
          capabilities:
            'Track incoming Virtual High Street orders in real time, mark Click & Collect orders ready for pickup, or dispatch orders directly to the community’s appointed Local Courier.',
        },
        {
          route: '/business/event-till',
          pageTitle: 'Merchant Mobile POS & Instant QR Payment Till',
          capabilities:
            'Generate instant itemised or custom-amount QR codes at the counter, market stall, or doorstep so customers scan and pay via Apple Pay / Google Pay / card in seconds.',
        },
        {
          route: '/business/adverts • /business/adverts/create • /business/adverts/create/targeting • /business/adverts/edit/[advertId]',
          pageTitle: 'Local Featured & Partner Advert Campaign Studio',
          capabilities:
            'Design, preview, target, and schedule local display adverts across the Community Hub Home feed and directory.',
        },
        {
          route: '/business/events • /business/events/create • /business/events/edit/[eventId]',
          pageTitle: 'Business Events, Workshops & Promotions Manager',
          capabilities:
            'Publish shop launches, tasting nights, classes, and seasonal sales straight onto the town’s main Events Calendar.',
        },
        {
          route: '/business/gallery',
          pageTitle: 'Merchant Photo Showcase Gallery',
          capabilities:
            'Upload and curate high-impact storefront, menu, portfolio, and team photos displayed on both internal and public SEO profiles.',
        },
        {
          route: '/business/team • /business/minutes/create',
          pageTitle: 'Business Staff Permissions & Meeting/Operational Notes',
          capabilities:
            'Grant staff members scoped access to manage orders, products, or adverts, and record internal business meeting minutes.',
        },
        {
          route: '/business/subscriptions • /business/billing • /business/payment-methods • /business/notifications • /business/terms',
          pageTitle: 'Stripe Connect Payouts, Self-Service Billing Portal & Business Alerts',
          capabilities:
            'Connect Stripe payouts, manage monthly/annual plans via Stripe Customer Portal, review commercial terms, and view business-specific notifications.',
        },
      ],
    },
    {
      id: 'leader-account',
      icon: 'Crown',
      badge: 'STANDARD UNCAPPED 70% REVENUE SHARE • FULL CIVIC BACK-OFFICE',
      accentColor: 'indigo',
      title: '3. Community Leader Account & Appointed Hub Committee Roles',
      whoItIsFor:
        'Community Councils, Town & Village Associations, Development Trusts, Chambers of Commerce, or dedicated local champions stepping up to run their town’s digital hub — supported by their appointed Committee Team (Vice-President, Treasurer, Secretary, Administrator, Moderator, Editor, Broadcaster).',
      pricingAndLifecycle:
        '100% Free to Register • Standard Uncapped 70% Revenue Share on All Local Business, Storefront & Enterprise Subscriptions • Mandatory 14-Day Onboarding & Stripe Verification Window (with Automatic Day-7 Halfway Reminder; Uncompleted Claims Automatically Revert to a Personal Account After 14 Days so Towns Are Never Blocked, and Can Re-Apply Anytime Free).',
      executiveOverview: `The Community Leader Account is a complete civic governance, local media, emergency resilience, fundraising POS, and local economic engine in a box — layered on top of the Leader's Personal Account.\n\nCommunity Leaders earn a **standard 70% recurring revenue share** on every subscribed business and Virtual High Street storefront in their community, with **zero upper limit** on subscriptions. For example:\n• 20 Local Businesses (£20/mo) = **£280/month (£3,360/year)**\n• 20 Businesses + 20 Storefronts (£30/mo) = **£420/month (£5,040/year)**\n• 40 Local Businesses (£20/mo) = **£560/month (£6,720/year)**\n• 40 Businesses + 20 Storefronts = **£700/month (£8,400/year)** — scaling without limit whether a town signs up 50, 100, or 250+ merchants!\n\nLeaders can either use this recurring income to fund local community projects, Christmas lights, youth clubs, and resilience equipment, or operate the hub as a sustainable local community enterprise — and they can delegate day-to-day duties across a full local Committee Team with granular per-member permissions.`,
      keyHighlights: [
        '5-Step Leader Launch Roadmap & Automated Welcome / Day-7 Onboarding Guidance right on /leader/dashboard.',
        'Precision GeoJSON Community Boundary Map & High Street Centre Pin (/leader/settings) powering town geofencing, weather, and 30-mile roadworks.',
        'Standard Uncapped 70% Automated Revenue Share via Stripe Connect (/leader/financials) with real-time subscriber & payout transparency.',
        'Built-In QR Subscribe & A4 Print Poster Studio (/leader/qr-posters): Generates print-ready posters for every account type with the Community Hub logo and the town’s exact Hub ID embedded in the QR code so scanned signups credit the hub automatically.',
        'Multi-Channel Civic Communications: Tiered Community Announcements (/leader/announcements) with Web Push + BCC Email, plus 8:00 AM Daily Morning Briefing temporary leader notices (/leader/daily-briefings) and Home Noticeboard Carousel (/leader/carousel).',
        'Statutory ISO 22301 Civil Resilience & Emergency Engine (/leader/emergency-plan): Multi-hazard protocols, live Normal/Advisory/Incident threat elevation, SOP action checklists (/sop), 6-monthly compliance sign-off (/compliance), and 1-Click A4 Grab-Bag PDF Runbook.',
        'Mobile Event Till, QR Fundraising Pots & Dual-Control POS Audit Ledger (/leader/event-till & /leader/pos-audit) so committee volunteers can run cash/QR tills while the Treasurer reconciles every penny.',
        'Full Committee Delegation & Peer-to-Peer Multi-Town Networks: Appoint a Vice-President (with formal leadership handover protocol), Treasurer, Moderator, Editor, Reporter, Local Courier, and Police Liaison Officer, and link with neighbouring hubs via /leader/community-network.',
      ],
      pageByPageBreakdown: [
        {
          route: '/leader/dashboard',
          pageTitle: 'Leader Command Console, HQ Partner Bulletin & 5-Step Launch Checklist',
          capabilities:
            'Live operational overview featuring the HQ Partner Bulletin Box, 5-Step Launch & 70% Revenue Roadmap, Community Activity Chart, Emergency Readiness status, Member count, Business count, Events, What’s On, News, Reports, and Notifications cards.',
        },
        {
          route: '/leader/onboarding & /leader/profile',
          pageTitle: '3-Step 14-Day Leader Registration Wizard & Leader Profile',
          capabilities:
            'Guides new leaders through Step 1 (Profile & Governance Terms), Step 2 (GeoJSON Community Boundary Map), and Step 3 (Stripe Connect Payout Verification) within the 14-day window.',
        },
        {
          route: '/leader/settings',
          pageTitle: 'Boundary Map, High Street Pin, Committee Permissions, Courier & Police Liaison Appointments',
          capabilities:
            'Draw/edit the community GeoJSON boundary, geocode the Town Centre Pin, invite committee staff, toggle 60+ granular page/action permissions per role, appoint the official Community Courier and verified Police Liaison Officer, or execute formal Vice-President leadership handover.',
        },
        {
          route: '/leader/financials • /leader/financials/terms • /leader/financials/stripe-instructions',
          pageTitle: '70% Revenue Share Console, Stripe Connect Dashboard & Financial Governance',
          capabilities:
            'Connect and launch the Stripe Express payout dashboard, track active business & storefront subscriptions, monitor monthly recurring 70% share earnings, and set local Courier delivery fees.',
        },
        {
          route: '/leader/qr-posters & /leader/marketing',
          pageTitle: 'Town QR Subscribe Print Poster Studio & Local Growth Toolkit',
          capabilities:
            'Create print-ready A4 posters with centered Community Hub logo QR codes pre-encoded with the town’s Hub ID for Resident, Business, Enterprise, and Community promotion.',
        },
        {
          route: '/leader/announcements • /leader/daily-briefings • /leader/carousel',
          pageTitle: 'Community Broadcasts, 8:00 AM Morning Briefing Notices & Noticeboard Carousel',
          capabilities:
            'Send Standard, Urgent, or Emergency community broadcasts (Web Push + in-app + strict-BCC email), schedule 20-hour 8:00 AM Morning Briefing public notices, and curate visual Noticeboard slides.',
        },
        {
          route: '/leader/emergency-plan • /leader/emergency-plan/sop • /leader/emergency-plan/compliance',
          pageTitle: 'ISO 22301 Statutory Emergency Resilience Plan (CEAP), SOPs & 1-Click Grab-Bag PDF',
          capabilities:
            'Configure rest centres/warm hubs, keyholders, volunteer 4x4/generator/medical/radio assets, hazard annexes (Flood, Wildfire, Power Outage, Water Shortage, Civil Safety), elevate live public threat banners, run interactive incident SOP checklists, sign 6-monthly statutory certifications, and export the 2-page A4 physical Grab-Bag PDF.',
        },
        {
          route: '/leader/event-till & /leader/pos-audit',
          pageTitle: 'Mobile Event Till, Fundraising QR Pots & Treasurer POS Audit Ledger',
          capabilities:
            'Operate contactless QR & cash event tills at fetes, markets, and fundraisers, and audit operator sessions, cash float reconciliations, and variance logs.',
        },
        {
          route: '/leader/businesses • /leader/adverts • /leader/applications',
          pageTitle: 'High Street Business Approvals, Local Adverts & Role Applications Queue',
          capabilities:
            'Review and approve local business listings, oversee community adverts, and process incoming Reporter, Courier, and Committee applications.',
        },
        {
          route: '/leader/members',
          pageTitle: 'Verified Community Member Directory & Moderation',
          capabilities:
            'View real registered hub members, assign secondary community roles, and manage local member safety.',
        },
        {
          route: '/leader/news • /leader/news/create • /leader/news/edit/[storyId]',
          pageTitle: 'Town Newsroom & Reporter Editorial Approval',
          capabilities:
            'Write official community news articles, review drafts submitted by Community Reporters, and publish to the town feed.',
        },
        {
          route: '/leader/events • /leader/whatson • /leader/travel • /leader/charities',
          pageTitle: 'Town Events, What’s On Guide, Local Transit & Charities Management',
          capabilities:
            'Create and approve community events, curate What’s On landmarks/attractions, customise local bus/rail/ferry/taxi transit cards, and manage local charity profiles.',
        },
        {
          route: '/leader/polls • /leader/petitions • /leader/surveys • /leader/campaigns',
          pageTitle: 'Civic Democracy & Consultation Management',
          capabilities:
            'Launch official Community Polls, respond to resident Petitions, publish multi-question town Surveys, and coordinate local Campaigns.',
        },
        {
          route: '/leader/forum • /leader/lost-and-found • /leader/reviews • /leader/feedback • /leader/reports',
          pageTitle: 'Forum Moderation, Guestbook Reviews, Feedback & Incident Reports Triage',
          capabilities:
            'Manage forum categories and posts, approve Community Guestbook entries, review resident feedback, and triage local safety/environmental reports (with crime reports routed securely to the Police Liaison Officer).',
        },
        {
          route: '/leader/about • /leader/faq • /leader/community-network • /leader/community-value • /leader/notifications',
          pageTitle: 'Public Town About Showcase, FAQs, Multi-Town Networks & Civic Value Calculator',
          capabilities:
            'Design the public Town About page and local FAQs, form equal-partner multi-town networks with neighbouring leaders, benchmark civic economic value, and manage hub notifications.',
        },
      ],
    },
    {
      id: 'enterprise-account',
      icon: 'Building',
      badge: 'MULTI-ENTITY & ORGANISATION BACK-OFFICE • 70% LOCAL GIVE-BACK',
      accentColor: 'sky',
      title: '4. Enterprise Partner & Multi-Group Account',
      whoItIsFor:
        'Housing associations, regional co-operatives, multi-branch retail/hospitality groups, colleges, healthcare trusts, estates, and large local employers.',
      pricingAndLifecycle:
        '100% Free to Register • Optional Enterprise Subscription (£20/mo or £200/yr per group + £10/mo Storefront Add-on) with Doubled Marketing Allowances (12 Adverts, 12 Events/yr, 20 Gallery Photos) • 70% Community Revenue Share Reinvested Locally • Retains Full Personal Account Core & Can Revert/Re-Upgrade Anytime Free.',
      executiveOverview: `The Enterprise Partner Account is built for larger organisations that operate multiple branches, departments, or community initiatives under one corporate umbrella.\n\nInstead of juggling separate logins for every branch or service team, an Enterprise Partner manages multiple group profiles, storefronts, recruitment/community events, high-allowance local ad campaigns, inquiry inboxes, and mobile event tills from one unified Enterprise Back-Office — while reinvesting 70% of their subscription directly back into the local community hub.`,
      keyHighlights: [
        'Manage Multiple Sub-Groups, Branches, or Service Divisions from a single Enterprise Console (/enterprise/groups).',
        'Expanded Included Allowances: Up to 12 adverts, 12 events/year, and 20 showcase gallery photos per Enterprise plan.',
        'Dedicated Enterprise Company Showcase (/enterprise/company-profile) featured on the community’s Enterprise Partners directory (/enterprise-partners).',
        'Optional Multi-Branch Virtual High Street Storefronts (/enterprise/storefront) + Mobile Event Till (/enterprise/event-till) with 0% order commission.',
        'Centralised Customer Enquiry Inbox per group (/enterprise/groups/[groupId]/enquiries) and Enterprise Team role delegation (/enterprise/team).',
        'Private HQ Partner Bulletin Box right on /enterprise/dashboard.',
      ],
      pageByPageBreakdown: [
        {
          route: '/enterprise/dashboard',
          pageTitle: 'Enterprise Command Dashboard & HQ Partner Bulletin Box',
          capabilities:
            'Overview of all Enterprise groups, subscription & Storefront statuses, 70% Community Give-Back badge, active adverts, events, and HQ Partner Bulletins.',
        },
        {
          route: '/enterprise/company-profile • /enterprise/company-profile/edit • /enterprise/company-profile/preview',
          pageTitle: 'Corporate & Civic Partner Public Profile',
          capabilities:
            'Publish organisation mission, community impact statement, branding, and contact channels to the public Enterprise Partners showcase.',
        },
        {
          route: '/enterprise/groups • /enterprise/groups/create • /enterprise/groups/edit/[groupId] • /enterprise/groups/[groupId]/enquiries',
          pageTitle: 'Multi-Group / Multi-Branch Directory & Enquiry Manager',
          capabilities:
            'Create and manage individual branch or programme listings and respond to resident enquiries for each group.',
        },
        {
          route: '/enterprise/storefront & /enterprise/event-till',
          pageTitle: 'Enterprise E-Commerce Storefront & Mobile QR POS Till',
          capabilities:
            'Sell products, tickets, or merchandise online with 0% platform commission and accept in-person QR payments at events.',
        },
        {
          route: '/enterprise/adverts • /enterprise/events • /enterprise/gallery',
          pageTitle: 'Enterprise Campaigns, Events & Media Gallery',
          capabilities:
            'Deploy targeted local adverts, publish public consultations/open days/events, and curate up to 20 gallery assets.',
        },
        {
          route: '/enterprise/team • /enterprise/billing • /enterprise/terms',
          pageTitle: 'Staff Delegation, Stripe Billing Portal & Enterprise Governance Terms',
          capabilities:
            'Assign regional or branch managers, manage subscriptions via Stripe, and review Enterprise Partner terms.',
        },
      ],
    },
    {
      id: 'regional-authority',
      icon: 'Map',
      badge: 'COUNCILS, NATIONAL PARKS & REGIONAL RESILIENCE AUTHORITIES',
      accentColor: 'emerald',
      title: '5. Regional Network Authority Account',
      whoItIsFor:
        'Regional & County Councils, National Park Authorities, Destination & Tourism Boards, Water/Grid Utilities, and Regional Emergency Resilience Partnerships.',
      pricingAndLifecycle:
        '100% Free to Register for Verified Regional Bodies • Strictly Geofenced Polygon Containment (Zero Global Broadcast Leakage) • Includes HQ Partner Bulletin Integration.',
      executiveOverview: `While Equal-Partner Community Networks connect 3–8 neighbouring town leaders peer-to-peer, the Regional Network Authority Account provides a strategic, overarching command console for statutory and regional bodies spanning dozens of towns and rural parishes.\n\nA Regional Authority draws its exact jurisdictional GeoJSON polygon across the map (/regional/map). The platform automatically computes every Community Hub spatially contained inside that boundary — allowing the authority to push verified ranger, transport, consultation, or Critical Red-Alert Emergency broadcasts strictly to the towns inside its perimeter (never leaking globally), run region-wide citizen surveys, and host a public regional visitor & heritage showcase.`,
      keyHighlights: [
        'Interactive Regional Polygon Boundary Studio (/regional/map) with automatic spatial containment detection of all encompassed Community Hubs.',
        'Strictly Scoped Multi-Community Broadcasts (/regional/broadcasts): Standard, Urgent, and Red-Alert Emergency dispatches (Web Push + in-app + strict-BCC emergency email) delivered exclusively to communities inside the authority’s boundary.',
        'Cross-Region Public Consultations & Surveys (/regional/surveys) aggregating resident responses across all encompassed towns.',
        'Public Regional Showcase & Curated Photo Gallery (/regional/public-site & /regional/public-site/photos) dispersing visitor footfall across smaller high streets.',
        'Live Encompassed Population & Active Red-Alert Telemetry on /regional/dashboard, plus private HQ Partner Bulletins.',
      ],
      pageByPageBreakdown: [
        {
          route: '/regional/dashboard',
          pageTitle: 'Regional Authority Command Console & Telemetry',
          capabilities:
            'Displays encompassed community count, estimated covered population, active emergency alerts, boundary lock status, and HQ Partner Bulletins.',
        },
        {
          route: '/regional/map & /regional/communities',
          pageTitle: 'Jurisdictional GeoJSON Polygon Map & Encompassed Hubs Directory',
          capabilities:
            'Draw and lock regional perimeter polygons and inspect every local Community Hub situated within the regional boundary.',
        },
        {
          route: '/regional/broadcasts',
          pageTitle: 'Regional Multi-Hub & Emergency Red-Alert Broadcaster',
          capabilities:
            'Target all or selected communities inside the regional polygon with verified authority notices or critical civil emergency alerts (including strict-BCC emergency Brevo email dispatch).',
        },
        {
          route: '/regional/surveys',
          pageTitle: 'Regional Citizen Consultations & Policy Surveys',
          capabilities:
            'Publish regional transport, planning, park management, or budget consultations across encompassed communities.',
        },
        {
          route: '/regional/public-site • /regional/public-site/photos • /regional/settings',
          pageTitle: 'Regional Public Showcase, Heritage Gallery & Authority Settings',
          capabilities:
            'Manage the public regional landing showcase visible on /regional-networks, curate regional photography, and configure authority branding.',
        },
      ],
    },
    {
      id: 'national-advertiser',
      icon: 'Globe',
      badge: 'MULTI-REGION & DEMOGRAPHIC CAMPAIGN PORTAL',
      accentColor: 'violet',
      title: '6. National & Multi-Region Advertiser Account',
      whoItIsFor:
        ' Ethical national brands, regional utilities, broadband/energy providers, universities, event tours, and agencies seeking high-trust placement without invasive user tracking.',
      pricingAndLifecycle:
        '100% Free to Register • Pay-Per-Campaign Featured (£80) & Partner (£35) Placements • Zero Surveillance Tracking (Contextual & Geographic Placement Only) • Includes Personal Account Core.',
      executiveOverview: `The National Advertiser Account lets wider brands sponsor and advertise across multiple towns, counties, or nations on My Community Hub while respecting our Zero-Data-Harvesting Charter.\n\nInstead of creepy cross-web tracking cookies, campaigns use transparent geographic and contextual placement — complete with a guided 4-step creative & targeting wizard and live impression, click, and CTR performance analytics.`,
      keyHighlights: [
        '4-Step Self-Service Campaign Builder: Content → Geographic/Contextual Targeting → Live Feed Preview → Stripe Checkout.',
        'Real-Time Impressions, Clicks & Click-Through-Rate (CTR) Analytics on /national/dashboard.',
        'Dedicated Advertiser Brand Profile (/national/company-profile) & 10-Image Creative Asset Library (/national/gallery).',
        'Private HQ Partner Bulletin Box for commercial updates and seasonal promotions.',
      ],
      pageByPageBreakdown: [
        {
          route: '/national/dashboard',
          pageTitle: 'National Advertiser Analytics Console & HQ Partner Bulletin Box',
          capabilities:
            'Live KPI cards for Active Ads, Total Impressions, Clicks, and CTR %, recent campaign table, and HQ Partner Bulletins.',
        },
        {
          route: '/national/adverts • /national/adverts/create • /national/adverts/create/content • /national/adverts/create/targeting • /national/adverts/create/preview',
          pageTitle: 'Multi-Region Campaign Studio & Targeting Wizard',
          capabilities:
            'Build Featured or Partner display campaigns, choose geographic scopes, preview exact card rendering, and launch.',
        },
        {
          route: '/national/company-profile • /national/gallery • /national/billing',
          pageTitle: 'Brand Profile, Creative Library & Campaign Billing',
          capabilities:
            'Manage brand identity, store reusable ad graphics, and download Stripe invoices.',
        },
      ],
    },
    {
      id: 'community-courier',
      icon: 'Truck',
      badge: 'LOCAL HIGH STREET DOORSTEP DELIVERY BACK-OFFICE',
      accentColor: 'teal',
      title: '7. Community Courier Account (Appointed Local Delivery Partner)',
      whoItIsFor:
        'Trusted local residents, cycle/EV couriers, or delivery drivers appointed by a Community Leader to deliver Virtual High Street orders locally.',
      pricingAndLifecycle:
        '100% Free to Register & Apply • Earns 100% of Local Delivery Fees + Merchant/Doorstep POS Payments • Includes Full Personal Account Core.',
      executiveOverview: `Every Community Hub can appoint its own verified Local Community Courier so independent High Street bakeries, butchers, bookshops, pharmacies, and gift shops can offer same-day local doorstep delivery without losing 30% to national gig-economy apps.\n\nOnce a resident applies (/courier/apply) and is appointed by the Community Leader, they unlock the dedicated Courier Back-Office to manage their live collection/delivery queue, vehicle profile, earnings, mobile POS till, and direct merchant/customer delivery chat.`,
      keyHighlights: [
        'Simple Resident-to-Courier Vetting Flow (/courier/apply) reviewed and appointed locally by the Community Leader.',
        'Live Local Collection & Doorstep Delivery Queue (/courier/orders) connected directly to Virtual High Street checkouts.',
        'Official Courier Showcase Profile (/courier/profile) with vehicle type, availability, contact details, and 10-photo gallery.',
        'Direct Delivery Earnings Tracker & Mobile Courier QR POS Till (/courier/financials & /courier/event-till).',
        'Dedicated Courier Dispatch Chat (/courier/chat) connecting the courier with local shopkeepers and customers.',
      ],
      pageByPageBreakdown: [
        {
          route: '/courier/apply & /courier-info',
          pageTitle: 'Community Courier Information & Vetting Application',
          capabilities:
            'Explains how local High Street delivery works and lets verified residents submit vehicle, phone, and ID/licence details to their Community Leader.',
        },
        {
          route: '/courier/dashboard',
          pageTitle: 'Courier Command Dashboard & HQ Partner Bulletin Box',
          capabilities:
            'Shows approval badge, completed jobs, delivery fee earnings, active pickup/delivery requests, perks, gallery, and HQ Partner Bulletins.',
        },
        {
          route: '/courier/orders • /courier/chat • /courier/profile • /courier/financials • /courier/event-till',
          pageTitle: 'Delivery Queue, Dispatch Chat, Courier Profile, Earnings & Mobile QR Till',
          capabilities:
            'Accept and update collection/delivery statuses, message merchants and residents, edit public courier bio/photos, review per-delivery fees, and take doorstep QR payments.',
        },
      ],
    },
    {
      id: 'reporter-police-liaison',
      icon: 'Shield',
      badge: 'LOCAL JOURNALISM & COMPARTMENTALISED LAW-ENFORCEMENT LIAISON',
      accentColor: 'slate',
      title: '8. Community Reporter & Verified Police Liaison Officer Portals',
      whoItIsFor:
        'Local citizen journalists, school/club correspondents, and vetted local Police / Community Safety Liaison Officers.',
      pricingAndLifecycle:
        '100% Free Civic Service Roles • Appointed or Vetted Locally • Strict Compartmentalised Privacy Isolation on Crime Reports • Includes Full Personal Account Core.',
      executiveOverview: `My Community Hub separates local journalism and sensitive crime liaison into two clean, purpose-built civic roles:\n\n1. **Community Reporters** help keep the town newspaper vibrant by drafting local match reports, club news, interviews, and event coverage via their Reporter Dashboard and the editorial workflow, reviewed by the Community Leader/Editor before publication.\n\n2. **Verified Police Liaison Officers** go through a dedicated vetting & nomination process (/police-liaison/apply and Admin Police Liaison Vetting). Once appointed to a community, Firestore security rules grant them strictly compartmentalised access ONLY to 'report a crime' community reports — keeping sensitive neighbour crime reports confidential while enabling direct law-enforcement follow-up.`,
      keyHighlights: [
        'Reporter Dashboard (/reporter/dashboard) & Newsroom Drafting Studio (/leader/news/create) with editorial proofreading workflow.',
        'Dedicated Police Liaison Nomination & Vetting Pipeline (/police-liaison/apply → Admin Police Liaison Vetting).',
        'Rule-Enforced Crime Report Isolation: Police Liaison Officers see crime-category reports for their assigned hub (/police/dashboard & /leader/reports) without exposing unrelated private governance or financial data.',
      ],
      pageByPageBreakdown: [
        {
          route: '/reporter/dashboard & /leader/news/create',
          pageTitle: 'Community Reporter Dashboard, HQ Bulletin & Story Composer',
          capabilities:
            'Draft, edit, and submit illustrated local news articles for editorial approval and view HQ Partner Bulletins.',
        },
        {
          route: '/police-liaison/apply & /police/dashboard',
          pageTitle: 'Police Liaison Officer Vetting Application & Law-Enforcement Liaison Console',
          capabilities:
            'Submit official officer/station credentials for verification and review confidential crime-category community reports for assigned communities.',
        },
      ],
    },
    {
      id: 'special-broadcast-tgbs',
      icon: 'Siren',
      badge: 'VETTED EMERGENCY & PUBLIC AUTHORITY BROADCASTERS',
      accentColor: 'rose',
      title: '9. National & Tiered Emergency Broadcast System (TGBS) Portal',
      whoItIsFor:
        'Emergency services, resilience agencies, utilities, and verified public-safety officers granted Special Broadcast Access.',
      pricingAndLifecycle:
        '100% Free Statutory Public-Safety Access • Strict Multi-Stage Vetting (/broadcast-access → /admin/special-access) • Cryptographic Audit Trail on Every Dispatch.',
      executiveOverview: `For life-safety agencies that need to issue urgent or emergency alerts across approved geographic scopes (Country, State/Nation, County/Region, or specific Community Hubs) without needing full Platform Admin access, My Community Hub includes a dedicated standalone Broadcast System (/broadcast).\n\nApplicants undergo formal verification (/broadcast-access). Once approved with locked geographic broadcast scopes, they can deploy Standard or non-dismissible Emergency alerts strictly within their authorised jurisdiction — with every dispatch logged permanently to the forensic audit trail.`,
      keyHighlights: [
        'Formal Vetting & Terms Acceptance (/broadcast-access) reviewed in Admin Special Access.',
        'Jurisdiction-Locked Audience Refiner: Broadcasters can narrow an alert down to specific affected towns within their approved scope, but can never exceed their authorised perimeter.',
        'Instant Multi-Channel Emergency Alerting across Home Hub Red-Alert banners, Web Push, and Notification Center.',
      ],
      pageByPageBreakdown: [
        {
          route: '/broadcast-access',
          pageTitle: 'National Emergency Broadcast System Application & Terms',
          capabilities:
            'Captures agency credentials, requested geographic broadcast scopes, and statutory broadcast terms acceptance.',
        },
        {
          route: '/broadcast',
          pageTitle: 'Dedicated Authorized Broadcaster Console',
          capabilities:
            'Compose Standard, Urgent, or Emergency dispatches with scope refinement, camera/photo attachment, scheduling, and live Pause/Reactivate/Archive management of sent broadcasts.',
        },
      ],
    },
    {
      id: 'admin-staff-backoffice',
      icon: 'ShieldCheck',
      badge: 'SECURE PLATFORM GOVERNANCE & PROSPECTIVE STAFF PROSPECTUS',
      accentColor: 'indigo',
      title: '10. Secure Platform Admin & Staff Command Console (Operations & Recruitment Guide)',
      whoItIsFor:
        'Platform Leadership, Administrators, Support Specialists, Content Moderators, Finance/Compliance Officers, and Prospective Employees evaluating operational roles at My Community Hub.',
      pricingAndLifecycle:
        'Dedicated Isolated Administrative Application (admin.my-community-hub.co.uk) • Whitelisted Staff Authorization + Granular 45+ Toggle Role-Based Access Control • Metered Service Locks • Immutable Audit Logging.',
      executiveOverview: `The Platform Admin Command Console operates on its own isolated application domain (admin.my-community-hub.co.uk), completely separated from public resident traffic and protected by Authorized Login whitelisting and over 45 individual role-based permission switches.\n\nFor **prospective employees and operational team members** (such as Support Specialists, Moderators, Community Vetting Officers, and Marketing Coordinators), the Admin Console provides a modern, structured, high-accountability workplace: every staff member receives only the exact tools required for their role, internal team collaboration happens inside encrypted Staff Chat, career progression and pay reviews are tracked transparently in the Appraisals & Pay Console, high-cost third-party services (like metered Brevo direct mailers) are permission-gated, and every administrative action is recorded in an immutable audit log for total public trust.`,
      keyHighlights: [
        '45+ Granular Staff Permission Switches (/admin/platform-settings): Role hierarchy (Owner, Administrator, Support Specialist, Moderator) where every page and sensitive action (including metered Brevo email, salaries, global sync, and impersonation support) is individually gated.',
        'Real-Time National Telemetry & ISO 22301 Threat Matrix (/admin/dashboard & /admin/emergency-plans): Live platform-wide oversight of active hubs, user growth charts, emergency plan certification readiness, and active community threat escalations.',
        'AI-Assisted Content Moderation & Global Safety Triage (/admin/moderation & /admin/reports): Automated flagging queue with side-by-side content inspection, resolution actions, and platform/local incident report oversight.',
        'Structured Vetting Pipelines (/admin/applications, /admin/applications/police-liaison & /admin/special-access): Dedicated verification queues for new Community Leaders, Police Liaison Officers, and Emergency Broadcasters.',
        'Complete HR, Staff Chat & Appraisals Ecosystem (/admin/team-management, /admin/staff-chat, /admin/team-management/appraisals-and-pay & /admin/careers): Authorized staff whitelist, employment status controls (Active, Gardening Leave, Suspended), internal team messaging channels, structured performance appraisals, and public Careers Board publishing.',
        'In-House Multi-Channel Marketing Agency Suite: Partner & Group 1-to-1 Personalised Mailer (/admin/partner-mailer), A3/A4/A5 & Social Ad QR Poster Studio (/admin/marketing/qr-posters), Neural Voice Audio Briefing & Podcast Hub (/admin/audio-hub), Marketing Video Storyboard & Voiceover Studio (/admin/marketing/video-studio), AI Marketing Copy Generator (/admin/marketing), Live Market Research Telemetry (/admin/market-research), Instruction Manuals (/admin/marketing/manuals), and 500-Asset Cloud Image Gallery (/admin/marketing/gallery).',
        'Commercial, Pricing & Marketplace Governance (/admin/financials, /admin/pricing, /admin/owner-adverts, /admin/national-advertisers, /admin/shopping/categories & /admin/shopping/controls).',
        'Forensic Governance & Business Continuity (/admin/audit-log, /admin/terms-and-conditions, /admin/law-enforcement & /admin/owner-legacy): Immutable audit trail, legal document generator, law-enforcement disclosure guidelines, and cryptographic multi-shard Owner Legacy Continuity Vault.',
      ],
      pageByPageBreakdown: [
        {
          route: '/admin/dashboard & /admin/notifications',
          pageTitle: 'Admin Command Console, KPI Telemetry, Staff HQ Bulletin & Admin Alerts',
          capabilities:
            'Real-time counters and charts for Registered Users, Active Communities, Pending Vetting Queues, Global Reports, Live Broadcasts, Moderation Queue, ISO 22301 Emergency Readiness, and internal Staff HQ Bulletins.',
        },
        {
          route: '/admin/manage-users & /admin/deleted-users',
          pageTitle: 'Active User Directory & Deleted Account Compliance Archive',
          capabilities:
            'Search, filter, inspect, and support real registered accounts (with synthetic demo accounts cleanly excluded) and review GDPR/account-closure deletion logs.',
        },
        {
          route: '/admin/communities • /admin/communities/map • /admin/businesses • /admin/emergency-plans',
          pageTitle: 'National Communities Directory, Jurisdictional Map, Business Oversight & ISO 22301 Threat Matrix',
          capabilities:
            'Create, rename, and configure public/private hubs, draw provisional boundaries, appoint leaders, oversee all businesses across hubs, and monitor national emergency plan certifications and active incidents.',
        },
        {
          route: '/admin/applications • /admin/applications/police-liaison • /admin/special-access',
          pageTitle: 'Leadership, Police Liaison & TGBS Broadcaster Vetting Consoles',
          capabilities:
            'Inspect credentials, references, and jurisdictional claims before approving Community Leaders, Police Liaison Officers, and Special Emergency Broadcasters.',
        },
        {
          route: '/admin/moderation • /admin/reports • /admin/audit-log • /admin/law-enforcement',
          pageTitle: 'AI Content Moderation Queue, Incident Reports, Immutable Audit Log & Legal Compliance',
          capabilities:
            'Inspect and action flagged content, resolve escalated platform reports, print forensic broadcast/action audit records, and follow statutory UK law-enforcement disclosure protocols.',
        },
        {
          route: '/admin/announcements & /admin/emergency-broadcasts',
          pageTitle: 'Platform-Wide Broadcast Composer, Login Screen Bulletins & Forensic Broadcast Log',
          capabilities:
            'Deploy Standard, Urgent, or Emergency dispatches across All Users, Roles, or Geographic hierarchies (with Login Page pinning and strict-BCC email support) and export official forensic audit reports.',
        },
        {
          route: '/admin/partner-mailer',
          pageTitle: 'Partner & Group 1-to-1 Personalised Email Studio + Back-Office HQ Bulletin Publisher',
          capabilities:
            'Permission-gated metered studio allowing authorised leadership to send 1-to-1 name-personalised HTML emails with gallery images and pin private HQ bulletins directly onto Leader, Business, Enterprise, Regional, Advertiser, Courier, Reporter, and Staff dashboards (keeping general residents strictly on in-app notifications).',
        },
        {
          route: '/admin/marketing • /admin/marketing/qr-posters • /admin/marketing/video-studio • /admin/audio-hub • /admin/marketing/gallery • /admin/marketing/manuals • /admin/market-research • /admin/platform-overview',
          pageTitle: 'Complete In-House Marketing, Print, Social, Video, Audio & Research Suite',
          capabilities:
            'Generate AI campaigns, design A3/A4/A5 QR posters and Facebook/Instagram/LinkedIn social ads with multi-photo collages & watermarks, record neural-voice tours and video voiceovers, manage the central image gallery and user manuals, analyse live demographic market research, and export this Master Platform Overview Bible.',
        },
        {
          route: '/admin/team-management • /admin/team/[employeeId] • /admin/team-management/appraisals-and-pay • /admin/staff-chat • /admin/careers',
          pageTitle: 'Staff Roster, Whitelist, Internal Staff Chat, Appraisals & Pay Console, and Careers Board',
          capabilities:
            'Manage authorized staff logins, employment statuses (Active, Gardening Leave, Suspended), staff profiles, 10-point performance appraisals & pay records, real-time internal team chat channels, and public job vacancies.',
        },
        {
          route: '/admin/financials • /admin/pricing • /admin/owner-adverts • /admin/national-advertisers • /admin/shopping/categories • /admin/shopping/controls',
          pageTitle: 'Platform Financials, Live Pricing Tiers, Ad Campaigns & 26-Vertical Shopping Taxonomy',
          capabilities:
            'Configure live subscription prices, review platform revenue, publish Owner platform campaigns, oversee National Advertisers, and manage Virtual High Street product categories and featured storefront placements.',
        },
        {
          route: '/admin/platform-settings • /admin/dropdown-management • /admin/terms-and-conditions • /admin/site-map • /admin/app-development • /admin/owner-legacy',
          pageTitle: 'Staff Permission Matrix, Master Dropdowns, Legal Docs, Site Map, Roadmap & Owner Legacy Vault',
          capabilities:
            'Configure per-staff permission switches, maintain global dropdown lists and legal T&Cs, inspect the live platform route architecture and development roadmap, and safeguard long-term platform continuity via the Owner-only multi-shard Legacy Vault.',
        },
      ],
    },
  ],
};
