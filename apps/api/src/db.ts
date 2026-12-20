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
      measurements_json TEXT DEFAULT '{}',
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

    CREATE TABLE IF NOT EXISTS tracked_brands (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      brand_name TEXT NOT NULL,
      shop_name TEXT NOT NULL DEFAULT '',
      website_url TEXT NOT NULL,
      category_hint TEXT NOT NULL DEFAULT 'Apparel & Style',
      target_discount_pct INTEGER NOT NULL DEFAULT 20,
      notes TEXT NOT NULL DEFAULT '',
      last_checked_at TEXT DEFAULT NULL,
      last_status TEXT DEFAULT 'PENDING',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS brand_offers (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      brand_id TEXT NOT NULL,
      brand_name TEXT NOT NULL,
      shop_name TEXT NOT NULL DEFAULT '',
      website_url TEXT NOT NULL,
      offer_title TEXT NOT NULL,
      discount_badge TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'LIVE_SITE',
      is_read INTEGER NOT NULL DEFAULT 0,
      detected_at TEXT NOT NULL
    );
  `);

  const memberCols = db.prepare('PRAGMA table_info(family_members)').all() as Array<{ name: string }>;
  if (!memberCols.some((c) => c.name === 'measurements_json')) {
    db.exec("ALTER TABLE family_members ADD COLUMN measurements_json TEXT DEFAULT '{}'");
  }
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

  db.prepare(
    `INSERT OR IGNORE INTO family_members
     (id, family_id, name, relationship, gender, date_of_birth, age, blood_group, avatar_emoji, measurements_json, is_primary_account, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(
    'mem_admin',
    familyId,
    'Administrator',
    'SELF',
    'MALE',
    '1990-01-01',
    35,
    '',
    '🛡️',
    '{}',
    now,
    now
  );

  // Seed & sync modern top-level icon categories (Reliance Trends, Zudio, Jockey, Ramraj, Pantaloons, Amazon)
  const insertCat = db.prepare(
    `INSERT OR IGNORE INTO categories
     (id, family_id, name, slug, emoji, description, parent_group, privacy_level, gender_scope, subcategories_json, is_system_default, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
  );
  const updateDefaultSubs = db.prepare(
    `UPDATE categories SET name = ?, emoji = ?, description = ?, subcategories_json = ?, sort_order = ?, updated_at = ?
     WHERE id = ? AND family_id = ? AND is_system_default = 1 AND deleted_at IS NULL`
  );

  const modernCategories = [
    {
      id: 'cat_apparel',
      name: 'Apparel & Style',
      slug: 'apparel-style',
      emoji: '👗',
      description: 'Reliance Trends, Zudio, Pantaloons & Ramraj Clothing Collections',
      parentGroup: 'CLOTHING_AND_PERSONAL',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '👕 Clothing & Wardrobe',
        '🧥 Winterwear, Hoodies & Jackets',
        '🪔 Ramraj Veshti, Dhoti & Kurta',
        '🥻 Sarees, Blouses & Ethnic',
        '👗 Kurtis, Anarkali & Fusion',
        '🏋️ Activewear & Athleisure',
        '🏫 School & Office Uniforms'
      ],
      sortOrder: 1
    },
    {
      id: 'cat_footwear',
      name: 'Footwear & Sneakers',
      slug: 'footwear-sneakers',
      emoji: '👟',
      description: 'Zudio, Bata, Trends & Amazon Footwear Sizes & Styles',
      parentGroup: 'CLOTHING_AND_PERSONAL',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '👟 Casual Sneakers & Canvas',
        '🏃 Running & Sports Shoes',
        '👞 Formal Oxfords & Loafers',
        '🩴 Flip-Flops, Slides & Sandals',
        '👠 Heels, Wedges & Ballerinas',
        '🥿 Ethnic Kolhapuris & Juttis',
        '🎒 School Shoes'
      ],
      sortOrder: 2
    },
    {
      id: 'cat_intimates',
      name: 'Intimates & Loungewear',
      slug: 'intimates-loungewear',
      emoji: '🩲',
      description: 'Jockey & Amazon Innerwear, Bras, Thermals & Sleepwear',
      parentGroup: 'CLOTHING_AND_PERSONAL',
      privacyLevel: 'RESTRICTED_PARENTS',
      genderScope: 'ALL',
      subcategories: [
        "🩲 Men's Briefs, Trunks & Boxers",
        "👕 Men's Vests & Thermals",
        "👙 Women's Everyday, T-Shirt & Sports Bras",
        "🩱 Women's Camisoles, Slips & Briefs",
        '🛌 Cotton Pyjama Sets & Nightwear',
        "🧒 Kids' Innerwear & Vests"
      ],
      sortOrder: 3
    },
    {
      id: 'cat_beauty',
      name: 'Beauty & Grooming',
      slug: 'beauty-grooming',
      emoji: '💄',
      description: 'Zudio Beauty, Trends & Amazon Skincare, Makeup & Grooming',
      parentGroup: 'CLOTHING_AND_PERSONAL',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '🧴 Skincare (Face Wash, Moisturizer, SPF)',
        '💋 Makeup (Lipstick, Kajal, Compact, Nails)',
        '💇 Haircare (Shampoo, Serum, Hair Oils)',
        '🌸 Fragrances, Deodorants & Mists',
        "🧔 Men's Beard, Shaving & Trimmer Care"
      ],
      sortOrder: 4
    },
    {
      id: 'cat_accessories',
      name: 'Accessories & Essentials',
      slug: 'accessories-essentials',
      emoji: '⌚',
      description: 'Pantaloons, Zudio & Amazon Watches, Bags, Belts & Jewelry',
      parentGroup: 'CLOTHING_AND_PERSONAL',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '⌚ Watches & Smartwatches',
        '🕶️ Sunglasses & Eyewear',
        '🧳 Handbags, Backpacks & Wallets',
        '🎀 Belts, Ties, Caps & Scarves',
        '💍 Jewelry & Valuables'
      ],
      sortOrder: 5
    },
    {
      id: 'cat_wellness',
      name: 'Health & Wellness',
      slug: 'health-wellness',
      emoji: '🩺',
      description: 'Prescriptions, Doctors, Vitals, Insurance & Lab Reports',
      parentGroup: 'HEALTH',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '💊 Daily Prescriptions & Refills',
        '🏥 Doctor & Clinic Contacts',
        '🧪 Lab Reports & Scans',
        '🩹 First Aid & SOS',
        '🛡️ Health Insurance & Policy'
      ],
      sortOrder: 6
    },
    {
      id: 'cat_mobility',
      name: 'Mobility & Vehicles',
      slug: 'mobility-vehicles',
      emoji: '🚘',
      description: 'RC Book, Insurance, Service Logs, FASTag & Driving Licenses',
      parentGroup: 'ASSETS_AND_MOTORS',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '📄 RC Book & Registration',
        '🛡️ Vehicle Insurance & Claims',
        '🔧 Service, Oil & Tyre Logs',
        '🪪 Driving Licenses',
        '🛣️ FASTag & Fuel Mileage'
      ],
      sortOrder: 7
    },
    {
      id: 'cat_pantry',
      name: 'Home, Pantry & Bills',
      slug: 'home-pantry',
      emoji: '🛒',
      description: 'Groceries, Monthly Bills, Warranties & Price Tracker',
      parentGroup: 'FINANCE_AND_GROCERY',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '🥬 Monthly Groceries & Staples',
        '🧾 Utility Bills & Receipts',
        '⚖️ Online vs Store Price Compare',
        '🏠 Home Appliances & Warranties'
      ],
      sortOrder: 8
    },
    {
      id: 'cat_travel',
      name: 'Travel & Journeys',
      slug: 'travel-journeys',
      emoji: '✈️',
      description: 'Trips, Tickets, Stays, Drivers & Itineraries',
      parentGroup: 'TRAVEL_AND_EDUCATION',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '🎫 Flight, Train & Bus Tickets',
        '🏨 Hotels & Stays',
        '🗺️ Sightseeing & Food Spots',
        '🚖 Cab Drivers & Local Contacts'
      ],
      sortOrder: 9
    },
    {
      id: 'cat_learning',
      name: 'Learning & Identity Vault',
      slug: 'learning-credentials',
      emoji: '🎓',
      description: 'Education, Certificates, Aadhaar, PAN & Passports',
      parentGroup: 'TRAVEL_AND_EDUCATION',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '🏫 School & College Records',
        '📜 Mark Sheets & Certificates',
        '🪪 Aadhaar, PAN & Passports',
        '💰 Fee Receipts & Scholarships'
      ],
      sortOrder: 10
    },
    {
      id: 'cat_decathlon',
      name: 'Decathlon Sports & Outdoor',
      slug: 'decathlon-sports',
      emoji: '🏕️',
      description: 'Quechua Trekking, Kiprun Running, Domyos Gym, Nabaiji Swim & Cycling',
      parentGroup: 'CLOTHING_AND_PERSONAL',
      privacyLevel: 'PUBLIC_FAMILY',
      genderScope: 'ALL',
      subcategories: [
        '🥾 Quechua Trekking & Rain Jackets',
        '🏃 Kiprun Running Shoes & Gear',
        '🏋️ Domyos Gym, Yoga & Track Pants',
        '🏊 Nabaiji Swimwear & Goggles',
        '🚴 Van Rysel / Rockrider Cycling & Helmets',
        '🏸 Artengo Badminton & Racket Sports'
      ],
      sortOrder: 11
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
    updateDefaultSubs.run(
      c.name,
      c.emoji,
      c.description,
      JSON.stringify(c.subcategories),
      c.sortOrder,
      now,
      c.id,
      familyId
    );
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
    measurements: (() => {
      try {
        return JSON.parse(String(row.measurements_json || '{}'));
      } catch {
        return {};
      }
    })(),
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
