/**
 * Dynamic, industry-aware intelligence profiles for discovery filtering,
 * sitemap important-page auditing, CTA button checks, and personalized emails.
 */

const FOOD_EXCLUSIONS = [
  'restaurant', 'cafe', 'coffee', 'bakery', 'pizzeria', 'pizza', 'bistro',
  'steakhouse', 'sushi', 'taco', 'burger', 'diner', 'bar & grill', 'pub',
  'eatery', 'fast food', 'brunch', 'kitchen', 'deli', 'noodle', 'taqueria',
  'ramen', 'gelato', 'ice cream',
];
const MEDICAL_EXCLUSIONS = [
  'dentist', 'dental', 'clinic', 'hospital', 'medical', 'orthodont',
  'chiropract', 'physio', 'doctor', 'urgent care', 'pharmacy', 'optometr',
  'dermatolog', 'endodont', 'periodont', 'prosthodont',
];
const TRADES_EXCLUSIONS = [
  'roofing', 'roofer', 'hvac', 'plumbing', 'plumber', 'electrician',
  'electrical', 'landscaping', 'lawn care', 'pest control', 'painting',
];

const PROFILES = {
  clinics_healthcare: {
    id: 'clinics_healthcare',
    label: 'Private Clinic & Healthcare',
    subLabels: {
      dental: 'Dental Clinic',
      dentist: 'Dental Practice',
      orthodont: 'Orthodontic Clinic',
      dermat: 'Dermatology Clinic',
      physio: 'Physiotherapy Clinic',
    },
    includeKeywords: [
      'dental', 'dentist', 'clinic', 'medical', 'doctor', 'orthodont', 'implant',
      'endodont', 'periodont', 'prosthodont', 'dermatolog', 'chiropract',
      'physio', 'optometr', 'healthcare', 'wellness', 'practice', 'hospital',
      'health center', 'oral', 'smile', 'cosmetic dentistry',
    ],
    excludeKeywords: [
      ...FOOD_EXCLUSIONS,
      ...TRADES_EXCLUSIONS,
      'auto repair', 'car rental', 'real estate', 'nightclub',
    ],
    includeOsmValues: [
      'dentist', 'doctors', 'clinic', 'hospital', 'pharmacy', 'optician',
      'physiotherapist', 'chiropractor', 'psychotherapist', 'podiatrist',
      'medical', 'healthcare',
    ],
    excludeOsmValues: [
      'restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'biergarten',
      'ice_cream', 'bakery', 'butcher', 'supermarket', 'car_repair',
      'car_rental', 'hotel', 'motel', 'nightclub',
    ],
    primaryBookingTerms: [
      'book an appointment',
      'book a consultation',
      'schedule a visit',
      'online patient intake',
    ],
    ctaPatterns: [
      /book\s+(?:an?\s+)?(?:appointment|consult(?:ation)?|visit|online)/i,
      /schedule\s+(?:an?\s+)?(?:appointment|consult(?:ation)?|visit)/i,
      /request\s+(?:an?\s+)?(?:appointment|consult(?:ation)?)/i,
      /make\s+(?:an?\s+)?appointment/i,
      /new\s+patient/i,
      /patient\s+portal/i,
      /zocdoc|nexhealth|localmed|janeapp|weave|dentrix|patientpop|klara|calendly|acuity|simplepractice/i,
    ],
    importantPageCategories: {
      services: ['service', 'treatment', 'procedure', 'implant', 'cosmetic', 'orthodont', 'care', 'specialty'],
      doctors_team: ['doctor', 'dentist', 'team', 'staff', 'provider', 'practitioner', 'physician', 'about', 'meet'],
      booking: ['book', 'appointment', 'consult', 'schedule', 'patient', 'visit', 'intake'],
      contact: ['contact', 'location', 'hours'],
    },
    importantPageLabels: ['Services / Treatments', 'Doctors / Team', 'Book Appointment / Consult', 'Contact & Hours'],
    recommendedOffer: 'Patient Appointment Portal & Consultation Conversion Website',
    forbiddenNote:
      'NEVER mention restaurant terms such as "online ordering", "food menu", "table reservations", or "catering" for a clinic or dental practice.',
    solutionBullets: [
      'A modern, trustworthy, mobile-responsive website tailored to prospective patients.',
      'Clear treatment & service showcases alongside doctor credentials above the fold.',
      'A direct "Book an Appointment" / consultation and digital patient intake flow on service and doctor pages.',
      'Local SEO optimization so patients searching nearby find your practice first.',
    ],
  },

  restaurants_dining: {
    id: 'restaurants_dining',
    label: 'Restaurant & Hospitality',
    includeKeywords: [
      'restaurant', 'cafe', 'coffee', 'bistro', 'grill', 'steakhouse', 'pizzeria',
      'pizza', 'diner', 'bakery', 'kitchen', 'eatery', 'sushi', 'taco', 'burger',
      'pub', 'bar', 'catering', 'dining', 'brunch',
    ],
    excludeKeywords: [
      ...MEDICAL_EXCLUSIONS,
      ...TRADES_EXCLUSIONS,
      'auto repair', 'law firm', 'attorney', 'accounting',
    ],
    includeOsmValues: [
      'restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'biergarten',
      'bakery', 'ice_cream', 'food_court', 'catering',
    ],
    excludeOsmValues: [
      'dentist', 'doctors', 'clinic', 'hospital', 'pharmacy', 'car_repair',
      'car_rental', 'lawyer', 'accountant',
    ],
    primaryBookingTerms: [
      'reserve a table',
      'online ordering',
      'interactive mobile menu',
      'catering inquiry flow',
    ],
    ctaPatterns: [
      /reserve\s+(?:a\s+)?table|make\s+(?:a\s+)?reservation|book\s+(?:a\s+)?table/i,
      /order\s+online|order\s+now/i,
      /opentable|resy|exploretock|sevenrooms|toasttab|chownow|clover\.com\/online-ordering|olo\.com/i,
    ],
    importantPageCategories: {
      menu: ['menu', 'food', 'drink', 'wine', 'dish', 'specials'],
      reservations_ordering: ['reserv', 'book', 'table', 'order', 'delivery', 'pickup'],
      catering_events: ['cater', 'private', 'event', 'banquet', 'party'],
      contact: ['contact', 'location', 'hours', 'about', 'story'],
    },
    importantPageLabels: ['Interactive Menu', 'Table Reservations', 'Online Ordering', 'Catering / Events', 'Contact & Hours'],
    recommendedOffer: 'Interactive Mobile Menu, Table Reservation & Direct Ordering Platform',
    forbiddenNote: 'Use dining, reservation, menu, and catering terminology appropriate to hospitality.',
    solutionBullets: [
      'A visually appealing, fully responsive website that showcases your dining atmosphere and food.',
      'An interactive mobile menu and streamlined direct online ordering experience.',
      'Convenient table reservations and a dedicated catering inquiry flow.',
      'Local dining SEO so nearby guests find and book with you directly.',
    ],
  },

  hvac_contractors: {
    id: 'hvac_contractors',
    label: 'HVAC, Plumbing & Mechanical Contractors',
    includeKeywords: [
      'hvac', 'heating', 'cooling', 'air conditioning', 'plumbing', 'plumber',
      'furnace', 'duct', 'mechanical', 'drain', 'water heater', 'climate',
    ],
    excludeKeywords: [...FOOD_EXCLUSIONS, ...MEDICAL_EXCLUSIONS, 'salon', 'bakery', 'wedding'],
    includeOsmValues: ['hvac', 'plumber', 'plumbing', 'heating', 'air_conditioning'],
    excludeOsmValues: ['restaurant', 'cafe', 'fast_food', 'dentist', 'clinic', 'hospital'],
    primaryBookingTerms: ['request a free quote', 'book a service call', '24/7 emergency dispatch'],
    ctaPatterns: [
      /(?:free|instant|request)\s+(?:a\s+)?(?:quote|estimate)/i,
      /book\s+(?:a\s+)?service|schedule\s+(?:a\s+)?(?:service|repair|technician)/i,
      /emergency|dispatch|servicetitan|housecallpro|jobber/i,
    ],
    importantPageCategories: {
      services: ['service', 'heating', 'cooling', 'plumb', 'repair', 'install', 'maintenance'],
      quote_booking: ['quote', 'estimate', 'book', 'schedule', 'emergency', 'dispatch'],
      about_trust: ['about', 'review', 'financing', 'warranty'],
      contact: ['contact', 'area', 'location'],
    },
    importantPageLabels: ['Services', 'Instant Quote / Service Booking', 'Service Areas', 'Contact & Emergency'],
    recommendedOffer: '24/7 Service Dispatch & Instant Quote Funnel',
    forbiddenNote: 'NEVER use restaurant or medical terms; focus on emergency service calls, quotes, and estimates.',
    solutionBullets: [
      'A fast, mobile-first service website built to turn urgent local searches into booked service calls.',
      'An interactive 3-step estimate & service-area lookup flow.',
      'Sticky click-to-call and 24/7 emergency dispatch booking buttons on every service page.',
      'Local search SEO to capture homeowners ahead of lead aggregators.',
    ],
  },

  roofing_solar: {
    id: 'roofing_solar',
    label: 'Roofing, Solar & Exterior Contractors',
    includeKeywords: [
      'roof', 'roofing', 'roofer', 'solar', 'gutter', 'siding', 'storm', 'exterior', 'contractor', 'remodel',
    ],
    excludeKeywords: [...FOOD_EXCLUSIONS, ...MEDICAL_EXCLUSIONS, 'salon', 'bakery', 'wedding'],
    includeOsmValues: ['roofer', 'roofing', 'solar', 'construction', 'contractor'],
    excludeOsmValues: ['restaurant', 'cafe', 'fast_food', 'dentist', 'clinic', 'hospital'],
    primaryBookingTerms: ['schedule a free inspection', 'request a roof/solar estimate', 'get an instant quote'],
    ctaPatterns: [
      /(?:free|schedule|book)\s+(?:an?\s+)?inspection/i,
      /(?:free|instant|request|get)\s+(?:a\s+)?(?:quote|estimate)/i,
      /storm\s+damage|financing|roofer|solar\s+quote/i,
    ],
    importantPageCategories: {
      services: ['service', 'roof', 'solar', 'repair', 'replacement', 'storm', 'commercial'],
      quote_inspection: ['inspection', 'quote', 'estimate', 'book', 'schedule'],
      portfolio: ['gallery', 'project', 'work', 'review', 'warranty'],
      contact: ['contact', 'area', 'about'],
    },
    importantPageLabels: ['Roofing / Solar Services', 'Free Inspection / Estimate', 'Project Gallery', 'Contact'],
    recommendedOffer: 'High-Trust Contractor Website & Inspection Estimate Funnel',
    forbiddenNote: 'NEVER use restaurant or medical terms; focus on inspections, estimates, warranties, and project galleries.',
    solutionBullets: [
      'A high-trust mobile website showcasing certifications, warranties, and local installations.',
      'An automated free inspection & instant estimate request funnel.',
      'Before-and-after project proof galleries with click-to-call CTAs on every service page.',
      'Local map-pack SEO to capture high-intent homeowner leads directly.',
    ],
  },

  b2b_manufacturing: {
    id: 'b2b_manufacturing',
    label: 'B2B Manufacturing & Industrial Engineering',
    includeKeywords: [
      'manufactur', 'industrial', 'machin', 'fabricat', 'engineering', 'factory',
      'precision', 'cnc', 'metal', 'tooling', 'supply', 'wholesale',
    ],
    excludeKeywords: [...FOOD_EXCLUSIONS, ...MEDICAL_EXCLUSIONS, 'salon', 'wedding'],
    includeOsmValues: ['industrial', 'factory', 'works', 'manufacturer', 'engineering'],
    excludeOsmValues: ['restaurant', 'cafe', 'fast_food', 'dentist', 'clinic'],
    primaryBookingTerms: ['request an RFQ / quote', 'submit technical specifications', 'book an engineering consult'],
    ctaPatterns: [
      /rfq|request\s+(?:a\s+)?quote|submit\s+specs|custom\s+quote|sample\s+request/i,
      /capabilities|iso\s*9001|specifications|catalog/i,
    ],
    importantPageCategories: {
      capabilities: ['capabilit', 'service', 'machin', 'fabricat', 'process', 'product', 'catalog'],
      rfq_quote: ['rfq', 'quote', 'spec', 'sample', 'inquir', 'request'],
      quality_about: ['about', 'quality', 'iso', 'certification', 'facility'],
      contact: ['contact'],
    },
    importantPageLabels: ['Capabilities / Catalog', 'RFQ / Spec Inquiry', 'Quality / Certifications', 'Contact'],
    recommendedOffer: 'Interactive B2B Capabilities Catalog & Structured RFQ Portal',
    forbiddenNote: 'NEVER use restaurant or consumer retail jargon; focus on RFQs, capabilities, specs, and procurement UX.',
    solutionBullets: [
      'A structured, high-performance B2B web experience highlighting your technical capabilities and certifications.',
      'Interactive specification tables and digital RFQ / sample request workflows replacing static PDFs.',
      'Streamlined mobile navigation so procurement buyers can submit inquiries effortlessly.',
      'Technical and local SEO optimization to attract qualified industrial buyers.',
    ],
  },

  d2c_etsy_ecommerce: {
    id: 'd2c_etsy_ecommerce',
    label: 'D2C Brand & Ecommerce Storefront',
    includeKeywords: [
      'boutique', 'shop', 'store', 'jewelry', 'fashion', 'apparel', 'furniture',
      'decor', 'skincare', 'beauty', 'ecommerce', 'gift',
    ],
    excludeKeywords: [...MEDICAL_EXCLUSIONS, ...TRADES_EXCLUSIONS, 'law firm'],
    includeOsmValues: ['boutique', 'clothes', 'jewelry', 'furniture', 'gift', 'department_store', 'beauty'],
    excludeOsmValues: ['restaurant', 'cafe', 'dentist', 'clinic', 'hospital', 'car_repair'],
    primaryBookingTerms: ['shop collections online', 'frictionless mobile checkout', 'product finder / custom inquiry'],
    ctaPatterns: [/add\s+to\s+cart|shop\s+now|checkout|buy\s+now|collections|catalog/i],
    importantPageCategories: {
      products: ['shop', 'product', 'collection', 'catalog', 'store'],
      checkout_cart: ['cart', 'checkout', 'order', 'custom'],
      about: ['about', 'story', 'lookbook'],
      contact: ['contact', 'faq', 'shipping'],
    },
    importantPageLabels: ['Shop / Collections', 'Product Pages', 'Cart / Checkout', 'About & Contact'],
    recommendedOffer: 'High-Conversion D2C Storefront & Checkout CRO',
    forbiddenNote: 'Focus on product merchandising, mobile checkout speed, and collection discovery.',
    solutionBullets: [
      'A fast, editorial mobile storefront built around visual product discovery.',
      'Interactive collection filtering, clear sizing/spec views, and frictionless checkout.',
      'Automated cart-recovery and custom/wholesale inquiry flows.',
      'Product & search SEO optimization to drive qualified organic shoppers.',
    ],
  },

  real_estate_developers: {
    id: 'real_estate_developers',
    label: 'Real Estate Agency & Developer',
    includeKeywords: ['real estate', 'realty', 'realtor', 'property', 'properties', 'apartments', 'homes', 'brokerage', 'mortgage'],
    excludeKeywords: [...FOOD_EXCLUSIONS, ...MEDICAL_EXCLUSIONS, ...TRADES_EXCLUSIONS],
    includeOsmValues: ['estate_agent', 'real_estate', 'property_management'],
    excludeOsmValues: ['restaurant', 'cafe', 'dentist', 'clinic', 'hospital'],
    primaryBookingTerms: ['schedule a private viewing', 'request a home valuation', 'book a consultation'],
    ctaPatterns: [/schedule\s+(?:a\s+)?(?:showing|viewing|tour|consult)|valuation|home\s+value|listings/i],
    importantPageCategories: {
      listings: ['listing', 'property', 'properties', 'homes', 'buy', 'sell', 'rent', 'project'],
      agents: ['agent', 'team', 'broker', 'about'],
      booking: ['viewing', 'tour', 'showing', 'valuation', 'consult', 'schedule'],
      contact: ['contact'],
    },
    importantPageLabels: ['Listings / Properties', 'Agents / Team', 'Schedule Viewing / Valuation', 'Contact'],
    recommendedOffer: 'Interactive Property Showcase & Viewing/Valuation Funnel',
    forbiddenNote: 'Focus on property listings, viewing scheduling, and seller valuation capture.',
    solutionBullets: [
      'A modern, mobile-responsive property showcase built around visual clarity and speed.',
      'Interactive listing filters, floor-plan previews, and neighborhood highlights.',
      'Direct viewing & valuation consultation booking with automated CRM lead routing.',
      'Local search SEO to capture organic buyers and sellers directly.',
    ],
  },

  wedding_banquets: {
    id: 'wedding_banquets',
    label: 'Wedding Venue, Banquet & Events',
    includeKeywords: ['wedding', 'banquet', 'venue', 'event', 'ballroom', 'reception', 'bridal', 'photograph'],
    excludeKeywords: [...MEDICAL_EXCLUSIONS, ...TRADES_EXCLUSIONS, 'auto repair'],
    includeOsmValues: ['events_venue', 'conference_centre', 'wedding', 'banquet'],
    excludeOsmValues: ['dentist', 'clinic', 'hospital', 'car_repair'],
    primaryBookingTerms: ['check date availability', 'book a venue tour', 'request event package guide'],
    ctaPatterns: [/availability|check\s+date|book\s+(?:a\s+)?tour|inquire|packages|pricing\s+guide/i],
    importantPageCategories: {
      spaces_packages: ['venue', 'space', 'package', 'pricing', 'gallery', 'wedding', 'event'],
      booking: ['availability', 'tour', 'inquire', 'book', 'consult'],
      about: ['about', 'team', 'testimonial'],
      contact: ['contact'],
    },
    importantPageLabels: ['Spaces & Packages', 'Gallery', 'Check Date / Book Tour', 'Contact'],
    recommendedOffer: 'Visual Venue Showcase & Date-Availability Inquiry Funnel',
    forbiddenNote: 'Focus on venue tours, date availability, capacity guides, and event packages.',
    solutionBullets: [
      'A visually rich, responsive showcase highlighting your venue spaces and event experiences.',
      'Interactive package and capacity explorers replacing static downloadable PDFs.',
      'A real-time date availability checker and streamlined tour/event inquiry workflow.',
      'Local search SEO to capture high-intent couples and event planners.',
    ],
  },

  gyms_fitness: {
    id: 'gyms_fitness',
    label: 'Gym, Fitness & Wellness Studio',
    includeKeywords: ['gym', 'fitness', 'yoga', 'pilates', 'crossfit', 'martial', 'training', 'health club'],
    excludeKeywords: [...FOOD_EXCLUSIONS, ...TRADES_EXCLUSIONS, 'auto repair', 'law firm'],
    includeOsmValues: ['fitness_centre', 'sports_centre', 'yoga', 'gym'],
    excludeOsmValues: ['restaurant', 'cafe', 'fast_food', 'dentist', 'car_repair'],
    primaryBookingTerms: ['book a free trial pass', 'schedule an intro session', 'view class timetable'],
    ctaPatterns: [/free\s+trial|trial\s+pass|book\s+(?:a\s+)?class|schedule|membership|mindbody|zenplanner|wodify/i],
    importantPageCategories: {
      classes_programs: ['class', 'program', 'schedule', 'timetable', 'membership', 'pricing'],
      trainers: ['coach', 'trainer', 'instructor', 'team', 'about'],
      booking: ['trial', 'join', 'book', 'schedule', 'start'],
      contact: ['contact', 'location'],
    },
    importantPageLabels: ['Classes & Memberships', 'Coaches / Team', 'Free Trial / Booking', 'Contact'],
    recommendedOffer: 'Interactive Class Timetable & 1-Click Trial Pass Funnel',
    forbiddenNote: 'Focus on trial passes, class schedules, coaching trust, and memberships.',
    solutionBullets: [
      'An energetic, mobile-first website showcasing your coaches, programs, and community.',
      'Interactive class timetables and clear membership tier comparisons.',
      'A 1-click free trial pass and intro session booking flow right on mobile.',
      'Local SEO to turn nearby fitness searches into recurring members.',
    ],
  },

  car_rental_fleet: {
    id: 'car_rental_fleet',
    label: 'Car Rental, Chauffeur & Fleet Services',
    includeKeywords: ['car rental', 'auto rental', 'limousine', 'chauffeur', 'fleet', 'car dealer', 'auto repair'],
    excludeKeywords: [...FOOD_EXCLUSIONS, ...MEDICAL_EXCLUSIONS, 'wedding venue', 'bakery'],
    includeOsmValues: ['car_rental', 'car', 'car_repair', 'taxi'],
    excludeOsmValues: ['restaurant', 'cafe', 'dentist', 'clinic', 'hospital'],
    primaryBookingTerms: ['check fleet availability', 'request an instant rate quote', 'book a vehicle / transfer'],
    ctaPatterns: [/book\s+(?:now|vehicle|ride|car)|fleet|reserve|instant\s+quote|rate\s+calculator/i],
    importantPageCategories: {
      fleet: ['fleet', 'vehicle', 'car', 'service', 'rate', 'pricing'],
      booking: ['book', 'reserve', 'quote', 'availability'],
      about: ['about', 'corporate', 'faq'],
      contact: ['contact', 'location'],
    },
    importantPageLabels: ['Fleet & Rates', 'Online Reservation / Quote', 'Corporate Accounts', 'Contact'],
    recommendedOffer: 'Interactive Fleet Explorer & Instant Rate Booking Portal',
    forbiddenNote: 'Focus on vehicle fleet selection, route/rate quotes, and direct vehicle reservations.',
    solutionBullets: [
      'A sleek, responsive showcase presenting your fleet, packages, and service standards.',
      'Interactive vehicle filtering and instant route or rate quote calculation on mobile.',
      'Direct booking and corporate account inquiry workflows.',
      'Local SEO so travelers and corporate accounts book with you directly.',
    ],
  },
};

