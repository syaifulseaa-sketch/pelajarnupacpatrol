import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
import { safeParseJson, validateNewPassword } from '../lib/wacana-utils.ts';
import type { AdminUser, AuthStateInfo } from '../types/wacana.ts';
import { DualLogo } from './SiteHeader.tsx';

interface AdminAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (admin: AdminUser) => void;
  onToast: (title: string, desc?: string, variant?: 'default' | 'error') => void;
}

export function AdminAuthModal({
  open,
  onClose,
  onAuthenticated,
  onToast,
}: AdminAuthModalProps) {
  const [statusLoading, setStatusLoading] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStateInfo | null>(null);

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setStatusLoading(true);

    fetch('/api/auth/status', { credentials: 'include' })
      .then((res) =>
        safeParseJson<{
          ok?: boolean;
          requiresSetup?: boolean;
          envOverrideActive?: boolean;
        }>(res)
      )
      .then((json) => {
        if (json.ok) {
          setAuthStatus({
            requiresSetup: Boolean(json.requiresSetup),
            envOverrideActive: Boolean(json.envOverrideActive),
          });
        }
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Gagal memeriksa status autentikasi server.'
        );
      })
      .finally(() => setStatusLoading(false));
  }, [open]);

  if (!open) return null;

  const isSetup = Boolean(authStatus?.requiresSetup);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (isSetup) {
      if (password !== confirmPassword) {
        setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
      const check = validateNewPassword(password);
      if (!check.valid) {
        setErrorMsg(check.error || 'Kata sandi baru tidak memenuhi syarat.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/login';
      const payload = isSetup
        ? { name, email, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'WACANA-Admin',
        },
        body: JSON.stringify(payload),
      });
      const json = await safeParseJson<{
        ok?: boolean;
        error?: string;
        admin?: AdminUser;
      }>(res);
      if (!res.ok || !json.ok || !json.admin) {
        throw new Error(json.error || 'Autentikasi gagal.');
      }

      onToast(
        isSetup ? 'Kata sandi baru aktif' : 'Selamat datang',
        `${json.admin.name} · Konsol Redaksi WACANA`
      );
      onAuthenticated(json.admin);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isSetup ? 'Aktivasi Kata Sandi Admin Baru' : 'Masuk Konsol Admin'}
    >
      <div className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-[#D0A64B]/35 bg-[var(--card)] text-[var(--card-foreground)] shadow-2xl">
        <div className="maroon-gradient px-6 py-6 text-[#FFFFFF]">
          <div className="flex items-start justify-between gap-4">
            <DualLogo size={40} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog login"
              className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
            >
              <X className="h-4 w-4 wacana-icon-shine" />
            </button>
          </div>
          <div className="mt-4 flex items-center gap-2 text-[#D0A64B]">
            {isSetup ? (
              <KeyRound className="h-4 w-4 wacana-icon-shine" />
            ) : (
              <Lock className="h-4 w-4 wacana-icon-shine" />
            )}
            <span className="text-xs font-bold uppercase tracking-[0.16em]">
              {isSetup ? 'Penggantian Kata Sandi Bawaan' : 'Konsol Redaksi WACANA'}
            </span>
          </div>
          <h2 className="font-editorial mt-1.5 text-2xl font-bold">
            {isSetup ? 'Tetapkan Kata Sandi Baru' : 'Masuk Akun Pengelola'}
          </h2>
        </div>

        <div className="p-6">
          {statusLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-[var(--muted-foreground)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#D0A64B]" />
              <span>Memeriksa status keamanan…</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
              {isSetup && (
                <div className="rounded-lg border border-[#D0A64B]/30 bg-[var(--surface)] p-3.5 text-xs leading-relaxed text-[var(--foreground)]">
                  <div className="flex items-center gap-2 font-semibold text-[#6B183F] dark:text-[#D0A64B]">
                    <ShieldCheck className="h-4 w-4 shrink-0 wacana-icon-shine" />
                    <span>Kredensial bawaan lama telah dinonaktifkan</span>
                  </div>
                  <p className="mt-1 text-[var(--muted-foreground)]">
                    Buat kata sandi baru minimal 8 karakter (kombinasi huruf dan angka/simbol) untuk
                    mengamankan konsol redaksi.
                  </p>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-3 text-xs font-medium text-rose-600 dark:text-rose-300"
                >
                  {errorMsg}
                </div>
              )}

              {isSetup && (
                <div>
                  <label
                    htmlFor="admin-setup-name"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                  >
                    Nama Pemilik Akun
                  </label>
                  <input
                    id="admin-setup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masukkan nama pemilik akun"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[#D0A64B] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email-input"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                >
                  Email Admin
                </label>
                <input
                  id="admin-email-input"
                  type="email"
                  required
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan email pengelola"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[#D0A64B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                >
                  {isSetup ? 'Kata Sandi Baru' : 'Kata Sandi'}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSetup ? 'Min. 8 karakter (huruf + angka/simbol)' : 'Masukkan kata sandi'}
                    className="h-10 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] pl-3 pr-10 text-sm text-[var(--foreground)] focus:border-[#D0A64B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 wacana-icon-shine" />
                    ) : (
                      <Eye className="h-4 w-4 wacana-icon-shine" />
                    )}
                  </button>
                </div>
              </div>

              {isSetup && (
                <div>
                  <label
                    htmlFor="admin-confirm-password-input"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                  >
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <input
                    id="admin-confirm-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[#D0A64B] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="wacana-icon-glossy inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border text-xs font-bold uppercase tracking-[0.14em] text-[#FFFFFF] hover:text-[#D0A64B] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memverifikasi…</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-[#D0A64B] wacana-icon-shine" />
                    <span>{isSetup ? 'Simpan Sandi & Masuk' : 'Masuk Konsol'}</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
