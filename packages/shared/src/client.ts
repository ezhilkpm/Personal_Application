import {
  AuthSession,
  BrandOfferNotification,
  FamilyMember,
  GeminiValidationResult,
  MemberMeasurements,
  ProofAttachment,
  SyncPullResponse,
  SyncPushPayload,
  TrackedBrand,
  VaultCategory,
  VaultItem
} from './types.js';

export class FamilyVaultClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string, token?: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    if (token) this.token = token;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...(options.headers as Record<string, string> | undefined)
    };

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }

    return (await res.json()) as T;
  }

  login(payload: { email: string; password?: string; pin?: string }) {
    return this.request<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  register(payload: {
    name: string;
    email: string;
    password: string;
    pin?: string;
    gender: 'MALE' | 'FEMALE' | 'OTHER';
    dateOfBirth?: string;
    age?: number;
    measurements?: MemberMeasurements;
  }) {
    return this.request<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  getMembers() {
    return this.request<FamilyMember[]>('/api/members');
  }

  createMember(member: Partial<FamilyMember> & { name: string; relationship: string; gender: string }) {
    return this.request<FamilyMember>('/api/members', {
      method: 'POST',
      body: JSON.stringify(member)
    });
  }

  getCategories() {
    return this.request<VaultCategory[]>('/api/categories');
  }

  createCategory(category: Partial<VaultCategory> & { name: string }) {
    return this.request<VaultCategory>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(category)
    });
  }

  updateCategory(id: string, patch: Partial<VaultCategory>) {
    return this.request<VaultCategory>(`/api/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
  }

  deleteCategory(id: string) {
    return this.request<{ ok: boolean; id: string }>(`/api/categories/${id}`, {
      method: 'DELETE'
    });
  }

  getItems(params?: { categoryId?: string; memberId?: string }) {
    const qs = new URLSearchParams();
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.memberId) qs.set('memberId', params.memberId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<VaultItem[]>(`/api/items${suffix}`);
  }

  createItem(item: Partial<VaultItem> & { title: string; categoryId: string; memberId: string }) {
    return this.request<VaultItem>('/api/items', {
      method: 'POST',
      body: JSON.stringify(item)
    });
  }

  updateItem(id: string, patch: Partial<VaultItem>) {
    return this.request<VaultItem>(`/api/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
  }

  deleteItem(id: string) {
    return this.request<{ ok: boolean; id: string }>(`/api/items/${id}`, {
      method: 'DELETE'
    });
  }

  async uploadProof(itemId: string, file: File | Blob, fileName: string): Promise<ProofAttachment> {
    const formData = new FormData();
    formData.append('file', file, fileName);
    return this.request<ProofAttachment>(`/api/items/${itemId}/attachments`, {
      method: 'POST',
      body: formData
    });
  }

  validateCategoryWithGemini(query: string, geminiApiKey?: string) {
    return this.request<GeminiValidationResult>('/api/ai/validate-category', {
      method: 'POST',
      body: JSON.stringify({ query, geminiApiKey })
    });
  }

  generateProductImage(payload: {
    title: string;
    categoryName?: string;
    subcategory?: string;
    attributes?: Record<string, string>;
    geminiApiKey?: string;
  }) {
    return this.request<{ imageDataUrl: string; source: 'GEMINI_AI' | 'STUDIO_CARD' }>(
      '/api/ai/generate-product-image',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    );
  }

  updateMember(id: string, patch: Partial<FamilyMember>) {
    return this.request<FamilyMember>(`/api/members/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
  }

  deleteMember(id: string) {
    return this.request<{ ok: boolean; id: string }>(`/api/members/${id}`, {
      method: 'DELETE'
    });
  }

  changePassword(currentPassword: string, newPassword: string, newPin?: string) {
    return this.request<{ ok: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword, newPin })
    });
  }

  getTrackedBrands() {
    return this.request<{ brands: TrackedBrand[]; offers: BrandOfferNotification[] }>('/api/brands');
  }

  addTrackedBrand(payload: {
    brandName: string;
    shopName?: string;
    websiteUrl: string;
    categoryHint?: string;
    targetDiscountPct?: number;
    notes?: string;
  }) {
    return this.request<TrackedBrand>('/api/brands', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  deleteTrackedBrand(id: string) {
    return this.request<{ ok: boolean; id: string }>(`/api/brands/${id}`, {
      method: 'DELETE'
    });
  }

  checkBrandOffers(brandId?: string) {
    return this.request<{ checkedCount: number; newOffers: BrandOfferNotification[] }>(
      '/api/brands/check-offers',
      {
        method: 'POST',
        body: JSON.stringify({ brandId })
      }
    );
  }

  markOfferRead(offerId: string) {
    return this.request<{ ok: boolean }>(`/api/brands/offers/${offerId}/read`, {
      method: 'POST'
    });
  }

  getUsefulSummary(memberId?: string) {
    return this.request<{
      quickSizeCard: string;
      highlights: string[];
      missingEssentials: Array<{
        title: string;
        categorySlug: string;
        subcategory: string;
        reason: string;
      }>;
      source: 'GEMINI_AI' | 'LOCAL_SMART';
    }>('/api/ai/useful-summary', {
      method: 'POST',
      body: JSON.stringify({ memberId })
    });
  }

  syncPull(since?: string) {
    const suffix = since ? `?since=${encodeURIComponent(since)}` : '';
    return this.request<SyncPullResponse>(`/api/sync${suffix}`);
  }

  syncPush(payload: SyncPushPayload) {
    return this.request<SyncPullResponse>('/api/sync', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
}
