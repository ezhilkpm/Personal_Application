import * as SQLite from 'expo-sqlite';
import {
  AuthSession,
  FamilyMember,
  SyncPullResponse,
  VaultCategory,
  VaultItem
} from '@family-vault/shared';

const DB_NAME = 'personal_family_vault_encrypted.db';

export type MobileSecurityMode = 'BIOMETRIC' | 'PIN' | 'DEVICE_LOCK';

export interface MobileSecurityConfig {
  configured: boolean;
  mode: MobileSecurityMode;
  pin?: string;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getMobileDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS kv_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS local_members (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS local_categories (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      pending_sync INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS local_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      payload TEXT NOT NULL,
      pending_sync INTEGER NOT NULL DEFAULT 0
    );
  `);
  dbInstance = db;
  return db;
}

export async function saveAuthSessionToMobileDb(session: AuthSession | null) {
  const db = await getMobileDb();
  if (!session) {
    await db.runAsync('DELETE FROM kv_meta WHERE key = ?', ['auth_session']);
    return;
  }
  await db.runAsync(
    'INSERT OR REPLACE INTO kv_meta (key, value) VALUES (?, ?)',
    ['auth_session', JSON.stringify(session)]
  );
}

export async function loadAuthSessionFromMobileDb(): Promise<AuthSession | null> {
  const db = await getMobileDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM kv_meta WHERE key = ?',
    ['auth_session']
  );
  if (!row) return null;
  try {
    return JSON.parse(row.value) as AuthSession;
  } catch {
    return null;
  }
}

export async function saveSecurityConfigToMobileDb(config: MobileSecurityConfig) {
  const db = await getMobileDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO kv_meta (key, value) VALUES (?, ?)',
    ['security_config', JSON.stringify(config)]
  );
}

export async function loadSecurityConfigFromMobileDb(): Promise<MobileSecurityConfig> {
  const db = await getMobileDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM kv_meta WHERE key = ?',
    ['security_config']
  );
  if (!row) {
    return { configured: false, mode: 'DEVICE_LOCK' };
  }
  try {
    return JSON.parse(row.value) as MobileSecurityConfig;
  } catch {
    return { configured: false, mode: 'DEVICE_LOCK' };
  }
}

export async function saveSyncSnapshotToMobileDb(snapshot: SyncPullResponse) {
  const db = await getMobileDb();
  await db.withTransactionAsync(async () => {
    for (const m of snapshot.members) {
      await db.runAsync(
        'INSERT OR REPLACE INTO local_members (id, payload) VALUES (?, ?)',
        [m.id, JSON.stringify(m)]
      );
    }
    for (const c of snapshot.categories) {
      await db.runAsync(
        'INSERT OR REPLACE INTO local_categories (id, payload, pending_sync) VALUES (?, ?, 0)',
        [c.id, JSON.stringify(c)]
      );
    }
    for (const it of snapshot.items) {
      await db.runAsync(
        'INSERT OR REPLACE INTO local_items (id, category_id, member_id, payload, pending_sync) VALUES (?, ?, ?, ?, 0)',
        [it.id, it.categoryId, it.memberId, JSON.stringify(it)]
      );
    }
  });
}

export async function loadOfflineSnapshotFromMobileDb(): Promise<{
  members: FamilyMember[];
  categories: VaultCategory[];
  items: VaultItem[];
}> {
  const db = await getMobileDb();
  const memberRows = await db.getAllAsync<{ payload: string }>('SELECT payload FROM local_members');
  const catRows = await db.getAllAsync<{ payload: string }>('SELECT payload FROM local_categories');
  const itemRows = await db.getAllAsync<{ payload: string }>('SELECT payload FROM local_items');

  return {
    members: memberRows.map((r) => JSON.parse(r.payload) as FamilyMember),
    categories: catRows
      .map((r) => JSON.parse(r.payload) as VaultCategory)
      .filter((c) => !c.deletedAt),
    items: itemRows
      .map((r) => JSON.parse(r.payload) as VaultItem)
      .filter((i) => !i.deletedAt)
  };
}
