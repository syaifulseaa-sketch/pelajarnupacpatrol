import crypto from 'node:crypto';

const ENVELOPE_PREFIX = 'enc:v1:';

function deriveAesKey(secret: string): Buffer {
  return crypto.scryptSync(secret, 'wacana-vault-at-rest-v1', 32);
}

export function encryptVaultSecret(
  plaintext: string,
  secretKey = process.env.VAULT_ENCRYPTION_KEY
): string {
  if (!plaintext) return '';
  const cleanKey = (secretKey || '').trim();
  if (!cleanKey) {
    return plaintext;
  }

  const key = deriveAesKey(cleanKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENVELOPE_PREFIX}${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptVaultSecret(
  stored: string,
  secretKey = process.env.VAULT_ENCRYPTION_KEY
): string {
  if (!stored) return '';
  if (!stored.startsWith(ENVELOPE_PREFIX)) {
    return stored;
  }

  const cleanKey = (secretKey || '').trim();
  if (!cleanKey) {
    return '';
  }

  const payload = stored.slice(ENVELOPE_PREFIX.length);
  const parts = payload.split('.');
  if (parts.length !== 3) return '';

  try {
    const [ivB64, tagB64, dataB64] = parts;
    const key = deriveAesKey(cleanKey);
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const encrypted = Buffer.from(dataB64, 'base64url');

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}
