'use client';

import React, { useEffect, useRef, useState } from 'react';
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

  // Live Camera Snap state
  const [snapTarget, setSnapTarget] = useState<'PRODUCT' | 'USER' | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (initialProductQuery) setProductQuery(initialProductQuery);
  }, [initialProductQuery]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('pfv_gemini_key');
      if (saved) setGeminiApiKey(saved);
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  function stopCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  async function startCamera(target: 'PRODUCT' | 'USER', mode: 'user' | 'environment') {
    setError('');
    stopCameraStream();
    setSnapTarget(target);
    setFacingMode(mode);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Live camera is not available in this browser. Please use Upload Photo instead.');
      setSnapTarget(null);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setError('Camera permission denied or no camera found. You can still upload a photo.');
      setSnapTarget(null);
    }
  }

  function captureSnap() {
    const video = videoRef.current;
    if (!video || !snapTarget) return;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    if (snapTarget === 'USER') {
      setUserPhoto(dataUrl);
    } else {
      setProductPhoto(dataUrl);
    }
    stopCameraStream();
    setSnapTarget(null);
  }

  function closeCamera() {
    stopCameraStream();
    setSnapTarget(null);
  }

  async function handleGenerateFit(e: React.FormEvent) {
    e.preventDefault();
    if (!productQuery.trim() && !productPhoto) {
      setError('Enter a product name/model (e.g. Decathlon Quechua MH100) or scan/snap a product photo.');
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
          Upload a photo or take a live camera snap of yourself &amp; the product to see how it fits you before buying.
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

        {/* Upload & Live Camera Take Snap Controls */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <label className="btn btn-secondary" style={{ fontSize: 12 }}>
            {productPhoto ? '✓ Product Photo Uploaded' : '🏷️ Upload Product Photo'}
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
          <button
            type="button"
            className="btn btn-secondary"
            style={{ fontSize: 12 }}
            onClick={() => void startCamera('PRODUCT', 'environment')}
          >
            📷 Take Snap (Product)
          </button>

          <label className="btn btn-secondary" style={{ fontSize: 12 }}>
            {userPhoto ? '✓ Your Photo Uploaded' : '🖼️ Upload Your Photo'}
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
          <button
            type="button"
            className="btn btn-secondary"
            style={{ fontSize: 12 }}
            onClick={() => void startCamera('USER', 'user')}
          >
            🤳 Take Snap (Live Selfie)
          </button>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Generating Fit Preview...' : '✨ Show How It Fits Me'}
          </button>
        </div>

        {/* Thumbnail Previews of Uploaded / Snapped Photos */}
        {(productPhoto || userPhoto) && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {productPhoto && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', padding: 6, borderRadius: 10, border: '1px solid #cbd5e1' }}>
                <img src={productPhoto} alt="Product Snap" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }} />
                <span style={{ fontSize: 11, fontWeight: 700 }}>Product</span>
                <button type="button" onClick={() => setProductPhoto('')} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#b91c1c', fontWeight: 700 }}>✕</button>
              </div>
            )}
            {userPhoto && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', padding: 6, borderRadius: 10, border: '1px solid #cbd5e1' }}>
                <img src={userPhoto} alt="Your Snap" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }} />
                <span style={{ fontSize: 11, fontWeight: 700 }}>Your Photo</span>
                <button type="button" onClick={() => setUserPhoto('')} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#b91c1c', fontWeight: 700 }}>✕</button>
              </div>
            )}
          </div>
        )}
      </form>

      {/* Live Camera Snap Modal */}
      {snapTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 70
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 480,
              background: '#ffffff',
              borderRadius: 18,
              padding: 18,
              display: 'grid',
              gap: 12,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>
                {snapTarget === 'USER' ? '🤳 Take Live Snap (Your Photo)' : '📷 Take Live Snap (Product / Tag)'}
              </strong>
              <button
                type="button"
                onClick={closeCamera}
                style={{ border: 'none', background: 'transparent', fontSize: 18, cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <div style={{ borderRadius: 12, overflow: 'hidden', background: '#0f172a' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', maxHeight: 340, objectFit: 'cover', display: 'block' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={captureSnap}
              >
                📸 Capture Snap
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  void startCamera(snapTarget, facingMode === 'user' ? 'environment' : 'user')
                }
              >
                🔄 Switch Camera
              </button>
              <button type="button" className="btn btn-danger" onClick={closeCamera}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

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
