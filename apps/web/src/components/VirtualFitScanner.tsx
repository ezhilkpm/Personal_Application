'use client';

import React, { useEffect, useState } from 'react';
import { PersonalClothingSizes } from '@family-vault/shared';
import { getApiBaseUrl } from '../lib/offlineSync';

interface Props {
  token: string;
  userGender?: 'MALE' | 'FEMALE' | 'OTHER';
  userAge?: number;
  userSizes: PersonalClothingSizes;
  initialProductQuery?: string;
}

interface TryOnResult {
  productQuery: string;
  recommendedSize: string;
  fitSummary: string;
  fitChecks: string[];
  generatedImageDataUrl: string;
  source: 'GEMINI_AI' | 'LOCAL_PREVIEW';
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function VirtualFitScanner({
  token,
  userGender,
  userAge,
  userSizes,
  initialProductQuery = ''
}: Props) {
  const [productQuery, setProductQuery] = useState(initialProductQuery);
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [productPhoto, setProductPhoto] = useState('');
  const [userPhoto, setUserPhoto] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TryOnResult | null>(null);

  useEffect(() => {
    if (initialProductQuery) setProductQuery(initialProductQuery);
  }, [initialProductQuery]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('pfv_gemini_key');
      if (saved) setGeminiApiKey(saved);
    }
  }, []);

  async function handleGenerateFit(e: React.FormEvent) {
    e.preventDefault();
    if (!productQuery.trim() && !productPhoto) {
      setError('Enter a product name/model (e.g. Decathlon Quechua MH100) or upload a product photo.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      if (geminiApiKey.trim() && typeof window !== 'undefined') {
        window.localStorage.setItem('pfv_gemini_key', geminiApiKey.trim());
      }
      const res = await fetch(`${getApiBaseUrl()}/api/ai/virtual-tryon`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          productQuery: productQuery.trim(),
          userGender: userGender || 'MALE',
          userAge: userAge || 28,
          userSizes,
          productPhotoBase64: productPhoto || undefined,
          userPhotoBase64: userPhoto || undefined,
          geminiApiKey: geminiApiKey.trim() || undefined
        })
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      const data = (await res.json()) as TryOnResult;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Virtual fit generation failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="card"
      style={{
        padding: 16,
        background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
        borderColor: '#bfdbfe',
        display: 'grid',
        gap: 12
      }}
    >
      <div>
        <div style={{ fontWeight: 800, fontSize: 15, color: '#1e3a8a' }}>
          📷 Scan Model Details &amp; Gemini Virtual Fit Preview
        </div>
        <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
          Enter or scan any product (e.g. Decathlon Quechua MH100, Bootcut Jeans, Ramraj Veshti) to see how it fits you before buying.
        </div>
      </div>

      <form onSubmit={handleGenerateFit} style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
          <input
            className="input"
            placeholder="Scan / Type Product Model (e.g. Decathlon Quechua Jacket)"
            value={productQuery}
            onChange={(e) => setProductQuery(e.target.value)}
          />
          <input
            className="input"
            type="password"
            placeholder="Gemini API Key (optional for photorealistic AI image)"
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <label className="btn btn-secondary" style={{ fontSize: 12 }}>
            {productPhoto ? '✓ Product Photo Scanned' : '🏷️ Scan Product / Tag Photo'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void fileToDataUrl(f).then(setProductPhoto);
              }}
            />
          </label>
          <label className="btn btn-secondary" style={{ fontSize: 12 }}>
            {userPhoto ? '✓ Your Photo Ready' : '🤳 Upload Your Photo (Optional)'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void fileToDataUrl(f).then(setUserPhoto);
              }}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Generating Fit Preview...' : '✨ Show How It Fits Me'}
          </button>
        </div>
      </form>

      {error && (
        <div style={{ background: '#fee2e2', color: '#b91c1c', padding: 8, borderRadius: 8, fontSize: 12 }}>
          {error}
        </div>
      )}

      {result && (
        <div
          style={{
            background: '#ffffff',
            borderRadius: 12,
            border: '1px solid #cbd5e1',
            padding: 14,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 14,
            alignItems: 'center'
          }}
        >
          <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
            <img
              src={result.generatedImageDataUrl}
              alt={result.productQuery}
              style={{ width: '100%', maxHeight: 340, objectFit: 'contain', display: 'block', background: '#f8fafc' }}
            />
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>
              {result.source === 'GEMINI_AI' ? '✨ Generated by Gemini AI' : '📐 Instant Fit Studio Preview'}
            </div>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#0f172a' }}>{result.productQuery}</div>
            <div
              style={{
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                padding: '8px 10px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                color: '#065f46'
              }}
            >
              Recommended Size: {result.recommendedSize}
            </div>
            <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>{result.fitSummary}</p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#475569' }}>
              {result.fitChecks.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