export function getIndustryProfile(industryId = '', subIndustry = '') {
  const combined = `${industryId || ''} ${subIndustry || ''}`.toLowerCase();
  let matched = PROFILES[industryId];

  if (!matched) {
    if (/clinic|dental|dentist|health|medical|doctor|ortho|physio|dermat/.test(combined)) {
      matched = PROFILES.clinics_healthcare;
    } else if (/restaurant|cafe|dining|bistro|pizza|grill|steak|bakery|hospitality/.test(combined)) {
      matched = PROFILES.restaurants_dining;
    } else if (/hvac|plumb|heating|cooling|air\s*cond|mechanical/.test(combined)) {
      matched = PROFILES.hvac_contractors;
    } else if (/roof|solar|exterior|contractor|remodel|construction/.test(combined)) {
      matched = PROFILES.roofing_solar;
    } else if (/manufact|industrial|machin|fabricat|b2b|engineering/.test(combined)) {
      matched = PROFILES.b2b_manufacturing;
    } else if (/ecom|boutique|store|shop|jewelry|fashion|furniture|d2c/.test(combined)) {
      matched = PROFILES.d2c_etsy_ecommerce;
    } else if (/real_estate|realty|realtor|property|apartment/.test(combined)) {
      matched = PROFILES.real_estate_developers;
    } else if (/wedding|banquet|venue|event/.test(combined)) {
      matched = PROFILES.wedding_banquets;
    } else if (/gym|fitness|yoga|pilates|crossfit/.test(combined)) {
      matched = PROFILES.gyms_fitness;
    } else if (/car|auto|fleet|rental|limo/.test(combined)) {
      matched = PROFILES.car_rental_fleet;
    }
  }

  if (matched) {
    let label = matched.label;
    if (subIndustry && matched.subLabels) {
      const subLow = subIndustry.toLowerCase();
      const subHit = Object.entries(matched.subLabels).find(([k]) => subLow.includes(k));
      label = subHit ? subHit[1] : `${subIndustry} (${matched.label})`;
    } else if (subIndustry) {
      label = `${subIndustry} (${matched.label})`;
    }
    return { ...matched, label, subIndustry: subIndustry || '' };
  }

  const cleanLabel = String(subIndustry || industryId || 'Business')
    .replace(/_/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const customTokens = cleanLabel
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['company', 'services', 'business', 'agency', 'local'].includes(w));

  return {
    id: 'custom',
    label: cleanLabel,
    subIndustry: subIndustry || '',
    includeKeywords: customTokens,
    excludeKeywords: [],
    includeOsmValues: [],
    excludeOsmValues: [],
    primaryBookingTerms: [
      `book a ${cleanLabel.toLowerCase()} consultation`,
      'request a quote or inquiry',
      'schedule an appointment',
    ],
    ctaPatterns: [
      /book\s+(?:now|online|appointment|consult|call|session)/i,
      /schedule\s+(?:a\s+)?(?:call|consult|appointment|visit)/i,
      /request\s+(?:a\s+)?(?:quote|estimate|info|callback)/i,
      /get\s+started|inquire/i,
    ],
    importantPageCategories: {
      services: ['service', 'solution', 'product', 'offering', 'pricing'],
      about_team: ['about', 'team', 'staff', 'leadership', 'story'],
      booking_inquiry: ['book', 'consult', 'schedule', 'appointment', 'quote', 'estimate', 'inquire'],
      contact: ['contact', 'location', 'hours'],
    },
    importantPageLabels: ['Services / Offerings', 'About / Team', 'Booking or Inquiry', 'Contact'],
    recommendedOffer: `Custom ${cleanLabel} Conversion Website & Lead Funnel`,
    forbiddenNote: `Use ONLY terminology natural to ${cleanLabel}. Never mention unrelated restaurant or medical terms.`,
    solutionBullets: [
      `A visually compelling, fully responsive website tailored to your ${cleanLabel.toLowerCase()} brand.`,
      'Interactive service/offering pages replacing static content or downloadable PDFs.',
      'A streamlined online booking, consultation, or direct inquiry workflow.',
      'Local SEO and search visibility so nearby prospects find your business first.',
    ],
  };
}

