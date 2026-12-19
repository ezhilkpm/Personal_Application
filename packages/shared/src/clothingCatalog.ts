export type ClothingTypeKey =
  | 'PANTS'
  | 'SHIRTS'
  | 'TSHIRTS'
  | 'SAREES'
  | 'CHUDITHAR'
  | 'TRADITIONAL'
  | 'DECATHLON';

export interface PersonalClothingSizes {
  waistInches: number;
  hipInches: number;
  inseamInches: number;
  thighInches: number;
  heightCm: number;
  chestInches: number;
  collarInches: number;
  shoulderInches: number;
  shirtTag: string;
  tshirtTag: string;
}

export const DEFAULT_PERSONAL_SIZES: PersonalClothingSizes = {
  waistInches: 32,
  hipInches: 38,
  inseamInches: 30,
  thighInches: 22,
  heightCm: 172,
  chestInches: 40,
  collarInches: 15.5,
  shoulderInches: 17.5,
  shirtTag: '40 / L',
  tshirtTag: 'L'
};

export interface ClothingStyleGuide {
  id: string;
  type: ClothingTypeKey;
  genderScope?: 'ALL' | 'MALE' | 'FEMALE';
  name: string;
  emoji: string;
  sampleImage?: string;
  tagline: string;
  riseOrCollar: string;
  hemOrSleeve: string;
  fabricRecommendation: string;
  bestFor: string;
  requiredMeasurements: string[];
  buyingGuideOnline: string;
  buyingGuideOffline: string;
  trialRoomChecks: string[];
  computePersonalRecommendation: (sizes: PersonalClothingSizes) => {
    recommendedSize: string;
    fitInstruction: string;
  };
}

export const CLOTHING_TYPES: Array<{
  key: ClothingTypeKey;
  genderScope: 'ALL' | 'MALE' | 'FEMALE';
  title: string;
  emoji: string;
  subtitle: string;
}> = [
  {
    key: 'PANTS',
    genderScope: 'ALL',
    title: 'Pants & Denims',
    emoji: '👖',
    subtitle: 'Bootcut, Straight, Slim, Skinny, Baggy, Chinos, Formal, Cargo & Joggers'
  },
  {
    key: 'SHIRTS',
    genderScope: 'ALL',
    title: 'Shirts & Formals',
    emoji: '👔',
    subtitle: 'Oxford, Slim Formal, Regular, Linen, Mandarin & School Uniform'
  },
  {
    key: 'TSHIRTS',
    genderScope: 'ALL',
    title: 'T-Shirts & Polos',
    emoji: '👕',
    subtitle: 'Crew Neck, Polo, Oversized, Henley, V-Neck & Sports Dry-Fit'
  },
  {
    key: 'SAREES',
    genderScope: 'FEMALE',
    title: 'Sarees & Blouses',
    emoji: '🥻',
    subtitle: 'Kanchipuram Silk, Soft Silk, Cotton & Princess Cut Blouse'
  },
  {
    key: 'CHUDITHAR',
    genderScope: 'FEMALE',
    title: 'Chudithar & Kurtis',
    emoji: '👗',
    subtitle: 'Anarkali, Straight Kurti, Palazzo Set & Patiala'
  },
  {
    key: 'TRADITIONAL',
    genderScope: 'ALL',
    title: 'Traditional & Festive',
    emoji: '🪔',
    subtitle: 'Double Veshti, Silk Kurta Pyjama & Pattu Pavadai'
  },
  {
    key: 'DECATHLON',
    genderScope: 'ALL',
    title: 'Decathlon Sports & Trek',
    emoji: '🏕️',
    subtitle: 'Quechua Jackets, Kiprun Running, Domyos Gym & Nabaiji Swim'
  }
];

