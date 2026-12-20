'use client';

import React, { useEffect, useState } from 'react';
import { VaultItem } from '@family-vault/shared';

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

interface InnerwearStyleCard {
  id: string;
  group: 'BRAS' | 'CAMISOLES_BRIEFS';
  name: string;
  image: string;
  coverage: string;
  brands: string;
  idealFor: string;
  buyingTip: string;
}

const WOMENS_INNERWEAR_STYLES: InnerwearStyleCard[] = [
  {
    id: 'bra-full-coverage',
    group: 'BRAS',
    name: 'Full Coverage Everyday Bra',
    image: '/images/styles/bra-full-coverage.svg',
    coverage: 'Full Cup Coverage • Broad Side Wings',
    brands: 'Jockey, Enamor, Marks & Spencer, Zudio',
    idealFor: 'Everyday office wear, kurtis, sarees & heavier busts',
    buyingTip: 'Two fingers should fit comfortably under the back band; center gore must sit flat against sternum.'
  },
  {
    id: 'bra-tshirt',
    group: 'BRAS',
    name: 'Seamless T-Shirt Bra',
    image: '/images/styles/bra-tshirt.svg',
    coverage: 'Smooth Molded Foam Cups • Zero Show-Through',
    brands: 'Jockey, Van Heusen, Triumph, Amante',
    idealFor: 'Fitted cotton tees, formal shirts & thin fabrics',
    buyingTip: 'Look for breathable spacer foam cups for humid Indian summers.'
  },
  {
    id: 'bra-demi',
    group: 'BRAS',
    name: 'Demi / Balconette Bra',
    image: '/images/styles/bra-demi.svg',
    coverage: 'Half Cup • Wide-Set Straps',
    brands: 'Enamor, Amante, Marks & Spencer',
    idealFor: 'Square-neck, boat-neck, sweetheart tops & party blouses',
    buyingTip: 'Ideal for petite or rounded shapes where full-cup top edges tend to gap.'
  },
  {
    id: 'bra-sports',
    group: 'BRAS',
    name: 'High-Impact Sports Bra',
    image: '/images/styles/bra-sports.svg',
    coverage: 'Compression + Racerback Encapsulation',
    brands: 'Decathlon Kalenji/Domyos, Jockey Move, Nike',
    idealFor: 'Running, gym, badminton, aerobics & yoga',
    buyingTip: 'Perform a 10-second jump test in the trial room—zero bounce and breathable mesh back.'
  },
  {
    id: 'bra-wireless',
    group: 'BRAS',
    name: 'Wireless Comfort Bralette',
    image: '/images/styles/bra-wireless.svg',
    coverage: 'Wire-Free Soft Band • Gentle Support',
    brands: 'Jockey, Zudio, Van Heusen, Amazon',
    idealFor: 'Home wear, travel, pregnancy & sleeping comfort',
    buyingTip: 'Choose wide rib underbands (1.5"+) so band does not roll up when sitting.'
  },
  {
    id: 'womens-camisole',
    group: 'CAMISOLES_BRIEFS',
    name: 'Super-Combed Cotton Camisoles & Slips',
    image: '/images/styles/womens-camisole.svg',
    coverage: 'Adjustable Straps • Breathable Cotton',
    brands: 'Jockey, Twin Birds, Enamor, Amazon',
    idealFor: 'Layering under kurtis, sheer tops & office shirts',
    buyingTip: 'Pick 95% Combed Cotton + 5% Elastane for zero static cling.'
  },
  {
    id: 'womens-briefs',
    group: 'CAMISOLES_BRIEFS',
    name: 'Hipster, Bikini & High-Waist Cotton Briefs',
    image: '/images/styles/womens-briefs.svg',
    coverage: 'Soft Anti-Roll Waistband • Tagless',
    brands: 'Jockey, Van Heusen, Enamor, Zudio',
    idealFor: 'Daily wear, saree petticoats & high-rise jeans',
    buyingTip: 'Match Hip measurement in inches (S=34-36", M=36-38", L=38-40", XL=40-42").'
  }
];

