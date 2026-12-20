'use client';

import React, { useEffect, useState } from 'react';
import { VaultItem } from '@family-vault/shared';

type FootwearGroup =
  | 'HEELS'
  | 'RUNNING'
  | 'ETHNIC'
  | 'SCHOOL'
  | 'FORMAL'
  | 'SANDALS'
  | 'CASUAL';

interface Props {
  activeSubcategory: string;
  items: VaultItem[];
  onSaveToVault: (
    title: string,
    attributes: Record<string, string | number | boolean>,
    notes: string
  ) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onEditItem?: (item: VaultItem) => void;
  onUploadProof: (itemId: string, file: File | null) => Promise<void>;
  onDownloadProof: (attId: string, fileName: string) => Promise<void>;
}

interface FootwearStyleCard {
  id: string;
  group: FootwearGroup;
  name: string;
  image: string;
  spec: string;
  brands: string;
  idealFor: string;
  buyingTip: string;
  trialChecks: string[];
}

const FOOTWEAR_STYLES: FootwearStyleCard[] = [
  // HEELS, WEDGES & BALLERINAS
  {
    id: 'heel-block-pumps',
    group: 'HEELS',
    name: 'Block Heels & Court Pumps (2"–3")',
    image: '/images/styles/womens-heels.svg',
    spec: 'Wide Weight-Distributing Heel • Cushioned Forefoot Pad',
    brands: 'Metro, Mochi, Bata, Catwalk, Zudio',
    idealFor: 'Office presentations, sarees, receptions & all-day standing',
    buyingTip: 'Pick a 2"–2.5" block heel over stilettos for 3x better stability on Indian roads & marble floors.',
    trialChecks: [
      'Heel Slip Check: Back counter grips heel securely without chafing Achilles.',
      'Forefoot Pad: Ball of foot feels cushioned without toes sliding forward.'
    ]
  },
  {
    id: 'heel-platform-wedges',
    group: 'HEELS',
    name: 'Platform Wedges & Ethnic Wedges',
    image: '/images/styles/footwear-wedges.svg',
    spec: 'Continuous Arch Support • 0.75" Front Platform Reduces Steepness',
    brands: 'Inc.5, Bata, Metro, Tresmode, Amazon',
    idealFor: 'Sarees, floor-length Anarkalis, festive functions & outdoor lawns',
    buyingTip: 'Wedges never sink into grass or outdoor wedding lawns; check ankle strap buckle adjustability.',
    trialChecks: [
      'Pitch Comfort: Difference between heel height and front platform should feel natural.',
      'Toe Clearance: Toes stay inside footbed edge when standing.'
    ]
  },
  {
    id: 'heel-cushioned-ballerinas',
    group: 'HEELS',
    name: 'Cushioned Ballerinas, Loafers & Mules',
    image: '/images/styles/footwear-ballerinas.svg',
    spec: 'Memory-Foam Insole • Zero-Pinch Rounded / Almond Toe Box',
    brands: 'Bata Comfit, Skechers, Zudio, H&M, Westside',
    idealFor: 'Daily office commute, kurtis, cigarette pants & travel',
    buyingTip: 'Avoid flat paper-thin soles; choose 1 cm cushioned rubber outsole with arch padding.',
    trialChecks: [
      'Toe Pinch Test: Wiggle all five toes freely inside the toe box.',
      'Flex Point: Sole bends smoothly at the ball of the foot.'
    ]
  },

  // RUNNING & SPORTS SHOES
  {
    id: 'run-road-cushioned',
    group: 'RUNNING',
    name: 'Cushioned Road Running Shoes (Kiprun / Skechers)',
    image: '/images/styles/running-shoes.svg',
    spec: 'EVA / Nitrogen Foam Midsole • Breathable Engineered Mesh',
    brands: 'Decathlon Kiprun/Kalenji, Skechers, ASICS, Nike, Adidas',
    idealFor: '5K/10K road running, brisk morning walks & treadmill',
    buyingTip: 'Always leave 1.0 cm (one thumb width) in front of longest toe to prevent black toenails on long runs.',
    trialChecks: [
      'Thumb-Width Rule: Press toe box while standing—1 cm space ahead of longest toe.',
      'Arch Lock: Midfoot laces hold snug without pinching instep.'
    ]
  },
  {
    id: 'run-trail-trek',
    group: 'RUNNING',
    name: 'Outdoor Trail & Trekking Shoes (Quechua / Woodland)',
    image: '/images/styles/footwear-trail.svg',
    spec: '4mm–5mm Deep Lug Grip • Reinforced Toe Bumper & Water-Repellent Upper',
    brands: 'Decathlon Quechua, Salomon, Columbia, Wildcraft',
    idealFor: 'Monsoon walks, hill treks, gravel trails & wet stone steps',
    buyingTip: 'Try with thicker trekking socks; check heel-lock lacing so toes do not jam on downhill slopes.',
    trialChecks: [
      'Downhill Slope Test: Walk down an incline—toes must not hit front cap.',
      'Wet-Grip Sole: Deep rubber lugs bend without stiffness.'
    ]
  },
  {
    id: 'run-court-gym',
    group: 'RUNNING',
    name: 'Court, Badminton & Gym Cross-Training Shoes',
    image: '/images/styles/footwear-court.svg',
    spec: 'Non-Marking Gum Rubber Sole • Lateral Sidewall Stability',
    brands: 'Decathlon Artengo/Domyos, Yonex, Li-Ning, Puma, Reebok',
    idealFor: 'Badminton courts, indoor gym squats, HIIT & lateral agility',
    buyingTip: 'Do NOT wear tall running shoes for badminton or heavy squats—flat non-marking soles prevent ankle roll.',
    trialChecks: [
      'Side-Step Stability: Perform lateral lunge—foot stays planted inside sole edge.',
      'Non-Marking Sole: Gum or light rubber outsole approved for indoor wooden courts.'
    ]
  },

  // ETHNIC KOLHAPURIS & JUTTIS
  {
    id: 'ethnic-kolhapuri',
    group: 'ETHNIC',
    name: 'Handcrafted Leather Kolhapuri Chappals',
    image: '/images/styles/footwear-kolhapuri.svg',
    spec: 'Vegetable-Tanned Leather • Braided Toe Ring & Flat/Low Heel',
    brands: 'Korakari, Bata, Metro, Fabindia, Local Artisans',
    idealFor: 'Kurtis, palazzos, Ramraj veshtis, kurtas & ethnic daytime wear',
    buyingTip: 'Pure leather Kolhapuris soften and mold to your foot in 3–4 wears; apply coconut oil on straps before first wear.',
    trialChecks: [
      'Toe-Loop Comfort: Braided toe ring does not pinch when walking.',
      'Footbed Width: Forefoot stays fully on sole without overhanging sides.'
    ]
  },
  {
    id: 'ethnic-punjabi-jutti',
    group: 'ETHNIC',
    name: 'Embroidered Punjabi Juttis & Mojaris',
    image: '/images/styles/ethnic-juttis.svg',
    spec: 'Double-Cushioned Sole • Zari / Mirror / Thread Work Upper',
    brands: 'Fizzy Goblet, Needledust, Metro, Mochi, Amazon',
    idealFor: 'Weddings, Diwali, Anarkalis, sarees & festive sherwanis',
    buyingTip: 'Juttis have no left/right initially and mold to your foot—pick double-padded insoles for 6+ hour weddings.',
    trialChecks: [
      'Heel Bite Check: Press back seam—look for soft suede/leather heel tab.',
      'Insole Cushion: Double-foam padding under heel and arch.'
    ]
  },

  // SCHOOL SHOES
  {
    id: 'school-black-velcro',
    group: 'SCHOOL',
    name: 'Velcro Strap Black School Shoes (Primary Classes 1–5)',
    image: '/images/styles/school-shoes.svg',
    spec: 'Easy Dual-Velcro Straps • Padded Ankle Collar & Anti-Skid TPR Sole',
    brands: 'Bata Bubblegummers, Liberty, Action, Paragon, Campus',
    idealFor: 'Daily primary school wear, fast morning dressing & playground',
    buyingTip: 'Buy 0.8–1.0 cm longer than current foot length for 6–9 months of school-year growth.',
    trialChecks: [
      'Velcro Overlap: Strap closes cleanly with at least 75% hook-and-loop contact.',
      'Sole Grip: Non-slip tread grooves for wet school corridors.'
    ]
  },
  {
    id: 'school-laceup-formal',
    group: 'SCHOOL',
    name: 'Lace-Up Formal Black School Shoes (Classes 6–12)',
    image: '/images/styles/school-laceup.svg',
    spec: '4-Eyelet Derby Lacing • Breathable Mesh Lining & Scuff-Guard Toe',
    brands: 'Bata, Liberty Warrior, Lancer, Campus, Amazon',
    idealFor: 'Middle & high school daily uniform with trousers or pleated skirts',
    buyingTip: 'Look for removable cushioned insoles so shoes can be aired out daily.',
    trialChecks: [
      'Sock Fit Test: Try on with thick white/navy school cotton socks.',
      'Ankle Collar: Softly padded rim prevents shoe bites.'
    ]
  },
  {
    id: 'school-white-pt',
    group: 'SCHOOL',
    name: 'White Canvas / Mesh PT & Sports School Shoes',
    image: '/images/styles/school-pt.svg',
    spec: 'Washable White Upper • Lightweight Flexible Rubber Sole',
    brands: 'Bata Tennis, Liberty, Decathlon, Asian, Campus',
    idealFor: 'PT days, house uniform days, school athletics & march past',
    buyingTip: 'Machine-washable mesh or canvas with toe-cap reinforcement lasts the full term.',
    trialChecks: [
      'Jump & Sprint Test: Lightweight forefoot bends cleanly during PT drills.',
      'Easy Clean Surface: Smooth synthetic or washable canvas.'
    ]
  },

  // FORMAL LEATHER SHOES
  {
    id: 'formal-oxford-derby',
    group: 'FORMAL',
    name: 'Formal Leather Oxfords, Derbies & Loafers',
    image: '/images/styles/footwear-sample.jpg',
    spec: 'Full-Grain / Burnished Leather • Cushioned Ortholite Footbed',
    brands: 'Clarks, Hush Puppies, Louis Philippe, Woodland, Bata',
    idealFor: 'Office trousers, suits, interviews & formal weddings',
    buyingTip: 'Match belt leather color (Black or Dark Tan/Cognac) with formal shoes.',
    trialChecks: [
      'Evening Fit: Test in the evening with thin formal dress socks.',
      'Vamp Crease: Leather flexes smoothly without pinching toes.'
    ]
  },

  // SLIDES, SANDALS & FLIP-FLOPS
  {
    id: 'sandals-comfort-slides',
    group: 'SANDALS',
    name: 'Arch-Support Comfort Slides, Sandals & Floaters',
    image: '/images/styles/slides-sandals.jpg',
    spec: 'Contoured Footbed • Water-Resistant EVA / Velcro Straps',
    brands: 'Crocs, Birkenstock, Skechers, Sparx, Decathlon, Bata',
    idealFor: 'Monsoon errands, home wear, beach & casual weekend travel',
    buyingTip: 'Look for contoured arch support and textured anti-slip footbed for wet floors.',
    trialChecks: [
      'Strap Rub Check: Soft strap edges with zero chafing on top of foot.',
      'Heel Cup: Heel sits centered inside contoured rim.'
    ]
  },

  // CASUAL SNEAKERS
  {
    id: 'casual-everyday-sneakers',
    group: 'CASUAL',
    name: 'Everyday Low-Top Casual Sneakers',
    image: '/images/styles/casual-sneakers.svg',
    spec: 'Cup-Sole Rubber Base • Breathable Canvas or Faux-Leather Upper',
    brands: 'Puma, Adidas, Red Tape, Zudio, Converse, U.S. Polo Assn.',
    idealFor: 'Jeans, chinos, oversized tees & weekend outings',
    buyingTip: 'White or off-white low-top sneakers pair effortlessly with jeans, chinos, and kurtis.',
    trialChecks: [
      'Width Comfort: Sidewalls do not squeeze pinky toe.',
      'Insole Cushion: Removable foam insole for all-day walking.'
    ]
  }
];

