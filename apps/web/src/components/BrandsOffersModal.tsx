'use client';

import React, { useState } from 'react';
import { AuthSession, BrandOfferNotification, TrackedBrand } from '@family-vault/shared';
import { createClient } from '../lib/offlineSync';

const INDIAN_BRAND_PRESETS = [
  { brandName: 'Jockey India', shopName: 'Jockey Official Store', websiteUrl: 'https://www.jockey.in', categoryHint: 'Intimates & Loungewear' },
  { brandName: 'Ramraj Cotton', shopName: 'Ramraj Official Store', websiteUrl: 'https://ramrajcotton.in', categoryHint: 'Apparel & Style' },
  { brandName: 'Decathlon India', shopName: 'Decathlon Sports Store', websiteUrl: 'https://www.decathlon.in', categoryHint: 'Decathlon Sports & Outdoor' },
  { brandName: 'Pantaloons', shopName: 'Pantaloons Fashion', websiteUrl: 'https://www.pantaloons.com', categoryHint: 'Apparel & Style' },
  { brandName: 'Zudio', shopName: 'Zudio Official (Tata)', websiteUrl: 'https://www.zudio.com', categoryHint: 'Apparel & Style' },
  { brandName: 'Reliance Trends', shopName: 'Trends / Ajio Official', websiteUrl: 'https://www.trends.ajio.com', categoryHint: 'Apparel & Style' },
  { brandName: 'Bata India', shopName: 'Bata Footwear Store', websiteUrl: 'https://www.bata.com/in', categoryHint: 'Footwear & Sneakers' },
  { brandName: 'Skechers India', shopName: 'Skechers Official', websiteUrl: 'https://www.skechers.in', categoryHint: 'Footwear & Sneakers' }
];

