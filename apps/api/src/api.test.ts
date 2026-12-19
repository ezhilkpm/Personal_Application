import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createApp } from './index.js';

test('Personal Family Vault API - Auth, Category CRUD, Encrypted Proof Upload, Sync & Gemini Validate', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'family-vault-test-'));
  const app = createApp({
    dbPath: path.join(tmpDir, 'test.sqlite'),
    uploadsDir: path.join(tmpDir, 'uploads')
  });

  const server = app.listen(0);
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Login with password
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ezhil@familyvault.dev', password: 'Vault@123' })
    });
    assert.equal(loginRes.status, 200);
    const session = (await loginRes.json()) as { token: string; familyId: string };
    assert.ok(session.token);
    assert.equal(session.familyId, 'FAM-849201');

    // 2. Login with 6-digit PIN
    const pinRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ezhil@familyvault.dev', pin: '123456' })
    });
    assert.equal(pinRes.status, 200);

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`
    };

    // 3. Default categories include Clothes, Accessories, Innerwear, Footwear, Personal Belongings
    const catsRes = await fetch(`${baseUrl}/api/categories`, { headers: authHeaders });
    assert.equal(catsRes.status, 200);
    const cats = (await catsRes.json()) as Array<{ id: string; slug: string; name: string }>;
    assert.ok(cats.some((c) => c.slug === 'clothes-apparel'));
    assert.ok(cats.some((c) => c.slug === 'clothing-accessories'));
    assert.ok(cats.some((c) => c.slug === 'innerwear-lounge'));
    assert.ok(cats.some((c) => c.slug === 'footwear'));
    assert.ok(cats.some((c) => c.slug === 'personal-belongings'));

    // 4. Create, Edit, Delete custom category
    const createCatRes = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Winter Jackets & Coats',
        emoji: '🧥',
        description: 'Family winter travel gear',
        subcategories: ['Puffer Jackets', 'Wool Sweaters']
      })
    });
    assert.equal(createCatRes.status, 201);
    const createdCat = (await createCatRes.json()) as { id: string; name: string };
    assert.equal(createdCat.name, 'Winter Jackets & Coats');

    const editCatRes = await fetch(`${baseUrl}/api/categories/${createdCat.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Winter Wear & Sweaters' })
    });
    assert.equal(editCatRes.status, 200);
    const editedCat = (await editCatRes.json()) as { name: string };
    assert.equal(editedCat.name, 'Winter Wear & Sweaters');

    const delCatRes = await fetch(`${baseUrl}/api/categories/${createdCat.id}`, {
      method: 'DELETE',
      headers: authHeaders
    });
    assert.equal(delCatRes.status, 200);

    // 5. Gemini category validation
    const valRes = await fetch(`${baseUrl}/api/ai/validate-category`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ query: 'Sports Bra' })
    });
    assert.equal(valRes.status, 200);
    const valData = (await valRes.json()) as { valid: boolean; genderScope: string };
    assert.equal(valData.valid, true);
    assert.equal(valData.genderScope, 'FEMALE');

    // 6. Create item + upload encrypted proof file + download decrypted proof
    const createItemRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        memberId: 'mem_son',
        categoryId: 'cat_clothes-apparel',
        subcategory: 'Shirts & School Uniforms',
        title: 'School Uniform Bill Proof',
        attributes: { price: 1450, shop: 'Chennai Silks' },
        notes: 'Receipt PDF attached'
      })
    });
    assert.equal(createItemRes.status, 201);
    const item = (await createItemRes.json()) as { id: string };

    const form = new FormData();
    const samplePdfBytes = Buffer.from('%PDF-1.4 sample encrypted proof');
    form.append('file', new Blob([samplePdfBytes], { type: 'application/pdf' }), 'uniform-bill.pdf');
    const upRes = await fetch(`${baseUrl}/api/items/${item.id}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.token}` },
      body: form
    });
    assert.equal(upRes.status, 201);
    const att = (await upRes.json()) as { id: string; encrypted: boolean };
    assert.equal(att.encrypted, true);

    const dlRes = await fetch(`${baseUrl}/api/attachments/${att.id}/download`, {
      headers: { Authorization: `Bearer ${session.token}` }
    });
    assert.equal(dlRes.status, 200);
    const downloadedBuf = Buffer.from(await dlRes.arrayBuffer());
    assert.deepEqual(downloadedBuf, samplePdfBytes);

    // 7. Offline Sync Push & Pull
    const syncRes = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ clientTime: new Date().toISOString(), items: [], categories: [] })
    });
    assert.equal(syncRes.status, 200);
    const syncData = (await syncRes.json()) as { members: unknown[]; categories: unknown[]; items: unknown[] };
    assert.ok(syncData.members.length >= 4);
    assert.ok(syncData.categories.length >= 10);
  } finally {
    server.close();
    try {
      (app.locals.db as { close?: () => void } | undefined)?.close?.();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Ignore Windows temp file lock on cleanup
    }
  }
});