function resolveFootwearGroup(subcategory: string): FootwearGroup {
  const low = subcategory.toLowerCase();
  if (low.includes('heel') || low.includes('wedge') || low.includes('ballerina')) return 'HEELS';
  if (low.includes('running') || low.includes('sport')) return 'RUNNING';
  if (low.includes('jutti') || low.includes('kolhapuri')) return 'ETHNIC';
  if (low.includes('school')) return 'SCHOOL';
  if (low.includes('formal') || low.includes('oxford') || low.includes('loafer')) return 'FORMAL';
  if (low.includes('slide') || low.includes('sandal') || low.includes('flip') || low.includes('slipper')) return 'SANDALS';
  return 'CASUAL';
}

function convertFootCmToSizes(cm: number) {
  if (cm < 21.5) {
    const ukKids = Math.max(8, Math.round((cm - 14.5) * 1.5));
    const eu = Math.round(cm * 1.5 + 2);
    return {
      uk: `UK ${ukKids}C (Kids)`,
      us: `US ${ukKids + 1}C`,
      eu: `EU ${eu}`,
      note: 'Kids sizing — allow 0.8–1.0 cm growth room ahead of longest toe.'
    };
  }
  const uk = Math.max(3, Math.min(12, Math.round((cm - 21.5) * 1.15 + 3)));
  const eu = Math.round(cm * 1.5 + 2.5);
  return {
    uk: `UK ${uk}`,
    us: `US ${uk + 1} (M) / ${uk + 2} (W)`,
    eu: `EU ${eu}`,
    note: 'Adult sizing — measure longest toe to heel while standing on paper.'
  };
}

