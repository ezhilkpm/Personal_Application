import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_FAMILY_CATEGORIES,
  GeminiValidationResult,
  SyncPushPayload,
  validateCategoryLocally,
  VaultCategory,
  VaultItem
} from '@family-vault/shared';
import {
  createDatabase,
  mapAttachmentRow,
  mapCategoryRow,
  mapItemRow,
  mapMemberRow,
  mapPermissionRow
} from './db.js';
import {
  decryptBuffer,
  encryptBuffer,
  encryptJson,
  hashSecret,
  verifySecret
} from './crypto.js';

interface AuthedUser {
  id: string;
  familyId: string;
  memberId: string;
  name: string;
  email: string;
  role: 'OWNER' | 'MEMBER';
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  age?: number;
}

interface AuthedRequest extends Request {
  user?: AuthedUser;
}

const activeTokens = new Map<string, AuthedUser>();

export function createApp(options?: { dbPath?: string; uploadsDir?: string }) {
  const db: DatabaseSync = createDatabase(options?.dbPath);
  const uploadsDir = options?.uploadsDir || path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const app = express();
  app.locals.db = db;
  app.use(cors());
  app.use(express.json({ limit: '15mb' }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 } // 25 MB max proof file
  });

  function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const session = token ? activeTokens.get(token) : undefined;
    if (!session) {
      res.status(401).json({ error: 'Unauthorized. Please login first.' });
      return;
    }
    req.user = session;
    next();
  }

  function issueToken(userRow: Record<string, unknown>) {
    const token = crypto.randomBytes(24).toString('hex');
    const memberRow = db
      .prepare('SELECT gender, age FROM family_members WHERE id = ?')
      .get(String(userRow.member_id)) as { gender?: string; age?: number } | undefined;

    const user: AuthedUser = {
      id: String(userRow.id),
      familyId: String(userRow.family_id),
      memberId: String(userRow.member_id),
      name: String(userRow.name),
      email: String(userRow.email),
      role: (String(userRow.role) as 'OWNER' | 'MEMBER') || 'MEMBER',
      gender: (memberRow?.gender as 'MALE' | 'FEMALE' | 'OTHER') || undefined,
      age: memberRow?.age !== undefined ? Number(memberRow.age) : undefined
    };
    activeTokens.set(token, user);
    return { token, familyId: user.familyId, user };
  }

  function canAccessItem(
    familyId: string,
    viewerMemberId: string,
    targetMemberId: string,
    categoryId: string
  ): boolean {
    if (viewerMemberId === targetMemberId) return true;
    const catRow = db
      .prepare('SELECT slug, privacy_level FROM categories WHERE id = ? AND family_id = ?')
      .get(categoryId, familyId) as { slug: string; privacy_level: string } | undefined;
    if (!catRow) return true;
    if (catRow.privacy_level === 'PRIVATE_OWNER') return false;

    const rule = db
      .prepare(
        `SELECT can_view FROM permission_rules
         WHERE family_id = ? AND viewer_member_id = ? AND target_member_id = ? AND category_slug = ?`
      )
      .get(familyId, viewerMemberId, targetMemberId, catRow.slug) as { can_view: number } | undefined;

    if (rule !== undefined) return Boolean(rule.can_view);
    if (catRow.privacy_level === 'RESTRICTED_PARENTS') {
      const target = db
        .prepare('SELECT relationship FROM family_members WHERE id = ?')
        .get(targetMemberId) as { relationship: string } | undefined;
      const viewer = db
        .prepare('SELECT relationship FROM family_members WHERE id = ?')
        .get(viewerMemberId) as { relationship: string } | undefined;
      if (target?.relationship === 'DAUGHTER' && viewer?.relationship === 'SELF') {
        return false;
      }
    }
    return true;
  }

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: '@family-vault/api (Personal & Family Vault)' });
  });

  // --- AUTH ---
  app.post('/api/auth/login', (req, res) => {
    const { email, password, pin } = req.body as {
      email?: string;
      password?: string;
      pin?: string;
    };
    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
      .get(email.trim()) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const valid =
      (password && verifySecret(password, String(row.password_hash))) ||
      (pin && verifySecret(pin, String(row.pin_hash)));

    if (!valid) {
      res.status(401).json({ error: 'Invalid password or PIN' });
      return;
    }

    res.json(issueToken(row));
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, pin, gender, dateOfBirth, age: inputAge, measurements } = req.body as {
      name: string;
      email: string;
      password: string;
      pin?: string;
      gender: 'MALE' | 'FEMALE' | 'OTHER';
      dateOfBirth?: string;
      age?: number;
      measurements?: Record<string, unknown>;
    };

    if (!name || !email || !password || !gender) {
      res.status(400).json({ error: 'name, email, password, and gender are required' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)')
      .get(email.trim());
    if (existing) {
      res.status(409).json({ error: 'Email or username already registered' });
      return;
    }

    const now = new Date().toISOString();
    const familyId = `FAM-${Math.floor(100000 + Math.random() * 900000)}`;
    const memberId = `mem_${crypto.randomUUID().slice(0, 8)}`;
    const userId = `usr_${crypto.randomUUID().slice(0, 8)}`;
    const birthYear = Number((dateOfBirth || '1995-01-01').slice(0, 4)) || 1995;
    const age = inputAge && Number(inputAge) > 0 ? Number(inputAge) : Math.max(1, new Date().getFullYear() - birthYear);

    db.prepare('INSERT INTO families (id, name, created_at) VALUES (?, ?, ?)').run(
      familyId,
      `${name}'s Personal Vault`,
      now
    );

    db.prepare(
      `INSERT INTO family_members
       (id, family_id, name, relationship, gender, date_of_birth, age, avatar_emoji, measurements_json, is_primary_account, created_at, updated_at)
       VALUES (?, ?, ?, 'SELF', ?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      memberId,
      familyId,
      name,
      gender,
      dateOfBirth || '1995-01-01',
      age,
      gender === 'FEMALE' ? '👩' : '👨',
      JSON.stringify(measurements || {}),
      now,
      now
    );

    db.prepare(
      `INSERT INTO users (id, family_id, member_id, name, email, password_hash, pin_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'MEMBER', ?)`
    ).run(userId, familyId, memberId, name, email.trim(), hashSecret(password), hashSecret(pin || '123456'), now);

    // Copy modern categories from default template or DEFAULT_FAMILY_CATEGORIES
    const templateCats = db
      .prepare("SELECT * FROM categories WHERE family_id = 'FAM-000001' AND deleted_at IS NULL")
      .all() as Record<string, unknown>[];

    const insertCat = db.prepare(
      `INSERT INTO categories
       (id, family_id, name, slug, emoji, description, parent_group, privacy_level, gender_scope, subcategories_json, is_system_default, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
    );
    if (templateCats.length > 0) {
      for (const tpl of templateCats) {
        insertCat.run(
          `cat_${familyId}_${String(tpl.slug)}`,
          familyId,
          String(tpl.name),
          String(tpl.slug),
          String(tpl.emoji),
          String(tpl.description || ''),
          String(tpl.parent_group),
          String(tpl.privacy_level),
          String(tpl.gender_scope),
          String(tpl.subcategories_json),
          Number(tpl.sort_order || 0),
          now,
          now
        );
      }
    } else {
      for (const tpl of DEFAULT_FAMILY_CATEGORIES) {
        insertCat.run(
          `cat_${familyId}_${tpl.slug}`,
          familyId,
          tpl.name,
          tpl.slug,
          tpl.emoji,
          tpl.description,
          tpl.parentGroup,
          tpl.privacyLevel,
          tpl.genderScope,
          JSON.stringify(tpl.subcategories),
          tpl.sortOrder,
          now,
          now
        );
      }
    }

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    res.status(201).json(issueToken(userRow));
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword, newPin } = req.body as {
      currentPassword?: string;
      newPassword?: string;
      newPin?: string;
    };
    if (!currentPassword || !newPassword || newPassword.length < 4) {
      res.status(400).json({ error: 'Current password and new password (min 4 chars) are required' });
      return;
    }
    const userRow = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(req.user!.id) as Record<string, unknown> | undefined;
    if (!userRow || !verifySecret(currentPassword, String(userRow.password_hash))) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }
    if (newPin && !/^\d{4,6}$/.test(newPin)) {
      res.status(400).json({ error: 'Mobile PIN must be 4 to 6 digits' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ?, pin_hash = ? WHERE id = ?').run(
      hashSecret(newPassword),
      newPin ? hashSecret(newPin) : String(userRow.pin_hash),
      req.user!.id
    );
    res.json({ ok: true, message: 'Password updated successfully' });
  });

  // --- FAMILY MEMBERS ---
  app.get('/api/members', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM family_members WHERE family_id = ? ORDER BY is_primary_account DESC, age DESC')
      .all(req.user!.familyId) as Record<string, unknown>[];
    res.json(rows.map(mapMemberRow));
  });

  app.post('/api/members', requireAuth, (req: AuthedRequest, res) => {
    const { name, relationship, gender, dateOfBirth, age, bloodGroup, avatarEmoji, measurements } = req.body;
    if (!name || !relationship || !gender) {
      res.status(400).json({ error: 'name, relationship, and gender are required' });
      return;
    }
    const id = `mem_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO family_members
       (id, family_id, name, relationship, gender, date_of_birth, age, blood_group, avatar_emoji, measurements_json, is_primary_account, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    ).run(
      id,
      req.user!.familyId,
      String(name).trim(),
      relationship,
      gender,
      dateOfBirth || '2000-01-01',
      Number(age) || 25,
      bloodGroup || '',
      avatarEmoji || '👤',
      JSON.stringify(measurements || {}),
      now,
      now
    );
    const created = db.prepare('SELECT * FROM family_members WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json(mapMemberRow(created));
  });

  app.put('/api/members/:id', requireAuth, (req: AuthedRequest, res) => {
    const memberId = String(req.params.id);
    const existing = db
      .prepare('SELECT * FROM family_members WHERE id = ? AND family_id = ?')
      .get(memberId, req.user!.familyId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Family member not found' });
      return;
    }
    const { name, relationship, gender, dateOfBirth, age, bloodGroup, avatarEmoji, measurements } = req.body;
    const now = new Date().toISOString();
    const nextName = name !== undefined ? String(name).trim() : String(existing.name);
    const nextRel = relationship !== undefined ? relationship : String(existing.relationship);
    const nextGender = gender !== undefined ? gender : String(existing.gender);
    const nextDob = dateOfBirth !== undefined ? dateOfBirth : String(existing.date_of_birth);
    const nextAge = age !== undefined ? Number(age) : Number(existing.age);
    const nextBlood = bloodGroup !== undefined ? bloodGroup : String(existing.blood_group || '');
    const nextEmoji = avatarEmoji !== undefined ? avatarEmoji : String(existing.avatar_emoji || '👤');
    const nextMeas =
      measurements !== undefined ? JSON.stringify(measurements) : String(existing.measurements_json || '{}');

    db.prepare(
      `UPDATE family_members
       SET name = ?, relationship = ?, gender = ?, date_of_birth = ?, age = ?, blood_group = ?, avatar_emoji = ?, measurements_json = ?, updated_at = ?
       WHERE id = ? AND family_id = ?`
    ).run(nextName, nextRel, nextGender, nextDob, nextAge, nextBlood, nextEmoji, nextMeas, now, memberId, req.user!.familyId);

    if (memberId === req.user!.memberId && name !== undefined) {
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run(nextName, req.user!.id);
    }

    const updated = db.prepare('SELECT * FROM family_members WHERE id = ?').get(memberId) as Record<string, unknown>;
    res.json(mapMemberRow(updated));
  });

  app.delete('/api/members/:id', requireAuth, (req: AuthedRequest, res) => {
    const memberId = String(req.params.id);
    const existing = db
      .prepare('SELECT * FROM family_members WHERE id = ? AND family_id = ?')
      .get(memberId, req.user!.familyId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Family member not found' });
      return;
    }
    if (Boolean(existing.is_primary_account) || memberId === req.user!.memberId) {
      res.status(400).json({ error: 'Primary account member cannot be deleted' });
      return;
    }
    db.prepare('DELETE FROM family_members WHERE id = ? AND family_id = ?').run(memberId, req.user!.familyId);
    res.json({ ok: true, id: memberId });
  });

  // --- CATEGORIES (CREATE / EDIT / DELETE) ---
  app.get('/api/categories', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(
        'SELECT * FROM categories WHERE family_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC, name ASC'
      )
      .all(req.user!.familyId) as Record<string, unknown>[];
    res.json(rows.map(mapCategoryRow));
  });

  app.post('/api/categories', requireAuth, (req: AuthedRequest, res) => {
    const { name, emoji, description, parentGroup, privacyLevel, genderScope, subcategories } =
      req.body as Partial<VaultCategory>;
    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Category name is required' });
      return;
    }
    const now = new Date().toISOString();
    const slugBase = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = `cat_${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${slugBase}-${id.slice(-4)}`;
    const subs = Array.isArray(subcategories) && subcategories.length > 0 ? subcategories : ['General'];

    db.prepare(
      `INSERT INTO categories
       (id, family_id, name, slug, emoji, description, parent_group, privacy_level, gender_scope, subcategories_json, is_system_default, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 99, ?, ?)`
    ).run(
      id,
      req.user!.familyId,
      name.trim(),
      slug,
      emoji || '📁',
      description || '',
      parentGroup || 'CUSTOM',
      privacyLevel || 'PUBLIC_FAMILY',
      genderScope || 'ALL',
      JSON.stringify(subs),
      now,
      now
    );

    const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json(mapCategoryRow(created));
  });

  app.put('/api/categories/:id', requireAuth, (req: AuthedRequest, res) => {
    const catId = String(req.params.id);
    const existing = db
      .prepare('SELECT * FROM categories WHERE id = ? AND family_id = ? AND deleted_at IS NULL')
      .get(catId, req.user!.familyId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }

    const { name, emoji, description, parentGroup, privacyLevel, genderScope, subcategories } =
      req.body as Partial<VaultCategory>;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE categories SET
        name = ?, emoji = ?, description = ?, parent_group = ?, privacy_level = ?,
        gender_scope = ?, subcategories_json = ?, updated_at = ?
       WHERE id = ? AND family_id = ?`
    ).run(
      name !== undefined ? name.trim() : String(existing.name),
      emoji !== undefined ? emoji : String(existing.emoji),
      description !== undefined ? description : String(existing.description || ''),
      parentGroup !== undefined ? parentGroup : String(existing.parent_group),
      privacyLevel !== undefined ? privacyLevel : String(existing.privacy_level),
      genderScope !== undefined ? genderScope : String(existing.gender_scope),
      subcategories !== undefined ? JSON.stringify(subcategories) : String(existing.subcategories_json || '[]'),
      now,
      catId,
      req.user!.familyId
    );

    const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(catId) as Record<
      string,
      unknown
    >;
    res.json(mapCategoryRow(updated));
  });

  app.delete('/api/categories/:id', requireAuth, (req: AuthedRequest, res) => {
    const catId = String(req.params.id);
    const existing = db
      .prepare('SELECT id FROM categories WHERE id = ? AND family_id = ? AND deleted_at IS NULL')
      .get(catId, req.user!.familyId);
    if (!existing) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE categories SET deleted_at = ?, updated_at = ? WHERE id = ? AND family_id = ?').run(
      now,
      now,
      catId,
      req.user!.familyId
    );
    res.json({ ok: true, id: catId });
  });

  // --- VAULT ITEMS ---
  app.get('/api/items', requireAuth, (req: AuthedRequest, res) => {
    const { categoryId, memberId } = req.query as { categoryId?: string; memberId?: string };
    let sql = 'SELECT * FROM vault_items WHERE family_id = ? AND deleted_at IS NULL';
    const args: (string | number)[] = [req.user!.familyId];
    if (categoryId) {
      sql += ' AND category_id = ?';
      args.push(categoryId);
    }
    if (memberId) {
      sql += ' AND member_id = ?';
      args.push(memberId);
    }
    sql += ' ORDER BY updated_at DESC';

    const rows = db.prepare(sql).all(...args) as Record<string, unknown>[];
    const visible = rows.filter((r) =>
      canAccessItem(
        req.user!.familyId,
        req.user!.memberId,
        String(r.member_id),
        String(r.category_id)
      )
    );
    res.json(visible.map((r) => mapItemRow(db, r)));
  });

  app.post('/api/items', requireAuth, (req: AuthedRequest, res) => {
    const { memberId, categoryId, subcategory, title, attributes, notes } = req.body as Partial<VaultItem>;
    const effectiveMemberId = memberId || req.user!.memberId;
    if (!title || !categoryId || !effectiveMemberId) {
      res.status(400).json({ error: 'title and categoryId are required' });
      return;
    }
    const id = `itm_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const attrs = attributes || {};
    const itemNotes = notes || '';
    const enc = encryptJson({ attributes: attrs, notes: itemNotes }, req.user!.familyId);

    db.prepare(
      `INSERT INTO vault_items
       (id, family_id, member_id, category_id, subcategory, title, attributes_json, encrypted_payload, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user!.familyId,
      effectiveMemberId,
      categoryId,
      subcategory || 'General',
      title.trim(),
      JSON.stringify(attrs),
      enc,
      itemNotes,
      now,
      now
    );

    const created = db.prepare('SELECT * FROM vault_items WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json(mapItemRow(db, created));
  });

  app.put('/api/items/:id', requireAuth, (req: AuthedRequest, res) => {
    const itemId = String(req.params.id);
    const existing = db
      .prepare('SELECT * FROM vault_items WHERE id = ? AND family_id = ? AND deleted_at IS NULL')
      .get(itemId, req.user!.familyId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }

    const { subcategory, title, attributes, notes } = req.body as Partial<VaultItem>;
    const now = new Date().toISOString();
    const nextAttrs =
      attributes !== undefined
        ? attributes
        : (JSON.parse(String(existing.attributes_json || '{}')) as Record<string, string | number | boolean>);
    const nextNotes = notes !== undefined ? notes : String(existing.notes || '');
    const enc = encryptJson({ attributes: nextAttrs, notes: nextNotes }, req.user!.familyId);

    db.prepare(
      `UPDATE vault_items SET
        subcategory = ?, title = ?, attributes_json = ?, encrypted_payload = ?, notes = ?, updated_at = ?
       WHERE id = ? AND family_id = ?`
    ).run(
      subcategory !== undefined ? subcategory : String(existing.subcategory || ''),
      title !== undefined ? title.trim() : String(existing.title),
      JSON.stringify(nextAttrs),
      enc,
      nextNotes,
      now,
      itemId,
      req.user!.familyId
    );

    const updated = db.prepare('SELECT * FROM vault_items WHERE id = ?').get(itemId) as Record<
      string,
      unknown
    >;
    res.json(mapItemRow(db, updated));
  });

  app.delete('/api/items/:id', requireAuth, (req: AuthedRequest, res) => {
    const itemId = String(req.params.id);
    const now = new Date().toISOString();
    db.prepare('UPDATE vault_items SET deleted_at = ?, updated_at = ? WHERE id = ? AND family_id = ?').run(
      now,
      now,
      itemId,
      req.user!.familyId
    );
    res.json({ ok: true, id: itemId });
  });

  // --- ENCRYPTED PROOF DOCUMENT / IMAGE / PDF / DOC UPLOAD ---
  app.post('/api/items/:id/attachments', requireAuth, upload.single('file'), (req: AuthedRequest, res) => {
    const itemId = String(req.params.id);
    const item = db
      .prepare('SELECT id FROM vault_items WHERE id = ? AND family_id = ? AND deleted_at IS NULL')
      .get(itemId, req.user!.familyId);
    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const attId = `att_${crypto.randomUUID().slice(0, 8)}`;
    const storageKey = `${req.user!.familyId}_${attId}.enc`;
    const encryptedData = encryptBuffer(req.file.buffer, req.user!.familyId);
    fs.writeFileSync(path.join(uploadsDir, storageKey), encryptedData);

    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO attachments
       (id, item_id, family_id, file_name, mime_type, size_bytes, storage_key, encrypted, uploaded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    ).run(
      attId,
      itemId,
      req.user!.familyId,
      req.file.originalname,
      req.file.mimetype || 'application/octet-stream',
      req.file.size,
      storageKey,
      now
    );

    const row = db.prepare('SELECT * FROM attachments WHERE id = ?').get(attId) as Record<string, unknown>;
    res.status(201).json(mapAttachmentRow(row));
  });

  app.get('/api/attachments/:id/download', requireAuth, (req: AuthedRequest, res) => {
    const attId = String(req.params.id);
    const row = db
      .prepare('SELECT * FROM attachments WHERE id = ? AND family_id = ?')
      .get(attId, req.user!.familyId) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Attachment not found' });
      return;
    }
    const filePath = path.join(uploadsDir, String(row.storage_key));
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Encrypted file missing on disk' });
      return;
    }
    const decrypted = decryptBuffer(fs.readFileSync(filePath), req.user!.familyId);
    res.setHeader('Content-Type', String(row.mime_type));
    res.setHeader('Content-Disposition', `inline; filename="${String(row.file_name)}"`);
    res.send(decrypted);
  });

  // --- GEMINI AI CATEGORY & CLOTHING VALIDATOR ---
  app.post('/api/ai/validate-category', requireAuth, async (req: AuthedRequest, res) => {
    const { query, geminiApiKey } = req.body as { query?: string; geminiApiKey?: string };
    if (!query || !query.trim()) {
      res.status(400).json({ error: 'query is required' });
      return;
    }

    const apiKey = geminiApiKey || process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const prompt = `Classify this personal/family item or category "${query}" for a family vault app.
Return ONLY valid JSON with keys:
{
  "valid": true,
  "suggestedCategory": "short category name (e.g. Clothes & Apparel, Clothing Accessories, Innerwear & Loungewear, Footwear, Personal Belongings & IDs)",
  "suggestedParentGroup": "CLOTHING_AND_PERSONAL|HEALTH|ASSETS_AND_MOTORS|FINANCE_AND_GROCERY|TRAVEL_AND_EDUCATION|CUSTOM",
  "suggestedSubcategories": ["sub1", "sub2", "sub3"],
  "genderScope": "ALL|MALE|FEMALE",
  "notes": "brief helpful tip"
}`;
        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' }
            })
          }
        );
        if (aiRes.ok) {
          const data = (await aiRes.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText) as Omit<GeminiValidationResult, 'source'>;
            res.json({ ...parsed, source: 'GEMINI_AI' });
            return;
          }
        }
      } catch {
        // Fall back to deterministic rules below
      }
    }

    res.json(validateCategoryLocally(query));
  });

  // --- GEMINI AI PRODUCT SCAN & VIRTUAL TRY-ON FIT GENERATOR ---
  app.post('/api/ai/virtual-tryon', requireAuth, async (req: AuthedRequest, res) => {
    const {
      productQuery,
      userGender,
      userAge,
      userSizes,
      productPhotoBase64,
      userPhotoBase64,
      geminiApiKey
    } = req.body as {
      productQuery?: string;
      userGender?: string;
      userAge?: number;
      userSizes?: Record<string, string | number>;
      productPhotoBase64?: string;
      userPhotoBase64?: string;
      geminiApiKey?: string;
    };

    const queryText = (productQuery || '').trim();
    if (!queryText && !productPhotoBase64) {
      res.status(400).json({ error: 'Provide a product name/model code or scan a product photo.' });
      return;
    }

    const genderLabel = userGender === 'FEMALE' ? 'Indian woman' : 'Indian man';
    const ageLabel = userAge ? `${userAge}-year-old` : 'adult';
    const sizesSummary = userSizes
      ? `Waist ${userSizes.waistInches || 32}", Hip ${userSizes.hipInches || 38}", Chest ${userSizes.chestInches || 40}", Height ${userSizes.heightCm || 172} cm, Inseam ${userSizes.inseamInches || 30}"`
      : 'Standard fit';

    let fitSummary = `Recommended size for ${queryText || 'scanned product'} based on ${sizesSummary}:`;
    let recommendedSize = userSizes?.shirtTag ? String(userSizes.shirtTag) : 'L / Waist 32';
    let fitChecks: string[] = [
      'Check shoulder/waist seam alignment in natural standing posture.',
      'Perform 60-second sit & arm-raise test for comfort ease.'
    ];
    let generatedImageDataUrl = '';
    let source: 'GEMINI_AI' | 'LOCAL_PREVIEW' = 'LOCAL_PREVIEW';

    const apiKey = geminiApiKey || process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        // 1. Text + Vision analysis of scanned product & fit
        const analysisParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
          {
            text: `You are an Indian retail & Decathlon/Trends/Zudio/Jockey/Ramraj/Pantaloons/Amazon fit expert.
Analyze the product "${queryText || 'shown in image'}" for a ${ageLabel} ${genderLabel} with measurements: ${sizesSummary}.
Return ONLY JSON:
{
  "recommendedSize": "exact size to buy (e.g. EU L / Waist 32 x 30)",
  "fitSummary": "2-sentence fit explanation",
  "fitChecks": ["check 1", "check 2", "check 3"]
}`
          }
        ];
        if (productPhotoBase64) {
          const clean = productPhotoBase64.replace(/^data:image\/\w+;base64,/, '');
          analysisParts.push({ inlineData: { mimeType: 'image/jpeg', data: clean } });
        }

        const textRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: analysisParts }],
              generationConfig: { responseMimeType: 'application/json' }
            })
          }
        );

        if (textRes.ok) {
          const tData = (await textRes.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const raw = tData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (raw) {
            const parsed = JSON.parse(raw) as {
              recommendedSize?: string;
              fitSummary?: string;
              fitChecks?: string[];
            };
            if (parsed.recommendedSize) recommendedSize = parsed.recommendedSize;
            if (parsed.fitSummary) fitSummary = parsed.fitSummary;
            if (Array.isArray(parsed.fitChecks) && parsed.fitChecks.length > 0) {
              fitChecks = parsed.fitChecks;
            }
          }
        }

        // 2. Generate Virtual Try-On image showing the user wearing the product
        const imgParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
          {
            text: `Create a high-resolution studio fashion fit-preview photograph of a ${ageLabel} ${genderLabel} (${sizesSummary}) wearing: ${queryText || 'the scanned apparel item'}. Full-body standing pose on clean light gray studio background so the garment drape, length, and fit are clearly visible.`
          }
        ];
        if (userPhotoBase64) {
          const cleanUser = userPhotoBase64.replace(/^data:image\/\w+;base64,/, '');
          imgParts.push({ inlineData: { mimeType: 'image/jpeg', data: cleanUser } });
        }
        if (productPhotoBase64) {
          const cleanProd = productPhotoBase64.replace(/^data:image\/\w+;base64,/, '');
          imgParts.push({ inlineData: { mimeType: 'image/jpeg', data: cleanProd } });
        }

        const imgRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: imgParts }],
              generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
            })
          }
        );

        if (imgRes.ok) {
          const iData = (await imgRes.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> };
            }>;
          };
          const imgPart = iData.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
          if (imgPart?.inlineData?.data) {
            const mime = imgPart.inlineData.mimeType || 'image/png';
            generatedImageDataUrl = `data:${mime};base64,${imgPart.inlineData.data}`;
            source = 'GEMINI_AI';
          }
        }
      } catch {
        // Fallback to local studio fit preview below
      }
    }

    if (!generatedImageDataUrl) {
      const safeTitle = (queryText || 'Scanned Product').replace(/[<>&"']/g, '').slice(0, 36);
      const safeSize = recommendedSize.replace(/[<>&"']/g, '').slice(0, 28);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="100%" stop-color="#e0f2fe"/>
          </linearGradient>
        </defs>
        <rect width="640" height="420" rx="20" fill="url(#bg)"/>
        <circle cx="170" cy="85" r="32" fill="#1e293b"/>
        <path d="M120 130 Q170 115 220 130 L245 240 L215 245 L205 175 L205 365 L175 365 L175 255 L165 255 L165 365 L135 365 L135 175 L125 245 L95 240 Z" fill="#1d4ed8" opacity="0.9"/>
        <line x1="128" y1="165" x2="212" y2="165" stroke="#fbbf24" stroke-width="2" stroke-dasharray="5,4"/>
        <line x1="135" y1="240" x2="205" y2="240" stroke="#fbbf24" stroke-width="2" stroke-dasharray="5,4"/>
        <rect x="280" y="45" width="320" height="330" rx="16" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="305" y="85" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8">VIRTUAL FIT PREVIEW</text>
        <text x="305" y="118" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="#0f172a">${safeTitle}</text>
        <text x="305" y="152" font-family="Arial, sans-serif" font-size="13" fill="#475569">Profile: ${ageLabel} ${genderLabel}</text>
        <rect x="305" y="175" width="270" height="64" rx="10" fill="#ecfdf5" stroke="#a7f3d0"/>
        <text x="320" y="200" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#065f46">RECOMMENDED SIZE TO BUY</text>
        <text x="320" y="224" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#047857">${safeSize}</text>
        <text x="305" y="275" font-family="Arial, sans-serif" font-size="12" fill="#334155">Add your Gemini API Key in the scanner</text>
        <text x="305" y="295" font-family="Arial, sans-serif" font-size="12" fill="#334155">to generate a photorealistic AI try-on photo.</text>
      </svg>`;
      generatedImageDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
    }

    res.json({
      productQuery: queryText || 'Scanned Product',
      recommendedSize,
      fitSummary,
      fitChecks,
      generatedImageDataUrl,
      source
    });
  });

  app.post('/api/ai/generate-product-image', requireAuth, async (req: AuthedRequest, res) => {
    const { title, categoryName, subcategory, attributes, geminiApiKey } = (req.body || {}) as {
      title?: string;
      categoryName?: string;
      subcategory?: string;
      attributes?: Record<string, string>;
      geminiApiKey?: string;
    };

    const productTitle = (title || '').trim();
    if (!productTitle) {
      res.status(400).json({ error: 'Product title is required to generate an image.' });
      return;
    }

    const apiKey = geminiApiKey || process.env.GEMINI_API_KEY || '';
    const attrSummary = Object.entries(attributes || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    let imageDataUrl = '';
    let source: 'GEMINI_AI' | 'STUDIO_CARD' = 'STUDIO_CARD';

    if (apiKey) {
      try {
        const prompt = `Create a clean, high-resolution e-commerce studio product photograph of: ${productTitle}. Category: ${categoryName || 'Personal Item'} / ${subcategory || 'General'}. ${attrSummary ? `Details: ${attrSummary}.` : ''} Minimal light gray studio background, crisp lighting, no text or watermarks.`;
        const imgRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
            })
          }
        );
        if (imgRes.ok) {
          const iData = (await imgRes.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> };
            }>;
          };
          const imgPart = iData.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
          if (imgPart?.inlineData?.data) {
            const mime = imgPart.inlineData.mimeType || 'image/png';
            imageDataUrl = `data:${mime};base64,${imgPart.inlineData.data}`;
            source = 'GEMINI_AI';
          }
        }
      } catch {
        // Fall back to studio SVG card below
      }
    }

    if (!imageDataUrl) {
      const safeTitle = productTitle.replace(/[<>&"']/g, '').slice(0, 38);
      const safeSub = (subcategory || categoryName || 'Vault Record').replace(/[<>&"']/g, '').slice(0, 34);
      const safeAttr = (attrSummary || 'Encrypted Personal Vault Product').replace(/[<>&"']/g, '').slice(0, 48);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="360" viewBox="0 0 520 360">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="100%" stop-color="#e0f2fe"/>
          </linearGradient>
        </defs>
        <rect width="520" height="360" rx="20" fill="url(#bg)"/>
        <rect x="28" y="28" width="464" height="304" rx="16" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="260" cy="135" r="54" fill="#eff6ff" stroke="#93c5fd" stroke-width="2"/>
        <text x="260" y="148" text-anchor="middle" font-family="system-ui, sans-serif" font-size="40">🛍️</text>
        <text x="260" y="224" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="800" fill="#0f172a">${safeTitle}</text>
        <text x="260" y="250" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#1d4ed8">${safeSub}</text>
        <text x="260" y="282" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#475569">${safeAttr}</text>
      </svg>`;
      imageDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
    }

    res.json({ imageDataUrl, source });
  });

  app.post('/api/ai/useful-summary', requireAuth, async (req: AuthedRequest, res) => {
    const { memberId } = (req.body || {}) as { memberId?: string };
    const familyId = req.user!.familyId;
    const targetMemberId = memberId || req.user!.memberId;

    const memberRow = db
      .prepare('SELECT * FROM family_members WHERE id = ? AND family_id = ?')
      .get(targetMemberId, familyId) as Record<string, unknown> | undefined;
    const member = memberRow ? mapMemberRow(memberRow) : null;
    const ms = member?.measurements || {};

    const itemRows = db
      .prepare('SELECT * FROM vault_items WHERE family_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC')
      .all(familyId) as Record<string, unknown>[];
    const items = itemRows.map((r) => mapItemRow(db, r));

    const unreadOffers = (
      db
        .prepare('SELECT COUNT(*) as cnt FROM brand_offers WHERE family_id = ? AND is_read = 0')
        .get(familyId) as { cnt: number }
    ).cnt;

    const quickSizeCard = member
      ? `${member.name} (${member.gender}, ${member.age}y): ${
          member.gender === 'FEMALE' ? 'Bust' : 'Chest'
        } ${ms.chestInches ?? '—'}" • Waist ${ms.waistInches ?? '—'}" • Height ${ms.heightCm ?? '—'}cm • Tag ${ms.shirtTag || '—'}${
          ms.footLengthCm ? ` • Foot ${ms.footLengthCm}cm` : ''
        }`
      : 'Set your 4 quick body sizes in Profile for instant fit recommendations.';

    const hasHealth = items.some((i) => /medicine|prescription|doctor|allergy|lab/i.test(i.subcategory + i.title));
    const hasVehicle = items.some((i) => /rc|insurance|license|service|vehicle/i.test(i.subcategory + i.title));
    const hasGrocery = items.some((i) => /grocery|pantry|bill|ration/i.test(i.subcategory + i.title));
    const hasFootwear = items.some((i) => /shoe|heel|sandal|footwear|jutti/i.test(i.subcategory + i.title));

    const missingEssentials: Array<{
      title: string;
      categorySlug: string;
      subcategory: string;
      reason: string;
    }> = [];
    if (!hasVehicle) {
      missingEssentials.push({
        title: 'Vehicle RC & Insurance',
        categorySlug: 'mobility-vehicles',
        subcategory: 'RC Book & Registration',
        reason: 'Keep RC, insurance & service dates handy at traffic stops or renewals.'
      });
    }
    if (!hasHealth) {
      missingEssentials.push({
        title: 'Regular Medicines & Blood Group',
        categorySlug: 'health-wellness',
        subcategory: 'Prescriptions & Medicines',
        reason: 'Quick access to dosage, doctor notes & prescriptions in emergencies.'
      });
    }
    if (!hasGrocery) {
      missingEssentials.push({
        title: 'Monthly Grocery & Bills',
        categorySlug: 'home-pantry-bills',
        subcategory: 'Monthly Grocery List',
        reason: 'Track recurring household staples & compare prices.'
      });
    }
    if (!hasFootwear) {
      missingEssentials.push({
        title: 'Everyday Shoe Size',
        categorySlug: 'footwear-sneakers',
        subcategory: 'Running & Sports Shoes',
        reason: 'Save UK/EU shoe size once for fast online/store shopping.'
      });
    }

    let highlights: string[] = [
      `You have ${items.length} encrypted record(s) saved across your family vault.`,
      unreadOffers > 0
        ? `🔔 ${unreadOffers} new brand/shop offer alert(s) waiting in Brands & Offers.`
        : 'Save your favorite brands in Brands & Offers for daily website discount checks.',
      ms.chestInches && ms.waistInches
        ? `Your core shopping sizes (${member?.gender === 'FEMALE' ? 'Bust' : 'Chest'} ${ms.chestInches}", Waist ${ms.waistInches}") are ready for instant use.`
        : 'Add your 4 quick body sizes in Profile so clothing & footwear sizes auto-calculate.'
    ];
    let source: 'GEMINI_AI' | 'LOCAL_SMART' = 'LOCAL_SMART';

    const apiKey = process.env.GEMINI_API_KEY || '';
    if (apiKey) {
      try {
        const prompt = `You are a practical personal assistant for a family vault app. Summarize 3 short, ultra-useful everyday tips (max 18 words each) based on:
Member: ${member?.name || 'User'} (${member?.gender || 'ALL'}, age ${member?.age || 30})
Saved items (${items.length}): ${items.slice(0, 12).map((i) => `${i.subcategory}: ${i.title}`).join('; ') || 'None yet'}
Unread brand offers: ${unreadOffers}
Return strict JSON: { "highlights": ["tip 1", "tip 2", "tip 3"] }`;

        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' }
            })
          }
        );
        if (gRes.ok) {
          const gData = (await gRes.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const raw = gData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (raw) {
            const parsed = JSON.parse(raw) as { highlights?: string[] };
            if (Array.isArray(parsed.highlights) && parsed.highlights.length > 0) {
              highlights = parsed.highlights.slice(0, 4);
              source = 'GEMINI_AI';
            }
          }
        }
      } catch {
        // Keep local smart highlights
      }
    }

    res.json({
      quickSizeCard,
      highlights,
      missingEssentials: missingEssentials.slice(0, 3),
      source
    });
  });

  // --- OFFLINE/ONLINE SYNC ENGINE ---
  app.get('/api/sync', requireAuth, (req: AuthedRequest, res) => {
    const familyId = req.user!.familyId;
    const members = (
      db.prepare('SELECT * FROM family_members WHERE family_id = ?').all(familyId) as Record<string, unknown>[]
    ).map(mapMemberRow);

    const categories = (
      db
        .prepare('SELECT * FROM categories WHERE family_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC')
        .all(familyId) as Record<string, unknown>[]
    ).map(mapCategoryRow);

    const rawItems = db
      .prepare('SELECT * FROM vault_items WHERE family_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC')
      .all(familyId) as Record<string, unknown>[];
    const items = rawItems
      .filter((r) =>
        canAccessItem(familyId, req.user!.memberId, String(r.member_id), String(r.category_id))
      )
      .map((r) => mapItemRow(db, r));

    const permissions = (
      db.prepare('SELECT * FROM permission_rules WHERE family_id = ?').all(familyId) as Record<string, unknown>[]
    ).map(mapPermissionRow);

    res.json({
      serverTime: new Date().toISOString(),
      members,
      categories,
      items,
      permissions
    });
  });

  app.post('/api/sync', requireAuth, (req: AuthedRequest, res) => {
    const familyId = req.user!.familyId;
    const body = req.body as SyncPushPayload;
    const now = new Date().toISOString();

    if (Array.isArray(body.categories)) {
      for (const cat of body.categories) {
        const existing = db
          .prepare('SELECT id FROM categories WHERE id = ? AND family_id = ?')
          .get(cat.id, familyId);
        if (existing) {
          db.prepare(
            `UPDATE categories SET name = ?, emoji = ?, description = ?, privacy_level = ?,
             gender_scope = ?, subcategories_json = ?, updated_at = ?, deleted_at = ?
             WHERE id = ? AND family_id = ?`
          ).run(
            cat.name,
            cat.emoji || '📁',
            cat.description || '',
            cat.privacyLevel || 'PUBLIC_FAMILY',
            cat.genderScope || 'ALL',
            JSON.stringify(cat.subcategories || []),
            cat.updatedAt || now,
            cat.deletedAt || null,
            cat.id,
            familyId
          );
        } else {
          db.prepare(
            `INSERT INTO categories
             (id, family_id, name, slug, emoji, description, parent_group, privacy_level, gender_scope, subcategories_json, is_system_default, sort_order, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
          ).run(
            cat.id,
            familyId,
            cat.name,
            cat.slug || cat.id,
            cat.emoji || '📁',
            cat.description || '',
            cat.parentGroup || 'CUSTOM',
            cat.privacyLevel || 'PUBLIC_FAMILY',
            cat.genderScope || 'ALL',
            JSON.stringify(cat.subcategories || ['General']),
            cat.sortOrder || 99,
            cat.createdAt || now,
            cat.updatedAt || now,
            cat.deletedAt || null
          );
        }
      }
    }

    if (Array.isArray(body.items)) {
      for (const item of body.items) {
        const enc = encryptJson({ attributes: item.attributes || {}, notes: item.notes || '' }, familyId);
        const existing = db
          .prepare('SELECT id FROM vault_items WHERE id = ? AND family_id = ?')
          .get(item.id, familyId);
        if (existing) {
          db.prepare(
            `UPDATE vault_items SET category_id = ?, subcategory = ?, title = ?, attributes_json = ?,
             encrypted_payload = ?, notes = ?, updated_at = ?, deleted_at = ?
             WHERE id = ? AND family_id = ?`
          ).run(
            item.categoryId,
            item.subcategory || 'General',
            item.title,
            JSON.stringify(item.attributes || {}),
            enc,
            item.notes || '',
            item.updatedAt || now,
            item.deletedAt || null,
            item.id,
            familyId
          );
        } else {
          db.prepare(
            `INSERT INTO vault_items
             (id, family_id, member_id, category_id, subcategory, title, attributes_json, encrypted_payload, notes, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            item.id,
            familyId,
            item.memberId,
            item.categoryId,
            item.subcategory || 'General',
            item.title,
            JSON.stringify(item.attributes || {}),
            enc,
            item.notes || '',
            item.createdAt || now,
            item.updatedAt || now,
            item.deletedAt || null
          );
        }
      }
    }

    // Return fresh state
    const members = (
      db.prepare('SELECT * FROM family_members WHERE family_id = ?').all(familyId) as Record<string, unknown>[]
    ).map(mapMemberRow);
    const categories = (
      db
        .prepare('SELECT * FROM categories WHERE family_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC')
        .all(familyId) as Record<string, unknown>[]
    ).map(mapCategoryRow);
    const rawItems = db
      .prepare('SELECT * FROM vault_items WHERE family_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC')
      .all(familyId) as Record<string, unknown>[];
    const items = rawItems
      .filter((r) =>
        canAccessItem(familyId, req.user!.memberId, String(r.member_id), String(r.category_id))
      )
      .map((r) => mapItemRow(db, r));
    const permissions = (
      db.prepare('SELECT * FROM permission_rules WHERE family_id = ?').all(familyId) as Record<string, unknown>[]
    ).map(mapPermissionRow);

    res.json({
      serverTime: now,
      members,
      categories,
      items,
      permissions
    });
  });

  // --- PERMISSIONS ---
  app.get('/api/permissions', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM permission_rules WHERE family_id = ?')
      .all(req.user!.familyId) as Record<string, unknown>[];
    res.json(rows.map(mapPermissionRow));
  });

  app.put('/api/permissions', requireAuth, (req: AuthedRequest, res) => {
    const { viewerMemberId, targetMemberId, categorySlug, canView, canEdit } = req.body as {
      viewerMemberId: string;
      targetMemberId: string;
      categorySlug: string;
      canView: boolean;
      canEdit: boolean;
    };
    const existing = db
      .prepare(
        `SELECT id FROM permission_rules
         WHERE family_id = ? AND viewer_member_id = ? AND target_member_id = ? AND category_slug = ?`
      )
      .get(req.user!.familyId, viewerMemberId, targetMemberId, categorySlug) as { id: string } | undefined;

    if (existing) {
      db.prepare('UPDATE permission_rules SET can_view = ?, can_edit = ? WHERE id = ?').run(
        canView ? 1 : 0,
        canEdit ? 1 : 0,
        existing.id
      );
    } else {
      db.prepare(
        `INSERT INTO permission_rules (id, family_id, viewer_member_id, target_member_id, category_slug, can_view, can_edit)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        `perm_${crypto.randomUUID().slice(0, 8)}`,
        req.user!.familyId,
        viewerMemberId,
        targetMemberId,
        categorySlug,
        canView ? 1 : 0,
        canEdit ? 1 : 0
      );
    }
    const rows = db
      .prepare('SELECT * FROM permission_rules WHERE family_id = ?')
      .all(req.user!.familyId) as Record<string, unknown>[];
    res.json(rows.map(mapPermissionRow));
  });

  // --- TRACKED BRANDS, SHOPS & DAILY OFFER NOTIFICATIONS ---
  async function scanBrandWebsiteOffers(brandRow: Record<string, unknown>, source: 'LIVE_SITE' | 'DAILY_SCAN') {
    const brandId = String(brandRow.id);
    const familyId = String(brandRow.family_id);
    const brandName = String(brandRow.brand_name);
    const shopName = String(brandRow.shop_name || '');
    const websiteUrl = String(brandRow.website_url);
    const targetPct = Number(brandRow.target_discount_pct || 20);
    const now = new Date().toISOString();
    const todayKey = now.slice(0, 10);

    let offerTitle = '';
    let discountBadge = '';
    let lastStatus = 'CHECKED_NO_NEW_OFFER';

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const siteRes = await fetch(websiteUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) FamilyVaultOfferMonitor/1.0'
        }
      });
      clearTimeout(timer);

      if (siteRes.ok) {
        const html = await siteRes.text();
        const plain = html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ');

        const pctMatch = plain.match(/(?:up\s*to|flat|save|min\.?|extra)?\s*(\d{1,2})\s*%\s*(?:off|discount|cashback|sale)/i);
        const bogoMatch = plain.match(/(buy\s+\d+\s+get\s+\d+|bogo|festive\s+sale|mega\s+sale|clearance\s+sale|end\s+of\s+season)/i);
        const titleMatch = html.match(/<title[^>]*>([^<]{3,120})<\/title>/i);
        const metaMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{10,180})["']/i);

        if (pctMatch) {
          const pct = Number(pctMatch[1]);
          discountBadge = `${pct}% OFF`;
          const snippet = plain.slice(Math.max(0, (pctMatch.index || 0) - 30), (pctMatch.index || 0) + 95).trim();
          offerTitle = `${brandName}: ${snippet}`;
          lastStatus = pct >= targetPct ? 'TARGET_OFFER_FOUND' : 'OFFER_FOUND';
        } else if (bogoMatch) {
          discountBadge = bogoMatch[1].toUpperCase();
          const snippet = plain.slice(Math.max(0, (bogoMatch.index || 0) - 25), (bogoMatch.index || 0) + 95).trim();
          offerTitle = `${brandName}: ${snippet}`;
          lastStatus = 'OFFER_FOUND';
        } else if (metaMatch || titleMatch) {
          discountBadge = 'STORE LIVE';
          offerTitle = `${brandName} (${shopName || 'Official Site'}): ${(metaMatch?.[1] || titleMatch?.[1] || '').trim()}`;
          lastStatus = 'SITE_CHECKED';
        }
      } else {
        lastStatus = `HTTP_${siteRes.status}`;
      }
    } catch {
      lastStatus = 'SITE_TIMEOUT_OR_BLOCKED';
    }

    db.prepare('UPDATE tracked_brands SET last_checked_at = ?, last_status = ? WHERE id = ?').run(
      now,
      lastStatus,
      brandId
    );

    if (!offerTitle) return null;

    const existingToday = db
      .prepare(
        `SELECT id FROM brand_offers WHERE brand_id = ? AND offer_title = ? AND substr(detected_at, 1, 10) = ?`
      )
      .get(brandId, offerTitle, todayKey) as { id: string } | undefined;

    if (existingToday) return null;

    const offerId = `ofr_${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      `INSERT INTO brand_offers
       (id, family_id, brand_id, brand_name, shop_name, website_url, offer_title, discount_badge, source, is_read, detected_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
    ).run(offerId, familyId, brandId, brandName, shopName, websiteUrl, offerTitle, discountBadge, source, now);

    const row = db.prepare('SELECT * FROM brand_offers WHERE id = ?').get(offerId) as Record<string, unknown>;
    return {
      id: String(row.id),
      familyId: String(row.family_id),
      brandId: String(row.brand_id),
      brandName: String(row.brand_name),
      shopName: String(row.shop_name || ''),
      websiteUrl: String(row.website_url),
      offerTitle: String(row.offer_title),
      discountBadge: String(row.discount_badge),
      source: row.source as 'LIVE_SITE' | 'GEMINI_AI' | 'DAILY_SCAN',
      isRead: Boolean(row.is_read),
      detectedAt: String(row.detected_at)
    };
  }

  app.get('/api/brands', requireAuth, (req: AuthedRequest, res) => {
    const brandRows = db
      .prepare('SELECT * FROM tracked_brands WHERE family_id = ? ORDER BY created_at DESC')
      .all(req.user!.familyId) as Record<string, unknown>[];
    const offerRows = db
      .prepare('SELECT * FROM brand_offers WHERE family_id = ? ORDER BY detected_at DESC LIMIT 40')
      .all(req.user!.familyId) as Record<string, unknown>[];

    res.json({
      brands: brandRows.map((r) => ({
        id: String(r.id),
        familyId: String(r.family_id),
        brandName: String(r.brand_name),
        shopName: String(r.shop_name || ''),
        websiteUrl: String(r.website_url),
        categoryHint: String(r.category_hint || 'Apparel & Style'),
        targetDiscountPct: Number(r.target_discount_pct || 20),
        notes: String(r.notes || ''),
        lastCheckedAt: r.last_checked_at ? String(r.last_checked_at) : null,
        lastStatus: r.last_status ? String(r.last_status) : 'PENDING',
        createdAt: String(r.created_at)
      })),
      offers: offerRows.map((r) => ({
        id: String(r.id),
        familyId: String(r.family_id),
        brandId: String(r.brand_id),
        brandName: String(r.brand_name),
        shopName: String(r.shop_name || ''),
        websiteUrl: String(r.website_url),
        offerTitle: String(r.offer_title),
        discountBadge: String(r.discount_badge),
        source: String(r.source) as 'LIVE_SITE' | 'GEMINI_AI' | 'DAILY_SCAN',
        isRead: Boolean(r.is_read),
        detectedAt: String(r.detected_at)
      }))
    });
  });

  app.post('/api/brands', requireAuth, (req: AuthedRequest, res) => {
    const { brandName, shopName, websiteUrl, categoryHint, targetDiscountPct, notes } = req.body as {
      brandName?: string;
      shopName?: string;
      websiteUrl?: string;
      categoryHint?: string;
      targetDiscountPct?: number;
      notes?: string;
    };
    if (!brandName || !websiteUrl) {
      res.status(400).json({ error: 'brandName and websiteUrl are required' });
      return;
    }
    const cleanUrl = websiteUrl.trim().startsWith('http')
      ? websiteUrl.trim()
      : `https://${websiteUrl.trim()}`;
    const id = `brd_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO tracked_brands
       (id, family_id, brand_name, shop_name, website_url, category_hint, target_discount_pct, notes, last_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`
    ).run(
      id,
      req.user!.familyId,
      brandName.trim(),
      (shopName || '').trim(),
      cleanUrl,
      categoryHint || 'Apparel & Style',
      Number(targetDiscountPct) || 20,
      (notes || '').trim(),
      now
    );

    const row = db.prepare('SELECT * FROM tracked_brands WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({
      id: String(row.id),
      familyId: String(row.family_id),
      brandName: String(row.brand_name),
      shopName: String(row.shop_name || ''),
      websiteUrl: String(row.website_url),
      categoryHint: String(row.category_hint || 'Apparel & Style'),
      targetDiscountPct: Number(row.target_discount_pct || 20),
      notes: String(row.notes || ''),
      lastCheckedAt: null,
      lastStatus: 'PENDING',
      createdAt: String(row.created_at)
    });
  });

  app.delete('/api/brands/:id', requireAuth, (req: AuthedRequest, res) => {
    const brandId = String(req.params.id);
    db.prepare('DELETE FROM brand_offers WHERE brand_id = ? AND family_id = ?').run(brandId, req.user!.familyId);
    db.prepare('DELETE FROM tracked_brands WHERE id = ? AND family_id = ?').run(brandId, req.user!.familyId);
    res.json({ ok: true, id: brandId });
  });

  app.post('/api/brands/check-offers', requireAuth, async (req: AuthedRequest, res) => {
    const { brandId } = (req.body || {}) as { brandId?: string };
    const rows = brandId
      ? (db
          .prepare('SELECT * FROM tracked_brands WHERE id = ? AND family_id = ?')
          .all(brandId, req.user!.familyId) as Record<string, unknown>[])
      : (db
          .prepare('SELECT * FROM tracked_brands WHERE family_id = ?')
          .all(req.user!.familyId) as Record<string, unknown>[]);

    const newOffers = [];
    for (const r of rows) {
      const found = await scanBrandWebsiteOffers(r, 'LIVE_SITE');
      if (found) newOffers.push(found);
    }
    res.json({ checkedCount: rows.length, newOffers });
  });

  app.post('/api/brands/offers/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const offerId = String(req.params.id);
    db.prepare('UPDATE brand_offers SET is_read = 1 WHERE id = ? AND family_id = ?').run(
      offerId,
      req.user!.familyId
    );
    res.json({ ok: true });
  });

  // Daily 24-hour background offer checker
  const dailyTimer = setInterval(async () => {
    try {
      const allBrands = db.prepare('SELECT * FROM tracked_brands').all() as Record<string, unknown>[];
      for (const b of allBrands) {
        await scanBrandWebsiteOffers(b, 'DAILY_SCAN');
      }
    } catch {
      // Ignore background scan errors
    }
  }, 24 * 60 * 60 * 1000);
  dailyTimer.unref();

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

if (isDirectRun) {
  const port = Number(process.env.PORT || 4100);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Personal & Family Vault API listening on http://localhost:${port}`);
  });
}
