'use client';

import React, { useEffect, useState } from 'react';
import {
  CLOTHING_TYPES,
  ClothingStyleGuide,
  ClothingTypeKey,
  DEFAULT_PERSONAL_SIZES,
  getClothingTypesForViewer,
  getSampleImageForStyle,
  getStylesForViewer,
  PersonalClothingSizes,
  VaultItem
} from '@family-vault/shared';
import VirtualFitScanner from './VirtualFitScanner';

interface Props {
  token: string;
  items: VaultItem[];
  initialType?: ClothingTypeKey | null;
  viewerGender?: 'MALE' | 'FEMALE' | 'OTHER';
  userAge?: number;
  isAdmin?: boolean;
  onSaveStyleToVault: (
    title: string,
    attributes: Record<string, string | number | boolean>,
    notes: string
  ) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onEditItem?: (item: VaultItem) => void;
  onUploadProof: (itemId: string, file: File | null) => Promise<void>;
  onDownloadProof: (attId: string, fileName: string) => Promise<void>;
}

const SIZE_STORAGE_KEY = 'pfv_personal_clothing_sizes';

export default function ClothingWardrobeView({
  token,
  items,
  initialType = null,
  viewerGender,
  userAge,
  isAdmin,
  onSaveStyleToVault,
  onDeleteItem,
  onEditItem,
  onUploadProof,
  onDownloadProof
}: Props) {
  const [sizes, setSizes] = useState<PersonalClothingSizes>(DEFAULT_PERSONAL_SIZES);
  const [editingSizes, setEditingSizes] = useState(false);
  const [showGuideImage, setShowGuideImage] = useState(false);
  const [selectedType, setSelectedType] = useState<ClothingTypeKey | null>(initialType ?? null);
  const [selectedStyle, setSelectedStyle] = useState<ClothingStyleGuide | null>(null);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setSelectedType(initialType ?? null);
    setSelectedStyle(null);
  }, [initialType]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(SIZE_STORAGE_KEY);
      if (raw) {
        setSizes({ ...DEFAULT_PERSONAL_SIZES, ...(JSON.parse(raw) as Partial<PersonalClothingSizes>) });
      }
    } catch {
      // ignore invalid JSON
    }
  }, []);

  function saveSizes(e: React.FormEvent) {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SIZE_STORAGE_KEY, JSON.stringify(sizes));
    }
    setEditingSizes(false);
    setSavedNotice('Personal sizes saved and applied across all clothing styles.');
    setTimeout(() => setSavedNotice(''), 3000);
  }

  const visibleClothingTypes = getClothingTypesForViewer(viewerGender, isAdmin);
  const stylesForType = selectedType
    ? getStylesForViewer(selectedType, viewerGender, isAdmin)
    : [];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Personal Size Profile Banner */}
      <div className="card" style={{ padding: 16, background: '#f8fafc' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a' }}>
              📏 My Personal Clothing Sizes (Auto-Used Across All Styles)
            </div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
              Waist: <strong>{sizes.waistInches}&quot;</strong> • Hip:{' '}
              <strong>{sizes.hipInches}&quot;</strong> • Inseam:{' '}
              <strong>{sizes.inseamInches}&quot;</strong> • Thigh:{' '}
              <strong>{sizes.thighInches}&quot;</strong> • Height:{' '}
              <strong>{sizes.heightCm} cm</strong> • Shirt:{' '}
              <strong>{sizes.shirtTag}</strong> (Collar {sizes.collarInches}&quot;) • T-Shirt:{' '}
              <strong>{sizes.tshirtTag}</strong>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setShowGuideImage((v) => !v)}
            >
              {showGuideImage ? 'Hide Measure Guide' : '📸 How to Measure Guide'}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => setEditingSizes((v) => !v)}
            >
              {editingSizes ? 'Close Size Form' : '✏️ Edit My Sizes'}
            </button>
          </div>
        </div>

        {(showGuideImage || editingSizes) && (
          <div
            style={{
              marginTop: 14,
              background: '#ffffff',
              borderRadius: 12,
              border: '1px solid #cbd5e1',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '8px 14px',
                background: '#eff6ff',
                borderBottom: '1px solid #bfdbfe',
                fontSize: 12,
                fontWeight: 700,
                color: '#1e40af'
              }}
            >
              📸 Visual Tailoring Guide — How to Measure Your Body Sizes
            </div>
            <img
              src="/images/measurement-guide.jpg"
              alt="How to Measure Clothing Sizes Guide"
              style={{ width: '100%', maxHeight: 420, objectFit: 'contain', display: 'block', background: '#ffffff' }}
            />
          </div>
        )}

        {savedNotice && (
          <div
            style={{
              marginTop: 10,
              padding: '8px 12px',
              background: '#dcfce7',
              color: '#166534',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600
            }}
          >
            ✓ {savedNotice}
          </div>
        )}

        {editingSizes && (
          <form
            onSubmit={saveSizes}
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid #e2e8f0',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
              gap: 10
            }}
          >
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Waist (inches)
              <input
                className="input"
                type="number"
                step="0.5"
                value={sizes.waistInches}
                onChange={(e) => setSizes({ ...sizes, waistInches: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Hip / Seat (inches)
              <input
                className="input"
                type="number"
                step="0.5"
                value={sizes.hipInches}
                onChange={(e) => setSizes({ ...sizes, hipInches: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Inseam / Length (in)
              <input
                className="input"
                type="number"
                step="0.5"
                value={sizes.inseamInches}
                onChange={(e) => setSizes({ ...sizes, inseamInches: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Thigh (inches)
              <input
                className="input"
                type="number"
                step="0.5"
                value={sizes.thighInches}
                onChange={(e) => setSizes({ ...sizes, thighInches: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Height (cm)
              <input
                className="input"
                type="number"
                value={sizes.heightCm}
                onChange={(e) => setSizes({ ...sizes, heightCm: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Chest (inches)
              <input
                className="input"
                type="number"
                step="0.5"
                value={sizes.chestInches}
                onChange={(e) => setSizes({ ...sizes, chestInches: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Collar (inches)
              <input
                className="input"
                type="number"
                step="0.5"
                value={sizes.collarInches}
                onChange={(e) => setSizes({ ...sizes, collarInches: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Shoulder (inches)
              <input
                className="input"
                type="number"
                step="0.5"
                value={sizes.shoulderInches}
                onChange={(e) => setSizes({ ...sizes, shoulderInches: Number(e.target.value) || 0 })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              Shirt Size Tag
              <input
                className="input"
                value={sizes.shirtTag}
                onChange={(e) => setSizes({ ...sizes, shirtTag: e.target.value })}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 700 }}>
              T-Shirt Size Tag
              <input
                className="input"
                value={sizes.tshirtTag}
                onChange={(e) => setSizes({ ...sizes, tshirtTag: e.target.value })}
              />
            </label>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Save My Sizes
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Gemini Product Scan & Virtual Try-On */}
      <VirtualFitScanner
        token={token}
        userGender={viewerGender}
        userAge={userAge}
        userSizes={sizes}
        initialProductQuery={selectedStyle?.name || ''}
      />

      {/* LEVEL A: CLOTHING TYPES ICON GRID (PANTS, SHIRTS, T-SHIRTS, ETC.) */}
      {!selectedType && (
        <div>
          <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
            Select Clothing Type
          </h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: 14
            }}
          >
            {visibleClothingTypes.map((ct) => (
              <div
                key={ct.key}
                onClick={() => {
                  setSelectedType(ct.key);
                  setSelectedStyle(null);
                }}
                className="card"
                style={{
                  padding: 20,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 8
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 16,
                    background: '#eff6ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 30
                  }}
                >
                  {ct.emoji}
                </div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>{ct.title}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{ct.subtitle}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LEVEL B: ALL STYLES IN INDIAN MARKET FOR SELECTED TYPE */}
      {selectedType && !selectedStyle && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <button className="btn btn-secondary" onClick={() => setSelectedType(null)}>
              ← Clothing Types
            </button>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
              {CLOTHING_TYPES.find((t) => t.key === selectedType)?.emoji}{' '}
              {CLOTHING_TYPES.find((t) => t.key === selectedType)?.title} — Indian Market Styles
            </h3>
          </div>

          {stylesForType.length === 0 ? (
            <div className="card" style={{ padding: 24, color: '#64748b', fontSize: 13 }}>
              Use the <strong>+ Add Record</strong> button above to save items in this clothing type.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 14
              }}
            >
              {stylesForType.map((style) => {
                const rec = style.computePersonalRecommendation(sizes);
                const sampleImg = getSampleImageForStyle(style);
                return (
                  <div
                    key={style.id}
                    onClick={() => setSelectedStyle(style)}
                    className="card"
                    style={{
                      padding: 16,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10
                    }}
                  >
                    <div
                      style={{
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc',
                        height: 220
                      }}
                    >
                      <img
                        src={sampleImg}
                        alt={style.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'top',
                          display: 'block'
                        }}
                      />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15 }}>
                        {style.emoji} {style.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#1d4ed8', fontWeight: 600, marginTop: 2 }}>
                        {style.tagline}
                      </div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 6 }}>
                        {style.riseOrCollar} • {style.hemOrSleeve}
                      </div>
                    </div>

                    <div
                      style={{
                        background: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        borderRadius: 10,
                        padding: '8px 10px',
                        fontSize: 12,
                        color: '#065f46'
                      }}
                    >
                      <strong>Your Size:</strong> {rec.recommendedSize}
                    </div>

                    <button className="btn btn-primary" style={{ width: '100%' }}>
                      View Required Sizes & Buying Guide →
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LEVEL C: SELECTED STYLE DETAIL (E.G. BOOTCUT) WITH PERSONAL SIZE + REQUIRED MEASUREMENTS + BUYING GUIDE */}
      {selectedStyle && (
        <div className="card" style={{ padding: 22, display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => setSelectedStyle(null)}>
                ← Back to Styles
              </button>
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                  {selectedStyle.emoji} {selectedStyle.name}
                </h3>
                <div style={{ fontSize: 12, color: '#1d4ed8', fontWeight: 600 }}>
                  {selectedStyle.tagline}
                </div>
              </div>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                const rec = selectedStyle.computePersonalRecommendation(sizes);
                void onSaveStyleToVault(
                  `${selectedStyle.name} (${rec.recommendedSize})`,
                  {
                    style: selectedStyle.name,
                    recommendedSize: rec.recommendedSize,
                    waist: sizes.waistInches,
                    inseam: sizes.inseamInches
                  },
                  rec.fitInstruction
                );
                setSavedNotice(`Saved "${selectedStyle.name}" with your personal size to Vault!`);
              }}
            >
              ★ Save Style & Size to Vault
            </button>
          </div>

          {/* Style Sample Image + Personalized Size & Instruction Box */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 16,
              alignItems: 'center'
            }}
          >
            <div
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid #cbd5e1',
                background: '#f8fafc'
              }}
            >
              <img
                src={getSampleImageForStyle(selectedStyle)}
                alt={selectedStyle.name}
                style={{
                  width: '100%',
                  maxHeight: 340,
                  objectFit: 'cover',
                  objectPosition: 'top',
                  display: 'block'
                }}
              />
              <div
                style={{
                  padding: '6px 10px',
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#1e40af',
                  background: '#eff6ff',
                  textAlign: 'center'
                }}
              >
                📸 Style Sample Model — {selectedStyle.name}
              </div>
            </div>

            {(() => {
              const rec = selectedStyle.computePersonalRecommendation(sizes);
              return (
                <div
                  style={{
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: 14,
                    padding: 16,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center'
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#1e40af', textTransform: 'uppercase' }}>
                    🎯 Personalized Recommendation Using Your Saved Size
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginTop: 6 }}>
                    {rec.recommendedSize}
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: 13, color: '#1e3a8a', lineHeight: 1.5 }}>
                    {rec.fitInstruction}
                  </p>
                </div>
              );
            })()}
          </div>

          {/* Required Measurements + Visual Measurement Guide Image */}
          <div
            style={{
              background: '#f8fafc',
              borderRadius: 12,
              padding: 14,
              border: '1px solid #e2e8f0',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 14,
              alignItems: 'center'
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                📐 Required Measurements to Check Before Buying
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#334155', display: 'grid', gap: 6 }}>
                {selectedStyle.requiredMeasurements.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
            <div style={{ background: '#ffffff', borderRadius: 10, border: '1px solid #cbd5e1', overflow: 'hidden' }}>
              <img
                src="/images/measurement-guide.jpg"
                alt="How to Measure Clothing Sizes"
                style={{ width: '100%', maxHeight: 240, objectFit: 'contain', display: 'block' }}
              />
              <div style={{ padding: '6px 10px', fontSize: 11, fontWeight: 700, color: '#1e40af', background: '#eff6ff', textAlign: 'center' }}>
                How to Measure: Collar, Shoulder, Chest, Waist, Hip, Thigh &amp; Inseam
              </div>
            </div>
          </div>

          {/* Buying Guides: Online vs Offline */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 13, color: '#92400e', marginBottom: 4 }}>
                🛒 Online Buying Guide
              </div>
              <div style={{ fontSize: 12, color: '#78350f' }}>{selectedStyle.buyingGuideOnline}</div>
            </div>
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 13, color: '#166534', marginBottom: 4 }}>
                🏬 Offline Store Buying Guide
              </div>
              <div style={{ fontSize: 12, color: '#14532d' }}>{selectedStyle.buyingGuideOffline}</div>
            </div>
          </div>

          {/* Trial Room Checks */}
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: 14, border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 6 }}>
              ✅ Trial Room Fit Instructions
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#334155', display: 'grid', gap: 4 }}>
              {selectedStyle.trialRoomChecks.map((chk) => (
                <li key={chk}>{chk}</li>
              ))}
            </ul>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 10 }}>
              <strong>Recommended Fabric:</strong> {selectedStyle.fabricRecommendation} •{' '}
              <strong>Best For:</strong> {selectedStyle.bestFor}
            </div>
          </div>
        </div>
      )}

      {/* Saved Clothing Records & Proof Uploads */}
      {items.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 800 }}>
            Saved Clothing Records & Bills ({items.length})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {items.map((item) => (
              <div
                key={item.id}
                className="card"
                onClick={() => onEditItem?.(item)}
                style={{ padding: 14, display: 'grid', gap: 8, cursor: onEditItem ? 'pointer' : 'default' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <strong style={{ fontSize: 14 }}>{item.title}</strong>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                    {onEditItem && (
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '3px 8px', fontSize: 11 }}
                        onClick={() => onEditItem(item)}
                      >
                        ✏️ Edit
                      </button>
                    )}
                    <button
                      className="btn btn-danger"
                      style={{ padding: '3px 8px', fontSize: 11 }}
                      onClick={() => void onDeleteItem(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {item.notes && <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>{item.notes}</p>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>
                    📎 Proofs ({item.attachments.length})
                  </span>
                  <label className="btn btn-secondary" style={{ padding: '3px 8px', fontSize: 11 }}>
                    + Upload Bill/Photo
                    <input
                      type="file"
                      style={{ display: 'none' }}
                      onChange={(e) => void onUploadProof(item.id, e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
                {item.attachments.map((att) => (
                  <div
                    key={att.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      background: '#eff6ff',
                      padding: '4px 8px',
                      borderRadius: 6
                    }}
                  >
                    <span>🔒 {att.fileName}</span>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '2px 8px', fontSize: 10 }}
                      onClick={() => void onDownloadProof(att.id, att.fileName)}
                    >
                      View
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
