import { GeminiValidationResult, VaultCategory } from './types.js';

export interface DefaultCategoryTemplate {
  slug: string;
  name: string;
  emoji: string;
  description: string;
  parentGroup: VaultCategory['parentGroup'];
  privacyLevel: VaultCategory['privacyLevel'];
  genderScope: VaultCategory['genderScope'];
  subcategories: string[];
  sortOrder: number;
}

export const DEFAULT_FAMILY_CATEGORIES: DefaultCategoryTemplate[] = [
  {
    slug: 'clothes-apparel',
    name: 'Clothes & Apparel',
    emoji: '👕',
    description: 'Daily wear, formal shirts, school uniforms, sarees, chudithar, jeans & festive outfits',
    parentGroup: 'CLOTHING_AND_PERSONAL',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'Shirts & School Uniforms',
      'T-Shirts & Polos',
      'Jeans & Trousers',
      'Sarees & Blouses (Female)',
      'Chudithar & Kurtis (Female)',
      'Western Wear & Dresses (Female)',
      'Traditional & Festive (Dhoti / Kurta / Pattu Pavadai)'
    ],
    sortOrder: 1
  },
  {
    slug: 'clothing-accessories',
    name: 'Clothing Accessories',
    emoji: '🧣',
    description: 'Belts, ties, dupattas, scarves, watches, caps, wallets & bags',
    parentGroup: 'CLOTHING_AND_PERSONAL',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'Belts & Ties',
      'Watches & Eyewear',
      'Dupattas, Shawls & Scarves',
      'Caps, Hats & Hair Accessories',
      'Wallets, Handbags & Backpacks'
    ],
    sortOrder: 2
  },
  {
    slug: 'innerwear-lounge',
    name: 'Innerwear & Loungewear',
    emoji: '🩲',
    description: 'Gender & age-wise innerwear sizes, fits, coverage guides & nightwear (Privacy Protected)',
    parentGroup: 'CLOTHING_AND_PERSONAL',
    privacyLevel: 'RESTRICTED_PARENTS',
    genderScope: 'ALL',
    subcategories: [
      "Men's Briefs, Boxers & Vests",
      "Women's Bras & Coverage Fits (Full / Demi / Sports)",
      "Women's Camisoles & Slips",
      "Kids' Cotton Innerwear & Vests",
      'Nightwear & Loungewear'
    ],
    sortOrder: 3
  },
  {
    slug: 'footwear',
    name: 'Footwear (Shoes & Slippers)',
    emoji: '👟',
    description: 'Formal shoes, school shoes, sports sneakers, sandals & slippers with UK/US/EU/CM sizes',
    parentGroup: 'CLOTHING_AND_PERSONAL',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'School Shoes',
      'Sports & Running Shoes',
      'Formal Leather Shoes',
      'Slippers, Flip-Flops & Sandals',
      'Festive & Ethnic Footwear'
    ],
    sortOrder: 4
  },
  {
    slug: 'personal-belongings',
    name: 'Personal Belongings & IDs',
    emoji: '🪪',
    description: 'Aadhaar, PAN, Passport, Driving License, Birth Certificates, Jewelry & Gadgets with proof PDFs/images',
    parentGroup: 'CLOTHING_AND_PERSONAL',
    privacyLevel: 'PRIVATE_OWNER',
    genderScope: 'ALL',
    subcategories: [
      'Government IDs (Aadhaar / PAN / Passport)',
      'Driving License & Voter ID',
      'Personal Jewelry & Valuables',
      'Personal Gadgets & Warranties',
      'Keys, Cards & Emergency Contacts'
    ],
    sortOrder: 5
  },
  {
    slug: 'medicines-health',
    name: 'Medicines & Health Vitals',
    emoji: '💊',
    description: 'Member-wise prescriptions, dosage (mg/ml), doctor contacts, blood group & lab report PDFs',
    parentGroup: 'HEALTH',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'Daily Prescriptions & Refills',
      'SOS / First Aid Medicines',
      'Doctor & Clinic Contacts',
      'Lab Reports & Scans (PDF/Image)'
    ],
    sortOrder: 6
  },
  {
    slug: 'motors-vehicles',
    name: 'Motors & Vehicles',
    emoji: '🚗',
    description: 'RC Book, Insurance expiry alerts, PUC, Driving License & Oil/Service history',
    parentGroup: 'ASSETS_AND_MOTORS',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'RC Book & Registration',
      'Vehicle Insurance & Claims',
      'Service & Oil Change Logs',
      'FASTag & Fuel Mileage'
    ],
    sortOrder: 7
  },
  {
    slug: 'grocery-bills',
    name: 'Grocery & Monthly Bills',
    emoji: '🛒',
    description: 'Monthly groceries, unit quantities (kg/g/L), receipt proof uploads & online vs offline price compare',
    parentGroup: 'FINANCE_AND_GROCERY',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'Monthly Staples & Grains',
      'Dairy, Vegetables & Fruits',
      'Household & Personal Care',
      'Receipt Bills & Price Compare'
    ],
    sortOrder: 8
  },
  {
    slug: 'tour-travel',
    name: 'Tour & Travel Plans',
    emoji: '✈️',
    description: 'Trip itineraries, train/flight PNR tickets, hotel bookings, driver contacts & famous food/places',
    parentGroup: 'TRAVEL_AND_EDUCATION',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'Tickets & PNR Proofs',
      'Hotel & Stay Bookings',
      'Sightseeing & Map Spots',
      'Famous Food & Cab Drivers'
    ],
    sortOrder: 9
  },
  {
    slug: 'education-records',
    name: 'Education & School Records',
    emoji: '🎓',
    description: 'School/college details, fee receipts, mark sheets, certificates & timetable PDFs',
    parentGroup: 'TRAVEL_AND_EDUCATION',
    privacyLevel: 'PUBLIC_FAMILY',
    genderScope: 'ALL',
    subcategories: [
      'School / College Profile & ID',
      'Fee Receipts & Invoices',
      'Mark Sheets & Certificates',
      'Books & Exam Schedules'
    ],
    sortOrder: 10
  }
];