export default function FootwearView({
  activeSubcategory,
  items,
  onSaveToVault,
  onDeleteItem,
  onEditItem,
  onUploadProof,
  onDownloadProof
}: Props) {
  const [footCm, setFootCm] = useState(25.5);
  const [selectedStyle, setSelectedStyle] = useState<FootwearStyleCard | null>(null);
  const [notice, setNotice] = useState('');
  const [showGuides, setShowGuides] = useState(items.length === 0);

  useEffect(() => {
    setSelectedStyle(null);
  }, [activeSubcategory]);

  const activeGroup = resolveFootwearGroup(activeSubcategory);
  const filteredStyles = FOOTWEAR_STYLES.filter((s) => s.group === activeGroup);
  const sizeInfo = convertFootCmToSizes(footCm);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Saved Footwear Records FIRST for fast everyday access */}
      {items.length > 0 && (
        <div className="card" style={{ padding: 16, display: 'grid', gap: 10 }}>
          <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>My Saved {activeSubcategory} Records ({items.length})</h4>
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => onEditItem?.(item)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', flexWrap: 'wrap', cursor: onEditItem ? 'pointer' : 'default' }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{item.title}</div>
                {item.notes && <div style={{ fontSize: 11, color: '#64748b' }}>{item.notes}</div>}
                {item.attachments.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }} onClick={(e) => e.stopPropagation()}>
                    {item.attachments.map((att) => (
                      <button
                        key={att.id}
                        className="btn btn-secondary"
                        style={{ padding: '2px 8px', fontSize: 11 }}
                        onClick={() => onDownloadProof(att.id, att.fileName)}
                      >
                        📎 {att.fileName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                {onEditItem && (
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: 11 }}
                    onClick={() => onEditItem(item)}
                  >
                    ✏️ Edit
                  </button>
                )}
                <label className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 11, cursor: 'pointer' }}>
                  + Proof
                  <input
                    type="file"
                    style={{ display: 'none' }}
                    onChange={(e) => onUploadProof(item.id, e.target.files?.[0] ?? null)}
                  />
                </label>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '4px 10px', fontSize: 11, color: '#b91c1c' }}
                  onClick={() => onDeleteItem(item.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ fontSize: 12, fontWeight: 700 }}
          onClick={() => setShowGuides((v) => !v)}
        >
          {showGuides ? '▲ Hide Footwear Size Converter & Style Guides' : `📖 Show Footwear Size Converter & Style Guides (${filteredStyles.length})`}
        </button>
      </div>

      {showGuides && (
        <>
      {/* Interactive Foot Length -> UK / US / EU Size Converter */}
      <div
        className="card"
        style={{
          padding: 18,
          background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
          borderColor: '#bfdbfe',
          display: 'grid',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#1e3a8a' }}>
              👟 Interactive Foot Length → UK / US / EU Size Converter
            </div>
            <div style={{ fontSize: 12, color: '#1d4ed8' }}>
              Measure heel-to-longest-toe in cm (standing) + add 0.8 cm toe clearance
            </div>
          </div>
          <div style={{ background: '#ffffff', padding: '8px 14px', borderRadius: 12, border: '1px solid #93c5fd', textAlign: 'right' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#1d4ed8', textTransform: 'uppercase' }}>
              Recommended Size
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#0f172a' }}>
              {sizeInfo.uk} • {sizeInfo.eu}
            </div>
            <div style={{ fontSize: 11, color: '#475569' }}>{sizeInfo.us}</div>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
            <span>Foot Length (Heel to Longest Toe):</span>
            <span>{footCm.toFixed(1)} cm</span>
          </div>
          <input
            type="range"
            min={16.0}
            max={30.5}
            step={0.5}
            value={footCm}
            onChange={(e) => setFootCm(Number(e.target.value))}
            style={{ width: '100%' }}
          />
          <div style={{ fontSize: 11, color: '#334155', marginTop: 4 }}>{sizeInfo.note}</div>
        </div>
      </div>

      {notice && (
        <div style={{ padding: '8px 12px', background: '#dcfce7', color: '#166534', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
          ✓ {notice}
        </div>
      )}

      {!selectedStyle ? (
        <div>
          <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
            {activeSubcategory} ({filteredStyles.length})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
            {filteredStyles.map((st) => (
              <div
                key={st.id}
                onClick={() => setSelectedStyle(st)}
                className="card"
                style={{ padding: 14, cursor: 'pointer', display: 'grid', gap: 10 }}
              >
                <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid #e2e8f0', height: 210, background: '#f8fafc' }}>
                  <img
                    src={st.image}
                    alt={st.name}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                </div>
                <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>{st.name}</div>
                <div style={{ fontSize: 11, color: '#1d4ed8', fontWeight: 700 }}>{st.spec}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Brands: {st.brands}</div>
                <button className="btn btn-primary" style={{ padding: '8px 12px', fontSize: 12 }}>
                  View Sample &amp; Fit Guide →
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 20, display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => setSelectedStyle(null)}>
              ← Back to {activeSubcategory}
            </button>
            <button
              className="btn btn-primary"
              onClick={async () => {
                await onSaveToVault(
                  `${selectedStyle.name} (${sizeInfo.uk} / ${sizeInfo.eu})`,
                  {
                    style: selectedStyle.name,
                    recommendedSize: `${sizeInfo.uk} / ${sizeInfo.eu}`,
                    footLengthCm: footCm,
                    brands: selectedStyle.brands
                  },
                  `Foot Length: ${footCm.toFixed(1)} cm. Tip: ${selectedStyle.buyingTip}`
                );
                setNotice(`Saved "${selectedStyle.name}" (${sizeInfo.uk} / ${sizeInfo.eu}) to your Vault.`);
              }}
            >
              + Save This Style &amp; Size to Vault
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, alignItems: 'start' }}>
            <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #cbd5e1', background: '#f8fafc', maxHeight: 360 }}>
              <img
                src={selectedStyle.image}
                alt={selectedStyle.name}
                style={{ width: '100%', height: 320, objectFit: 'contain', display: 'block' }}
              />
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>{selectedStyle.name}</h3>
              <div style={{ fontSize: 13, color: '#1d4ed8', fontWeight: 700 }}>{selectedStyle.spec}</div>
              <div style={{ padding: 12, borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: 13 }}>
                <strong>Your Matched Size:</strong> {sizeInfo.uk} ({sizeInfo.eu}, {sizeInfo.us}) for {footCm.toFixed(1)} cm foot
              </div>
              <div style={{ fontSize: 13 }}><strong>Popular Indian Brands:</strong> {selectedStyle.brands}</div>
              <div style={{ fontSize: 13 }}><strong>Best For:</strong> {selectedStyle.idealFor}</div>
              <div style={{ fontSize: 13, padding: 12, borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <strong>✓ Buying Tip:</strong> {selectedStyle.buyingTip}
              </div>
              <div style={{ fontSize: 13, padding: 12, borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a' }}>
                <strong>🛍️ Trial Room Checklist:</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  {selectedStyle.trialChecks.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