/**
 * Filter OSM/Photon/Nominatim candidates strictly to the target industry.
 * Prevents restaurants or unrelated shops from entering a dentist/trades/B2B search.
 */
export function matchesTargetIndustry(industryId = '', subIndustry = '', candidate = {}) {
  const profile = getIndustryProfile(industryId, subIndustry);
  const osmValue = String(candidate.osm_value || '').toLowerCase();
  const osmKey = String(candidate.osm_key || '').toLowerCase();
  const tags = candidate.tags || {};

  const tagValues = [
    osmValue,
    tags.amenity,
    tags.healthcare,
    tags['healthcare:speciality'],
    tags.shop,
    tags.craft,
    tags.office,
    tags.tourism,
    tags.leisure,
    tags.cuisine,
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase())
    .join(' ');

  const textBlob = `${tagValues} ${String(candidate.name || '').toLowerCase()} ${String(candidate.description || '').toLowerCase()}`.trim();
  if (!textBlob) return true;

  // Reject explicit excluded OSM categories (e.g. restaurant/cafe inside dentist campaign)
  if (
    profile.excludeOsmValues.length > 0 &&
    tagValues &&
    profile.excludeOsmValues.some((ex) => tagValues.includes(ex))
  ) {
    const hasOverridePositive = profile.includeOsmValues.some((inc) => tagValues.includes(inc));
    if (!hasOverridePositive) return false;
  }

  // If sub-industry is specified (e.g., "Dental"), check if name/tags conflict with a different specialty or vertical
  const hasPositiveTag = profile.includeOsmValues.some((inc) => tagValues.includes(inc));
  const hasPositiveKeyword = profile.includeKeywords.some((kw) => textBlob.includes(kw));
  const hasExcludedKeyword = profile.excludeKeywords.some((ex) => textBlob.includes(ex));

  if (hasExcludedKeyword && !hasPositiveTag && !hasPositiveKeyword) {
    return false;
  }

  // Reject generic OSM streets/places/buildings with no matching commercial signal when another vertical is excluded
  if (osmKey === 'highway' || osmKey === 'place' || osmKey === 'boundary') {
    return false;
  }

  // When validating an external search result website (no OSM tags), require explicit positive industry confirmation
  if (candidate.requirePositiveMatch && profile.includeKeywords.length > 0) {
    if (hasExcludedKeyword && !hasPositiveTag) return false;
    if (!hasPositiveTag && !hasPositiveKeyword) return false;
  }

  // When explicit commercial tags are present from OSM, ensure they don't belong to a totally different business type
  if (profile.includeOsmValues.length > 0 && tagValues && !hasPositiveTag && !hasPositiveKeyword) {
    // Allow generic 'yes' / 'company' buildings only if name/description matches positive keyword
    if (!/^(yes|commercial|building)$/.test(osmValue)) {
      return false;
    }
  }

  return true;
}

/**
 * Build a direct, accurate Google Maps listing link using both business name/address
 * and real coordinates so Maps opens on the exact business instead of a generic pin or ad clutter.
 */
export function buildAccurateGoogleMapsUrl({ name = '', address = '', city = '', country = '', lat = null, lon = null } = {}) {
  const cleanName = String(name || '').trim();
  const cleanAddr = String(address || '').trim();
  const fullQuery = [cleanName, cleanAddr || city, cleanAddr && country && !cleanAddr.includes(country) ? country : '']
    .filter(Boolean)
    .join(', ');

  const hasCoords = lat !== null && lat !== undefined && lon !== null && lon !== undefined && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lon));
  if (cleanName && hasCoords) {
    return `https://www.google.com/maps/place/${encodeURIComponent(fullQuery || cleanName)}/@${Number(lat)},${Number(lon)},17z`;
  }
  if (fullQuery) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullQuery)}`;
  }
  if (hasCoords) {
    return `https://www.google.com/maps/search/?api=1&query=${Number(lat)},${Number(lon)}`;
  }
  return 'https://www.google.com/maps';
}
