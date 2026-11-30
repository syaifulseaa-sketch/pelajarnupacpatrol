/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { AdminAuthModal } from './components/AdminAuthModal.tsx';
import { AdminConsole } from './components/AdminConsole.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import {
  AspirasiSection,
  BackToTopButton,
  SiteFooter,
  type FooterInfoTopic,
} from './components/AspirasiAndFooter.tsx';
import {
  OpiniSpotlight,
  PendidikanPillars,
  WacanaPrinciple,
} from './components/EditorialSections.tsx';
import { HeroCarousel } from './components/HeroCarousel.tsx';
import {
  AgendaSection,
  EcosystemSection,
  KnowledgeCenter,
  LeadershipPreview,
  ProfileSection,
} from './components/OrganizationSections.tsx';
import {
  AgendaModal,
  ArticleReaderModal,
  BidangModal,
  InfoModal,
  KnowledgeModal,
  SearchModal,
  StructureModal,
} from './components/PublicModals.tsx';
import { PublicationsSection } from './components/PublicationsSection.tsx';
import { RunningTicker } from './components/RunningTicker.tsx';
import { SiteHeader } from './components/SiteHeader.tsx';
import { ToastBanner, type ToastMessage } from './components/ToastBanner.tsx';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';
import {
  loadOfflineBundle,
  recordOfflineArticleId,
  saveOfflineBundle,
} from './lib/offline-cache.ts';
import { createDefaultPublicBundle } from './lib/default-public-bundle.ts';
import { findPublicationByHash, safeParseJson } from './lib/wacana-utils.ts';
import type {
  AdminUser,
  AgendaItem,
  BidangPillar,
  KnowledgeRepository,
  Publication,
  PublicationCategory,
  WacanaBundle,
} from './types/wacana.ts';

