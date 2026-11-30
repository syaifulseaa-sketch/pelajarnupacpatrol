import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Crown,
  FileText,
  Globe,
  Lock,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Network,
  Newspaper,
  Quote,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { formatFullIndonesianHeaderDate, sanitizeSafeUrl } from '../lib/wacana-utils.ts';
import type { AdminUser, SiteSettings } from '../types/wacana.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface SiteHeaderProps {
  settings: SiteSettings;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenLogin: () => void;
  onOpenAdminPanel: () => void;
  admin: AdminUser | null;
  activeNav: string;
  onNavigateSection: (sectionId: string, navLabel?: string) => void;
}

const DESKTOP_NAV = [
  { label: 'Publikasi', href: '#publikasi' },
  { label: 'Opini', href: '#opini' },
  { label: 'Pendidikan', href: '#pendidikan' },
  { label: 'Agenda', href: '#agenda' },
  { label: 'Profil', href: '#profil' },
  { label: 'Ekosistem', href: '#ekosistem' },
];

const LOGO_SIZE_CLASS: Record<number, string> = {
  32: 'h-8 w-8',
  36: 'h-9 w-9',
  40: 'h-10 w-10',
  42: 'h-[42px] w-[42px]',
  44: 'h-11 w-11',
};

export function DualLogo({ size = 44 }: { size?: number }) {
  const sizeClass = LOGO_SIZE_CLASS[size] || 'h-11 w-11';
  return (
    <span
      className={`${sizeClass} relative inline-flex shrink-0 items-center justify-center bg-transparent transition-transform duration-300 group-hover:scale-105`}
    >
      <img
        src="/assets/aistudio/wacana_logo_transparent.png"
        alt="Logo WACANA"
        width={size}
        height={size}
        decoding="sync"
        referrerPolicy="no-referrer"
        className="animate-logo-spin h-full w-full shrink-0 object-contain brightness-130 contrast-115 drop-shadow-[0_1px_0_rgba(255,255,255,0.22)] drop-shadow-[0_4px_12px_rgba(208,166,75,0.48)]"
      />
    </span>
  );
}