export const INDIAN_CLOTHING_STYLES: ClothingStyleGuide[] = [
  // ==================== PANTS (ALL INDIAN MARKET STYLES) ====================
  {
    id: 'pants-bootcut',
    type: 'PANTS',
    name: 'Bootcut & Flare Jeans',
    emoji: '👖',
    tagline: 'Fitted through Waist & Thigh, Subtle Flare Below the Knee',
    riseOrCollar: 'Mid-Rise (9.5" – 10.5")',
    hemOrSleeve: 'Flared Hem (17" – 20" opening)',
    fabricRecommendation: '98% Cotton + 2% Elastane (comfort stretch, holds knee shape)',
    bestFor: 'Balanced silhouette, Pear/Hourglass/Athletic builds, wearing with boots, wedges or sneakers',
    requiredMeasurements: [
      'Waist (inches) — measure snugly at natural mid-rise (1.5" below navel)',
      'Hip / Seat (inches) — fullest part of hips for thigh-to-hip balance',
      'Inseam / Length (inches) — crotch down to 0.5" above shoe sole (crucial so flare does not drag)',
      'Thigh (inches) — upper thigh should fit smoothly without pulling'
    ],
    buyingGuideOnline:
      'Always check BOTH Waist AND Inseam (e.g. 32×30 or 32×32). Do NOT buy regular 34" inseam without checking height—bootcut flares look awkward if bunched at the ankle.',
    buyingGuideOffline:
      'Carry or wear the actual shoes/boots/heels you plan to pair with them. Verify the knee break starts right below your kneecap, not mid-calf.',
    trialRoomChecks: [
      'Knee Break Check: Ensure widening begins right below the kneecap.',
      'Shoe Clearance Test: Hem should sit 0.5" above floor when wearing shoes so it does not drag.',
      '60-Second Sit Test: Sit down—thighs should feel snug but show zero horizontal tension lines.',
      'Back Waistband Gap: Lean forward 45°; waistband should stay flush against lower back.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Waist ${s.waistInches}" × Inseam ${s.inseamInches}" (Hip ~${s.hipInches}")`,
      fitInstruction: `Based on your ${s.waistInches}" waist, ${s.hipInches}" hip & ${s.heightCm} cm height: order ${s.waistInches}W / ${s.inseamInches}L. Ensure knee flare starts cleanly below your knee and hem clears the floor by 0.5" with shoes on.`
    })
  },
  {
    id: 'pants-straight',
    type: 'PANTS',
    name: 'Straight Fit / Classic Regular Jeans',
    emoji: '👖',
    tagline: 'Uniform Vertical Width from Knee to Ankle',
    riseOrCollar: 'Mid to High-Rise (10" – 11.5")',
    hemOrSleeve: 'Straight Hem (14" – 16" opening)',
    fabricRecommendation: '98%–99% Cotton + 1%–2% Spandex',
    bestFor: 'All body types, daily office/casual wear, timeless clean line',
    requiredMeasurements: ['Waist (inches)', 'Hip (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'True-to-size in Indian brands (Levi’s 501/505, Pepe, Wrangler).',
    buyingGuideOffline: 'Check 1 clean fabric break over your sneaker tongue.',
    trialRoomChecks: [
      'Knee Bend: Bend knees deeply to confirm zero tightness behind kneecap.',
      'Side Seam Alignment: Side seams should fall straight without twisting forward.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Size ${s.waistInches} (Length ${s.inseamInches}")`,
      fitInstruction: `Pick Waist ${s.waistInches} with ${s.inseamInches}" inseam. You should be able to pinch 0.5"–0.75" ease at the thigh (${s.thighInches}" thigh).`
    })
  },
  {
    id: 'pants-slim',
    type: 'PANTS',
    name: 'Slim Fit / Tapered Jeans',
    emoji: '👖',
    tagline: 'Clean Tailored Cut Narrowing Gently Toward Ankle',
    riseOrCollar: 'Mid-Rise (9.5" – 10.5")',
    hemOrSleeve: 'Tapered (13" – 14" opening)',
    fabricRecommendation: '98% Cotton + 2% Elastane',
    bestFor: 'Smart casuals, pairing with blazers, polos & loafers',
    requiredMeasurements: ['Waist (inches)', 'Thigh (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'If your thighs are athletic (>23"), size up 1 inch or pick "Slim Tapered".',
    buyingGuideOffline: 'Verify calf clearance—slim fit must not cling tightly to calves.',
    trialRoomChecks: [
      'Thigh Pinch: Pinch at least 0.5" loose denim at upper thigh.',
      'Calf Test: Walk briskly; fabric should glide over calves without riding up.'
    ],
    computePersonalRecommendation: (s) => {
      const adjWaist = s.thighInches >= 23 ? s.waistInches + 1 : s.waistInches;
      return {
        recommendedSize: `Size ${adjWaist} Slim Tapered (Inseam ${s.inseamInches}")`,
        fitInstruction:
          s.thighInches >= 23
            ? `Your ${s.thighInches}" thigh is athletic—choose Waist ${adjWaist} (or Athletic Tapered) so thighs stay comfortable.`
            : `Order your exact Waist ${s.waistInches} with ${s.inseamInches}" inseam for a crisp tailored profile.`
      };
    }
  },
  {
    id: 'pants-skinny',
    type: 'PANTS',
    name: 'Skinny Fit Jeans',
    emoji: '👖',
    tagline: 'Close Body-Hugging Contour from Waist to Ankle',
    riseOrCollar: 'Mid to High-Rise, compression fit',
    hemOrSleeve: 'Narrow (9.5" – 11" opening)',
    fabricRecommendation: '88% Cotton + 8% Poly + 4% Elastane (High Stretch required)',
    bestFor: 'Long tops, oversized tees, boots',
    requiredMeasurements: ['Waist (inches)', 'Hip (inches)', 'Thigh (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'NEVER buy 100% rigid cotton in Skinny Fit—always look for 3%–4% Elastane.',
    buyingGuideOffline: 'Squat for 30 seconds in trial room to test circulation.',
    trialRoomChecks: [
      '30-Second Squat: Zero numbness or pinching behind knees.',
      'Seam Tension: Inner thigh seams must not show white elastane thread pulling.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Size ${s.waistInches} High-Stretch (4% Elastane)`,
      fitInstruction: `Use Waist ${s.waistInches} (Hip ${s.hipInches}"). Confirm ankle opening stretches easily over your heel.`
    })
  },
  {
    id: 'pants-relaxed-baggy',
    type: 'PANTS',
    name: 'Relaxed / Loose / Baggy Fit Jeans',
    emoji: '👖',
    tagline: 'Generous Roomy Cut Through Seat, Thigh & Leg',
    riseOrCollar: 'Mid to High-Rise, roomy seat',
    hemOrSleeve: 'Wide Straight (16" – 19" opening)',
    fabricRecommendation: '100% Heavyweight Cotton Denim (12–14 oz)',
    bestFor: 'All-day Indian summer comfort, streetwear, oversized tees',
    requiredMeasurements: ['Waist (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Buy exact waist size; extra room is already built into thigh and leg.',
    buyingGuideOffline: 'Check waist stays up without needing an overly tight belt.',
    trialRoomChecks: [
      'Waist Hold: Must sit securely on waist even with phone & wallet in pockets.',
      'Hem Drag: Ensure loose hem does not get caught under heel.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Waist ${s.waistInches}" Relaxed (Inseam ${s.inseamInches}")`,
      fitInstruction: `Buy exact Waist ${s.waistInches}—do not size up, as relaxed cuts already add 2" thigh ease over your ${s.thighInches}" thigh.`
    })
  },
  {
    id: 'pants-mom-fit',
    type: 'PANTS',
    genderScope: 'FEMALE',
    name: 'Mom Fit Jeans',
    emoji: '👖',
    tagline: 'High-Rise Waist, Roomy Hips & Gently Tapered Ankle',
    riseOrCollar: 'High-Rise (11" – 12")',
    hemOrSleeve: 'Tapered Ankle (12" – 13.5")',
    fabricRecommendation: '100% Rigid Cotton or 99% Cotton + 1% Spandex',
    bestFor: 'Pear, Hourglass & Rectangle shapes; tucked-in tops',
    requiredMeasurements: ['Natural Waist (inches)', 'Hip (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Measure high waist 1" above belly button; check Hip measurement carefully.',
    buyingGuideOffline: 'Sit test to ensure high waistband does not dig into ribs.',
    trialRoomChecks: [
      'Sit Test: High waist should lie flat without cutting into diaphragm.',
      'Thigh Pinch: 1" pinchable ease at upper thigh.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `High-Rise Waist ${s.waistInches}" (Hip ${s.hipInches}")`,
      fitInstruction: `Match your ${s.hipInches}" hip first so hips drape smoothly without pulling, then confirm ${s.waistInches}" waist sits flush.`
    })
  },
  {
    id: 'pants-wide-palazzo',
    type: 'PANTS',
    genderScope: 'FEMALE',
    name: 'Wide-Leg / Palazzo Jeans',
    emoji: '👖',
    tagline: 'Snug High Waist with Dramatic Floor-Sweeping Flare',
    riseOrCollar: 'High-Rise (11.5" – 13")',
    hemOrSleeve: 'Wide (22" – 26" opening)',
    fabricRecommendation: 'Lightweight Tencel / Drapey Cotton Denim',
    bestFor: 'Maximum breathability in Indian summers, tall & curvy silhouettes',
    requiredMeasurements: ['Waist (inches)', 'Height / Inseam (inches)'],
    buyingGuideOnline: 'Check exact inseam—if height < 160 cm, expect 1"–2" tailoring.',
    buyingGuideOffline: 'Walk up 2–3 steps to confirm you do not step on the wide hem.',
    trialRoomChecks: [
      'Waist Grip: Waistband MUST fit snugly since legs are wide and heavy.',
      'Stair Test: Walk stairs without tripping on hem.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Waist ${s.waistInches}" Wide-Leg (${s.heightCm < 162 ? 'Petite / Short Inseam' : `Inseam ${s.inseamInches}"`})`,
      fitInstruction:
        s.heightCm < 162
          ? `At ${s.heightCm} cm height, select Short/Petite length or budget for 1.5" hem tailoring.`
          : `Select Waist ${s.waistInches}" with ${s.inseamInches}" inseam for a clean floor-skimming drape.`
    })
  },
  {
    id: 'pants-formal-trousers',
    type: 'PANTS',
    name: 'Formal Trousers (Flat-Front & Pleated)',
    emoji: '👖',
    tagline: 'Crisp Office Tailoring with Permanent Front Crease',
    riseOrCollar: 'Mid-Rise (10" – 11")',
    hemOrSleeve: 'Tailored Straight (14.5" – 16")',
    fabricRecommendation: 'Terry-Rayon / Wool-Poly Blend / Breathable Poly-Viscose',
    bestFor: 'Office, interviews, weddings & formal shirts',
    requiredMeasurements: ['Waist (inches)', 'Hip (inches)', 'Outseam / Inseam (inches)'],
    buyingGuideOnline: 'Look for "Uncut Hem" or exact length; check if waist has internal shirt-grip.',
    buyingGuideOffline: 'Ensure front pockets lie flat and do NOT flare out ("elephant ears") when standing.',
    trialRoomChecks: [
      'Pocket Flare Check: Pockets must stay flat against hips when standing & sitting.',
      'Half-Break Length: Hem should gently touch top of formal leather shoe.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Formal Size ${s.waistInches} (Length ${s.inseamInches}" Inseam)`,
      fitInstruction: `Select Size ${s.waistInches}. Verify hip (${s.hipInches}") allows pockets to lie completely flat without gaping.`
    })
  },
  {
    id: 'pants-chinos',
    type: 'PANTS',
    name: 'Chinos & Smart Casuals',
    emoji: '👖',
    tagline: 'Soft Brushed Cotton Twill for Office & Weekend',
    riseOrCollar: 'Mid-Rise (10")',
    hemOrSleeve: 'Tapered 14" opening',
    fabricRecommendation: '97% Combed Cotton + 3% Spandex Twill',
    bestFor: 'Business casuals with Oxford shirts or Polos',
    requiredMeasurements: ['Waist (inches)', 'Thigh (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Choose "Pre-Shrunk / Enzyme Washed" cotton chinos.',
    buyingGuideOffline: 'Check seat & thigh ease during 60-second sit test.',
    trialRoomChecks: [
      'Sit Test: Confirm knee & thigh stretch comfortably when seated.',
      'Ankle Fold: Looks great with a clean 1" pin-roll or single cuff.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Chino Size ${s.waistInches} × ${s.inseamInches}`,
      fitInstruction: `Use Waist ${s.waistInches}" and Inseam ${s.inseamInches}". Pre-washed cotton twill retains shape well.`
    })
  },
  {
    id: 'pants-cargo-jogger',
    type: 'PANTS',
    name: 'Cargo Pants & Joggers',
    emoji: '👖',
    tagline: 'Utility Side Pockets with Relaxed or Cuffed Ankle',
    riseOrCollar: 'Elastic / Drawstring Mid-Rise',
    hemOrSleeve: 'Elastic Cuff or Toggle Drawcord',
    fabricRecommendation: 'Cotton Ripstop / Stretch Twill',
    bestFor: 'Travel, trekking, casual streetwear & everyday errands',
    requiredMeasurements: ['Waist (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Check pocket placement—thigh pockets should sit flat when empty.',
    buyingGuideOffline: 'Check ankle cuff comfort so elastic does not leave marks.',
    trialRoomChecks: [
      'Pocket Weight Test: Put phone in side cargo pocket and walk—must not swing awkwardly.',
      'Cuff Comfort: Ankle elastic should sit comfortably above socks.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `${s.waistInches <= 30 ? 'S/M' : s.waistInches <= 33 ? 'M/L' : 'XL'} (Waist ${s.waistInches}")`,
      fitInstruction: `Select Waist ${s.waistInches}" (${s.inseamInches}" inseam). Drawstring waist gives +/- 1.5" mealtime flexibility.`
    })
  },
  {
    id: 'pants-track-athleisure',
    type: 'PANTS',
    name: 'Track Pants & Athleisure',
    emoji: '👖',
    tagline: '4-Way Stretch Moisture-Wicking Gym & Lounge Wear',
    riseOrCollar: 'Elasticated Waistband with Internal Drawcord',
    hemOrSleeve: 'Zippered or Ribbed Athletic Hem',
    fabricRecommendation: 'Polyester-Spandex Dry-Fit or Cotton French Terry',
    bestFor: 'Gym, morning walks, running & home comfort',
    requiredMeasurements: ['Waist (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Check for zippered side pockets so phone does not fall out while running.',
    buyingGuideOffline: 'Do 5 squats to ensure zero waistband slip.',
    trialRoomChecks: [
      'Zip Pocket Check: Verify phone fits securely in zippered pocket.',
      'Breathability: Confirm gusseted crotch allows full stride.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Track Size ${s.waistInches <= 30 ? 'M (30)' : s.waistInches <= 34 ? 'L (32-34)' : 'XL (36)'}`,
      fitInstruction: `Matched to your ${s.waistInches}" waist. Pick Dry-Fit for workouts or Cotton Terry for lounge.`
    })
  },

  // ==================== SHIRTS ====================
  {
    id: 'shirt-oxford-formal',
    type: 'SHIRTS',
    name: 'Tailored Oxford & Formal Shirt',
    emoji: '👔',
    tagline: 'Structured Collar, Clean Chest & Crisp Cuff',
    riseOrCollar: 'Button-Down or Spread Collar',
    hemOrSleeve: 'Full Sleeve with Adjustable Cuff',
    fabricRecommendation: '100% Giza / Pinpoint Oxford Cotton',
    bestFor: 'Office, meetings, formal events',
    requiredMeasurements: ['Collar (inches)', 'Chest (inches)', 'Shoulder (inches)'],
    buyingGuideOnline: 'Match Collar & Chest first—chest ease should be +3" over body chest.',
    buyingGuideOffline: 'Fasten top button and slip 2 fingers inside collar.',
    trialRoomChecks: [
      '2-Finger Collar Test: Comfortable breathing when buttoned.',
      'Shoulder Seam: Seam sits right on outer edge of shoulder bone.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Size ${s.shirtTag} (Collar ${s.collarInches}", Chest ${s.chestInches}")`,
      fitInstruction: `Order Collar ${s.collarInches}" / Chest ${s.chestInches}" (Shoulder ${s.shoulderInches}").`
    })
  },
  {
    id: 'shirt-linen-casual',
    type: 'SHIRTS',
    name: 'Breathable Linen & Mandarin Collar Shirt',
    emoji: '👔',
    tagline: 'Airy Indian Summer Weave with Relaxed Drape',
    riseOrCollar: 'Mandarin / Band Collar or Cuban Collar',
    hemOrSleeve: 'Roll-up Sleeve Tab or Half Sleeve',
    fabricRecommendation: '100% Pure Linen or Cotton-Linen Blend',
    bestFor: 'Hot weather, casual Fridays, beach & travel',
    requiredMeasurements: ['Chest (inches)', 'Shoulder (inches)'],
    buyingGuideOnline: 'Pure linen relaxes slightly; buy regular size (not overly tight).',
    buyingGuideOffline: 'Check opacity under bright light.',
    trialRoomChecks: [
      'Arm Raise: Raise both arms—hem should not hike above belt.',
      'Chest Button Gap: Ensure buttons do not pull horizontally.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Size ${s.shirtTag} Regular Fit (Chest ${s.chestInches}")`,
      fitInstruction: `Choose ${s.shirtTag} for airy summer circulation across your ${s.chestInches}" chest.`
    })
  },

  // ==================== T-SHIRTS ====================
  {
    id: 'tshirt-crew-polo',
    type: 'TSHIRTS',
    name: 'Bio-Washed Crew Neck & Pique Polo',
    emoji: '👕',
    tagline: 'Everyday Combed Cotton Tee with Flat Ribbed Collar',
    riseOrCollar: 'Ribbed Crew or 2-Button Polo Collar',
    hemOrSleeve: 'Mid-Bicep Short Sleeve',
    fabricRecommendation: '100% Bio-Washed Combed Cotton (180–220 GSM)',
    bestFor: 'Daily casual, smart casual with chinos or straight jeans',
    requiredMeasurements: ['Chest (inches)', 'Shoulder (inches)'],
    buyingGuideOnline: 'Look for "Bio-Washed / Pre-Shrunk" so it does not shrink after first wash.',
    buyingGuideOffline: 'Check collar ribbing lies flat against collarbone.',
    trialRoomChecks: [
      'Shoulder Seam: Sits cleanly on shoulder tip.',
      'Armhole Clearance: At least 0.5" ease under armpit.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `T-Shirt Size ${s.tshirtTag} (Chest ${s.chestInches}")`,
      fitInstruction: `Pick ${s.tshirtTag} for your ${s.chestInches}" chest & ${s.shoulderInches}" shoulder.`
    })
  },
  {
    id: 'tshirt-oversized',
    type: 'TSHIRTS',
    name: 'Oversized Drop-Shoulder Heavyweight Tee',
    emoji: '👕',
    tagline: 'Boxy Streetwear Silhouette in 240 GSM French Terry',
    riseOrCollar: 'Thick Mock-Rib Crew Neck',
    hemOrSleeve: 'Dropped Shoulder, Elbow-Grazing Sleeve',
    fabricRecommendation: '220–240 GSM Heavyweight 100% Cotton',
    bestFor: 'Pairing with Baggy, Cargo, Mom Fit or Straight jeans',
    requiredMeasurements: ['Chest (inches)'],
    buyingGuideOnline: 'Buy your NORMAL size—extra 2"–3" boxy ease is engineered into the pattern.',
    buyingGuideOffline: 'Verify dropped seam sits 2"–3" down upper arm.',
    trialRoomChecks: [
      'Neckline Grip: Thick collar should stay snug even though shoulders drop.',
      'Fabric Weight: Thick enough not to cling.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Normal Size ${s.tshirtTag} (Engineered Oversized Cut)`,
      fitInstruction: `Do NOT size up—order ${s.tshirtTag} for the intended boxy drape on your ${s.chestInches}" chest.`
    })
  },
  {
    id: 'tshirt-henley-vneck',
    type: 'TSHIRTS',
    name: 'Henley & V-Neck Casual Tee (Zudio / Jockey)',
    emoji: '👕',
    tagline: '2-3 Button Placket or Clean V-Neckline in Soft Cotton',
    riseOrCollar: 'Buttoned Henley or Ribbed V-Neck',
    hemOrSleeve: 'Short or Full Push-Up Sleeve',
    fabricRecommendation: '100% Combed Cotton Jersey (180 GSM)',
    bestFor: 'Smart casual layering under denim jackets or solo with chinos',
    requiredMeasurements: ['Chest (inches)', 'Shoulder (inches)'],
    buyingGuideOnline: 'Check sleeve length and neckline depth on product model.',
    buyingGuideOffline: 'Ensure V-neck tip sits cleanly above chest center without sagging.',
    trialRoomChecks: [
      'Placket Lay: Henley buttons should lie flat without pulling apart.',
      'Shoulder Fit: Seam aligns cleanly at shoulder edge.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Size ${s.tshirtTag} (Chest ${s.chestInches}")`,
      fitInstruction: `Select ${s.tshirtTag} for a clean contour over your ${s.chestInches}" chest.`
    })
  },
  {
    id: 'tshirt-dryfit-active',
    type: 'TSHIRTS',
    name: 'Dry-Fit Sports & Gym Tee (Jockey / Amazon)',
    emoji: '👕',
    tagline: 'Moisture-Wicking Mesh Knit for Running & Workouts',
    riseOrCollar: 'Raglan Sleeve Crew Neck',
    hemOrSleeve: 'Athletic Raglan Cut with Side Slits',
    fabricRecommendation: 'Polyester-Elastane Micro-Mesh (Quick Dry)',
    bestFor: 'Gym, running, badminton & humid summer travel',
    requiredMeasurements: ['Chest (inches)'],
    buyingGuideOnline: 'Pick true size for athletic fit or size up 1 if you prefer loose gym wear.',
    buyingGuideOffline: 'Raise arms overhead to verify zero underarm seam chafing.',
    trialRoomChecks: [
      'Armhole Comfort: Raglan sleeve should allow full 180° shoulder rotation.',
      'Opacity: Stretch lightly over chest to ensure mesh stays opaque.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Active Size ${s.tshirtTag} (Chest ${s.chestInches}")`,
      fitInstruction: `Use ${s.tshirtTag} for regular athletic fit across ${s.chestInches}" chest.`
    })
  },

  // ==================== SAREES & BLOUSES (FEMALE) ====================
  {
    id: 'saree-kanchipuram',
    type: 'SAREES',
    genderScope: 'FEMALE',
    name: 'Kanchipuram Pure Silk Saree (6.25m)',
    emoji: '🥻',
    tagline: 'Heavy Korvai Zari Temple Border with Contrasting Pallu',
    riseOrCollar: 'Traditional 6.25m Drape + Unstitched Blouse Piece',
    hemOrSleeve: '7–9 Crisp Front Pleats at Ankle',
    fabricRecommendation: '100% Pure Mulberry Silk (Silk Mark Certified)',
    bestFor: 'Weddings, festivals & grand family occasions',
    requiredMeasurements: ['Bust (inches) for Blouse', 'Underbust (inches)', 'Height (cm) for Fall/Pico'],
    buyingGuideOnline: 'Verify Silk Mark tag & check saree + blouse total length (6.25m).',
    buyingGuideOffline: 'Inspect reverse zari weave softness so it does not scratch skin.',
    trialRoomChecks: [
      'Pleat Crispness: Squeeze pleats in fist—pure silk holds crisp folds.',
      'Pallu Balance: Drape over left shoulder to check zari weight comfort.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `6.25m Saree + Blouse Size ${Math.max(30, s.chestInches)} (Height ${s.heightCm} cm)`,
      fitInstruction: `Use ${s.heightCm} cm height for fall/pico placement and ${s.chestInches}" bust for blouse tailoring.`
    })
  },
  {
    id: 'saree-princess-blouse',
    type: 'SAREES',
    genderScope: 'FEMALE',
    name: 'Princess Cut Padded Saree Blouse',
    emoji: '🥻',
    tagline: 'Seamless Curved Bust Seam with Cotton Inner Lining',
    riseOrCollar: 'Boat, Sweetheart or Deep U-Neck (14"–15" length)',
    hemOrSleeve: 'Elbow-Length or Sleeveless',
    fabricRecommendation: 'Raw Silk / Cotton Silk with 100% Pure Cotton Lining',
    bestFor: 'All bust sizes needing structured support without dart puckering',
    requiredMeasurements: ['Full Bust (inches)', 'Underbust (inches)', 'Shoulder (inches)'],
    buyingGuideOnline: 'Check exact Bust & Waist inches in size chart (avoid generic S/M/L).',
    buyingGuideOffline: 'Inhale deeply with back hooks fastened—hooks must not gap.',
    trialRoomChecks: [
      'Armhole Pinch: Raise arms—no digging into front or rear armpit crease.',
      'Back Hook Alignment: Zero horizontal gaping between hooks.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Blouse Size ${s.chestInches} (Shoulder ${s.shoulderInches}")`,
      fitInstruction: `Match ${s.chestInches}" full bust and ${s.waistInches}" underbust/waist for a tailored fit.`
    })
  },

  // ==================== CHUDITHAR & KURTIS (FEMALE) ====================
  {
    id: 'chudithar-kurti-palazzo',
    type: 'CHUDITHAR',
    genderScope: 'FEMALE',
    name: 'Straight Kurti & Palazzo Set (Trends / Zudio / Pantaloons)',
    emoji: '👗',
    tagline: 'Calf-Length Printed/Embroidered Kurti with Breezy Palazzo',
    riseOrCollar: 'Mandarin / V-Neck Kurti + Elasticated Palazzo Waist',
    hemOrSleeve: 'Side-Slit Kurti + Wide 20" Palazzo Hem',
    fabricRecommendation: '100% Pure Cotton, Modal or Liva Viscose',
    bestFor: 'Daily office wear, college & Indian summer comfort',
    requiredMeasurements: ['Bust / Chest (inches)', 'Hip (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Rayon/Viscose palazzos shrink ~1" in length on first wash—do not hem short initially.',
    buyingGuideOffline: 'Verify side slits start at hip bone without exposing skin when sitting.',
    trialRoomChecks: [
      'Bust Ease: At least 1" pinchable ease across bustline.',
      'Palazzo Sit Test: Sit on chair to confirm crotch depth does not pull.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Kurti ${s.shirtTag} (Bust ${s.chestInches}", Hip ${s.hipInches}")`,
      fitInstruction: `Pick size matching ${s.chestInches}" bust and ${s.hipInches}" hip with ${s.inseamInches}" palazzo length.`
    })
  },
  {
    id: 'chudithar-anarkali',
    type: 'CHUDITHAR',
    genderScope: 'FEMALE',
    name: 'Floor-Length Anarkali & Sharara Suit (Pantaloons / Trends)',
    emoji: '👗',
    tagline: 'Fitted Bodice with 16–32 Panel Festive Umbrella Flare',
    riseOrCollar: 'Fitted Yoke & High Waist',
    hemOrSleeve: '360° Flared Skirt + Churidar / Dupatta',
    fabricRecommendation: 'Georgette, Chanderi Silk or Cotton Blend with Cotton Lining',
    bestFor: 'Festivals, receptions & family functions',
    requiredMeasurements: ['Bust (inches)', 'Natural Waist (inches)', 'Height (cm)'],
    buyingGuideOnline: 'Check inner lining material—pure cotton lining prevents heat buildup.',
    buyingGuideOffline: 'Take a deep breath while zipped to confirm bodice comfort.',
    trialRoomChecks: [
      'Bodice Inhale Test: Zero horizontal tension across bust.',
      'Hem Clearance: Ensure floor-length flare clears footwear by 0.5".'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Anarkali ${s.shirtTag} (Bust ${s.chestInches}", Waist ${s.waistInches}")`,
      fitInstruction: `Fit to ${s.chestInches}" bust and ${s.waistInches}" waist; height ${s.heightCm} cm determines heel height.`
    })
  },

  // ==================== TRADITIONAL & FESTIVE (RAMRAJ / TRENDS) ====================
  {
    id: 'trad-ramraj-veshti',
    type: 'TRADITIONAL',
    genderScope: 'MALE',
    name: 'Ramraj Double Muzham Cotton / Silk Veshti & Shirt',
    emoji: '🪔',
    tagline: '4-Meter Traditional Wrap with Zari Border or Velcro Readymade Dhoti',
    riseOrCollar: 'Double Veshti (8 Muzham / 4m) or Velcro Waist (28"–42")',
    hemOrSleeve: 'Ankle-Length Gold Kasavu / Mayilkan Border',
    fabricRecommendation: '100% Pure Combed Cotton or Pure Art/Mulberry Silk',
    bestFor: 'Temple visits, Pongal, Diwali, weddings & family ceremonies',
    requiredMeasurements: ['Waist (inches)', 'Chest (inches) for Matching Silk Shirt', 'Collar (inches)'],
    buyingGuideOnline: 'For weddings, choose Double-Layer Cotton or Silk so fabric is non-transparent.',
    buyingGuideOffline: 'Check matching shirt collar & chest; for boys/quick wear, pick Velcro Pocket Dhoti.',
    trialRoomChecks: [
      'Border Symmetry: Gold zari border aligns evenly along outer fold.',
      'Waist Security: Use inner adjustable dhoti belt or velcro wrap for slip-proof comfort.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `4m Double Veshti (Velcro Waist ${s.waistInches}") + Shirt Size ${s.shirtTag}`,
      fitInstruction: `Pair standard 4m Double Veshti (or Velcro Waist ${s.waistInches}") with Shirt Size ${s.shirtTag} (Collar ${s.collarInches}").`
    })
  },
  {
    id: 'trad-ramraj-kurta-pyjama',
    type: 'TRADITIONAL',
    genderScope: 'MALE',
    name: 'Ethnic Kurta Pyjama & Nehru Jacket Set (Ramraj / Pantaloons)',
    emoji: '🪔',
    tagline: 'Mandarin Collar Knee-Length Kurta with Churidar or Straight Pyjama',
    riseOrCollar: 'Mandarin Band Collar with Concealed Placket',
    hemOrSleeve: 'Side-Slit Knee-Length Kurta',
    fabricRecommendation: 'Cotton Silk Jacquard or Pure Linen Cotton',
    bestFor: 'Festivals, sangeet, puja & family gatherings',
    requiredMeasurements: ['Chest (inches)', 'Shoulder (inches)', 'Waist (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Kurta chest is usually 2"–3" looser than formal shirts for airy drape.',
    buyingGuideOffline: 'Sit down in kurta to check side slits and pyjama thigh comfort.',
    trialRoomChecks: [
      'Collar Comfort: Mandarin band must not rub neck when buttoned.',
      'Shoulder Seam: Sits cleanly on shoulder bone for Nehru jacket layering.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Kurta ${s.shirtTag} (Chest ${s.chestInches}") + Pyjama Waist ${s.waistInches}"`,
      fitInstruction: `Choose Kurta ${s.shirtTag} with ${s.waistInches}" drawstring pyjama (${s.inseamInches}" inseam).`
    })
  },
  {
    id: 'trad-pattu-pavadai',
    type: 'TRADITIONAL',
    genderScope: 'FEMALE',
    name: 'Pattu Pavadai & Langa Voni Set',
    emoji: '🪔',
    tagline: 'Traditional Pleated Silk Skirt with Zari Border & Soft Lined Blouse',
    riseOrCollar: 'High-Waist Drawstring Skirt + Fitted Blouse',
    hemOrSleeve: 'Ankle-Length Pleated Flare with Temple Border',
    fabricRecommendation: 'Kanchi Pattu / Art Silk with 100% Soft Cotton Inner Lining',
    bestFor: 'Festivals, temple ceremonies & weddings',
    requiredMeasurements: ['Waist (inches)', 'Bust / Chest (inches)', 'Height (cm)'],
    buyingGuideOnline: 'Look for 1.5"–2" internal folding tuck hem in skirt for growth allowance.',
    buyingGuideOffline: 'Feel inner lining over zari border to ensure zero skin irritation.',
    trialRoomChecks: [
      'Lining Softness: Zari threads must be completely covered by cotton lining.',
      'Skirt Length: Sits 1" above ankle to prevent tripping.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Waist ${s.waistInches}" Skirt + Blouse ${s.chestInches}" (Height ${s.heightCm} cm)`,
      fitInstruction: `Match ${s.waistInches}" waist tie and ${s.heightCm} cm length.`
    })
  },

  // ==================== DECATHLON SPORTS & OUTDOOR ====================
  {
    id: 'decathlon-quechua-jacket',
    type: 'DECATHLON',
    name: 'Decathlon Quechua MH100 Waterproof Trekking Jacket',
    emoji: '🏕️',
    tagline: '2-Layer Waterproof Breathable Shell with Underarm Vents',
    riseOrCollar: 'High Storm Collar + Adjustable Hood',
    hemOrSleeve: 'Velcro Storm Cuffs + Drop-Tail Hem',
    fabricRecommendation: '100% Polyester with 5,000mm Waterproof Coating',
    bestFor: 'Monsoon travel, hill stations, trekking & bike commutes',
    requiredMeasurements: ['Chest (inches) + 2" layering allowance', 'Shoulder (inches)', 'Height (cm)'],
    buyingGuideOnline: 'Decathlon European sizing runs slightly snug—if wearing a fleece underneath, size up 1.',
    buyingGuideOffline: 'Try over a hoodie or sweatshirt in-store to confirm elbow & shoulder articulation.',
    trialRoomChecks: [
      'Layering Room: Zip fully over a mid-layer fleece; chest must not bind.',
      'Hood Turn: Turn head left/right—hood should follow head without blocking side vision.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Decathlon EU ${s.chestInches >= 41 ? 'XL (42–44)' : s.chestInches >= 38 ? 'L (40)' : 'M (38)'}`,
      fitInstruction: `For your ${s.chestInches}" chest & ${s.heightCm} cm height, pick ${s.chestInches >= 41 ? 'XL' : s.chestInches >= 38 ? 'L' : 'M'} so you can layer a fleece underneath.`
    })
  },
  {
    id: 'decathlon-domyos-track',
    type: 'DECATHLON',
    name: 'Decathlon Domyos Gym & Running Track Pants',
    emoji: '🏃',
    tagline: 'Lightweight Breathable Stretch Fabric with Zippered Pockets',
    riseOrCollar: 'Elasticated Drawstring Waist',
    hemOrSleeve: 'Tapered Ankle with Zip Cuff',
    fabricRecommendation: '87% Recycled Polyester + 13% Elastane',
    bestFor: 'Gym workouts, running, badminton & travel',
    requiredMeasurements: ['Waist (inches)', 'Inseam (inches)'],
    buyingGuideOnline: 'Check Decathlon India EU waist chart (S=29-30, M=31-32, L=33-35, XL=36-38).',
    buyingGuideOffline: 'Perform 5 deep lunges—fabric should stretch without pulling down rear waist.',
    trialRoomChecks: [
      'Zipper Pocket Check: Phone fits securely without bouncing while jogging.',
      'Calf Taper: Stretches smoothly over calves.'
    ],
    computePersonalRecommendation: (s) => ({
      recommendedSize: `Decathlon ${s.waistInches <= 30 ? 'S (30")' : s.waistInches <= 32 ? 'M (32")' : s.waistInches <= 35 ? 'L (34")' : 'XL (36"+)'}`,
      fitInstruction: `Matched to your ${s.waistInches}" waist & ${s.inseamInches}" inseam.`
    })
  }
];

