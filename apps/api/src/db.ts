import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import {
  FamilyMember,
  PermissionRule,
  ProofAttachment,
  VaultCategory,
  VaultItem
} from '@family-vault/shared';
import { hashSecret } from './crypto.js';

export function createDatabase(dbPath?: string): DatabaseSync {
  const resolved =
    dbPath || process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'family-vault.sqlite');
  if (resolved !== ':memory:') {
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
  }
  const db = new DatabaseSync(resolved);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  seedAdminOnly(db);
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS families (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      pin_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'OWNER',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS family_members (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      name TEXT NOT NULL,
      relationship TEXT NOT NULL,
      gender TEXT NOT NULL,
      date_of_birth TEXT NOT NULL,
      age INTEGER NOT NULL,
      blood_group TEXT DEFAULT '',
      avatar_emoji TEXT DEFAULT '👤',
      is_primary_account INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      emoji TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      parent_group TEXT NOT NULL,
      privacy_level TEXT NOT NULL DEFAULT 'PUBLIC_FAMILY',
      gender_scope TEXT NOT NULL DEFAULT 'ALL',
      subcategories_json TEXT NOT NULL DEFAULT '[]',
      is_system_default INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS vault_items (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      category_id TEXT NOT NULL,
      subcategory TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      attributes_json TEXT NOT NULL DEFAULT '{}',
      encrypted_payload TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY,
      item_id TEXT NOT NULL,
      family_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      storage_key TEXT NOT NULL,
      encrypted INTEGER NOT NULL DEFAULT 1,
      uploaded_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS permission_rules (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      viewer_member_id TEXT NOT NULL,
      target_member_id TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      can_view INTEGER NOT NULL DEFAULT 1,
      can_edit INTEGER NOT NULL DEFAULT 0
    );
  `);
}

function seedAdminOnly(db: DatabaseSync) {
  const familyId = 'FAM-000001';
  const now = new Date().toISOString();

  db.prepare(
    'INSERT OR IGNORE INTO families (id, name, created_at) VALUES (?, ?, ?)'
  ).run(familyId, 'Family Vault', now);

  db.prepare(
    `INSERT OR IGNORE INTO users (id, family_id, member_id, name, email, password_hash, pin_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'usr_admin',
    familyId,
    'mem_admin',
    'Administrator',
    'admin',
    hashSecret('Admin@123'),
    hashSecret('123456'),
    'OWNER',
    now
  );

  // Seed modern top-level icon categories if empty
  const catCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM categories WHERE family_id = ?').get(familyId) as {
      cnt: number;
    }
  ).cnt;

  if (catCount === 0) {
    const insertCat = db.prepare(
      `INSERT OR IGNORE INTO categories
       (id, family_id, name, slug, emoji, description, parent_group, privacy_level, gender_scope, subcategories_json, is_system_default, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
    );

    const modernCategories = [
      {
        id: 'cat_apparel',
        name: 'Apparel & Style',
        slug: 'apparel-style',
        emoji: '👗',
        description: 'Clothing, Footwear, Beauty, Accessories & Intimates',
        parentGroup: 'CLOTHING_AND_PERSONAL',
        privacyLevel: 'PUBLIC_FAMILY',
        genderScope: 'ALL',
        subcategories: [
          '👕 Clothing & Wardrobe',
          '👟 Footwear & Sneakers',
          '💄 Beauty & Grooming',
          '⌚ Accessories & Essentials',
          '🩲 Intimates & Loungewear'
        ],
        sortOrder: 1
      },
      {
        id: 'cat_wellness',
        name: 'Health & Wellness',
        slug: 'health-wellness',
        emoji: '🩺',
        description: 'Prescriptions, Doctors, Vitals & Lab Reports',
        parentGroup: 'HEALTH',
        privacyLevel: 'PUBLIC_FAMILY',
        genderScope: 'ALL',
        subcategories: [
          '💊 Daily Prescriptions',
          '🏥 Doctor & Clinic Contacts',
          '🧪 Lab Reports & Scans',
          '🩹 First Aid & SOS'
        ],
        sortOrder: 2
      },
      {
        id: 'cat_mobility',
        name: 'Mobility & Vehicles',
        slug: 'mobility-vehicles',
        emoji: '🚘',
        description: 'RC Book, Insurance, Service Logs & Driving Licenses',
        parentGroup: 'ASSETS_AND_MOTORS',
        privacyLevel: 'PUBLIC_FAMILY',
        genderScope: 'ALL',
        subcategories: [
          '📄 RC & Registration',
          '🛡️ Insurance & Claims',
          '🔧 Service & Oil Logs',
          '🪪 Driving Licenses'
        ],
        sortOrder: 3
      },
      {
        id: 'cat_pantry',
        name: 'Home & Pantry',
        slug: 'home-pantry',
        emoji: '🛒',
        description: 'Groceries, Monthly Bills & Price Tracker',
        parentGroup: 'FINANCE_AND_GROCERY',
        privacyLevel: 'PUBLIC_FAMILY',
        genderScope: 'ALL',
        subcategories: [
          '🥬 Fresh Groceries & Staples',
          '🧾 Monthly Bills & Receipts',
          '⚖️ Online vs Store Compare'
        ],
        sortOrder: 4
      },
      {
        id: 'cat_travel',
        name: 'Travel & Journeys',
        slug: 'travel-journeys',
        emoji: '✈️',
        description: 'Trips, Tickets, Stays & Itineraries',
        parentGroup: 'TRAVEL_AND_EDUCATION',
        privacyLevel: 'PUBLIC_FAMILY',
        genderScope: 'ALL',
        subcategories: [
          '🎫 Flight & Train Tickets',
          '🏨 Stays & Bookings',
          '🗺️ Sightseeing & Food Spots'
        ],
        sortOrder: 5
      },
      {
        id: 'cat_learning',
        name: 'Learning & Credentials',
        slug: 'learning-credentials',
        emoji: '🎓',
        description: 'Education, Certificates & Identity Vault',
        parentGroup: 'TRAVEL_AND_EDUCATION',
        privacyLevel: 'PUBLIC_FAMILY',
        genderScope: 'ALL',
        subcategories: [
          '🏫 School & College Records',
          '📜 Certificates & Mark Sheets',
          '🪪 Identity & Passports'
        ],
        sortOrder: 6
      }
    ];

    for (const c of modernCategories) {
      insertCat.run(
        c.id,
        familyId,
        c.name,
        c.slug,
        c.emoji,
        c.description,
        c.parentGroup,
        c.privacyLevel,
        c.genderScope,
        JSON.stringify(c.subcategories),
        c.sortOrder,
        now,
        now
      );
    }
  }
}

export function mapMemberRow(row: Record<string, unknown>): FamilyMember {
  return {
    id: String(row.id),
    familyId: String(row.family_id),
    name: String(row.name),
    relationship: row.relationship as FamilyMember['relationship'],
    gender: row.gender as FamilyMember['gender'],
    dateOfBirth: String(row.date_of_birth),
    age: Number(row.age),
    bloodGroup: row.blood_group ? String(row.blood_group) : undefined,
    avatarEmoji: row.avatar_emoji ? String(row.avatar_emoji) : '👤',
    isPrimaryAccount: Boolean(row.is_primary_account),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  };
}

export function mapCategoryRow(row: Record<string, unknown>): VaultCategory {
  return {
    id: String(row.id),
    familyId: String(row.family_id),
    name: String(row.name),
    slug: String(row.slug),
    emoji: String(row.emoji),
    description: String(row.description || ''),
    parentGroup: row.parent_group as VaultCategory['parentGroup'],
    privacyLevel: row.privacy_level as VaultCategory['privacyLevel'],
    genderScope: row.gender_scope as VaultCategory['genderScope'],
    subcategories: JSON.parse(String(row.subcategories_json || '[]')) as string[],
    isSystemDefault: Boolean(row.is_system_default),
    sortOrder: Number(row.sort_order || 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null
  };
}

export function mapAttachmentRow(row: Record<string, unknown>): ProofAttachment {
  return {
    id: String(row.id),
    itemId: String(row.item_id),
    familyId: String(row.family_id),
    fileName: String(row.file_name),
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes),
    storageKey: String(row.storage_key),
    encrypted: Boolean(row.encrypted),
    uploadedAt: String(row.uploaded_at)
  };
}

export function mapItemRow(db: DatabaseSync, row: Record<string, unknown>): VaultItem {
  const attRows = db
    .prepare('SELECT * FROM attachments WHERE item_id = ? ORDER BY uploaded_at DESC')
    .all(String(row.id)) as Record<string, unknown>[];

  return {
    id: String(row.id),
    familyId: String(row.family_id),
    memberId: String(row.member_id),
    categoryId: String(row.category_id),
    subcategory: String(row.subcategory || ''),
    title: String(row.title),
    attributes: JSON.parse(String(row.attributes_json || '{}')) as Record<string, string | number | boolean>,
    encryptedPayload: row.encrypted_payload ? String(row.encrypted_payload) : undefined,
    notes: String(row.notes || ''),
    attachments: attRows.map(mapAttachmentRow),
    syncStatus: 'SYNCED',
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null
  };
}

export function mapPermissionRow(row: Record<string, unknown>): PermissionRule {
  return {
    id: String(row.id),
    familyId: String(row.family_id),
    viewerMemberId: String(row.viewer_member_id),
    targetMemberId: String(row.target_member_id),
    categorySlug: String(row.category_slug),
    canView: Boolean(row.can_view),
    canEdit: Boolean(row.can_edit)
  };
}
