import crypto from 'node:crypto';

const MASTER_KEY_MATERIAL =
  process.env.VAULT_MASTER_KEY || 'PersonalFamilyVault-Dev-AES256-Key-2026';

function deriveKey(familyId: string): Buffer {
  return crypto.scryptSync(MASTER_KEY_MATERIAL, `vault-salt:${familyId}`, 32);
}

export function hashSecret(secret: string, salt?: string): string {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, s, 64).toString('hex');
  return `${s}:${hash}`;
}

export function verifySecret(secret: string, stored: string): boolean {
  const [salt, original] = stored.split(':');
  if (!salt || !original) return false;
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(original, 'hex'));
}

export function encryptBuffer(data: Buffer, familyId: string): Buffer {
  const key = deriveKey(familyId);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
}

export function decryptBuffer(payload: Buffer, familyId: string): Buffer {
  const key = deriveKey(familyId);
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const encrypted = payload.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

export function encryptJson(obj: unknown, familyId: string): string {
  const buf = encryptBuffer(Buffer.from(JSON.stringify(obj), 'utf8'), familyId);
  return buf.toString('base64');
}

export function decryptJson<T = unknown>(b64: string, familyId: string): T {
  const buf = decryptBuffer(Buffer.from(b64, 'base64'), familyId);
  return JSON.parse(buf.toString('utf8')) as T;
}