function getOrCreateVisitorId(): string {
  const storageKey = 'wacana_visitor_id';
  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `vis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(storageKey, generated);
    return generated;
  } catch {
    return `vis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getOrCreateReadSessionId(): string {
  const storageKey = 'wacana_read_session_id';
  try {
    const existing = window.sessionStorage.getItem(storageKey);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `ses-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(storageKey, generated);
    return generated;
  } catch {
    return `ses-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function hasViewedInCurrentSession(pubId: string): boolean {
  try {
    const raw = window.sessionStorage.getItem('wacana_viewed_articles');
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(pubId);
  } catch {
    return false;
  }
}

function markViewedInCurrentSession(pubId: string) {
  try {
    const raw = window.sessionStorage.getItem('wacana_viewed_articles');
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    if (Array.isArray(list) && !list.includes(pubId)) {
      window.sessionStorage.setItem('wacana_viewed_articles', JSON.stringify([...list, pubId]));
    }
  } catch {
    // ignore sessionStorage failure
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [bundle, setBundle] = useState<WacanaBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasOfflineCache, setHasOfflineCache] = useState(() => Boolean(loadOfflineBundle()));

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = window.localStorage.getItem('wacana_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage access issues
    }
    return 'dark';
  });
  const [activeNav, setActiveNav] = useState('Publikasi');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | PublicationCategory>('Semua');
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Public Modals
  const [searchOpen, setSearchOpen] = useState(false);
  const [activePublication, setActivePublication] = useState<Publication | null>(null);
  const [activeAgenda, setActiveAgenda] = useState<AgendaItem | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [activeRepository, setActiveRepository] = useState<KnowledgeRepository | null>(null);
  const [structureOpen, setStructureOpen] = useState(false);
  const [infoTopic, setInfoTopic] = useState<FooterInfoTopic | null>(null);
  const [activeBidang, setActiveBidang] = useState<BidangPillar | null>(null);

  // Auth & Admin Console (session verified server-side via HttpOnly cookie + Upstash Redis)
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (title: string, description?: string, variant: 'default' | 'error' = 'default') => {
      const id = Date.now();
      setToast({ id, title, description, variant });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 4500);
    },
    []
  );

  const fetchBundle = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await fetch('/api/public/bundle');
      const json = await safeParseJson<{ ok?: boolean; error?: string; data?: WacanaBundle }>(res);
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || 'Gagal memuat konten WACANA.');
      }
      setBundle(json.data);
      saveOfflineBundle(json.data);
      setHasOfflineCache(true);
    } catch {
      const cached = loadOfflineBundle();
      if (cached) {
        setBundle(cached.bundle);
        setHasOfflineCache(true);
        setLoadError(null);
      } else {
        const fallbackBundle = createDefaultPublicBundle();
        setBundle(fallbackBundle);
        saveOfflineBundle(fallbackBundle);
        setHasOfflineCache(true);
        setLoadError(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBundle();
    fetch('/api/auth/session', { credentials: 'include' })
      .then((res) =>
        res.ok
          ? safeParseJson<{ ok?: boolean; authenticated?: boolean; admin?: AdminUser | null }>(res)
          : null
      )
      .then((json) => {
        if (json?.ok && json.authenticated && json.admin) {
          setAdmin(json.admin);
        }
      })
      .catch(() => {
        // non-blocking session check
      });
  }, [fetchBundle]);

  useEffect(() => {
    if (isOnline && bundle) {
      void fetchBundle();
    }
  }, [isOnline]);

  useEffect(() => {
    if (!isOnline) return;
    const visitorId = getOrCreateVisitorId();
    fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId }),
    }).catch(() => {
      // non-blocking analytics ping
    });
  }, [isOnline]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('wacana_theme', theme);
    } catch {
      // ignore storage access issues
    }
  }, [theme]);

  useEffect(() => {
    if (!bundle?.settings) return;
    const root = document.documentElement;
    root.style.setProperty('--maroon', bundle.settings.colorMaroon);
    root.style.setProperty('--gold', bundle.settings.colorGold);
    const displayFont =
      bundle.settings.fontHeading === 'Playfair Display'
        ? '"Playfair Display", "Fraunces", Georgia, serif'
        : '"Fraunces", "Playfair Display", Georgia, serif';
    const bodyFont =
      bundle.settings.fontBody === 'DM Sans'
        ? '"DM Sans", "Plus Jakarta Sans", system-ui, sans-serif'
        : '"Plus Jakarta Sans", "DM Sans", system-ui, sans-serif';
    root.style.setProperty('--font-display', displayFont);
    root.style.setProperty('--font-body', bodyFont);
    if (bundle.settings.siteName && bundle.settings.tagline) {
      document.title = `${bundle.settings.siteName} — ${bundle.settings.tagline}`;
    }
  }, [bundle?.settings]);

  useEffect(() => {
    if (!bundle) return;
    setActivePublication((prev) =>
      prev ? bundle.publications.find((p) => p.id === prev.id) || null : null
    );
    setActiveAgenda((prev) =>
      prev ? bundle.agendas.find((a) => a.id === prev.id) || null : null
    );
    setActiveRepository((prev) =>
      prev ? bundle.repositories.find((r) => r.id === prev.id) || null : null
    );
  }, [bundle]);

  useEffect(() => {
    function onScroll() {
      setShowBackToTop(window.scrollY > 420);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function navigateSection(sectionId: string, navLabel?: string) {
    const inferredNavMap: Record<string, string> = {
      '#beranda': 'Publikasi',
      '#publikasi': 'Publikasi',
      '#komunikasi': 'Publikasi',
      '#opini': 'Opini',
      '#pendidikan': 'Pendidikan',
      '#agenda': 'Agenda',
      '#profil': 'Profil',
      '#pengetahuan': 'Profil',
      '#ekosistem': 'Ekosistem',
      '#struktur': 'Profil',
    };
    const nextNav = inferredNavMap[sectionId] || navLabel;
    if (nextNav) setActiveNav(nextNav);

    if (sectionId === '#komunikasi') {
      setSelectedCategory('Komunikasi');
      const target = document.querySelector('#publikasi');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    if (sectionId === '#beranda') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (sectionId.startsWith('#')) {
      const target = document.querySelector(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function handleBidangAction(bidang: BidangPillar) {
    if (bidang.actionTarget.type === 'category') {
      setSelectedCategory(bidang.actionTarget.category);
      navigateSection('#publikasi', 'Publikasi');
      return;
    }
    navigateSection(bidang.actionTarget.sectionId);
  }

  const handleOpenPublication = useCallback((pub: Publication) => {
    const online = typeof navigator === 'undefined' || navigator.onLine;
    const alreadyViewedThisSession = hasViewedInCurrentSession(pub.id);
    const shouldOptimisticIncrement = online && !alreadyViewedThisSession;
    const optimisticReads = (pub.readCount ?? 0) + (shouldOptimisticIncrement ? 1 : 0);
    const optimisticPub: Publication = { ...pub, readCount: optimisticReads };

    setActivePublication(optimisticPub);
    recordOfflineArticleId(pub.id);
    if (shouldOptimisticIncrement) {
      markViewedInCurrentSession(pub.id);
      setBundle((prev) => {
        if (!prev) return prev;
        const nextPubs = prev.publications.map((item) =>
          item.id === pub.id ? { ...item, readCount: optimisticReads } : item
        );
        const updated = { ...prev, publications: nextPubs };
        saveOfflineBundle(updated);
        return updated;
      });
    }

    if (typeof window !== 'undefined') {
      const targetHash = `#publikasi-${encodeURIComponent(pub.slug)}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    }

    if (online) {
      const sessionId = getOrCreateReadSessionId();
      const visitorId = getOrCreateVisitorId();
      fetch(`/api/analytics/read/${encodeURIComponent(pub.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, visitorId }),
      })
        .then((res) =>
          res.ok ? safeParseJson<{ ok?: boolean; reads?: number }>(res) : null
        )
        .then((json: { ok?: boolean; reads?: number } | null) => {
          if (json?.ok && typeof json.reads === 'number') {
            const serverReads = json.reads;
            markViewedInCurrentSession(pub.id);
            setActivePublication((prev) =>
              prev && prev.id === pub.id ? { ...prev, readCount: serverReads } : prev
            );
            setBundle((prev) => {
              if (!prev) return prev;
              const nextPubs = prev.publications.map((item) =>
                item.id === pub.id ? { ...item, readCount: serverReads } : item
              );
              const updated = { ...prev, publications: nextPubs };
              saveOfflineBundle(updated);
              return updated;
            });
          }
        })
        .catch(() => {
          // non-blocking analytics read ping
        });
    }
  }, []);

  useEffect(() => {
    if (!bundle?.publications?.length) return;
    function syncFromHash() {
      const matched = findPublicationByHash(bundle!.publications, window.location.hash);
      if (matched) {
        setActivePublication((prev) => (prev?.id === matched.id ? prev : matched));
      }
    }
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [bundle]);

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'WACANA-Admin' },
      });
    } catch {
      // ignore network errors on logout
    }
    setAdmin(null);
    setAdminPanelOpen(false);
    showToast('Sesi ditutup', 'Anda telah keluar dari konsol redaksi.');
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#17131A] text-[#FFFFFF] p-6">
        <Loader2 className="h-8 w-8 animate-spin text-[#D0A64B]" />
        <p className="font-editorial mt-4 text-lg font-semibold text-[#D0A64B]">
          Memuat Portal Resmi WACANA…
        </p>
      </div>
    );
  }

  if (loadError || !bundle) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#17131A] text-[#FFFFFF] p-6 text-center">
        <h1 className="font-editorial text-2xl font-bold text-[#D0A64B]">
          Kendala Memuat Halaman
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#FFFFFF]/80">
          {loadError || 'Data portal tidak tersedia.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            fetchBundle();
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-lg gold-gradient px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A]"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  const featuredOpini =
    bundle.publications.find((p) => p.category === 'Opini') || bundle.publications[0];

  return (
    <div className="flex min-h-screen flex-col glow-maroon">
      <SiteHeader
        settings={bundle.settings}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        onOpenAdminPanel={() => setAdminPanelOpen(true)}
        admin={admin}
        activeNav={activeNav}
        onNavigateSection={navigateSection}
      />

      <RunningTicker items={bundle.ticker} onNavigate={(href) => navigateSection(href)} />

      <main className="flex-1">
        <HeroCarousel
          publications={bundle.publications}
          onSelectPublication={handleOpenPublication}
        />

        <PublicationsSection
          publications={bundle.publications}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onOpenArticle={handleOpenPublication}
        />

        <WacanaPrinciple blocks={bundle.blocks} />

        <OpiniSpotlight
          opini={featuredOpini}
          onReadOpini={handleOpenPublication}
        />

        <PendidikanPillars
          onSelectBidang={(bidang) => setActiveBidang(bidang)}
          onTriggerBidangAction={handleBidangAction}
        />

        <AgendaSection
          agendas={bundle.agendas}
          onSelectAgenda={(ag) => setActiveAgenda(ag)}
          onOpenCalendar={() => setCalendarOpen(true)}
        />

        <ProfileSection
          settings={bundle.settings}
          blocks={bundle.blocks}
          leaders={bundle.leaders}
        />

        <KnowledgeCenter
          repositories={bundle.repositories}
          onSelectRepository={(repo) => setActiveRepository(repo)}
        />

        <EcosystemSection
          settings={bundle.settings}
          onExploreWacana={() => navigateSection('#publikasi', 'Publikasi')}
        />

        <LeadershipPreview
          leaders={bundle.leaders}
          onOpenFullStructure={() => setStructureOpen(true)}
        />

        <AspirasiSection onToast={showToast} />
      </main>

      <SiteFooter
        settings={bundle.settings}
        onNavigateSection={(id) => navigateSection(id)}
        onSelectCategory={setSelectedCategory}
        onOpenCalendar={() => setCalendarOpen(true)}
        onOpenStructure={() => setStructureOpen(true)}
        onOpenInfoModal={(topic) => setInfoTopic(topic)}
      />

      <BackToTopButton visible={showBackToTop} />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        publications={bundle.publications}
        agendas={bundle.agendas}
        leaders={bundle.leaders}
        repositories={bundle.repositories}
        ticker={bundle.ticker}
        onSelectPublication={handleOpenPublication}
        onSelectAgenda={(ag) => setActiveAgenda(ag)}
        onSelectRepository={(repo) => setActiveRepository(repo)}
      />

      <ArticleReaderModal
        publication={activePublication}
        motivationSettings={bundle.motivationSettings}
        onClose={() => {
          setActivePublication(null);
          if (typeof window !== 'undefined' && window.location.hash.startsWith('#publikasi-')) {
            window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
          }
        }}
        onToast={showToast}
      />

      <AgendaModal
        agenda={activeAgenda}
        allAgendas={bundle.agendas}
        showCalendar={calendarOpen}
        settings={bundle.settings}
        onSelectAgenda={(ag) => {
          setActiveAgenda(ag);
          if (!ag) setCalendarOpen(true);
        }}
        onClose={() => {
          setActiveAgenda(null);
          setCalendarOpen(false);
        }}
      />

      <KnowledgeModal
        repository={activeRepository}
        onClose={() => setActiveRepository(null)}
      />

      <StructureModal
        open={structureOpen}
        leaders={bundle.leaders}
        onClose={() => setStructureOpen(false)}
      />

      <InfoModal
        topic={infoTopic}
        settings={bundle.settings}
        onClose={() => setInfoTopic(null)}
      />

      <BidangModal
        bidang={activeBidang}
        publications={bundle.publications}
        agendas={bundle.agendas}
        onSelectPublication={handleOpenPublication}
        onSelectAgenda={(ag) => setActiveAgenda(ag)}
        onTriggerAction={handleBidangAction}
        onClose={() => setActiveBidang(null)}
      />

      <AdminAuthModal
        open={loginOpen && !adminPanelOpen}
        onClose={() => setLoginOpen(false)}
        onAuthenticated={(user) => {
          setAdmin(user);
          setLoginOpen(false);
          setAdminPanelOpen(true);
        }}
        onToast={showToast}
      />

      {admin && (
        <AdminConsole
          open={adminPanelOpen}
          admin={admin}
          onClose={() => setAdminPanelOpen(false)}
          onLogout={handleLogout}
          onSessionExpired={(message) => {
            setAdmin(null);
            setAdminPanelOpen(false);
            setLoginOpen(true);
            showToast(
              'Sesi admin berakhir',
              message || 'Sesi tidak valid, silakan login ulang.',
              'error'
            );
          }}
          onAdminUpdated={(updatedAdmin) => {
            setAdmin(updatedAdmin);
          }}
          onDataMutated={fetchBundle}
          onToast={showToast}
        />
      )}

      <OfflineIndicator hasCachedBundle={hasOfflineCache} />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