function calculateBraSize(underbust: number, bust: number) {
  const rounded = Math.round(underbust);
  const band = rounded % 2 === 0 ? rounded : rounded + 1;
  const diff = Math.max(0, Math.round(bust - band));
  const cups = ['AA', 'A', 'B', 'C', 'D', 'DD/E', 'F', 'FF'];
  const cup = cups[Math.min(diff, cups.length - 1)] || 'B';
  const sisterUp = `${band + 2}${cups[Math.max(0, diff - 1)]}`;
  const sisterDown = band >= 30 ? `${band - 2}${cups[Math.min(cups.length - 1, diff + 1)]}` : '';
  return {
    size: `${band}${cup}`,
    sisters: sisterDown ? `${sisterUp} or ${sisterDown}` : sisterUp
  };
}

export default function WomensIntimatesView({
  activeSubcategory,
  items,
  onSaveToVault,
  onDeleteItem,
  onEditItem,
  onUploadProof,
  onDownloadProof
}: Props) {
  const [underbust, setUnderbust] = useState(31.5);
  const [bust, setBust] = useState(36.0);
  const [selectedStyle, setSelectedStyle] = useState<InnerwearStyleCard | null>(null);
  const [notice, setNotice] = useState('');
  const [showGuides, setShowGuides] = useState(items.length === 0);

  useEffect(() => {
    setSelectedStyle(null);
  }, [activeSubcategory]);

  const isCamisoleBriefs = /camisole|slip|brief/i.test(activeSubcategory);
  const filteredStyles = WOMENS_INNERWEAR_STYLES.filter(
    (st) => st.group === (isCamisoleBriefs ? 'CAMISOLES_BRIEFS' : 'BRAS')
  );

  const calc = calculateBraSize(underbust, bust);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Saved Records FIRST */}
      {items.length > 0 && (
        <div style={{ display: 'grid', gap: 10 }}>
          <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>My Saved Innerwear Records ({items.length})</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {items.map((item) => (
              <div
                key={item.id}
                className="card"
                onClick={() => onEditItem?.(item)}
                style={{ padding: 14, display: 'grid', gap: 8, cursor: onEditItem ? 'pointer' : 'default' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <strong style={{ fontSize: 13 }}>{item.title}</strong>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                    {onEditItem && (
                      <button className="btn btn-secondary" style={{ padding: '3px 8px', fontSize: 10 }} onClick={() => onEditItem(item)}>
                        ✏️ Edit
                      </button>
                    )}
                    <button className="btn btn-danger" style={{ padding: '3px 8px', fontSize: 10 }} onClick={() => void onDeleteItem(item.id)}>
                      Delete
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                  <span style={{ fontSize: 11 }}>📎 Proofs ({item.attachments.length})</span>
                  <label className="btn btn-secondary" style={{ padding: '3px 8px', fontSize: 10 }}>
                    + Upload
                    <input type="file" style={{ display: 'none' }} onChange={(e) => void onUploadProof(item.id, e.target.files?.[0] || null)} />
                  </label>
                </div>
                {item.attachments.map((att) => (
                  <div key={att.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, background: '#eff6ff', padding: '4px 8px', borderRadius: 6 }}>
                    <span>🔒 {att.fileName}</span>
                    <button className="btn btn-primary" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => void onDownloadProof(att.id, att.fileName)}>
                      View
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ fontSize: 12, fontWeight: 700 }}
          onClick={() => setShowGuides((v) => !v)}
        >
          {showGuides ? '▲ Hide Innerwear Size Guide & Styles' : `📖 Show Innerwear Size Guide & Styles (${filteredStyles.length})`}
        </button>
      </div>

      {showGuides && (
        <>
      {!isCamisoleBriefs ? (
        /* Interactive Bra Sizing Calculator */
        <div
          className="card"
          style={{
            padding: 18,
            background: 'linear-gradient(135deg, #fdf2f8 0%, #f5f3ff 100%)',
            borderColor: '#fbcfe8',
            display: 'grid',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: '#831843' }}>
                📐 Interactive Bra &amp; Innerwear Size Calculator
              </div>
              <div style={{ fontSize: 12, color: '#6b21a8' }}>
                Adjust your Underbust &amp; Full Bust measurements to find your exact size &amp; sister sizes
              </div>
            </div>
            <div style={{ background: '#ffffff', padding: '8px 14px', borderRadius: 12, border: '1px solid #f9a8d4', textAlign: 'right' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#9d174d', textTransform: 'uppercase' }}>
                Calculated Fit Size
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#be185d' }}>{calc.size}</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>Sister Sizes: {calc.sisters}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                <span>1. Underbust (in):</span>
                <span>{underbust.toFixed(1)}&quot;</span>
              </div>
              <input
                type="range"
                min={26}
                max={44}
                step={0.5}
                value={underbust}
                onChange={(e) => setUnderbust(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                <span>2. Full Bust (in):</span>
                <span>{bust.toFixed(1)}&quot;</span>
              </div>
              <input
                type="range"
                min={28}
                max={50}
                step={0.5}
                value={bust}
                onChange={(e) => setBust(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          </div>
        </div>
      ) : (
        /* Hip & Waist Size Guide for Camisoles, Slips & Briefs */
        <div
          className="card"
          style={{
            padding: 18,
            background: 'linear-gradient(135deg, #ecfdf5 0%, #eff6ff 100%)',
            borderColor: '#a7f3d0',
            display: 'grid',
            gap: 10
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 15, color: '#065f46' }}>
            📏 Hip &amp; Waist Size Guide (Camisoles, Slips &amp; Briefs)
          </div>
          <div style={{ fontSize: 12, color: '#047857' }}>
            Measure around the fullest part of your hips (for briefs) and bust (for camisoles/slips).
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
            {[
              { sz: 'S', hip: '34-36"', bust: '32-34"' },
              { sz: 'M', hip: '36-38"', bust: '34-36"' },
              { sz: 'L', hip: '38-40"', bust: '36-38"' },
              { sz: 'XL', hip: '40-42"', bust: '38-40"' },
              { sz: 'XXL', hip: '42-45"', bust: '40-43"' }
            ].map((row) => (
              <div key={row.sz} style={{ background: '#ffffff', padding: '8px 10px', borderRadius: 10, border: '1px solid #d1fae5', fontSize: 11 }}>
                <div style={{ fontWeight: 800, color: '#065f46', fontSize: 13 }}>{row.sz}</div>
                <div style={{ color: '#374151' }}>Hip: {row.hip}</div>
                <div style={{ color: '#6b7280' }}>Bust: {row.bust}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {notice && (
        <div style={{ padding: '8px 12px', background: '#dcfce7', color: '#166534', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
          ✓ {notice}
        </div>
      )}

      {/* Filtered Women's Innerwear Categories & Styles with Sample Images */}
      {!selectedStyle ? (
        <div>
          <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
            {isCamisoleBriefs
              ? `Women's Camisoles, Slips & Briefs (${filteredStyles.length})`
              : `Women's Everyday, T-Shirt & Sports Bras (${filteredStyles.length})`}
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
                <div style={{ fontSize: 11, color: '#9d174d', fontWeight: 700 }}>{st.coverage}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Brands: {st.brands}</div>
                <button className="btn btn-primary" style={{ width: '100%' }}>
                  View Sample &amp; Fit Guide →
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 20, display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => setSelectedStyle(null)}>
              ← All Innerwear Styles
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                void onSaveToVault(
                  `${selectedStyle.name} (${calc.size})`,
                  { size: calc.size, sisterSizes: calc.sisters, coverage: selectedStyle.coverage },
                  selectedStyle.buyingTip
                );
                setNotice(`Saved ${selectedStyle.name} (${calc.size}) to your encrypted vault.`);
              }}
            >
              ★ Save {calc.size} to Vault
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'center' }}>
            <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #cbd5e1', background: '#f8fafc' }}>
              <img
                src={selectedStyle.image}
                alt={selectedStyle.name}
                style={{ width: '100%', maxHeight: 340, objectFit: 'contain', display: 'block' }}
              />
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{selectedStyle.name}</h3>
              <div style={{ fontSize: 12, color: '#9d174d', fontWeight: 700 }}>{selectedStyle.coverage}</div>
              <div style={{ background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: 10, padding: 10, fontSize: 13 }}>
                <strong>Your Calculated Size:</strong> {calc.size} (Sister: {calc.sisters})
              </div>
              <div style={{ fontSize: 12, color: '#334155' }}>
                <strong>Ideal For:</strong> {selectedStyle.idealFor}
              </div>
              <div style={{ fontSize: 12, color: '#334155' }}>
                <strong>Recommended Brands:</strong> {selectedStyle.brands}
              </div>
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: 10, fontSize: 12, color: '#78350f' }}>
                <strong>🛍️ Buying &amp; Fit Tip:</strong> {selectedStyle.buyingTip}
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
