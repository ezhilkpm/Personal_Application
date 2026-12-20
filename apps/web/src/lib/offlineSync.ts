import {
  AuthSession,
  FamilyMember,
  FamilyVaultClient,
  PermissionRule,
  SyncPullResponse,
  VaultCategory,
  VaultItem
} from '@family-vault/shared';

const STORAGE_KEYS = {
  SESSION: 'pfv_session',
  CACHE: 'pfv_offline_cache',
  PENDING_CATS: 'pfv_pending_categories',
  PENDING_ITEMS: 'pfv_pending_items'
};

function normalizeApiUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (!trimmed.includes('.') && !trimmed.startsWith('localhost') && !trimmed.includes(':')) {
    return `https://${trimmed}.onrender.com`;
  }
  return `https://${trimmed}`;
}

export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl) {
    return normalizeApiUrl(envUrl);
  }
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:4100`;
  }
  return 'http://localhost:4100';
}

export function createClient(token?: string): FamilyVaultClient {
  return new FamilyVaultClient(getApiBaseUrl(), token);
}

export function loadStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(STORAGE_KEYS.SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: AuthSession | null) {
  if (typeof window === 'undefined') return;
  if (!session) {
    window.localStorage.removeItem(STORAGE_KEYS.SESSION);
  } else {
    window.localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  }
}

export interface OfflineVaultCache {
  lastSyncedAt: string;
  members: FamilyMember[];
  categories: VaultCategory[];
  items: VaultItem[];
  permissions: PermissionRule[];
}

export function loadOfflineCache(): OfflineVaultCache | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(STORAGE_KEYS.CACHE);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as OfflineVaultCache;
  } catch {
    return null;
  }
}

export function saveOfflineCache(data: SyncPullResponse) {
  if (typeof window === 'undefined') return;
  const cache: OfflineVaultCache = {
    lastSyncedAt: data.serverTime,
    members: data.members,
    categories: data.categories,
    items: data.items,
    permissions: data.permissions
  };
  window.localStorage.setItem(STORAGE_KEYS.CACHE, JSON.stringify(cache));
}

export function queuePendingCategory(cat: VaultCategory) {
  if (typeof window === 'undefined') return;
  const list = getPendingCategories().filter((c) => c.id !== cat.id);
  list.push(cat);
  window.localStorage.setItem(STORAGE_KEYS.PENDING_CATS, JSON.stringify(list));
}

export function getPendingCategories(): VaultCategory[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEYS.PENDING_CATS) || '[]') as VaultCategory[];
  } catch {
    return [];
  }
}

export function queuePendingItem(item: VaultItem) {
  if (typeof window === 'undefined') return;
  const list = getPendingItems().filter((i) => i.id !== item.id);
  list.push({ ...item, syncStatus: 'PENDING_UPLOAD' });
  window.localStorage.setItem(STORAGE_KEYS.PENDING_ITEMS, JSON.stringify(list));
}

export function getPendingItems(): VaultItem[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEYS.PENDING_ITEMS) || '[]') as VaultItem[];
  } catch {
    return [];
  }
}

export function clearPendingQueues() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEYS.PENDING_CATS);
  window.localStorage.removeItem(STORAGE_KEYS.PENDING_ITEMS);
}
