import type { IndustryStackMeta, TargetCountry, OutreachChannelPolicy } from '../types';

export const INDUSTRY_STACKS: IndustryStackMeta[] = [
  {
    id: 'b2b_manufacturing',
    num: '01',
    name: 'B2B Manufacturers & Industrial RFQ',
    devacia_offer: 'B2B Interactive Product Catalogue + Structured RFQ System',
    case_study: 'Precision engineering portals & custom catalog admin builds',
    currency_range: {
      India: '₹1.5–₹2.8 Lakh',
      USA: '$3,500–$6,500 USD',
      UK: '£2,500–£4,800 GBP',
      Australia: 'A$4,500–A$8,500 AUD',
    },
  },
  {
    id: 'clinics_healthcare',
    num: '02',
    name: 'Private Clinics, Dental & Healthcare',
    devacia_offer: 'Clinic Conversion Website + Patient Appointment Portal',
    case_study: 'HIPAA/telemedicine patient intake & slot booking',
    currency_range: {
      India: '₹1.2–₹2.2 Lakh',
      USA: '$2,800–$5,200 USD',
      UK: '£1,800–£3,800 GBP',
      Australia: 'A$3,800–A$6,800 AUD',
    },
  },
  {
    id: 'restaurants_dining',
    num: '03',
    name: 'Restaurants, Cafes & Dining Reservations',
    devacia_offer: 'Hospitality Website + Table Reservation & Pre-Order System',
    case_study: 'Obsidian luxury dining & table booking engine',
    currency_range: {
      India: '₹1.4–₹2.6 Lakh',
      USA: '$2,500–$4,800 USD',
      UK: '£1,800–£3,500 GBP',
      Australia: 'A$3,500–A$6,200 AUD',
    },
  },
  {
    id: 'hvac_contractors',
    num: '04',
    name: 'HVAC, Plumbing & Mechanical Quote',
    devacia_offer: 'Conversion Website + 3-Step Instant Quote & Booking Funnel',
    case_study: 'Emergency dispatch funnels with real-time SMS alerts',
    currency_range: {
      India: '₹1.0–₹2.0 Lakh',
      USA: '$2,500–$4,500 USD',
      UK: '£1,800–£3,400 GBP',
      Australia: 'A$3,200–A$5,800 AUD',
    },
  },
  {
    id: 'roofing_solar',
    num: '05',
    name: 'Roofing, Solar & Exterior Estimators',
    devacia_offer: 'High-Trust Contractor Website + Automated Inspection Funnel',
    case_study: 'Storm-damage claim appraisal & satellite roof estimators',
    currency_range: {
      India: '₹1.2–₹2.2 Lakh',
      USA: '$2,800–$5,500 USD',
      UK: '£2,000–£4,000 GBP',
      Australia: 'A$3,500–A$6,500 AUD',
    },
  },
  {
    id: 'd2c_etsy_ecommerce',
    num: '06',
    name: 'D2C Brands & Etsy-to-Storefront',
    devacia_offer: 'Standalone D2C Storefront + Custom Admin & Checkout CRO',
    case_study: 'Almina Couture & Eclat luxury commerce storefronts',
    currency_range: {
      India: '₹1.5–₹3.0 Lakh',
      USA: '$3,000–$6,000 USD',
      UK: '£2,200–£4,500 GBP',
      Australia: 'A$4,000–A$7,500 AUD',
    },
  },
  {
    id: 'real_estate_developers',
    num: '07',
    name: 'Real Estate Agencies & Developers',
    devacia_offer: 'Property Showcase Portal + Site-Visit & CRM Routing',
    case_study: 'Interactive floor-plan filtering & automated CRM lead routing',
    currency_range: {
      India: '₹1.8–₹3.0 Lakh',
      USA: '$3,500–$7,000 USD',
      UK: '£2,500–£5,000 GBP',
      Australia: 'A$4,500–A$9,000 AUD',
    },
  },
  {
    id: 'wedding_banquets',
    num: '08',
    name: 'Wedding Venues, Banquets & Events',
    devacia_offer: 'Luxury Venue Website + Date-Availability & Package Funnel',
    case_study: 'Date-checker calendars & private event package calculators',
    currency_range: {
      India: '₹1.2–₹2.4 Lakh',
      USA: '$2,800–$5,200 USD',
      UK: '£2,000–£3,800 GBP',
      Australia: 'A$3,800–A$6,500 AUD',
    },
  },
  {
    id: 'gyms_fitness',
    num: '09',
    name: 'Gyms, Fitness & Wellness Studios',
    devacia_offer: 'Fitness Website + Trial-Pass Booking & Member Onboarding',
    case_study: 'Fitniya & Yoglivya wellness & trial booking platforms',
    currency_range: {
      India: '₹1.0–₹1.8 Lakh',
      USA: '$2,200–$4,000 USD',
      UK: '£1,500–£3,000 GBP',
      Australia: 'A$3,000–A$5,200 AUD',
    },
  },
  {
    id: 'car_rental_fleet',
    num: '10',
    name: 'Car Rental, Chauffeur & Fleet Booking',
    devacia_offer: 'Direct Fleet Availability & Instant Rate Booking Engine',
    case_study: 'Instant rate calculators & vehicle checkout engines',
    currency_range: {
      India: '₹1.2–₹2.2 Lakh',
      USA: '$2,500–$4,800 USD',
      UK: '£1,800–£3,400 GBP',
      Australia: 'A$3,200–A$5,800 AUD',
    },
  },
];