export function getSampleImageForStyle(style: ClothingStyleGuide): string {
  if (style.sampleImage) return style.sampleImage;
  const id = style.id;
  if (id.includes('bootcut')) return '/images/styles/bootcut-jeans.jpg';
  if (id.includes('mom-fit') || id.includes('wide-palazzo')) return '/images/styles/womens-mom-jeans.jpg';
  if (id.includes('formal-trousers') || id.includes('chinos') || id.includes('oxford') || id.includes('linen')) {
    return '/images/styles/mens-oxford-shirt.jpg';
  }
  if (id.includes('polo') || id.includes('henley')) return '/images/styles/polo-crewneck.jpg';
  if (id.includes('oversized')) return '/images/styles/oversized-tee.jpg';
  if (id.includes('dryfit') || id.includes('decathlon') || id.includes('track')) {
    return '/images/styles/decathlon-trek.jpg';
  }
  if (id.includes('saree')) return '/images/styles/womens-saree.jpg';
  if (id.includes('chudithar')) return '/images/styles/kurti-palazzo.jpg';
  if (id.includes('pattu-pavadai')) return '/images/styles/womens-saree.jpg';
  if (id.includes('trad')) return '/images/styles/traditional-kurta.jpg';
  if (style.type === 'PANTS') return '/images/styles/straight-jeans.jpg';
  if (style.type === 'SHIRTS') return '/images/styles/mens-oxford-shirt.jpg';
  if (style.type === 'TSHIRTS') return '/images/styles/polo-crewneck.jpg';
  if (style.type === 'SAREES') return '/images/styles/womens-saree.jpg';
  if (style.type === 'CHUDITHAR') return '/images/styles/kurti-palazzo.jpg';
  if (style.type === 'DECATHLON') return '/images/styles/decathlon-trek.jpg';
  return '/images/styles/traditional-kurta.jpg';
}

export function getClothingTypesForViewer(
  viewerGender?: 'MALE' | 'FEMALE' | 'OTHER',
  isAdmin?: boolean
) {
  if (isAdmin || !viewerGender || viewerGender === 'OTHER') {
    return CLOTHING_TYPES;
  }
  return CLOTHING_TYPES.filter(
    (t) => t.genderScope === 'ALL' || t.genderScope === viewerGender
  );
}

export function getStylesForViewer(
  type: ClothingTypeKey,
  viewerGender?: 'MALE' | 'FEMALE' | 'OTHER',
  isAdmin?: boolean
) {
  return INDIAN_CLOTHING_STYLES.filter((s) => {
    if (s.type !== type) return false;
    if (isAdmin || !viewerGender || viewerGender === 'OTHER') return true;
    const scope = s.genderScope || 'ALL';
    return scope === 'ALL' || scope === viewerGender;
  });
}