export function validateCategoryLocally(inputName: string): GeminiValidationResult {
  const q = inputName.trim().toLowerCase();

  if (/bra|inner|brief|boxer|vest|panties|camisole|lingerie|nighty|pajama|lounge/.test(q)) {
    return {
      valid: true,
      suggestedCategory: 'Innerwear & Loungewear',
      suggestedParentGroup: 'CLOTHING_AND_PERSONAL',
      suggestedSubcategories: ["Men's Briefs & Vests", "Women's Bras & Slips", "Kids' Innerwear", 'Loungewear'],
      genderScope: /bra|lingerie|camisole|nighty/.test(q) ? 'FEMALE' : /boxer|brief/.test(q) ? 'MALE' : 'ALL',
      notes: 'Classified under Innerwear & Loungewear with Restricted Privacy protection.',
      source: 'LOCAL_RULES'
    };
  }

  if (/shoe|slipper|sandal|boot|sneaker|chappal|heel|loafer|footwear/.test(q)) {
    return {
      valid: true,
      suggestedCategory: 'Footwear (Shoes & Slippers)',
      suggestedParentGroup: 'CLOTHING_AND_PERSONAL',
      suggestedSubcategories: ['School Shoes', 'Sports Sneakers', 'Formal Shoes', 'Slippers & Sandals'],
      genderScope: 'ALL',
      notes: 'Classified under Footwear with UK/US/EU/CM sizing support.',
      source: 'LOCAL_RULES'
    };
  }

  if (/belt|tie|watch|bag|wallet|scarf|dupatta|cap|hat|sunglass|accessory|accessories/.test(q)) {
    return {
      valid: true,
      suggestedCategory: 'Clothing Accessories',
      suggestedParentGroup: 'CLOTHING_AND_PERSONAL',
      suggestedSubcategories: ['Belts & Ties', 'Watches & Eyewear', 'Dupattas & Scarves', 'Wallets & Bags'],
      genderScope: 'ALL',
      notes: 'Classified under Clothing Accessories.',
      source: 'LOCAL_RULES'
    };
  }

  if (/saree|chudithar|kurti|salwar|blouse|pavadai|lehenga|skirt|dress/.test(q)) {
    return {
      valid: true,
      suggestedCategory: 'Clothes & Apparel (Women / Girls)',
      suggestedParentGroup: 'CLOTHING_AND_PERSONAL',
      suggestedSubcategories: ['Sarees & Blouses', 'Chudithar & Kurtis', 'Western Dresses', 'Pattu Pavadai'],
      genderScope: 'FEMALE',
      notes: 'Validated as Female Clothing category with fit & trial guide support.',
      source: 'LOCAL_RULES'
    };
  }

  if (/shirt|jean|trouser|pant|t-shirt|tee|polo|kurta|veshti|dhoti|uniform|cloth/.test(q)) {
    return {
      valid: true,
      suggestedCategory: 'Clothes & Apparel',
      suggestedParentGroup: 'CLOTHING_AND_PERSONAL',
      suggestedSubcategories: ['Shirts & Uniforms', 'T-Shirts & Polos', 'Jeans & Trousers', 'Traditional Wear'],
      genderScope: /veshti|dhoti/.test(q) ? 'MALE' : 'ALL',
      notes: 'Validated under Clothes & Apparel.',
      source: 'LOCAL_RULES'
    };
  }

  if (/aadhaar|pan|passport|license|id|jewelry|gold|gadget|laptop|phone|belonging|doc/.test(q)) {
    return {
      valid: true,
      suggestedCategory: 'Personal Belongings & IDs',
      suggestedParentGroup: 'CLOTHING_AND_PERSONAL',
      suggestedSubcategories: ['Government IDs', 'Jewelry & Valuables', 'Gadgets & Warranties', 'Proof Documents'],
      genderScope: 'ALL',
      notes: 'Classified under Personal Belongings & IDs with encrypted proof storage.',
      source: 'LOCAL_RULES'
    };
  }

  return {
    valid: true,
    suggestedCategory: inputName.trim() || 'Custom Personal Category',
    suggestedParentGroup: 'CUSTOM',
    suggestedSubcategories: ['General Items', 'Proofs & Bills'],
    genderScope: 'ALL',
    notes: 'Valid custom family vault category.',
    source: 'LOCAL_RULES'
  };
}