export const COUNTRY_PROFILES: Record<
  TargetCountry,
  {
    flag: string;
    label: string;
    hubs: string;
    phoneCode: string;
    channelPolicy: OutreachChannelPolicy;
    currencySymbol: string;
    priorityChannels: string[];
  }
> = {
  India: {
    flag: '🇮🇳',
    label: 'India',
    hubs: 'Delhi NCR, Mumbai, Bengaluru, Pune, Hyderabad',
    phoneCode: '+91',
    channelPolicy: 'email_and_whatsapp',
    currencySymbol: '₹',
    priorityChannels: ['LinkedIn', 'Instagram', 'IndiaMART', 'Google Maps / OSM', 'Justdial', 'Practo', 'TradeIndia'],
  },
  USA: {
    flag: '🇺🇸',
    label: 'United States',
    hubs: 'Texas, Florida, California, New York, Georgia',
    phoneCode: '+1',
    channelPolicy: 'email_only',
    currencySymbol: '$',
    priorityChannels: ['Google Maps / OSM', 'Etsy Storefronts', 'Yelp', 'BBB', 'LinkedIn', 'Angi'],
  },
  UK: {
    flag: '🇬🇧',
    label: 'United Kingdom',
    hubs: 'London, Manchester, Birmingham, Leeds, Glasgow',
    phoneCode: '+44',
    channelPolicy: 'email_only',
    currencySymbol: '£',
    priorityChannels: ['Yell', 'Checkatrade', 'Trustpilot', 'Google Maps / OSM', 'Etsy UK', 'LinkedIn'],
  },
  Australia: {
    flag: '🇦🇺',
    label: 'Australia',
    hubs: 'Sydney, Melbourne, Brisbane, Perth, Adelaide',
    phoneCode: '+61',
    channelPolicy: 'email_only',
    currencySymbol: 'A$',
    priorityChannels: ['Hipages', 'TrueLocal', 'YellowPages AU', 'Google Maps / OSM', 'LinkedIn', 'Instagram'],
  },
};

export const DISCOVERY_CHANNELS = [
  { id: 'google_maps', label: 'Google Maps / OpenStreetMap', description: 'Local commercial listings, verified phone lines, and address geocoding.' },
  { id: 'google_search', label: 'DuckDuckGo / Search Dorks', description: 'Country-specific HTML searches for verified domain records.' },
  { id: 'linkedin', label: 'LinkedIn Company & People', description: 'Public company pages and Owner / Founder / MD profile corroboration.' },
  { id: 'directories', label: 'B2B Directories (IndiaMART/Yelp/Yell)', description: 'Industry indexes including TradeIndia, Justdial, BBB, Checkatrade & Hipages.' },
  { id: 'etsy', label: 'Etsy Maker Storefronts', description: 'High-review maker shops lacking a standalone DTC brand website.' },
  { id: 'instagram', label: 'Instagram Business Profiles', description: 'Public business bio emails, phones, and creative asset links.' },
] as const;

