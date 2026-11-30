import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import {
  filterVaultEntries,
  maskSecretValue,
  validateVaultInput,
  VAULT_CATEGORIES,
} from '../lib/vault-utils.ts';
import { formatIndonesianDate } from '../lib/wacana-utils.ts';
import type { AdminVaultEntry, AdminVaultInput, VaultCategory } from '../types/wacana.ts';

interface AdminVaultPanelProps {
  entries: AdminVaultEntry[];
  loading: boolean;
  busy: boolean;
  onReload: () => Promise<void>;
  onSave: (payload: AdminVaultInput, editingId: string | null) => Promise<boolean>;
  onDelete: (id: string) => Promise<void>;
  onToast: (title: string, desc?: string, variant?: 'default' | 'error') => void;
}

function copyTextSafe(text: string): boolean {
  if (!text) return false;
  let copied = false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.setAttribute('aria-hidden', 'true');
    textarea.className = 'fixed top-0 left-0 h-px w-px opacity-0 pointer-events-none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    copied = document.execCommand('copy');
    textarea.remove();
  } catch {
    copied = false;
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => {
      // ignore focus-restricted clipboard error when execCommand already ran
    });
  }
  return copied || Boolean(navigator.clipboard?.writeText);
}

export function AdminVaultPanel({
  entries,
  loading,
  busy,
  onReload,
  onSave,
  onDelete,
  onToast,
}: AdminVaultPanelProps) {
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<VaultCategory>('Email / Gmail');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'Semua' | VaultCategory>('Semua');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filteredEntries = filterVaultEntries(entries, query, filterCategory);

  function resetForm() {
    setEditingId(null);
    setLabel('');
    setCategory('Email / Gmail');
    setEmail('');
    setPhone('');
    setUsername('');
    setPassword('');
    setNotes('');
    setShowFormPassword(false);
  }

  function startEditing(entry: AdminVaultEntry) {
    setEditingId(entry.id);
    setLabel(entry.label);
    setCategory(entry.category);
    setEmail(entry.email);
    setPhone(entry.phone);
    setUsername(entry.username);
    setPassword(entry.password);
    setNotes(entry.notes);
    setShowFormPassword(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateVaultInput({
      label,
      category,
      email,
      phone,
      username,
      password,
      notes,
    });
    if (!check.ok) {
      onToast('Data brankas belum valid', check.error, 'error');
      return;
    }

    const ok = await onSave(check.data, editingId);
    if (ok) {
      resetForm();
    }
  }

  function handleCopyField(entryId: string, fieldName: string, value: string, entryLabel: string) {
    if (!value) return;
    const ok = copyTextSafe(value);
    if (ok) {
      const key = `${entryId}:${fieldName}`;
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
      onToast(`${fieldName} disalin`, `Data untuk "${entryLabel}" siap ditempel.`);
    } else {
      onToast(`Gagal menyalin ${fieldName.toLowerCase()}`, undefined, 'error');
    }
  }

  function toggleReveal(id: string) {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-6">
      {/* Privacy Guarantee Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D0A64B]/35 bg-[#221626] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="wacana-icon-glossy mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-[#D0A64B]">
            <ShieldCheck className="wacana-icon-shine h-4 w-4" />
          </div>
          <div>
            <h2 className="font-editorial text-base font-bold text-[#D0A64B]">
              Brankas Rahasia Pengurus (Khusus Panel Menu Admin)
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#FFFFFF]/75">
              Simpan daftar Gmail, nomor HP/WhatsApp, username, dan kata sandi akun resmi organisasi
              agar pengurus tidak lupa. Data ini terisolasi dan tidak pernah ditampilkan di halaman
              publik situs.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onReload()}
          disabled={loading}
          className="wacana-icon-glossy inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold text-[#FFFFFF] disabled:opacity-60"
        >
          <RefreshCw className={`wacana-icon-shine h-3.5 w-3.5 text-[#D0A64B] ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#D0A64B]">
            <Lock className="h-4 w-4" />
            <h3 className="font-editorial text-lg font-bold">
              {editingId ? 'Sunting Catatan Akun & Sandi' : 'Tambah Catatan Akun / Kontak Baru'}
            </h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs font-semibold text-[#FFFFFF]/85 hover:border-[#D0A64B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Batal Sunting</span>
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vault-label-input" className="block text-xs font-semibold text-[#FFFFFF]/75">
              Nama Layanan / Label Akun
            </label>
            <input
              id="vault-label-input"
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Contoh: Gmail Utama PAC, Instagram Resmi, SIPATRA…"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label htmlFor="vault-category-select" className="block text-xs font-semibold text-[#FFFFFF]/75">
              Kategori
            </label>
            <select
              id="vault-category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as VaultCategory)}
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            >
              {VAULT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vault-email-input" className="block text-xs font-semibold text-[#FFFFFF]/75">
              Gmail / Alamat Email
            </label>
            <input
              id="vault-email-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contoh@gmail.com"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label htmlFor="vault-phone-input" className="block text-xs font-semibold text-[#FFFFFF]/75">
              Nomor HP / WhatsApp Pemulihan
            </label>
            <input
              id="vault-phone-input"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+62 812-xxxx-xxxx"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vault-username-input" className="block text-xs font-semibold text-[#FFFFFF]/75">
              Username / Handle (Opsional)
            </label>
            <input
              id="vault-username-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@pacipnuippnupatrol atau ID login"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label htmlFor="vault-password-input" className="block text-xs font-semibold text-[#FFFFFF]/75">
              Kata Sandi
            </label>
            <div className="relative mt-1">
              <input
                id="vault-password-input"
                type={showFormPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi akun…"
                className="h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] pl-3 pr-10 text-sm text-[#FFFFFF]"
              />
              <button
                type="button"
                onClick={() => setShowFormPassword((prev) => !prev)}
                aria-label={showFormPassword ? 'Sembunyikan sandi form' : 'Lihat sandi form'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#FFFFFF]/70 hover:text-[#D0A64B]"
              >
                {showFormPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="vault-notes-input" className="block text-xs font-semibold text-[#FFFFFF]/75">
            Catatan Tambahan (Opsional)
          </label>
          <textarea
            id="vault-notes-input"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misalnya: kode pemulihan, pemegang HP verifikasi 2 langkah, atau tanggal pembuatan…"
            className="mt-1 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-3 text-sm text-[#FFFFFF]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg gold-gradient px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : editingId ? (
            <Save className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>{editingId ? 'Simpan Perubahan' : 'Simpan ke Brankas'}</span>
        </button>
      </form>

      {/* Saved Vault List */}
      <div className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-editorial text-lg font-bold text-[#D0A64B]">
              Daftar Tersimpan ({entries.length})
            </h3>
            <p className="text-xs text-[#FFFFFF]/65">
              Kata sandi disembunyikan secara bawaan. Klik ikon mata untuk menampilkan atau salin
              langsung.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#D0A64B]/80" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari catatan brankas"
              placeholder="Cari akun, Gmail, atau nomor…"
              className="h-9 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] pl-8 pr-3 text-xs text-[#FFFFFF]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter kategori brankas">
          {(['Semua', ...VAULT_CATEGORIES] as const).map((cat) => {
            const active = filterCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterCategory(cat)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#D0A64B] text-[#17131A]'
                    : 'border border-[#D0A64B]/25 bg-[#17131A] text-[#FFFFFF]/75 hover:border-[#D0A64B]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loading && entries.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-xs text-[#FFFFFF]/70">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#D0A64B]" />
            <span>Memuat brankas akun…</span>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D0A64B]/25 bg-[#17131A]/60 px-4 py-10 text-center">
            <KeyRound className="mx-auto h-6 w-6 text-[#D0A64B]/70" />
            <p className="mt-2 text-sm font-medium text-[#FFFFFF]">
              {entries.length === 0
                ? 'Belum ada akun atau sandi yang disimpan.'
                : 'Tidak ada catatan yang cocok dengan pencarian.'}
            </p>
            <p className="mt-1 text-xs text-[#FFFFFF]/65">
              {entries.length === 0
                ? 'Gunakan formulir di atas untuk menyimpan Gmail, nomor penting, dan kata sandi organisasi.'
                : 'Coba ubah kata kunci atau pilih kategori Semua.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredEntries.map((entry) => {
              const isRevealed = Boolean(revealedIds[entry.id]);
              const isConfirmingDelete = confirmDeleteId === entry.id;
              return (
                <article
                  key={entry.id}
                  className="flex flex-col justify-between rounded-xl border border-[#D0A64B]/20 bg-[#17131A] p-4 space-y-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block rounded border border-[#D0A64B]/30 bg-[#541344]/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#D0A64B]">
                          {entry.category}
                        </span>
                        <h4 className="mt-1.5 font-editorial text-base font-bold text-[#FFFFFF] break-words">
                          {entry.label}
                        </h4>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[10px] text-[#FFFFFF]/55">
                        {formatIndonesianDate(entry.updatedAt)}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {entry.email && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D0A64B]/15 bg-[#221626] px-3 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-[#D0A64B]" />
                            <span className="font-mono-tabular truncate text-[#FFFFFF]">
                              {entry.email}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyField(entry.id, 'Email', entry.email, entry.label)}
                            aria-label={`Salin email ${entry.label}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D0A64B]/25 px-2 py-1 text-[11px] font-semibold text-[#D0A64B] hover:border-[#D0A64B]"
                          >
                            {copiedKey === `${entry.id}:Email` ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedKey === `${entry.id}:Email` ? 'Tersalin' : 'Salin'}</span>
                          </button>
                        </div>
                      )}

                      {entry.phone && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D0A64B]/15 bg-[#221626] px-3 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-[#D0A64B]" />
                            <span className="font-mono-tabular truncate text-[#FFFFFF]">
                              {entry.phone}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyField(entry.id, 'Nomor', entry.phone, entry.label)}
                            aria-label={`Salin nomor ${entry.label}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D0A64B]/25 px-2 py-1 text-[11px] font-semibold text-[#D0A64B] hover:border-[#D0A64B]"
                          >
                            {copiedKey === `${entry.id}:Nomor` ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedKey === `${entry.id}:Nomor` ? 'Tersalin' : 'Salin'}</span>
                          </button>
                        </div>
                      )}

                      {entry.username && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D0A64B]/15 bg-[#221626] px-3 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <User className="h-3.5 w-3.5 shrink-0 text-[#D0A64B]" />
                            <span className="font-mono-tabular truncate text-[#FFFFFF]">
                              {entry.username}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyField(entry.id, 'Username', entry.username, entry.label)
                            }
                            aria-label={`Salin username ${entry.label}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D0A64B]/25 px-2 py-1 text-[11px] font-semibold text-[#D0A64B] hover:border-[#D0A64B]"
                          >
                            {copiedKey === `${entry.id}:Username` ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedKey === `${entry.id}:Username` ? 'Tersalin' : 'Salin'}</span>
                          </button>
                        </div>
                      )}

                      {entry.password && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D0A64B]/20 bg-[#221626] px-3 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#D0A64B]" />
                            <span className="font-mono-tabular truncate text-[#FFFFFF]">
                              {isRevealed ? entry.password : maskSecretValue(entry.password)}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleReveal(entry.id)}
                              aria-label={
                                isRevealed
                                  ? `Sembunyikan kata sandi ${entry.label}`
                                  : `Lihat kata sandi ${entry.label}`
                              }
                              className="inline-flex items-center gap-1 rounded border border-[#D0A64B]/25 px-2 py-1 text-[11px] font-semibold text-[#FFFFFF]/85 hover:border-[#D0A64B]"
                            >
                              {isRevealed ? (
                                <EyeOff className="h-3 w-3 text-[#D0A64B]" />
                              ) : (
                                <Eye className="h-3 w-3 text-[#D0A64B]" />
                              )}
                              <span>{isRevealed ? 'Tutup' : 'Lihat'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyField(entry.id, 'Kata sandi', entry.password, entry.label)
                              }
                              aria-label={`Salin kata sandi ${entry.label}`}
                              className="inline-flex items-center gap-1 rounded border border-[#D0A64B]/25 px-2 py-1 text-[11px] font-semibold text-[#D0A64B] hover:border-[#D0A64B]"
                            >
                              {copiedKey === `${entry.id}:Kata sandi` ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>
                                {copiedKey === `${entry.id}:Kata sandi` ? 'Tersalin' : 'Salin'}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}

                      {entry.notes && (
                        <p className="rounded-lg border border-[#D0A64B]/10 bg-[#17131A] px-3 py-2 text-[11px] leading-relaxed text-[#FFFFFF]/75">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#D0A64B]/15 pt-3">
                    {isConfirmingDelete ? (
                      <>
                        <span className="mr-auto text-[11px] font-semibold text-red-300">
                          Hapus catatan ini?
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-[#D0A64B]/25 px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF]/80 hover:border-[#D0A64B]"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setConfirmDeleteId(null);
                            void onDelete(entry.id);
                          }}
                          className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          Ya, Hapus
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditing(entry)}
                          aria-label={`Sunting ${entry.label}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D0A64B]/25 px-2.5 py-1 text-xs font-semibold text-[#FFFFFF]/85 hover:border-[#D0A64B]"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-[#D0A64B]" />
                          <span>Sunting</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label={`Hapus ${entry.label}`}
                          className="inline-flex items-center gap-1 rounded-md border border-red-400/30 px-2.5 py-1 text-xs font-semibold text-red-300 hover:border-red-400 hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
