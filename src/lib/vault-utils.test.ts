import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterVaultEntries,
  maskSecretValue,
  sortVaultEntries,
  validateVaultInput,
} from './vault-utils.ts';
import { decryptVaultSecret, encryptVaultSecret } from '../../server/vault-crypto.ts';
import type { AdminVaultEntry } from '../types/wacana.ts';

test('validateVaultInput validates label, email, phone, and requires at least one credential field', () => {
  const missingLabel = validateVaultInput({ label: 'A', email: 'a@gmail.com' });
  assert.equal(missingLabel.ok, false);

  const emptyDetails = validateVaultInput({ label: 'Instagram PAC', category: 'Media Sosial' });
  assert.equal(emptyDetails.ok, false);

  const badEmail = validateVaultInput({ label: 'Gmail Resmi', email: 'not-an-email' });
  assert.equal(badEmail.ok, false);

  const badPhone = validateVaultInput({ label: 'WA Sekretariat', phone: 'abc' });
  assert.equal(badPhone.ok, false);

  const valid = validateVaultInput({
    label: '  Gmail Resmi PAC  ',
    category: 'Email / Gmail',
    email: 'ipnupacpatrol@gmail.com',
    phone: '+62 812-3456-7890',
    username: '@pacpatrol',
    password: 'Secret#Password123',
    notes: 'Dipakai untuk Google Drive & YouTube',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.label, 'Gmail Resmi PAC');
    assert.equal(valid.data.category, 'Email / Gmail');
    assert.equal(valid.data.email, 'ipnupacpatrol@gmail.com');
    assert.equal(valid.data.phone, '+62 812-3456-7890');
    assert.equal(valid.data.password, 'Secret#Password123');
  }
});

test('maskSecretValue masks secrets with fixed-length dots without leaking length', () => {
  assert.equal(maskSecretValue(''), '—');
  assert.equal(maskSecretValue('abc'), '••••••••••••');
  assert.equal(maskSecretValue('very-long-secret-passphrase-2026'), '••••••••••••');
});

test('filterVaultEntries filters by category and search query across email, phone, and label', () => {
  const entries: AdminVaultEntry[] = [
    {
      id: 'v1',
      label: 'Gmail PAC Patrol',
      category: 'Email / Gmail',
      email: 'ipnupacpatrol@gmail.com',
      phone: '081234567890',
      username: '',
      password: 'p1',
      notes: 'Email utama',
      createdAt: '2026-11-26T00:00:00.000Z',
      updatedAt: '2026-11-26T01:00:00.000Z',
    },
    {
      id: 'v2',
      label: 'Instagram Resmi',
      category: 'Media Sosial',
      email: 'media@pacpatrol.id',
      phone: '',
      username: '@pacipnuippnupatrol',
      password: 'p2',
      notes: 'Admin media',
      createdAt: '2026-11-26T00:00:00.000Z',
      updatedAt: '2026-11-26T03:00:00.000Z',
    },
  ];

  assert.equal(sortVaultEntries(entries)[0].id, 'v2');
  assert.equal(filterVaultEntries(entries, '081234', 'Semua').length, 1);
  assert.equal(filterVaultEntries(entries, '', 'Media Sosial')[0].id, 'v2');
  assert.equal(filterVaultEntries(entries, 'gmail', 'Media Sosial').length, 0);
});

test('encryptVaultSecret and decryptVaultSecret roundtrip cleanly with key and pass through without key', () => {
  const encrypted = encryptVaultSecret('RahasiaPAC#2026', 'super-secret-vault-key');
  assert.ok(encrypted.startsWith('enc:v1:'));
  assert.notEqual(encrypted, 'RahasiaPAC#2026');
  assert.equal(decryptVaultSecret(encrypted, 'super-secret-vault-key'), 'RahasiaPAC#2026');
  assert.equal(decryptVaultSecret(encrypted, 'wrong-key'), '');

  const plain = encryptVaultSecret('PlaintextMode', '');
  assert.equal(plain, 'PlaintextMode');
  assert.equal(decryptVaultSecret(plain, ''), 'PlaintextMode');
});