interface Props {
  open: boolean;
  session: AuthSession;
  brands: TrackedBrand[];
  offers: BrandOfferNotification[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

export default function BrandsOffersModal({
  open,
  session,
  brands,
  offers,
  onClose,
  onRefresh
}: Props) {
  const [brandName, setBrandName] = useState('');
  const [shopName, setShopName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [categoryHint, setCategoryHint] = useState('Apparel & Style');
  const [targetDiscountPct, setTargetDiscountPct] = useState(20);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const unreadCount = offers.filter((o) => !o.isRead).length;

  async function handleAddBrand(e: React.FormEvent) {
    e.preventDefault();
    if (!brandName.trim() || !websiteUrl.trim()) {
      setErrorMsg('Please enter both Brand Name and Official Website URL.');
      return;
    }
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const created = await createClient(session.token).addTrackedBrand({
        brandName: brandName.trim(),
        shopName: shopName.trim(),
        websiteUrl: websiteUrl.trim(),
        categoryHint,
        targetDiscountPct: Number(targetDiscountPct) || 20,
        notes: notes.trim()
      });
      await createClient(session.token).checkBrandOffers(created.id);
      await onRefresh();
      setBrandName('');
      setShopName('');
      setWebsiteUrl('');
      setNotes('');
      setStatusMsg(`Saved "${created.brandName}" and checked its website for live offers.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save brand.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckAll(brandId?: string) {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const res = await createClient(session.token).checkBrandOffers(brandId);
      await onRefresh();
      setStatusMsg(
        `Checked ${res.checkedCount} website(s) — ${res.newOffers.length} new offer notification(s) detected.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to check brand websites.');
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkRead(offerId: string) {
    try {
      await createClient(session.token).markOfferRead(offerId);
      await onRefresh();
    } catch {
      // Ignore
    }
  }

  async function handleDeleteBrand(brandId: string) {
    try {
      await createClient(session.token).deleteTrackedBrand(brandId);
      await onRefresh();
      setStatusMsg('Removed brand from daily offer monitor.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove brand.');
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 60
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 820,
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: 22,
          display: 'grid',
          gap: 16
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
              🏷️ Shopping Brands, Shops &amp; Daily Offer Alerts
            </h3>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Save your favorite brands &amp; shops — checked daily (every 24h) on their official websites for newly launched offers.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-primary"
              style={{ padding: '7px 14px', fontSize: 12 }}
              disabled={busy || brands.length === 0}
              onClick={() => void handleCheckAll()}
            >
              {busy ? 'Checking...' : '🔄 Check All Websites Now'}
            </button>
            <button className="btn btn-secondary" onClick={onClose}>
              ✕ Close
            </button>
          </div>
        </div>

        {errorMsg && (
          <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fee2e2', color: '#991b1b', fontSize: 12, fontWeight: 700 }}>
            ⚠ {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div style={{ padding: '8px 12px', borderRadius: 8, background: '#dcfce7', color: '#166534', fontSize: 12, fontWeight: 700 }}>
            ✓ {statusMsg}
          </div>
        )}

        {/* Offer Notifications */}
        <div style={{ padding: 14, borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a', display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 14, color: '#92400e' }}>
              🔔 Best Offers Launched ({unreadCount} unread / {offers.length} total)
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>Daily Auto-Check: Active</span>
          </div>

          {offers.length === 0 ? (
            <div style={{ fontSize: 12, color: '#78350f' }}>
              No offer alerts yet. Save a brand or shop below and click <strong>Check All Websites Now</strong>.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
              {offers.map((o) => (
                <div
                  key={o.id}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: o.isRead ? '#ffffff' : '#fef3c7',
                    border: o.isRead ? '1px solid #e2e8f0' : '1.5px solid #f59e0b',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ background: '#dc2626', color: '#ffffff', fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999 }}>
                        {o.discountBadge}
                      </span>
                      <strong style={{ fontSize: 13, color: '#0f172a' }}>{o.brandName}</strong>
                      {o.shopName && <span style={{ fontSize: 11, color: '#64748b' }}>({o.shopName})</span>}
                    </div>
                    <div style={{ fontSize: 12, color: '#334155', marginTop: 3 }}>{o.offerTitle}</div>
                    <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 2 }}>
                      Detected: {new Date(o.detectedAt).toLocaleString()} • Source: {o.source}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a
                      href={o.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary"
                      style={{ padding: '4px 10px', fontSize: 11, textDecoration: 'none' }}
                    >
                      Visit Site ↗
                    </a>
                    {!o.isRead && (
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        onClick={() => void handleMarkRead(o.id)}
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Brand / Shop Form */}
        <form onSubmit={handleAddBrand} style={{ padding: 14, borderRadius: 12, background: '#f8fafc', border: '1px solid #cbd5e1', display: 'grid', gap: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>+ Save Brand or Shop to Track Daily Offers</div>

          {/* Quick Presets */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {INDIAN_BRAND_PRESETS.map((p) => (
              <button
                key={p.brandName}
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => {
                  setBrandName(p.brandName);
                  setShopName(p.shopName);
                  setWebsiteUrl(p.websiteUrl);
                  setCategoryHint(p.categoryHint);
                }}
              >
                + {p.brandName}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
            <input
              className="input"
              placeholder="Brand Name (e.g. Jockey, Ramraj)"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              required
            />
            <input
              className="input"
              placeholder="Shop / Branch Name (e.g. T. Nagar Flagship)"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
            />
            <input
              className="input"
              placeholder="Official Website URL (https://...)"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              required
            />
            <input
              type="number"
              min={5}
              max={90}
              className="input"
              placeholder="Target Discount % (e.g. 20)"
              value={targetDiscountPct}
              onChange={(e) => setTargetDiscountPct(Number(e.target.value))}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 200 }}
              placeholder="Shopping Idea / Notes (e.g. Buy 2 Ramraj Veshti or Jockey innerwear pack)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving & Checking...' : 'Save Brand & Check Offers'}
            </button>
          </div>
        </form>

        {/* Saved Brands List */}
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>Saved Brands &amp; Shops ({brands.length})</div>
          {brands.length === 0 ? (
            <div style={{ fontSize: 12, color: '#64748b' }}>No brands saved yet.</div>
          ) : (
            brands.map((b) => (
              <div
                key={b.id}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap'
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    {b.brandName} {b.shopName ? <span style={{ fontWeight: 600, color: '#475569' }}>• {b.shopName}</span> : null}
                  </div>
                  <div style={{ fontSize: 11, color: '#2563eb' }}>
                    <a href={b.websiteUrl} target="_blank" rel="noreferrer">{b.websiteUrl}</a>
                    <span style={{ color: '#64748b' }}> • Target ≥{b.targetDiscountPct}% off • Status: {b.lastStatus || 'PENDING'}</span>
                  </div>
                  {b.notes && <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{b.notes}</div>}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: 11 }}
                    disabled={busy}
                    onClick={() => void handleCheckAll(b.id)}
                  >
                    🔍 Check Now
                  </button>
                  <button
                    className="btn btn-danger"
                    style={{ padding: '4px 10px', fontSize: 11 }}
                    onClick={() => void handleDeleteBrand(b.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
