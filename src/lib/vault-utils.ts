import type { AdminVaultEntry, AdminVaultInput, VaultCategory } from '../types/wacana.ts';

export const VAULT_CATEGORIES: VaultCategory[] = [
  'Email / Gmail',
  'Media Sosial',
  'Website & Portal',
  'Nomor & Kontak',
  'Lainnya',
];

export type VaultValidationResult =
  | {
      ok: true;
      data: {
        label: string;
        category: VaultCategory;
        email: string;
        phone: string;
        username: string;
        password: string;
        notes: string;
      };
    }
  | {
      ok: false;
      error: string;
    };

export function isValidVaultCategory(value: unknown): value is VaultCategory {
  return typeof value === 'string' && VAULT_CATEGORIES.includes(value as VaultCategory);
}

export function validateVaultInput(raw: unknown): VaultValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Data akun tidak valid.' };
  }

  const input = raw as Partial<AdminVaultInput>;
  const label = typeof input.label === 'string' ? input.label.trim().slice(0, 120) : '';
  if (label.length < 2) {
    return {
      ok: false,
      error: 'Nama layanan atau label akun wajib diisi minimal 2 karakter.',
    };
  }

  const category: VaultCategory = isValidVaultCategory(input.category)
    ? input.category
    : 'Lainnya';

  const email = typeof input.email === 'string' ? input.email.trim().slice(0, 160) : '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      ok: false,
      error: 'Format alamat Gmail / email tidak valid.',
    };
  }

  const phone = typeof input.phone === 'string' ? input.phone.trim().slice(0, 32) : '';
  if (phone && !/^[+\d][\d\s\-().]{4,30}$/.test(phone)) {
    return {
      ok: false,
      error: 'Format nomor telepon / WhatsApp tidak valid (gunakan angka, +, -, atau spasi).',
    };
  }

  const username =
    typeof input.username === 'string' ? input.username.trim().slice(0, 120) : '';
  const password =
    typeof input.password === 'string' ? input.password.slice(0, 256) : '';
  const notes = typeof input.notes === 'string' ? input.notes.trim().slice(0, 600) : '';

  if (!email && !phone && !username && !password) {
    return {
      ok: false,
      error: 'Isi minimal satu informasi (Gmail, nomor telepon, username, atau kata sandi).',
    };
  }

  return {
    ok: true,
    data: {
      label,
      category,
      email,
      phone,
      username,
      password,
      notes,
    },
  };
}

export function maskSecretValue(secret: string): string {
  if (!secret) return '—';
  return '••••••••••••';
}

export function sortVaultEntries(entries: AdminVaultEntry[]): AdminVaultEntry[] {
  return [...entries].sort((a, b) => {
    const timeA = new Date(a.updatedAt || a.createdAt).getTime();
    const timeB = new Date(b.updatedAt || b.createdAt).getTime();
    if (Number.isFinite(timeA) && Number.isFinite(timeB) && timeA !== timeB) {
      return timeB - timeA;
    }
    return a.label.localeCompare(b.label, 'id-ID');
  });
}

export function filterVaultEntries(
  entries: AdminVaultEntry[],
  query: string,
  category: 'Semua' | VaultCategory = 'Semua'
): AdminVaultEntry[] {
  const q = query.trim().toLowerCase();
  return sortVaultEntries(entries).filter((entry) => {
    if (category !== 'Semua' && entry.category !== category) {
      return false;
    }
    if (!q) return true;
    return (
      entry.label.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      entry.email.toLowerCase().includes(q) ||
      entry.phone.toLowerCase().includes(q) ||
      entry.username.toLowerCase().includes(q) ||
      entry.notes.toLowerCase().includes(q)
    );
  });
}