export const WEBSITE_OPTIONS = [
  {
    id: 'no_website',
    label: 'Branch A: No Website Found',
    description: 'Finds businesses on Etsy, IndiaMART, Justdial, Yelp or Maps with zero standalone domain. Pitches an owned brand website.',
  },
  {
    id: 'has_website',
    label: 'Branch B: Has Website (UI/UX Screenshot Audit)',
    description: 'Crawls up to 15 pages, captures Desktop 1440×900 & Mobile 390×844 screenshots, and detects missing booking/RFQ systems.',
  },
  {
    id: 'all',
    label: 'All Businesses',
    description: 'Researches both cohorts with dual-branch qualification rules.',
  },
] as const;

export const HOSTINGER_SMTP_MAILBOXES = [
  'hello@devacia.com',
  'outreach1@devaciagrowth.com',
  'outreach2@devaciagrowth.com',
  'growth@devaciagrowth.com',
];

export interface IndustryItem {
  value: string;
  label: string;
  stack_id: string;
  sub: string[];
}

export const INDUSTRIES: IndustryItem[] = [
  {
    value: 'manufacturing',
    label: 'B2B Manufacturing',
    stack_id: 'b2b_manufacturing',
    sub: ['Industrial Valves', 'Precision Engineering', 'Sheet Metal & Fabricators', 'Machinery Components'],
  },
  {
    value: 'healthcare',
    label: 'Clinics & Dental',
    stack_id: 'clinics_healthcare',
    sub: ['Dental & Implants', 'Aesthetic & Dermatology', 'Specialty Clinics', 'Physiotherapy & Rehab'],
  },
  {
    value: 'hospitality',
    label: 'Dining & Restaurants',
    stack_id: 'restaurants_dining',
    sub: ['Fine Dining', 'Bistros & Roasteries', 'Artisanal Cafes', 'Specialty Cuisine'],
  },
  {
    value: 'hvac',
    label: 'HVAC & Plumbing',
    stack_id: 'hvac_contractors',
    sub: ['Commercial AC & Heating', 'Residential HVAC Repair', 'Emergency Plumbing', 'Mechanical Systems'],
  },
  {
    value: 'roofing',
    label: 'Roofing & Solar',
    stack_id: 'roofing_solar',
    sub: ['Residential Roofing', 'Commercial Flat Roofs', 'Solar Installations', 'Storm Exterior Repair'],
  },
  {
    value: 'ecommerce',
    label: 'D2C & Etsy Makers',
    stack_id: 'd2c_etsy_ecommerce',
    sub: ['Handmade Leather Goods', 'Artisanal Apparel & Couture', 'Luxury Jewelry & Crafts', 'Home Decor Makers'],
  },
  {
    value: 'real_estate',
    label: 'Real Estate & Builders',
    stack_id: 'real_estate_developers',
    sub: ['Commercial Office Parks', 'Luxury Residential Towers', 'Boutique Brokerages', 'Industrial Land & Warehouses'],
  },
  {
    value: 'events',
    label: 'Wedding Venues & Banquets',
    stack_id: 'wedding_banquets',
    sub: ['Luxury Heritage Banquets', 'Destination Lawns & Resorts', 'Corporate Event Halls', 'Convention Centers'],
  },
  {
    value: 'fitness',
    label: 'Gyms & Wellness',
    stack_id: 'gyms_fitness',
    sub: ['Strength & Conditioning', 'Pilates & Yoga Studios', 'CrossFit Boxes', 'Executive Wellness Clubs'],
  },
  {
    value: 'automotive',
    label: 'Car Rental & Fleet',
    stack_id: 'car_rental_fleet',
    sub: ['Corporate Chauffeurs', 'Airport Executive Fleets', 'Luxury Car Hire', 'Commercial Van Rental'],
  },
];