export function SiteHeader({
  settings,
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenLogin,
  onOpenAdminPanel,
  admin,
  activeNav,
  onNavigateSection,
}: SiteHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setDrawerOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  function handleNavClick(href: string, label?: string) {
    setDrawerOpen(false);
    onNavigateSection(href, label);
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#D0A64B]/30 bg-[#541344] text-[#FFFFFF] shadow-[0_12px_32px_-12px_rgba(23,19,26,0.78)]">
        {/* Top Utility Strip (hidden on very small mobile to keep sticky bar compact under 15% viewport) */}
        <div className="hidden sm:block border-b border-[#D0A64B]/20 bg-[#17131A]">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <span className="font-mono-tabular text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF]/75 whitespace-nowrap">
              {formatFullIndonesianHeaderDate().toUpperCase()}
            </span>
            <span className="truncate font-editorial text-xs font-semibold italic tracking-[0.12em] text-[#D0A64B]">
              {settings.orgName}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Ganti tema"
                title={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
                className="wacana-icon-glossy flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[#D0A64B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 wacana-icon-shine" />
                ) : (
                  <Moon className="h-4 w-4 wacana-icon-shine" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Masthead */}
        <div className="maroon-gradient-deep relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 pattern-islamic opacity-65" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 py-2.5 sm:py-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 sm:gap-5">
              <a
                href="#beranda"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#beranda', 'Publikasi');
                }}
                className="group flex items-center gap-2.5 sm:gap-3 min-w-0"
              >
                <div className="sm:hidden">
                  <DualLogo size={36} />
                </div>
                <div className="hidden sm:block">
                  <DualLogo size={42} />
                </div>
                <div className="min-w-0">
                  <span className="wacana-wordmark-3d font-editorial block text-xl font-extrabold uppercase leading-none tracking-[0.06em] sm:text-3xl">
                    {settings.siteName}
                  </span>
                  <p className="mt-0.5 text-[8.5px] leading-[1.25] font-medium uppercase tracking-[0.05em] text-[#D0A64B]/90 sm:hidden">
                    {settings.acronym}
                  </p>
                  <p className="mt-1 hidden sm:block truncate text-[10px] font-medium uppercase tracking-[0.12em] text-[#D0A64B]/85">
                    {settings.acronym}
                  </p>
                </div>
              </a>

              <div className="flex items-center gap-2 sm:flex-1 sm:max-w-md sm:ml-auto shrink-0">
                <button
                  type="button"
                  onClick={onOpenSearch}
                  aria-label="Telusuri"
                  className="group flex h-9 w-9 sm:h-11 sm:w-full sm:flex-1 items-center justify-center sm:justify-start gap-2 rounded-full border border-[#D0A64B]/40 bg-[#17131A]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_16px_-6px_rgba(23,19,26,0.75)] sm:pl-2.5 sm:pr-1.5 text-sm text-[#FFFFFF]/80 transition-all hover:border-[#D0A64B]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B]"
                >
                  <span className="wacana-icon-glossy flex h-7 w-7 items-center justify-center rounded-full border text-[#D0A64B] shrink-0">
                    <Search className="h-3.5 w-3.5 wacana-icon-shine" />
                  </span>
                  <span className="hidden sm:inline truncate text-left">
                    Telusuri berita, opini, agenda…
                  </span>
                  <span className="hidden sm:flex ml-auto h-8 items-center rounded-full wacana-icon-glossy-gold border px-4 text-[11px] font-bold uppercase tracking-[0.1em] text-[#17131A] whitespace-nowrap shrink-0">
                    Cari
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Ganti tema tampilan"
                  className="wacana-icon-glossy flex sm:hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[#D0A64B]"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 wacana-icon-shine" />
                  ) : (
                    <Moon className="h-4 w-4 wacana-icon-shine" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Bar */}
        <div className="border-t border-[#D0A64B]/25 bg-[#17131A]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          <div className="mx-auto flex h-11 sm:h-12 max-w-7xl items-center justify-between gap-3 sm:gap-4 px-4 sm:px-6">
            <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-1.5">
              {DESKTOP_NAV.map((item) => {
                const isActive = activeNav === item.label;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => handleNavClick(item.href, item.label)}
                    className={`wacana-nav-3d relative rounded-lg px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B] ${
                      isActive
                        ? 'wacana-nav-3d-active text-[#D0A64B]'
                        : 'text-[#FFFFFF]/82 hover:bg-[#541344]/40 hover:text-[#D0A64B]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-[#B38932] via-[#E6C77C] to-[#D0A64B] shadow-[0_0_8px_rgba(208,166,75,0.75)]" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex w-full md:w-auto items-center justify-between md:justify-end gap-1.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Buka menu navigasi"
                aria-expanded={drawerOpen}
                className="group flex items-center gap-1.5 sm:gap-2 rounded-md py-1 text-[#FFFFFF] transition-colors hover:text-[#D0A64B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B] whitespace-nowrap shrink-0"
              >
                <span className="wacana-icon-glossy flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md border text-[#D0A64B]">
                  <Menu className="h-4 w-4 wacana-icon-shine" />
                </span>
                <span className="text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.06em] sm:tracking-[0.14em]">
                  Kategori
                </span>
              </button>

              <nav
                aria-label="Navigasi cepat mobile"
                className="flex md:hidden min-w-0 flex-1 items-center justify-center gap-1 px-0.5 overflow-hidden"
              >
                {[
                  { label: 'Berita', href: '#publikasi', navKey: 'Publikasi' },
                  { label: 'Opini', href: '#opini', navKey: 'Opini' },
                  { label: 'Agenda', href: '#agenda', navKey: 'Agenda' },
                ].map((item) => {
                  const isActive = activeNav === item.navKey;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => handleNavClick(item.href, item.navKey)}
                      className={`wacana-nav-3d relative rounded-md px-1.5 py-1 whitespace-nowrap shrink-0 text-[10px] font-semibold uppercase tracking-[0.05em] ${
                        isActive ? 'wacana-nav-3d-active text-[#D0A64B]' : 'text-[#FFFFFF]/82'
                      }`}
                    >
                      {item.label}
                      {isActive && (
                        <span className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#B38932] via-[#E6C77C] to-[#D0A64B]" />
                      )}
                    </button>
                  );
                })}
              </nav>

              {admin ? (
                <button
                  type="button"
                  onClick={onOpenAdminPanel}
                  className="wacana-icon-glossy flex items-center gap-1 sm:gap-1.5 rounded-md border px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-[#D0A64B] whitespace-nowrap shrink-0"
                >
                  <Crown className="h-3.5 w-3.5 wacana-icon-shine" />
                  <span>Admin</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="wacana-icon-glossy flex items-center gap-1 sm:gap-1.5 rounded-md border px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium text-[#FFFFFF]/90 hover:text-[#D0A64B] whitespace-nowrap shrink-0"
                >
                  <Lock className="h-3.5 w-3.5 text-[#D0A64B] wacana-icon-shine" />
                  <span>Redaksi</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Slide-out Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu navigasi WACANA">
          <div
            className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-[300px] max-w-[85vw] flex-col border-r border-[#D0A64B]/25 bg-[#17131A] text-[#FFFFFF] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#D0A64B]/20 bg-[#541344]/40 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <DualLogo size={32} />
                <span className="wacana-wordmark-3d font-editorial text-lg font-extrabold uppercase tracking-[0.06em]">
                  {settings.siteName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup menu navigasi"
                className="wacana-icon-glossy flex h-9 w-9 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
              >
                <X className="h-5 w-5 wacana-icon-shine" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 scroll-soft">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFFFFF]/55">
                Kategori
              </p>
              <ul className="space-y-1">
                {[
                  { label: 'Publikasi Terbaru', href: '#publikasi', icon: Newspaper },
                  { label: 'Ruang Opini', href: '#opini', icon: Quote },
                  { label: 'Pendidikan & Kaderisasi', href: '#pendidikan', icon: BookOpen },
                  { label: 'Bidang Komunikasi', href: '#komunikasi', icon: Megaphone },
                  { label: 'Agenda & Kalender', href: '#agenda', icon: CalendarDays },
                  { label: 'Profil & Visi Misi', href: '#profil', icon: Users },
                  { label: 'Pusat Pengetahuan', href: '#pengetahuan', icon: FileText },
                  { label: 'Layanan Aspirasi', href: '#aspirasi', icon: MessageSquare },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.href, item.label)}
                        className="group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-[#FFFFFF]/85 transition-colors hover:bg-[#541344]/55 hover:text-[#D0A64B] text-left"
                      >
                        <span className="wacana-icon-glossy flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[#D0A64B]">
                          <Icon className="h-3.5 w-3.5 wacana-icon-shine" />
                        </span>
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="my-4 h-px bg-[#D0A64B]/20" />

              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFFFFF]/55">
                Sistem & Ekosistem
              </p>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('#ekosistem', 'Ekosistem')}
                    className="group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-[#FFFFFF]/85 transition-colors hover:bg-[#541344]/55 hover:text-[#D0A64B] text-left"
                  >
                    <span className="wacana-icon-glossy flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[#D0A64B]">
                      <Network className="h-3.5 w-3.5 wacana-icon-shine" />
                    </span>
                    <span>Arsitektur Ekosistem</span>
                  </button>
                </li>
                <li>
                  <a
                    href={sanitizeSafeUrl(settings.portalSopatraUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-[#FFFFFF]/85 transition-colors hover:bg-[#541344]/55 hover:text-[#D0A64B]"
                  >
                    <span className="wacana-icon-glossy flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[#D0A64B]">
                      <Globe className="h-3.5 w-3.5 wacana-icon-shine" />
                    </span>
                    <span>Buka SIPATRA</span>
                  </a>
                </li>
                <li>
                  <a
                    href={sanitizeSafeUrl(settings.portalPendaftaranUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-[#FFFFFF]/85 transition-colors hover:bg-[#541344]/55 hover:text-[#D0A64B]"
                  >
                    <span className="wacana-icon-glossy flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[#D0A64B]">
                      <CalendarDays className="h-3.5 w-3.5 wacana-icon-shine" />
                    </span>
                    <span>Portal Pendaftaran</span>
                  </a>
                </li>
              </ul>

              <div className="my-4 h-px bg-[#D0A64B]/20" />

              <PWAInstallButton className="mb-2.5 w-full py-2.5" />

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  if (admin) {
                    onOpenAdminPanel();
                  } else {
                    onOpenLogin();
                  }
                }}
                className="wacana-icon-glossy flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-sm font-semibold text-[#D0A64B]"
              >
                {admin ? (
                  <>
                    <Crown className="h-4 w-4 shrink-0 wacana-icon-shine" />
                    <span>Buka Konsol Admin</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 shrink-0 wacana-icon-shine" />
                    <span>Login Admin Redaksi</span>
                  </>
                )}
              </button>
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
