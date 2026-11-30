import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Activity,
  BookMarked,
  CalendarDays,
  Eye,
  FileText,
  Globe,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Palette,
  Pencil,
  Plus,
  Radio,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { getAnalyticsCsvFilename } from '../lib/analytics-utils.ts';
import {
  createDefaultMotivationSettings,
  getMilestoneStageLabel,
  MOTIVATION_MILESTONES,
} from '../lib/motivation-engine.ts';
import {
  DEFAULT_PUBLICATION_IMAGE,
  detectImageOrientation,
  formatIndonesianDate,
  formatReadCount,
  MAX_UPLOAD_IMAGE_BYTES,
  safeParseJson,
  sanitizeImageSource,
  validateNewPassword,
  type ImageOrientation,
} from '../lib/wacana-utils.ts';
import { useAspirasiPushNotifications } from '../hooks/useAspirasiPushNotifications.ts';
import {
  getUnrespondedAspirasi,
  isUnrespondedAspirasi,
  mergeAspirasiItem,
} from '../lib/aspirasi-notifications.ts';
import { AdminAspirasiAlertBanner, AdminAspirasiBellButton } from './AdminAspirasiPushCenter.tsx';
import { AdminKnowledgePanel } from './AdminKnowledgePanel.tsx';
import { AdminMotivationPanel } from './AdminMotivationPanel.tsx';
import { AnalyticsDashboardPanel } from './AnalyticsDashboardPanel.tsx';
import { AdminVaultPanel } from './AdminVaultPanel.tsx';
import { DualLogo } from './SiteHeader.tsx';
import type {
  AdminTabId,
  AdminUser,
  AdminVaultEntry,
  AdminVaultInput,
  AgendaItem,
  AnalyticsSummary,
  AspirasiItem,
  AspirasiStatus,
  AuditLogEntry,
  EditorialBlock,
  KnowledgeRepository,
  Leader,
  MotivationMilestone,
  MotivationSettings,
  Publication,
  PublicationCategory,
  ReadingMotivationItem,
  SiteSettings,
  StorageModeInfo,
  TickerItem,
} from '../types/wacana.ts';

interface AdminConsoleProps {
  open: boolean;
  admin: AdminUser;
  onClose: () => void;
  onLogout: () => void;
  onSessionExpired?: (message?: string) => void;
  onAdminUpdated: (admin: AdminUser) => void;
  onDataMutated: () => Promise<void>;
  onToast: (title: string, desc?: string, variant?: 'default' | 'error') => void;
}

interface DashboardPayload {
  settings: SiteSettings;
  blocks: Record<string, EditorialBlock>;
  publications: Publication[];
  agendas: AgendaItem[];
  leaders: Leader[];
  ticker: TickerItem[];
  repositories: KnowledgeRepository[];
  aspirasi: AspirasiItem[];
  auditLogs: AuditLogEntry[];
  analytics: AnalyticsSummary;
  motivationSettings?: MotivationSettings;
  storageInfo?: StorageModeInfo;
}

const ADMIN_TABS: Array<{ id: AdminTabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'publications', label: 'Publikasi', icon: FileText },
  { id: 'motivation', label: 'Motivasi Membaca', icon: Sparkles },
  { id: 'leaders', label: 'Struktur Pengurus', icon: Users },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'ticker', label: 'Siaran Terkini', icon: Radio },
  { id: 'knowledge', label: 'Pusat Pengetahuan', icon: BookMarked },
  { id: 'aspirasi', label: 'Aspirasi Masuk', icon: MessageSquare },
  { id: 'identity', label: 'Identitas Website', icon: Globe },
  { id: 'appearance', label: 'Tema & Tipografi', icon: Palette },
  { id: 'global', label: 'Global Editor', icon: Search },
  { id: 'blocks', label: 'Konten Editorial', icon: FileText },
  { id: 'audit', label: 'Audit Log', icon: Activity },
  { id: 'vault', label: 'Brankas Sandi & Akun', icon: Lock },
  { id: 'account', label: 'Akun & Kata Sandi', icon: KeyRound },
];

export function AdminConsole({
  open,
  admin,
  onClose,
  onLogout,
  onSessionExpired,
  onAdminUpdated,
  onDataMutated,
  onToast,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [liveAnalytics, setLiveAnalytics] = useState<AnalyticsSummary | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [vaultEntries, setVaultEntries] = useState<AdminVaultEntry[]>([]);
  const [vaultLoading, setVaultLoading] = useState(false);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [aspirasiFilter, setAspirasiFilter] = useState<'all' | 'unresponded'>('all');
  const [highlightedAspirasiId, setHighlightedAspirasiId] = useState<string | null>(null);
  const [alertBannerDismissed, setAlertBannerDismissed] = useState(false);
  const [ephemeralNoticeDismissed, setEphemeralNoticeDismissed] = useState(false);

  // Forms state
  const [newPubTitle, setNewPubTitle] = useState('');
  const [newPubCategory, setNewPubCategory] = useState<PublicationCategory>('Berita');
  const [newPubExcerpt, setNewPubExcerpt] = useState('');
  const [newPubBody, setNewPubBody] = useState('');
  const [newPubPullQuote, setNewPubPullQuote] = useState('');
  const [newPubAuthorName, setNewPubAuthorName] = useState('Redaksi WACANA');
  const [newPubAuthorRole, setNewPubAuthorRole] = useState('Tim Redaksi');
  const [newPubContributors, setNewPubContributors] = useState('');
  const [newPubPublishedDate, setNewPubPublishedDate] = useState('');
  const [originalPubPublishedAt, setOriginalPubPublishedAt] = useState('');
  const [newPubFeatured, setNewPubFeatured] = useState(true);
  const [newPubMotivationEnabled, setNewPubMotivationEnabled] = useState(true);
  const [newPubCustomMotivations, setNewPubCustomMotivations] = useState<
    Record<MotivationMilestone, string>
  >({ 20: '', 40: '', 60: '', 80: '', 100: '' });
  const [pubMotivationOpen, setPubMotivationOpen] = useState(false);
  const [generatingPubMotivations, setGeneratingPubMotivations] = useState(false);
  const [lastPubMotivationProvider, setLastPubMotivationProvider] = useState<
    'ai' | 'fallback' | 'manual' | null
  >(null);
  const [newPubImage, setNewPubImage] = useState('');
  const [newPubImageCaption, setNewPubImageCaption] = useState('');
  const [uploadingPubImage, setUploadingPubImage] = useState(false);
  const [pubImagePreviewError, setPubImagePreviewError] = useState(false);
  const [pubImageMeta, setPubImageMeta] = useState<{
    orientation: ImageOrientation;
    width: number;
    height: number;
  } | null>(null);
  const [editingPubId, setEditingPubId] = useState<string | null>(null);

  const [editingLeaderId, setEditingLeaderId] = useState<string | null>(null);
  const [newLeaderName, setNewLeaderName] = useState('');
  const [newLeaderRole, setNewLeaderRole] = useState('');
  const [newLeaderAff, setNewLeaderAff] = useState('IPNU');
  const [newLeaderBidang, setNewLeaderBidang] = useState('');
  const [newLeaderPeriod, setNewLeaderPeriod] = useState('2025-2026');
  const [newLeaderInitials, setNewLeaderInitials] = useState('');
  const [newLeaderBio, setNewLeaderBio] = useState('');
  const [newLeaderIsPrimaryOwner, setNewLeaderIsPrimaryOwner] = useState(false);

  const [editingAgendaId, setEditingAgendaId] = useState<string | null>(null);
  const [newAgendaTitle, setNewAgendaTitle] = useState('');
  const [newAgendaDate, setNewAgendaDate] = useState('');
  const [newAgendaDay, setNewAgendaDay] = useState('25');
  const [newAgendaMonth, setNewAgendaMonth] = useState('JAN');
  const [newAgendaTime, setNewAgendaTime] = useState('09.00 - 14.00');
  const [newAgendaLocation, setNewAgendaLocation] = useState('');
  const [newAgendaType, setNewAgendaType] = useState('Kaderisasi');
  const [newAgendaStatus, setNewAgendaStatus] = useState<'open' | 'upcoming' | 'completed'>('open');
  const [newAgendaDesc, setNewAgendaDesc] = useState('');
  const [newAgendaRegUrl, setNewAgendaRegUrl] = useState('');
  const [newAgendaReqs, setNewAgendaReqs] = useState('');

  const [editingTickerId, setEditingTickerId] = useState<string | null>(null);
  const [newTickerText, setNewTickerText] = useState('');
  const [newTickerCat, setNewTickerCat] = useState('Pengumuman');
  const [newTickerLink, setNewTickerLink] = useState('#agenda');
  const [newTickerPriority, setNewTickerPriority] = useState(75);
  const [newTickerActive, setNewTickerActive] = useState(true);

  const [knowledgeFocus, setKnowledgeFocus] = useState<{ repoId: string; entryId?: string } | null>(
    null
  );

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [blocksDraft, setBlocksDraft] = useState<Record<string, string>>({});
  const [globalQuery, setGlobalQuery] = useState('');

  // Account & Password state
  const [accName, setAccName] = useState(admin.name);
  const [accEmail, setAccEmail] = useState(admin.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingBusy, setSavingBusy] = useState(false);

  async function apiFetch(url: string, options: RequestInit = {}) {
    const res = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'WACANA-Admin',
        ...(options.headers || {}),
      },
    });
    const json = await safeParseJson<any>(res);
    if (!res.ok || !json.ok) {
      if (
        res.status === 401 &&
        (json?.code === 'SESSION_EXPIRED' || json?.code === 'AUTH_REQUIRED')
      ) {
        onSessionExpired?.(json.error || 'Sesi tidak valid, silakan login ulang.');
      }
      throw new Error(json.error || 'Permintaan gagal diproses.');
    }
    return json;
  }

  async function loadDashboard() {
    setLoading(true);
    try {
      const json = await apiFetch('/api/dashboard');
      setData(json.data);
      if (json.data.analytics) {
        setLiveAnalytics(json.data.analytics);
      }
      setSettingsDraft(json.data.settings);
      const bMap: Record<string, string> = {};
      for (const [k, v] of Object.entries(json.data.blocks as Record<string, EditorialBlock>)) {
        bMap[k] = v.value;
      }
      setBlocksDraft(bMap);
    } catch (err) {
      onToast(
        'Gagal memuat data konsol',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRefreshAnalytics() {
    setRefreshingAnalytics(true);
    try {
      const json = await apiFetch('/api/analytics/summary');
      if (json.summary) {
        setLiveAnalytics(json.summary);
      }
    } catch (err) {
      onToast(
        'Gagal menyegarkan analitik',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setRefreshingAnalytics(false);
    }
  }

  async function handleExportAnalyticsCsv() {
    setExportingCsv(true);
    try {
      const res = await fetch('/api/analytics/export', {
        credentials: 'include',
      });
      if (!res.ok) {
        let message = 'Gagal mengunduh laporan analitik.';
        try {
          const errJson = await safeParseJson<{ error?: string }>(res);
          if (errJson?.error) message = errJson.error;
        } catch (err) {
          if (err instanceof Error && err.message) message = err.message;
        }
        throw new Error(message);
      }

      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/i);
      const filename = match?.[1] || getAnalyticsCsvFilename();

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      onToast('Laporan CSV diunduh', `Arsip ${filename} siap dibuka secara luring.`);
    } catch (err) {
      onToast(
        'Gagal mengunduh CSV',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setExportingCsv(false);
    }
  }

  async function loadVault() {
    setVaultLoading(true);
    try {
      const json = await apiFetch('/api/vault');
      setVaultEntries(Array.isArray(json.items) ? json.items : []);
    } catch (err) {
      onToast(
        'Gagal memuat brankas akun',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setVaultLoading(false);
    }
  }

  async function handleSaveVaultEntry(
    payload: AdminVaultInput,
    editingId: string | null
  ): Promise<boolean> {
    setVaultBusy(true);
    try {
      if (editingId) {
        await apiFetch(`/api/vault/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Catatan brankas diperbarui', payload.label);
      } else {
        await apiFetch('/api/vault', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Catatan disimpan ke brankas', payload.label);
      }
      await loadVault();
      return true;
    } catch (err) {
      onToast(
        'Gagal menyimpan catatan brankas',
        err instanceof Error ? err.message : undefined,
        'error'
      );
      return false;
    } finally {
      setVaultBusy(false);
    }
  }

  async function handleDeleteVaultEntry(id: string) {
    setVaultBusy(true);
    try {
      await apiFetch(`/api/vault/${id}`, { method: 'DELETE' });
      onToast('Catatan brankas dihapus');
      await loadVault();
    } catch (err) {
      onToast(
        'Gagal menghapus catatan brankas',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setVaultBusy(false);
    }
  }

  useEffect(() => {
    if (open) {
      setAccName(admin.name);
      setAccEmail(admin.email);
      loadDashboard();
    } else {
      setVaultEntries([]);
      setMobileNavOpen(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || activeTab !== 'vault') {
      setVaultEntries([]);
      return;
    }
    void loadVault();
  }, [open, activeTab]);

  useEffect(() => {
    if (!open || !mobileNavOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, mobileNavOpen]);

  useEffect(() => {
    if (!open) {
      setLiveConnected(false);
      return;
    }

    const controller = new AbortController();
    let reconnectTimer: number | null = null;
    let disposed = false;

    async function connectStream() {
      try {
        const res = await fetch('/api/analytics/stream', {
          credentials: 'include',
          signal: controller.signal,
        });
        if (res.status === 401) {
          disposed = true;
          return;
        }
        if (!res.ok || !res.body) {
          throw new Error('Stream unavailable');
        }
        setLiveConnected(true);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!disposed) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundaryIdx = buffer.indexOf('\n\n');
          while (boundaryIdx !== -1) {
            const rawEvent = buffer.slice(0, boundaryIdx);
            buffer = buffer.slice(boundaryIdx + 2);

            const dataLine = rawEvent
              .split('\n')
              .find((line) => line.startsWith('data: '));
            if (dataLine) {
              try {
                const parsed = JSON.parse(dataLine.slice(6)) as AnalyticsSummary;
                setLiveAnalytics(parsed);
              } catch {
                // ignore malformed chunk
              }
            }
            boundaryIdx = buffer.indexOf('\n\n');
          }
        }
      } catch {
        // stream aborted or interrupted
      } finally {
        setLiveConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(() => {
            if (!disposed) connectStream();
          }, 3000);
        }
      }
    }

    connectStream();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      controller.abort();
      setLiveConnected(false);
    };
  }, [open]);

  const handleAspirasiSnapshot = useCallback((items: AspirasiItem[]) => {
    setData((prev) => (prev ? { ...prev, aspirasi: items } : prev));
  }, []);

  const handleAspirasiCreated = useCallback((item: AspirasiItem) => {
    setData((prev) =>
      prev ? { ...prev, aspirasi: mergeAspirasiItem(prev.aspirasi, item) } : prev
    );
    setAlertBannerDismissed(false);
    setHighlightedAspirasiId(item.id);
  }, []);

  const handleAspirasiUpdated = useCallback((item: AspirasiItem) => {
    setData((prev) =>
      prev ? { ...prev, aspirasi: mergeAspirasiItem(prev.aspirasi, item) } : prev
    );
  }, []);

  const handleFocusAspirasi = useCallback((itemId?: string) => {
    setActiveTab('aspirasi');
    setMobileNavOpen(false);
    if (itemId) {
      setHighlightedAspirasiId(itemId);
    }
  }, []);

  const aspirasiPush = useAspirasiPushNotifications({
    open,
    onSnapshot: handleAspirasiSnapshot,
    onCreated: handleAspirasiCreated,
    onUpdated: handleAspirasiUpdated,
    onToast,
    onFocusAspirasi: handleFocusAspirasi,
  });

  if (!open) return null;

  async function handleUploadPublicationImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);
    if (!allowedMimes.has(file.type.toLowerCase())) {
      onToast(
        'Format berkas tidak didukung',
        'Pilih foto dengan format PNG, JPG, WebP, atau GIF.',
        'error'
      );
      return;
    }

    if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
      onToast('Ukuran foto terlalu besar', 'Maksimal ukuran berkas foto adalah 5 MB.', 'error');
      return;
    }

    setUploadingPubImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error('Gagal membaca berkas gambar.'));
          }
        };
        reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
        reader.readAsDataURL(file);
      });

      const json = await apiFetch('/api/uploads/image', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, filename: file.name }),
      });

      setNewPubImage(json.url);
      setPubImagePreviewError(false);
      setPubImageMeta(null);
      onToast('Foto berhasil diunggah', `${file.name} siap ditampilkan pada artikel.`);
    } catch (err) {
      onToast(
        'Gagal mengunggah foto',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setUploadingPubImage(false);
    }
  }

  function resetPublicationForm() {
    setEditingPubId(null);
    setNewPubTitle('');
    setNewPubCategory('Berita');
    setNewPubExcerpt('');
    setNewPubBody('');
    setNewPubPullQuote('');
    setNewPubAuthorName('Redaksi WACANA');
    setNewPubAuthorRole('Tim Redaksi');
    setNewPubContributors('');
    setNewPubPublishedDate('');
    setOriginalPubPublishedAt('');
    setNewPubFeatured(true);
    setNewPubMotivationEnabled(true);
    setNewPubCustomMotivations({ 20: '', 40: '', 60: '', 80: '', 100: '' });
    setPubMotivationOpen(false);
    setLastPubMotivationProvider(null);
    setNewPubImage('');
    setNewPubImageCaption('');
    setPubImagePreviewError(false);
    setPubImageMeta(null);
  }

  function startEditingPublication(pub: Publication) {
    setEditingPubId(pub.id);
    setNewPubTitle(pub.title);
    setNewPubCategory(pub.category);
    setNewPubExcerpt(pub.excerpt);
    setNewPubBody(pub.body);
    setNewPubPullQuote(pub.pullQuote || '');
    setNewPubAuthorName(pub.authorName || 'Redaksi WACANA');
    setNewPubAuthorRole(pub.authorRole || 'Tim Redaksi');
    setNewPubContributors(pub.contributors || '');
    setOriginalPubPublishedAt(pub.publishedAt || '');
    setNewPubPublishedDate(pub.publishedAt ? pub.publishedAt.slice(0, 10) : '');
    setNewPubFeatured(Boolean(pub.featured));
    setNewPubMotivationEnabled(pub.motivationEnabled !== false);
    const motMap: Record<MotivationMilestone, string> = { 20: '', 40: '', 60: '', 80: '', 100: '' };
    for (const item of pub.customMotivations || []) {
      if (MOTIVATION_MILESTONES.includes(item.milestone)) {
        motMap[item.milestone] = item.text;
      }
    }
    setNewPubCustomMotivations(motMap);
    setPubMotivationOpen(Boolean(pub.customMotivations && pub.customMotivations.length > 0));
    setLastPubMotivationProvider(
      pub.customMotivations?.some((m) => m.source === 'ai') ? 'ai' : null
    );
    setNewPubImage(pub.image || '');
    setNewPubImageCaption(pub.gallery?.[0]?.caption || '');
    setPubImagePreviewError(false);
    setPubImageMeta(null);
  }

  async function handleGeneratePublicationMotivations() {
    if (newPubTitle.trim().length < 4 && newPubBody.trim().length < 20) {
      onToast(
        'Lengkapi judul atau isi artikel terlebih dahulu',
        'Generator motivasi membutuhkan judul atau naskah untuk dianalisis.',
        'error'
      );
      return;
    }
    setGeneratingPubMotivations(true);
    try {
      const json = await apiFetch('/api/motivation/generate', {
        method: 'POST',
        body: JSON.stringify({
          title: newPubTitle,
          excerpt: newPubExcerpt,
          body: newPubBody,
          pullQuote: newPubPullQuote,
          category: newPubCategory,
          tone: data?.motivationSettings?.tone || 'inspiratif',
        }),
      });
      if (Array.isArray(json.motivations)) {
        const nextMap: Record<MotivationMilestone, string> = {
          20: '',
          40: '',
          60: '',
          80: '',
          100: '',
        };
        for (const item of json.motivations as ReadingMotivationItem[]) {
          if (MOTIVATION_MILESTONES.includes(item.milestone)) {
            nextMap[item.milestone] = item.text;
          }
        }
        setNewPubCustomMotivations(nextMap);
        setLastPubMotivationProvider(json.provider === 'ai' ? 'ai' : 'fallback');
        setPubMotivationOpen(true);
        onToast(
          'Motivasi membaca disusun',
          json.provider === 'ai'
            ? 'Kalimat motivasi dihasilkan oleh AI Gemini sesuai topik artikel.'
            : 'Kalimat motivasi disusun otomatis berdasarkan topik & kategori artikel.'
        );
      }
    } catch (err) {
      onToast(
        'Gagal menyusun motivasi otomatis',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setGeneratingPubMotivations(false);
    }
  }

  async function handleSavePublication(e: FormEvent) {
    e.preventDefault();
    setSavingBusy(true);
    try {
      const safeImage = sanitizeImageSource(newPubImage, '');
      if (newPubImage.trim() && !safeImage) {
        throw new Error('Tautan gambar harus diawali https://, http://, atau /uploads/.');
      }

      const customMotivations: ReadingMotivationItem[] = MOTIVATION_MILESTONES.map((milestone) => ({
        id: `mot-${editingPubId || 'new'}-${milestone}`,
        milestone,
        text: (newPubCustomMotivations[milestone] || '').trim(),
        source: lastPubMotivationProvider === 'ai' ? ('ai' as const) : ('manual' as const),
      })).filter((item) => Boolean(item.text));

      const publishedAtToSave =
        editingPubId && originalPubPublishedAt && newPubPublishedDate === originalPubPublishedAt.slice(0, 10)
          ? originalPubPublishedAt
          : newPubPublishedDate
            ? `${newPubPublishedDate}T08:00:00.000Z`
            : undefined;

      const payload = {
        title: newPubTitle,
        category: newPubCategory,
        excerpt: newPubExcerpt,
        body: newPubBody,
        pullQuote: newPubPullQuote.trim(),
        authorName: newPubAuthorName.trim() || 'Redaksi WACANA',
        authorRole: newPubAuthorRole.trim() || 'Tim Redaksi',
        contributors: newPubContributors.trim(),
        ...(publishedAtToSave ? { publishedAt: publishedAtToSave } : {}),
        featured: newPubFeatured,
        motivationEnabled: newPubMotivationEnabled,
        customMotivations,
        image: safeImage || DEFAULT_PUBLICATION_IMAGE,
        imageCaption: newPubImageCaption.trim() || newPubTitle.trim(),
      };

      if (editingPubId) {
        await apiFetch(`/api/content/publications/${editingPubId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Publikasi diperbarui', newPubTitle);
      } else {
        await apiFetch('/api/content/publications', {
          method: 'POST',
          body: JSON.stringify({
            ...payload,
            status: 'PUBLISHED',
          }),
        });
        onToast('Publikasi diterbitkan', newPubTitle);
      }
      resetPublicationForm();
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menyimpan publikasi', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  async function handleDeletePublication(id: string) {
    try {
      await apiFetch(`/api/content/publications/${id}`, { method: 'DELETE' });
      if (editingPubId === id) resetPublicationForm();
      onToast('Publikasi dihapus');
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menghapus', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  async function handleTogglePubStatus(pub: Publication) {
    try {
      await apiFetch(`/api/content/publications/${pub.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: pub.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }),
      });
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal mengubah status', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  async function handleTogglePubFeatured(pub: Publication) {
    try {
      await apiFetch(`/api/content/publications/${pub.id}`, {
        method: 'PUT',
        body: JSON.stringify({ featured: !pub.featured }),
      });
      onToast(pub.featured ? 'Dilepas dari Sorotan Utama' : 'Ditampilkan di Sorotan Utama', pub.title);
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal mengubah sorotan', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  function resetLeaderForm() {
    setEditingLeaderId(null);
    setNewLeaderName('');
    setNewLeaderRole('');
    setNewLeaderAff('IPNU');
    setNewLeaderBidang('');
    setNewLeaderPeriod('2025-2026');
    setNewLeaderInitials('');
    setNewLeaderBio('');
    setNewLeaderIsPrimaryOwner(false);
  }

  function startEditingLeader(leader: Leader) {
    setEditingLeaderId(leader.id);
    setNewLeaderName(leader.name);
    setNewLeaderRole(leader.role);
    setNewLeaderAff(leader.affiliation);
    setNewLeaderBidang(leader.bidang);
    setNewLeaderPeriod(leader.period || '2025-2026');
    setNewLeaderInitials(leader.initials || '');
    setNewLeaderBio(leader.bio || '');
    setNewLeaderIsPrimaryOwner(Boolean(leader.isPrimaryOwner));
  }

  async function handleSaveLeader(e: FormEvent) {
    e.preventDefault();
    setSavingBusy(true);
    try {
      const payload = {
        name: newLeaderName.trim(),
        role: newLeaderRole.trim() || 'Pengurus PAC',
        affiliation: newLeaderAff.trim() || 'PAC',
        bidang: newLeaderBidang.trim() || 'Organisasi',
        period: newLeaderPeriod.trim() || '2025-2026',
        initials: newLeaderInitials.trim().toUpperCase(),
        bio: newLeaderBio.trim(),
        isPrimaryOwner: newLeaderIsPrimaryOwner,
      };
      if (editingLeaderId) {
        await apiFetch(`/api/content/leaders/${editingLeaderId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Data pengurus diperbarui', payload.name);
      } else {
        await apiFetch('/api/content/leaders', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Pengurus ditambahkan', payload.name);
      }
      resetLeaderForm();
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menyimpan pengurus', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  async function handleToggleLeaderArchive(leader: Leader) {
    try {
      await apiFetch(`/api/content/leaders/${leader.id}`, {
        method: 'PUT',
        body: JSON.stringify({ archived: !leader.archived }),
      });
      onToast(leader.archived ? 'Pengurus diaktifkan kembali' : 'Pengurus diarsipkan', leader.name);
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal memperbarui', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  async function handleDeleteLeader(leader: Leader) {
    try {
      await apiFetch(`/api/content/leaders/${leader.id}`, { method: 'DELETE' });
      if (editingLeaderId === leader.id) {
        resetLeaderForm();
      }
      onToast('Data pengurus dihapus', leader.name);
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menghapus pengurus', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  function resetAgendaForm() {
    setEditingAgendaId(null);
    setNewAgendaTitle('');
    setNewAgendaDate('');
    setNewAgendaDay('25');
    setNewAgendaMonth('JAN');
    setNewAgendaTime('09.00 - 14.00');
    setNewAgendaLocation('');
    setNewAgendaType('Kaderisasi');
    setNewAgendaStatus('open');
    setNewAgendaDesc('');
    setNewAgendaRegUrl('');
    setNewAgendaReqs('');
  }

  function startEditingAgenda(ag: AgendaItem) {
    setEditingAgendaId(ag.id);
    setNewAgendaTitle(ag.title);
    setNewAgendaDate(ag.date);
    setNewAgendaDay(ag.day);
    setNewAgendaMonth(ag.month);
    setNewAgendaTime(ag.time);
    setNewAgendaLocation(ag.location);
    setNewAgendaType(ag.type);
    setNewAgendaStatus(ag.status);
    setNewAgendaDesc(ag.description || '');
    setNewAgendaRegUrl(ag.registrationUrl || '');
    setNewAgendaReqs((ag.requirements || []).join('\n'));
  }

  async function handleSaveAgenda(e: FormEvent) {
    e.preventDefault();
    setSavingBusy(true);
    try {
      const requirements = newAgendaReqs
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const payload = {
        title: newAgendaTitle.trim(),
        date: newAgendaDate.trim() || `${newAgendaDay} ${newAgendaMonth} 2026`,
        day: newAgendaDay.trim() || '25',
        month: newAgendaMonth.trim().toUpperCase() || 'JAN',
        time: newAgendaTime.trim() || '09.00 - Selesai',
        location: newAgendaLocation.trim() || 'Aula MWC NU Patrol',
        type: newAgendaType.trim() || 'Kegiatan',
        status: newAgendaStatus,
        description: newAgendaDesc.trim(),
        registrationUrl: newAgendaRegUrl.trim(),
        requirements,
      };
      if (editingAgendaId) {
        await apiFetch(`/api/content/agenda/${editingAgendaId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Agenda diperbarui', payload.title);
      } else {
        await apiFetch('/api/content/agenda', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Agenda ditambahkan', payload.title);
      }
      resetAgendaForm();
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menyimpan agenda', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  async function handleDeleteAgenda(id: string) {
    try {
      await apiFetch(`/api/content/agenda/${id}`, { method: 'DELETE' });
      if (editingAgendaId === id) resetAgendaForm();
      onToast('Agenda dihapus');
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menghapus agenda', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  function resetTickerForm() {
    setEditingTickerId(null);
    setNewTickerText('');
    setNewTickerCat('Pengumuman');
    setNewTickerLink('#agenda');
    setNewTickerPriority(75);
    setNewTickerActive(true);
  }

  function startEditingTicker(item: TickerItem) {
    setEditingTickerId(item.id);
    setNewTickerText(item.text);
    setNewTickerCat(item.category);
    setNewTickerLink(item.link || '#agenda');
    setNewTickerPriority(item.priority ?? 75);
    setNewTickerActive(item.active);
  }

  async function handleSaveTicker(e: FormEvent) {
    e.preventDefault();
    setSavingBusy(true);
    try {
      const payload = {
        text: newTickerText.trim(),
        category: newTickerCat.trim() || 'Pengumuman',
        link: newTickerLink.trim() || '#agenda',
        priority: Number.isFinite(newTickerPriority) ? newTickerPriority : 75,
        active: newTickerActive,
      };
      if (editingTickerId) {
        await apiFetch(`/api/content/ticker/${editingTickerId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Siaran diperbarui', payload.category);
      } else {
        await apiFetch('/api/content/ticker', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Siaran ditambahkan', payload.category);
      }
      resetTickerForm();
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menyimpan siaran', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  async function handleToggleTicker(item: TickerItem) {
    try {
      await apiFetch(`/api/content/ticker/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ active: !item.active }),
      });
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal memperbarui siaran', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  async function handleDeleteTicker(id: string) {
    try {
      await apiFetch(`/api/content/ticker/${id}`, { method: 'DELETE' });
      if (editingTickerId === id) resetTickerForm();
      onToast('Siaran dihapus');
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menghapus siaran', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  async function handleUpdateAspirasi(id: string, status: AspirasiStatus, adminNote: string) {
    try {
      await apiFetch(`/api/aspirasi/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminNote }),
      });
      onToast('Status aspirasi diperbarui');
      await loadDashboard();
    } catch (err) {
      onToast('Gagal memperbarui aspirasi', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  async function handleDeleteAspirasi(item: AspirasiItem) {
    try {
      await apiFetch(`/api/aspirasi/${item.id}`, { method: 'DELETE' });
      onToast('Aspirasi dihapus', item.trackingCode);
      await loadDashboard();
    } catch (err) {
      onToast('Gagal menghapus aspirasi', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settingsDraft) return;
    setSavingBusy(true);
    try {
      await apiFetch('/api/content/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsDraft),
      });
      onToast('Pengaturan website disimpan');
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menyimpan pengaturan', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  async function handleSaveBlocks(e: FormEvent) {
    e.preventDefault();
    setSavingBusy(true);
    try {
      await apiFetch('/api/content/blocks', {
        method: 'PUT',
        body: JSON.stringify({ blocks: blocksDraft }),
      });
      onToast('Konten editorial diperbarui');
      await loadDashboard();
      await onDataMutated();
    } catch (err) {
      onToast('Gagal menyimpan blok', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  async function handleSaveAccount(e: FormEvent) {
    e.preventDefault();
    setSavingBusy(true);
    try {
      const json = await apiFetch('/api/auth/account', {
        method: 'PUT',
        body: JSON.stringify({ name: accName, email: accEmail }),
      });
      onAdminUpdated(json.admin);
      onToast('Profil akun diperbarui', `Email aktif: ${json.admin.email}`);
      await loadDashboard();
    } catch (err) {
      onToast('Gagal memperbarui akun', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      onToast('Konfirmasi sandi tidak cocok', 'Pastikan kata sandi baru dan konfirmasi sama.', 'error');
      return;
    }
    const check = validateNewPassword(newPassword);
    if (!check.valid) {
      onToast('Kata sandi tidak valid', check.error, 'error');
      return;
    }
    setSavingBusy(true);
    try {
      const json = await apiFetch('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      onAdminUpdated(json.admin);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      onToast('Kata sandi berhasil diubah', 'Gunakan kata sandi baru saat login berikutnya.');
      await loadDashboard();
    } catch (err) {
      onToast('Gagal mengubah kata sandi', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingBusy(false);
    }
  }

  const currentTabMeta = ADMIN_TABS.find((t) => t.id === activeTab) || ADMIN_TABS[0];
  const unrespondedAspirasi = data ? getUnrespondedAspirasi(data.aspirasi) : [];
  const displayedAspirasi = data
    ? aspirasiFilter === 'unresponded'
      ? unrespondedAspirasi
      : data.aspirasi
    : [];

  return (
    <div
      className="fixed inset-0 z-[60] flex bg-[#17131A] text-[#FFFFFF]"
      role="dialog"
      aria-modal="true"
      aria-label="Konsol Admin WACANA"
    >
      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        } fixed inset-y-0 left-0 z-20 flex w-72 flex-col border-r border-[#D0A64B]/20 bg-[#221626] transition-transform lg:static lg:translate-x-0`}
      >
        <div className="flex items-center justify-between border-b border-[#D0A64B]/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <DualLogo size={32} />
            <div>
              <p className="wacana-wordmark-3d font-editorial text-xl font-black tracking-tight">
                WACANA
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#FFFFFF]/65">
                Admin Console
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Tutup navigasi admin"
            className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-lg border text-[#FFFFFF]/80 hover:text-[#D0A64B] lg:hidden"
          >
            <X className="wacana-icon-shine h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3 scroll-soft">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setMobileNavOpen(false);
                }}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-gradient-to-r from-[#541344] to-[#6B183F] text-[#D0A64B] shadow-md shadow-black/25'
                    : 'text-[#FFFFFF]/75 hover:bg-[#541344]/40 hover:text-[#FFFFFF]'
                }`}
              >
                <span
                  className={`wacana-icon-glossy flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                    active ? 'border-[#D0A64B]/60 text-[#D0A64B]' : 'text-[#D0A64B]/85'
                  }`}
                >
                  <Icon className="wacana-icon-shine h-3.5 w-3.5" />
                </span>
                <span className="flex-1 truncate">{tab.label}</span>
                {tab.id === 'aspirasi' && unrespondedAspirasi.length > 0 && (
                  <span className="font-mono-tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-[#17131A]">
                    {unrespondedAspirasi.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#D0A64B]/20 p-4 space-y-2">
          <div className="text-xs">
            <p className="font-semibold text-[#FFFFFF] truncate">{admin.name}</p>
            <p className="font-mono-tabular text-[#D0A64B]/80 truncate">{admin.email}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-[#D0A64B]/30 px-3 py-2 text-xs font-semibold text-[#FFFFFF] hover:border-[#D0A64B]"
            >
              Lihat Situs
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="wacana-icon-glossy inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold text-[#D0A64B]"
            >
              <LogOut className="wacana-icon-shine h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-[#D0A64B]/20 bg-[#1D1221] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Buka menu admin"
              className="wacana-icon-glossy rounded-lg border p-2 text-[#D0A64B] lg:hidden"
            >
              <Menu className="wacana-icon-shine h-4 w-4" />
            </button>
            <div>
              <p className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#D0A64B]/85">
                Konsol Redaksi / {currentTabMeta.label}
              </p>
              <h1 className="font-editorial text-lg font-bold text-[#FFFFFF]">
                {currentTabMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <AdminAspirasiBellButton
              unrespondedItems={unrespondedAspirasi}
              permission={aspirasiPush.permission}
              soundEnabled={aspirasiPush.soundEnabled}
              streamConnected={aspirasiPush.streamConnected}
              onRequestPermission={aspirasiPush.requestBrowserPermission}
              onToggleSound={aspirasiPush.toggleSound}
              onSelectAspirasi={(itemId) => handleFocusAspirasi(itemId)}
              onOpenAllAspirasi={() => handleFocusAspirasi()}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup konsol admin"
              className="wacana-icon-glossy flex h-9 w-9 items-center justify-center rounded-lg border text-[#D0A64B]"
            >
              <X className="wacana-icon-shine h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scroll-soft">
          {loading || !data ? (
            <div className="flex items-center justify-center py-24 text-sm text-[#FFFFFF]/75">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#D0A64B]" />
              <span>Memuat data konsol redaksi…</span>
            </div>
          ) : (
            <div className="mx-auto max-w-5xl space-y-6">
              {!ephemeralNoticeDismissed && data.storageInfo?.mode === 'ephemeral' && (
                <div
                  role="status"
                  className="flex flex-col gap-3 rounded-xl border border-[#D0A64B]/45 bg-[#2B1932]/90 p-4 text-xs text-[#FFFFFF]/85 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-[#D0A64B]">
                      Mode Penyimpanan Sementara (Serverless Vercel)
                    </p>
                    <p className="leading-relaxed text-[#FFFFFF]/75">
                      Serverless tanpa database eksternal hanya menyimpan perubahan sementara di memori/tmp instansi. Untuk penyimpanan permanen lintas server, hubungkan Upstash Redis / Vercel KV (<code className="text-[#D0A64B]">KV_REST_API_URL</code> &amp; <code className="text-[#D0A64B]">KV_REST_API_TOKEN</code>) serta <code className="text-[#D0A64B]">SESSION_SECRET</code> di Environment Variables Vercel.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEphemeralNoticeDismissed(true)}
                    aria-label="Tutup pemberitahuan penyimpanan"
                    className="self-end rounded-md border border-[#D0A64B]/30 px-2.5 py-1 text-[11px] font-semibold text-[#D0A64B] hover:border-[#D0A64B] sm:self-start"
                  >
                    Tutup
                  </button>
                </div>
              )}
              {!alertBannerDismissed && unrespondedAspirasi.length > 0 && (
                <AdminAspirasiAlertBanner
                  unrespondedItems={unrespondedAspirasi}
                  permission={aspirasiPush.permission}
                  onRequestPermission={aspirasiPush.requestBrowserPermission}
                  onOpenAspirasi={(targetId) => handleFocusAspirasi(targetId)}
                  onDismiss={() => setAlertBannerDismissed(true)}
                />
              )}
              {activeTab === 'dashboard' && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: 'Publikasi Terbit', value: data.publications.filter((p) => p.status === 'PUBLISHED').length },
                      { label: 'Agenda Organisasi', value: data.agendas.length },
                      { label: 'Pengurus Aktif', value: data.leaders.filter((l) => !l.archived).length },
                      { label: 'Aspirasi Masuk', value: data.aspirasi.length },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-5"
                      >
                        <p className="text-xs font-medium text-[#FFFFFF]/70">{stat.label}</p>
                        <p className="font-mono-tabular mt-2 text-3xl font-bold text-[#D0A64B]">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {(liveAnalytics || data.analytics) && (
                    <AnalyticsDashboardPanel
                      analytics={liveAnalytics || data.analytics}
                      liveConnected={liveConnected}
                      refreshing={refreshingAnalytics}
                      exporting={exportingCsv}
                      onRefresh={handleRefreshAnalytics}
                      onExportCsv={handleExportAnalyticsCsv}
                    />
                  )}

                  <div className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6">
                    <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                      Aktivitas Terakhir Redaksi
                    </h2>
                    <ul className="mt-4 divide-y divide-[#D0A64B]/15 text-sm">
                      {data.auditLogs.slice(0, 6).map((log) => (
                        <li key={log.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <span className="font-mono-tabular text-xs font-semibold text-[#D0A64B]">
                              {log.action}
                            </span>
                            <span className="mx-2 text-[#FFFFFF]/40">·</span>
                            <span className="font-medium text-[#FFFFFF]">{log.target}</span>
                            <p className="text-xs text-[#FFFFFF]/70">{log.detail}</p>
                          </div>
                          <span className="font-mono-tabular text-xs text-[#FFFFFF]/60 shrink-0">
                            {formatIndonesianDate(log.createdAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {activeTab === 'publications' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSavePublication}
                    className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                  >
                    <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                      {editingPubId ? 'Sunting Publikasi' : 'Terbitkan Artikel Baru'}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                          Judul Artikel
                        </label>
                        <input
                          type="text"
                          required
                          value={newPubTitle}
                          onChange={(e) => setNewPubTitle(e.target.value)}
                          placeholder="Judul berita atau opini…"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                          Kategori
                        </label>
                        <select
                          value={newPubCategory}
                          onChange={(e) => setNewPubCategory(e.target.value as PublicationCategory)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        >
                          {(['Berita', 'Opini', 'Pendidikan', 'Kaderisasi', 'Komunikasi', 'Dokumentasi'] as PublicationCategory[]).map(
                            (c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                          Nama Pengarang / Penulis
                        </label>
                        <input
                          type="text"
                          required
                          value={newPubAuthorName}
                          onChange={(e) => setNewPubAuthorName(e.target.value)}
                          placeholder="Ahmad Fauzan Ramadhan"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                          Peran / Jabatan Penulis
                        </label>
                        <input
                          type="text"
                          value={newPubAuthorRole}
                          onChange={(e) => setNewPubAuthorRole(e.target.value)}
                          placeholder="Tim Redaksi"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                          Kontributor (Opsional)
                        </label>
                        <input
                          type="text"
                          value={newPubContributors}
                          onChange={(e) => setNewPubContributors(e.target.value)}
                          placeholder="Nama kontributor atau fotografer…"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                          Tanggal Terbit Asli
                        </label>
                        <input
                          type="date"
                          value={newPubPublishedDate}
                          onChange={(e) => setNewPubPublishedDate(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                        Ringkasan (Excerpt)
                      </label>
                      <input
                        type="text"
                        required
                        value={newPubExcerpt}
                        onChange={(e) => setNewPubExcerpt(e.target.value)}
                        placeholder="Ringkasan singkat artikel…"
                        className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                        Kutipan Sorotan / Pull Quote (Opsional)
                      </label>
                      <input
                        type="text"
                        value={newPubPullQuote}
                        onChange={(e) => setNewPubPullQuote(e.target.value)}
                        placeholder="Kalimat utama yang ingin ditonjolkan dalam artikel…"
                        className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/80">
                        Naskah Lengkap
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={newPubBody}
                        onChange={(e) => setNewPubBody(e.target.value)}
                        placeholder="Tulis isi artikel lengkap…"
                        className="mt-1 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-3 text-sm text-[#FFFFFF]"
                      />
                    </div>

                    <div className="rounded-xl border border-[#D0A64B]/25 bg-[#17131A] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-lg border text-[#D0A64B]">
                            <Sparkles className="wacana-icon-shine h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-[#D0A64B]">
                              Motivasi Membaca Otomatis (Artikel Ini)
                            </p>
                            <p className="text-[11px] text-[#FFFFFF]/65">
                              Otomatis mengikuti alur isi artikel atau susun khusus dengan AI Gemini.
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D0A64B]/25 bg-[#221626] px-2.5 py-1.5 text-[11px] font-semibold text-[#FFFFFF]">
                            <input
                              type="checkbox"
                              checked={newPubMotivationEnabled}
                              onChange={(e) => setNewPubMotivationEnabled(e.target.checked)}
                              className="accent-[#D0A64B]"
                            />
                            <span>Aktifkan</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => void handleGeneratePublicationMotivations()}
                            disabled={generatingPubMotivations}
                            className="wacana-icon-glossy inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold text-[#D0A64B] disabled:opacity-60"
                          >
                            {generatingPubMotivations ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Wand2 className="wacana-icon-shine h-3.5 w-3.5" />
                            )}
                            <span>Buat & Pratinjau</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPubMotivationOpen((prev) => !prev)}
                            className="rounded-lg border border-[#D0A64B]/25 px-2.5 py-1.5 text-[11px] font-semibold text-[#FFFFFF]/80 hover:border-[#D0A64B]"
                          >
                            {pubMotivationOpen ? 'Sembunyikan' : 'Atur Manual'}
                          </button>
                        </div>
                      </div>

                      {pubMotivationOpen && (
                        <div className="grid gap-3 pt-2 sm:grid-cols-2">
                          {MOTIVATION_MILESTONES.map((milestone) => (
                            <div
                              key={milestone}
                              className={milestone === 100 ? 'sm:col-span-2' : undefined}
                            >
                              <label className="block text-[11px] font-semibold text-[#D0A64B]">
                                Progres {milestone}% · {getMilestoneStageLabel(milestone)}
                              </label>
                              <textarea
                                rows={2}
                                value={newPubCustomMotivations[milestone]}
                                onChange={(e) =>
                                  setNewPubCustomMotivations((prev) => ({
                                    ...prev,
                                    [milestone]: e.target.value,
                                  }))
                                }
                                placeholder={`Kosongkan untuk otomatis, atau isi motivasi ${getMilestoneStageLabel(milestone).toLowerCase()}…`}
                                className="mt-1 w-full rounded-lg border border-[#D0A64B]/20 bg-[#221626] p-2 text-xs text-[#FFFFFF]"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-[#D0A64B]/25 bg-[#17131A] p-4 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#D0A64B]">
                            Foto / Gambar Sampul Artikel (Mendukung Potret & Lanskap)
                          </p>
                          <p className="text-[11px] text-[#FFFFFF]/65">
                            Unggah foto potret atau lanskap (PNG, JPG, WebP, GIF maks. 5 MB), tempel URL, atau pilih preset.
                          </p>
                        </div>
                        {newPubImage && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewPubImage('');
                              setNewPubImageCaption('');
                              setPubImagePreviewError(false);
                              setPubImageMeta(null);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#D0A64B]/30 px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF]/85 hover:border-[#D0A64B]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Reset Default</span>
                          </button>
                        )}
                      </div>

                      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
                        <div className="lg:col-span-5">
                          <div className="relative flex min-h-[190px] max-h-72 w-full items-center justify-center overflow-hidden rounded-lg border border-[#D0A64B]/30 bg-[#17131A] p-2">
                            {!pubImagePreviewError ? (
                              <>
                                <img
                                  src={sanitizeImageSource(newPubImage, DEFAULT_PUBLICATION_IMAGE)}
                                  alt="Pratinjau foto sampul artikel"
                                  onLoad={(e) => {
                                    const img = e.currentTarget;
                                    setPubImageMeta({
                                      orientation: detectImageOrientation(
                                        img.naturalWidth,
                                        img.naturalHeight
                                      ),
                                      width: img.naturalWidth,
                                      height: img.naturalHeight,
                                    });
                                  }}
                                  onError={() => {
                                    setPubImagePreviewError(true);
                                    setPubImageMeta(null);
                                  }}
                                  className="max-h-64 w-auto max-w-full rounded object-contain"
                                />
                                {pubImageMeta && (
                                  <span className="font-mono-tabular absolute bottom-2 right-2 rounded-md border border-[#D0A64B]/35 bg-[#221626]/90 px-2 py-0.5 text-[10px] font-semibold text-[#D0A64B]">
                                    {pubImageMeta.orientation === 'portrait'
                                      ? 'Potret'
                                      : pubImageMeta.orientation === 'square'
                                        ? 'Persegi'
                                        : 'Lanskap'}{' '}
                                    · {pubImageMeta.width}×{pubImageMeta.height}
                                  </span>
                                )}
                              </>
                            ) : (
                              <div className="flex h-44 w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-xs text-[#FFFFFF]/65">
                                <ImagePlus className="h-6 w-6 text-[#D0A64B]" />
                                <span>Pratinjau gambar tidak dapat dimuat. Periksa ulang URL atau unggah foto baru.</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3 lg:col-span-7">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <label
                              htmlFor="pub-image-file-input"
                              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D0A64B]/45 bg-[#541344] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#D0A64B] hover:bg-[#6B183F] ${
                                uploadingPubImage ? 'pointer-events-none opacity-65' : ''
                              }`}
                            >
                              {uploadingPubImage ? (
                                <Loader2 className="h-4 w-4 animate-spin text-[#D0A64B]" />
                              ) : (
                                <Upload className="h-4 w-4 text-[#D0A64B]" />
                              )}
                              <span>{uploadingPubImage ? 'Mengunggah Foto…' : 'Unggah Foto / Gambar'}</span>
                            </label>
                            <input
                              id="pub-image-file-input"
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              onChange={handleUploadPublicationImage}
                              disabled={uploadingPubImage}
                              className="sr-only"
                            />
                            <span className="text-[11px] text-[#FFFFFF]/60">
                              atau tempel URL gambar di bawah
                            </span>
                          </div>

                          <div>
                            <label
                              htmlFor="pub-image-url-input"
                              className="block text-[11px] font-semibold text-[#FFFFFF]/75"
                            >
                              Tautan URL Foto / Gambar
                            </label>
                            <input
                              id="pub-image-url-input"
                              type="text"
                              value={newPubImage}
                              onChange={(e) => {
                                setNewPubImage(e.target.value);
                                setPubImagePreviewError(false);
                                setPubImageMeta(null);
                              }}
                              placeholder="https://… atau hasil unggahan otomatis"
                              className="mt-1 h-9 w-full rounded-lg border border-[#D0A64B]/25 bg-[#221626] px-3 text-xs text-[#FFFFFF]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="pub-image-caption-input"
                              className="block text-[11px] font-semibold text-[#FFFFFF]/75"
                            >
                              Keterangan Foto (Opsional)
                            </label>
                            <input
                              id="pub-image-caption-input"
                              type="text"
                              value={newPubImageCaption}
                              onChange={(e) => setNewPubImageCaption(e.target.value)}
                              placeholder="Deskripsi singkat dokumentasi foto…"
                              className="mt-1 h-9 w-full rounded-lg border border-[#D0A64B]/25 bg-[#221626] px-3 text-xs text-[#FFFFFF]"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] text-[#FFFFFF]/60">Preset cepat:</span>
                            {[
                              {
                                label: 'Pergerakan',
                                url: '/src/assets/images/hero_featured_movement_1795689324443.jpg',
                              },
                              {
                                label: 'Kaderisasi',
                                url: '/src/assets/images/article_kaderisasi_1795689324909.jpg',
                              },
                              {
                                label: 'Opini',
                                url: '/src/assets/images/article_opini_1795689325618.jpg',
                              },
                              {
                                label: 'Pendidikan',
                                url: '/src/assets/images/article_pendidikan_1795689325579.jpg',
                              },
                            ].map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  setNewPubImage(preset.url);
                                  setPubImagePreviewError(false);
                                  setPubImageMeta(null);
                                }}
                                className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                                  newPubImage === preset.url
                                    ? 'border-[#D0A64B] bg-[#D0A64B]/20 font-semibold text-[#D0A64B]'
                                    : 'border-[#D0A64B]/25 text-[#FFFFFF]/75 hover:border-[#D0A64B]/60'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 py-2 text-xs font-medium text-[#FFFFFF]/90">
                        <input
                          type="checkbox"
                          checked={newPubFeatured}
                          onChange={(e) => setNewPubFeatured(e.target.checked)}
                          className="accent-[#D0A64B]"
                        />
                        <Star className="h-3.5 w-3.5 text-[#D0A64B]" />
                        <span>Tampilkan di Sorotan Utama (Hero Carousel)</span>
                      </label>

                      <div className="flex gap-3">
                        <button
                          type="submit"
                          disabled={savingBusy || uploadingPubImage}
                          className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
                        >
                          <Plus className="h-4 w-4" />
                          <span>{editingPubId ? 'Simpan Perubahan' : 'Terbitkan Artikel'}</span>
                        </button>
                        {editingPubId && (
                          <button
                            type="button"
                            onClick={resetPublicationForm}
                            className="rounded-lg border border-[#D0A64B]/30 px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
                          >
                            Batal Sunting
                          </button>
                        )}
                      </div>
                    </div>
                  </form>

                  <div className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6">
                    <h3 className="font-editorial text-base font-bold text-[#D0A64B]">
                      Daftar Publikasi ({data.publications.length})
                    </h3>
                    <div className="mt-4 divide-y divide-[#D0A64B]/15">
                      {data.publications.map((pub) => (
                        <div
                          key={pub.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-14 w-20 sm:w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#D0A64B]/25 bg-[#17131A]">
                              <img
                                src={sanitizeImageSource(pub.image, DEFAULT_PUBLICATION_IMAGE)}
                                alt={pub.title}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-mono-tabular flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#D0A64B]">
                                <span>
                                  {pub.category} · {pub.status} · Terbit{' '}
                                  {formatIndonesianDate(pub.publishedAt)}
                                </span>
                                {pub.featured && (
                                  <span className="rounded border border-[#D0A64B]/40 bg-[#D0A64B]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#D0A64B]">
                                    SOROTAN
                                  </span>
                                )}
                                {pub.updatedAt && pub.updatedAt !== pub.publishedAt && (
                                  <span className="text-[#FFFFFF]/60">
                                    · Diperbarui {formatIndonesianDate(pub.updatedAt)}
                                  </span>
                                )}
                              </p>
                              <p className="truncate font-semibold text-[#FFFFFF]">{pub.title}</p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#FFFFFF]/65">
                                <span>Oleh {pub.authorName}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono-tabular text-[#D0A64B]/90">
                                  <Eye className="h-3 w-3" />
                                  <span>{formatReadCount(pub.readCount, 'views')}</span>
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditingPublication(pub)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs hover:border-[#D0A64B]"
                            >
                              <Pencil className="h-3 w-3 text-[#D0A64B]" />
                              <span>Sunting</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePubFeatured(pub)}
                              title={pub.featured ? 'Lepas dari sorotan hero' : 'Jadikan sorotan hero'}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs ${
                                pub.featured
                                  ? 'border-[#D0A64B] bg-[#D0A64B]/15 text-[#D0A64B]'
                                  : 'border-[#D0A64B]/30 text-[#FFFFFF]/75 hover:border-[#D0A64B]'
                              }`}
                            >
                              <Star className="h-3 w-3" />
                              <span>{pub.featured ? 'Sorotan' : 'Biasa'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePubStatus(pub)}
                              className="rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs hover:border-[#D0A64B]"
                            >
                              {pub.status === 'PUBLISHED' ? 'Jadikan Draft' : 'Terbitkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePublication(pub.id)}
                              aria-label={`Hapus ${pub.title}`}
                              className="rounded-md border border-rose-500/40 p-1.5 text-rose-300 hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'motivation' && (
                <AdminMotivationPanel
                  settings={data.motivationSettings || createDefaultMotivationSettings()}
                  publications={data.publications}
                  apiFetch={apiFetch}
                  onSaved={async () => {
                    await loadDashboard();
                    await onDataMutated();
                  }}
                  onToast={onToast}
                />
              )}

              {activeTab === 'leaders' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveLeader}
                    className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                        {editingLeaderId ? 'Sunting Data Pengurus' : 'Tambah Pengurus Baru'}
                      </h2>
                      {editingLeaderId && (
                        <button
                          type="button"
                          onClick={resetLeaderForm}
                          className="rounded-lg border border-[#D0A64B]/30 px-3 py-1.5 text-xs font-semibold text-[#FFFFFF]"
                        >
                          Batal Sunting
                        </button>
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          required
                          value={newLeaderName}
                          onChange={(e) => setNewLeaderName(e.target.value)}
                          placeholder="Nama lengkap pengurus"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Jabatan
                        </label>
                        <input
                          type="text"
                          required
                          value={newLeaderRole}
                          onChange={(e) => setNewLeaderRole(e.target.value)}
                          placeholder="Ketua / Sekretaris / Koordinator"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Afiliasi
                        </label>
                        <select
                          value={newLeaderAff}
                          onChange={(e) => setNewLeaderAff(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        >
                          <option value="IPNU">IPNU</option>
                          <option value="IPPNU">IPPNU</option>
                          <option value="PAC IPNU">PAC IPNU</option>
                          <option value="PAC IPPNU">PAC IPPNU</option>
                          <option value="Pimpinan Anak Cabang">Pimpinan Anak Cabang</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Bidang Garapan
                        </label>
                        <input
                          type="text"
                          value={newLeaderBidang}
                          onChange={(e) => setNewLeaderBidang(e.target.value)}
                          placeholder="Kaderisasi / Media / Organisasi"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Periode Khidmah
                        </label>
                        <input
                          type="text"
                          value={newLeaderPeriod}
                          onChange={(e) => setNewLeaderPeriod(e.target.value)}
                          placeholder="2025-2026"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Inisial Avatar (Opsional)
                        </label>
                        <input
                          type="text"
                          maxLength={3}
                          value={newLeaderInitials}
                          onChange={(e) => setNewLeaderInitials(e.target.value.toUpperCase())}
                          placeholder="Otomatis dari nama"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm uppercase text-[#FFFFFF]"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-end">
                        <label className="inline-flex h-10 w-full cursor-pointer items-center gap-2 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-xs font-medium text-[#FFFFFF]/90">
                          <input
                            type="checkbox"
                            checked={newLeaderIsPrimaryOwner}
                            onChange={(e) => setNewLeaderIsPrimaryOwner(e.target.checked)}
                            className="accent-[#D0A64B]"
                          />
                          <span>Tandai sebagai Pemilik / Penanggung Jawab Utama</span>
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                        Profil Singkat / Biodata Khidmah (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={newLeaderBio}
                        onChange={(e) => setNewLeaderBio(e.target.value)}
                        placeholder="Deskripsi singkat peran dan fokus pengabdian…"
                        className="mt-1 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-3 text-sm text-[#FFFFFF]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={savingBusy}
                        className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{editingLeaderId ? 'Simpan Perubahan Pengurus' : 'Tambah Pengurus'}</span>
                      </button>
                      {editingLeaderId && (
                        <button
                          type="button"
                          onClick={resetLeaderForm}
                          className="rounded-lg border border-[#D0A64B]/30 px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
                        >
                          Batal Sunting
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6">
                    <h3 className="font-editorial text-base font-bold text-[#D0A64B]">
                      Daftar Pengurus ({data.leaders.length})
                    </h3>
                    <div className="mt-4 divide-y divide-[#D0A64B]/15">
                      {data.leaders.map((leader) => (
                        <div
                          key={leader.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D0A64B]/35 bg-[#541344]/60 font-editorial text-sm font-bold text-[#D0A64B]">
                              {leader.initials || 'PN'}
                            </div>
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-center gap-2 font-semibold text-[#FFFFFF]">
                                <span>{leader.name}</span>
                                {leader.isPrimaryOwner && (
                                  <span className="rounded border border-[#D0A64B]/40 bg-[#D0A64B]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D0A64B]">
                                    Utama
                                  </span>
                                )}
                                {leader.archived && (
                                  <span className="rounded border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-300">
                                    Diarsipkan
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-[#D0A64B]/90">
                                {leader.role} · {leader.affiliation} · {leader.bidang} · Periode {leader.period}
                              </p>
                              {leader.bio && (
                                <p className="mt-1 line-clamp-2 text-xs text-[#FFFFFF]/65">{leader.bio}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditingLeader(leader)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs hover:border-[#D0A64B]"
                            >
                              <Pencil className="h-3 w-3 text-[#D0A64B]" />
                              <span>Sunting</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleLeaderArchive(leader)}
                              className="rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs hover:border-[#D0A64B]"
                            >
                              {leader.archived ? 'Aktifkan Kembali' : 'Arsipkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLeader(leader)}
                              aria-label={`Hapus pengurus ${leader.name}`}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'agenda' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveAgenda}
                    className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                        {editingAgendaId ? 'Sunting Agenda Organisasi' : 'Tambah Agenda Organisasi'}
                      </h2>
                      {editingAgendaId && (
                        <button
                          type="button"
                          onClick={resetAgendaForm}
                          className="rounded-lg border border-[#D0A64B]/30 px-3 py-1.5 text-xs font-semibold text-[#FFFFFF]"
                        >
                          Batal Sunting
                        </button>
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={newAgendaTitle}
                        onChange={(e) => setNewAgendaTitle(e.target.value)}
                        placeholder="Judul kegiatan"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={newAgendaType}
                        onChange={(e) => setNewAgendaType(e.target.value)}
                        placeholder="Jenis (Kaderisasi/Literasi)"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={newAgendaDay}
                        onChange={(e) => setNewAgendaDay(e.target.value)}
                        placeholder="Tanggal (12)"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={newAgendaMonth}
                        onChange={(e) => setNewAgendaMonth(e.target.value)}
                        placeholder="Bulan (DES/JAN)"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={newAgendaTime}
                        onChange={(e) => setNewAgendaTime(e.target.value)}
                        placeholder="Jam (08.00 - Selesai)"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={newAgendaDate}
                        onChange={(e) => setNewAgendaDate(e.target.value)}
                        placeholder="Tanggal lengkap (25 Januari 2026)"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={newAgendaLocation}
                        onChange={(e) => setNewAgendaLocation(e.target.value)}
                        placeholder="Lokasi kegiatan"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                      <select
                        value={newAgendaStatus}
                        onChange={(e) =>
                          setNewAgendaStatus(e.target.value as 'open' | 'upcoming' | 'completed')
                        }
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      >
                        <option value="open">Pendaftaran Dibuka (Open)</option>
                        <option value="upcoming">Segera Hadir (Upcoming)</option>
                        <option value="completed">Telah Terlaksana (Completed)</option>
                      </select>
                      <input
                        type="text"
                        value={newAgendaRegUrl}
                        onChange={(e) => setNewAgendaRegUrl(e.target.value)}
                        placeholder="Tautan pendaftaran (https://…)"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm sm:col-span-2"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Deskripsi Kegiatan
                        </label>
                        <textarea
                          rows={3}
                          value={newAgendaDesc}
                          onChange={(e) => setNewAgendaDesc(e.target.value)}
                          placeholder="Detail tujuan dan rangkaian kegiatan…"
                          className="mt-1 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          Persyaratan Peserta (1 baris per poin)
                        </label>
                        <textarea
                          rows={3}
                          value={newAgendaReqs}
                          onChange={(e) => setNewAgendaReqs(e.target.value)}
                          placeholder={'Kader aktif IPNU-IPPNU\nMembawa surat mandat ranting'}
                          className="mt-1 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-3 text-sm text-[#FFFFFF]"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={savingBusy}
                        className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{editingAgendaId ? 'Simpan Perubahan Agenda' : 'Simpan Agenda'}</span>
                      </button>
                      {editingAgendaId && (
                        <button
                          type="button"
                          onClick={resetAgendaForm}
                          className="rounded-lg border border-[#D0A64B]/30 px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
                        >
                          Batal Sunting
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 divide-y divide-[#D0A64B]/15">
                    {data.agendas.map((ag) => (
                      <div
                        key={ag.id}
                        className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-mono-tabular flex flex-wrap items-center gap-2 text-xs text-[#D0A64B]">
                            <span>
                              {ag.date} · {ag.time} WIB · {ag.location}
                            </span>
                            <span className="rounded border border-[#D0A64B]/30 bg-[#17131A] px-1.5 py-0.5 text-[10px] uppercase">
                              {ag.status}
                            </span>
                          </p>
                          <p className="font-semibold text-[#FFFFFF]">{ag.title}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingAgenda(ag)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs hover:border-[#D0A64B]"
                          >
                            <Pencil className="h-3 w-3 text-[#D0A64B]" />
                            <span>Sunting</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAgenda(ag.id)}
                            aria-label={`Hapus ${ag.title}`}
                            className="rounded-md border border-rose-500/40 p-1.5 text-rose-300 hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'ticker' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveTicker}
                    className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                        {editingTickerId ? 'Sunting Siaran Terkini' : 'Tambah Siaran Terkini'}
                      </h2>
                      {editingTickerId && (
                        <button
                          type="button"
                          onClick={resetTickerForm}
                          className="rounded-lg border border-[#D0A64B]/30 px-3 py-1.5 text-xs font-semibold text-[#FFFFFF]"
                        >
                          Batal Sunting
                        </button>
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={newTickerText}
                        onChange={(e) => setNewTickerText(e.target.value)}
                        placeholder="Teks siaran berjalan…"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={newTickerCat}
                        onChange={(e) => setNewTickerCat(e.target.value)}
                        placeholder="Kategori"
                        className="h-10 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={newTickerLink}
                        onChange={(e) => setNewTickerLink(e.target.value)}
                        placeholder="#agenda"
                        className="h-10 w-44 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={newTickerPriority}
                        onChange={(e) => setNewTickerPriority(Number(e.target.value) || 75)}
                        title="Prioritas tampil"
                        className="h-10 w-24 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      />
                      <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-xs font-medium text-[#FFFFFF]/90">
                        <input
                          type="checkbox"
                          checked={newTickerActive}
                          onChange={(e) => setNewTickerActive(e.target.checked)}
                          className="accent-[#D0A64B]"
                        />
                        <span>Aktif</span>
                      </label>
                      <button
                        type="submit"
                        disabled={savingBusy}
                        className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{editingTickerId ? 'Simpan Siaran' : 'Tambah Siaran'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 divide-y divide-[#D0A64B]/15">
                    {data.ticker.map((t) => (
                      <div
                        key={t.id}
                        className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <span className="font-mono-tabular text-xs font-semibold text-[#D0A64B]">
                            {t.category} · {t.active ? 'Aktif' : 'Nonaktif'} · Prioritas {t.priority}
                          </span>
                          <p className="text-sm text-[#FFFFFF]">{t.text}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingTicker(t)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs hover:border-[#D0A64B]"
                          >
                            <Pencil className="h-3 w-3 text-[#D0A64B]" />
                            <span>Sunting</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleTicker(t)}
                            className="rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs"
                          >
                            {t.active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTicker(t.id)}
                            aria-label="Hapus siaran"
                            className="rounded-md border border-rose-500/40 p-1.5 text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'knowledge' && (
                <AdminKnowledgePanel
                  repositories={data.repositories || []}
                  apiFetch={apiFetch}
                  onSaved={async () => {
                    await loadDashboard();
                    await onDataMutated();
                  }}
                  onToast={onToast}
                  focusSelection={knowledgeFocus}
                  onClearFocus={() => setKnowledgeFocus(null)}
                />
              )}

              {activeTab === 'aspirasi' && (
                <div className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                        Manajemen Aspirasi Publik ({data.aspirasi.length})
                      </h2>
                      <p className="mt-0.5 text-xs text-[#FFFFFF]/70">
                        {unrespondedAspirasi.length > 0
                          ? `${unrespondedAspirasi.length} aspirasi baru menunggu tanggapan sekretariat.`
                          : 'Seluruh aspirasi telah ditanggapi oleh redaksi.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAspirasiFilter('all')}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          aspirasiFilter === 'all'
                            ? 'border-[#D0A64B] bg-[#541344] text-[#D0A64B]'
                            : 'border-[#D0A64B]/25 text-[#FFFFFF]/75 hover:border-[#D0A64B]/50'
                        }`}
                      >
                        Semua ({data.aspirasi.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAspirasiFilter('unresponded')}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          aspirasiFilter === 'unresponded'
                            ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                            : 'border-[#D0A64B]/25 text-[#FFFFFF]/75 hover:border-amber-400/50'
                        }`}
                      >
                        Belum Ditanggapi ({unrespondedAspirasi.length})
                      </button>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {displayedAspirasi.length === 0 ? (
                      <div className="rounded-xl border border-[#D0A64B]/15 bg-[#17131A] p-6 text-center text-sm text-[#FFFFFF]/75">
                        Tidak ada aspirasi pada filter ini.
                      </div>
                    ) : (
                      displayedAspirasi.map((asp) => (
                        <AspirasiAdminCard
                          key={asp.id}
                          item={asp}
                          highlighted={highlightedAspirasiId === asp.id}
                          onSave={handleUpdateAspirasi}
                          onDelete={handleDeleteAspirasi}
                        />
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'identity' && settingsDraft && (
                <form
                  onSubmit={handleSaveSettings}
                  className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                >
                  <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                    Identitas Website, Tautan Portal & Organisasi
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(
                      [
                        ['siteName', 'Nama Platform'],
                        ['orgName', 'Nama Organisasi'],
                        ['tagline', 'Tagline Portal'],
                        ['slogan', 'Slogan'],
                        ['acronym', 'Kepanjangan Akronim'],
                        ['established', 'Tahun Berdiri'],
                        ['edition', 'Edisi Redaksi'],
                        ['positioning', 'Posisi / Karakter Portal'],
                        ['region', 'Wilayah'],
                        ['naungan', 'Naungan Organisasi'],
                        ['email', 'Email Resmi'],
                        ['copyright', 'Hak Cipta'],
                        ['socialInstagram', 'Akun Instagram'],
                        ['socialYouTube', 'Kanal YouTube'],
                        ['portalSopatraUrl', 'URL Portal SOPATRA'],
                        ['portalPendaftaranUrl', 'URL Portal Pendaftaran'],
                      ] as Array<[keyof SiteSettings, string]>
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                          {label}
                        </label>
                        <input
                          type="text"
                          value={settingsDraft[key]}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, [key]: e.target.value })
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={savingBusy}
                    className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A]"
                  >
                    <Save className="h-4 w-4" />
                    <span>Simpan Identitas</span>
                  </button>
                </form>
              )}

              {activeTab === 'appearance' && settingsDraft && (
                <form
                  onSubmit={handleSaveSettings}
                  className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-5"
                >
                  <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                    Tema Warna & Tipografi
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                        Warna Maroon Primer
                      </label>
                      <input
                        type="color"
                        value={settingsDraft.colorMaroon}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, colorMaroon: e.target.value })
                        }
                        className="mt-1 h-11 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-1"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                        Warna Aksen Emas
                      </label>
                      <input
                        type="color"
                        value={settingsDraft.colorGold}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, colorGold: e.target.value })
                        }
                        className="mt-1 h-11 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-1"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                        Font Tajuk (Display)
                      </label>
                      <select
                        value={settingsDraft.fontHeading}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, fontHeading: e.target.value })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      >
                        <option value="Fraunces">Fraunces</option>
                        <option value="Playfair Display">Playfair Display</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FFFFFF]/75">
                        Font Isi (Body)
                      </label>
                      <select
                        value={settingsDraft.fontBody}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, fontBody: e.target.value })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                      >
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                        <option value="DM Sans">DM Sans</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={savingBusy}
                    className="inline-flex items-center gap-2 rounded-lg gold-gradient px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A]"
                  >
                    <Save className="h-4 w-4" />
                    <span>Terapkan Tema & Tipografi</span>
                  </button>
                </form>
              )}

              {activeTab === 'global' && (() => {
                const q = globalQuery.trim().toLowerCase();
                const matchedPubs = data.publications.filter(
                  (p) =>
                    !q ||
                    p.title.toLowerCase().includes(q) ||
                    p.category.toLowerCase().includes(q) ||
                    p.authorName.toLowerCase().includes(q)
                );
                const matchedLeaders = data.leaders.filter(
                  (l) =>
                    !q ||
                    l.name.toLowerCase().includes(q) ||
                    l.role.toLowerCase().includes(q) ||
                    l.bidang.toLowerCase().includes(q) ||
                    l.affiliation.toLowerCase().includes(q)
                );
                const matchedAgendas = data.agendas.filter(
                  (a) =>
                    !q ||
                    a.title.toLowerCase().includes(q) ||
                    a.location.toLowerCase().includes(q) ||
                    a.type.toLowerCase().includes(q)
                );
                const matchedTicker = data.ticker.filter(
                  (t) => !q || t.text.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
                );
                const matchedRepos = (data.repositories || []).flatMap((repo) => {
                  const repoHits: Array<{ repoId: string; entryId?: string; label: string }> =
                    !q ||
                    repo.title.toLowerCase().includes(q) ||
                    repo.description.toLowerCase().includes(q)
                      ? [{ repoId: repo.id, label: `[Repositori] ${repo.number} · ${repo.title}` }]
                      : [];
                  const entryHits: Array<{ repoId: string; entryId?: string; label: string }> = repo.entries
                    .filter(
                      (e) =>
                        !q ||
                        e.title.toLowerCase().includes(q) ||
                        e.code.toLowerCase().includes(q) ||
                        e.summary.toLowerCase().includes(q)
                    )
                    .map((e) => ({
                      repoId: repo.id,
                      entryId: e.id,
                      label: `[Dokumen ${repo.number}] ${e.code} · ${e.title}`,
                    }));
                  return [...repoHits, ...entryHits];
                });
                const matchedBlocks = Object.values(data.blocks).filter(
                  (blk) =>
                    !q ||
                    blk.label.toLowerCase().includes(q) ||
                    blk.value.toLowerCase().includes(q)
                );

                const totalHits =
                  matchedPubs.length +
                  matchedLeaders.length +
                  matchedAgendas.length +
                  matchedTicker.length +
                  matchedRepos.length +
                  matchedBlocks.length;

                return (
                  <div className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4">
                    <div>
                      <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                        Global Editor — Pencarian & Sunting Lintas Entitas
                      </h2>
                      <p className="mt-0.5 text-xs text-[#FFFFFF]/70">
                        Cari dan langsung lompat untuk menyunting Publikasi, Pengurus, Agenda, Siaran Terkini, Pusat Pengetahuan, atau Blok Editorial.
                      </p>
                    </div>
                    <input
                      type="search"
                      value={globalQuery}
                      onChange={(e) => setGlobalQuery(e.target.value)}
                      placeholder="Ketik judul berita, nama pengurus, agenda, dokumen pengetahuan, atau blok teks…"
                      className="h-11 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-4 text-sm text-[#FFFFFF]"
                    />
                    <div className="space-y-2 text-sm">
                      {matchedPubs.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            startEditingPublication(p);
                            setActiveTab('publications');
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#D0A64B]/20 bg-[#17131A] px-4 py-2.5 text-left hover:border-[#D0A64B]"
                        >
                          <span className="truncate">[Publikasi] {p.title}</span>
                          <span className="shrink-0 text-xs font-semibold text-[#D0A64B]">Sunting →</span>
                        </button>
                      ))}
                      {matchedLeaders.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => {
                            startEditingLeader(l);
                            setActiveTab('leaders');
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#D0A64B]/20 bg-[#17131A] px-4 py-2.5 text-left hover:border-[#D0A64B]"
                        >
                          <span className="truncate">
                            [Pengurus] {l.name} — {l.role} ({l.affiliation})
                          </span>
                          <span className="shrink-0 text-xs font-semibold text-[#D0A64B]">Sunting →</span>
                        </button>
                      ))}
                      {matchedAgendas.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            startEditingAgenda(a);
                            setActiveTab('agenda');
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#D0A64B]/20 bg-[#17131A] px-4 py-2.5 text-left hover:border-[#D0A64B]"
                        >
                          <span className="truncate">
                            [Agenda] {a.title} ({a.date})
                          </span>
                          <span className="shrink-0 text-xs font-semibold text-[#D0A64B]">Sunting →</span>
                        </button>
                      ))}
                      {matchedTicker.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            startEditingTicker(t);
                            setActiveTab('ticker');
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#D0A64B]/20 bg-[#17131A] px-4 py-2.5 text-left hover:border-[#D0A64B]"
                        >
                          <span className="truncate">
                            [Siaran] {t.category}: {t.text}
                          </span>
                          <span className="shrink-0 text-xs font-semibold text-[#D0A64B]">Sunting →</span>
                        </button>
                      ))}
                      {matchedRepos.map((hit, i) => (
                        <button
                          key={`${hit.repoId}-${hit.entryId || 'repo'}-${i}`}
                          type="button"
                          onClick={() => {
                            setKnowledgeFocus({ repoId: hit.repoId, entryId: hit.entryId });
                            setActiveTab('knowledge');
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#D0A64B]/20 bg-[#17131A] px-4 py-2.5 text-left hover:border-[#D0A64B]"
                        >
                          <span className="truncate">{hit.label}</span>
                          <span className="shrink-0 text-xs font-semibold text-[#D0A64B]">Sunting →</span>
                        </button>
                      ))}
                      {matchedBlocks.map((blk) => (
                        <button
                          key={blk.key}
                          type="button"
                          onClick={() => setActiveTab('blocks')}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#D0A64B]/20 bg-[#17131A] px-4 py-2.5 text-left hover:border-[#D0A64B]"
                        >
                          <span className="truncate">
                            [Blok Editorial] {blk.label}: {blk.value}
                          </span>
                          <span className="shrink-0 text-xs font-semibold text-[#D0A64B]">Sunting →</span>
                        </button>
                      ))}
                      {totalHits === 0 && (
                        <p className="py-4 text-center text-xs text-[#FFFFFF]/65">
                          Tidak ditemukan entitas yang cocok dengan kata kunci "{globalQuery}".
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {activeTab === 'blocks' && (
                <form
                  onSubmit={handleSaveBlocks}
                  className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                >
                  <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                    Konten Editorial (Prinsip WACANA, Visi, Misi)
                  </h2>
                  <div className="space-y-4">
                    {Object.values(data.blocks).map((blk) => (
                      <div key={blk.key}>
                        <label className="block text-xs font-semibold text-[#D0A64B]">
                          {blk.label} ({blk.key})
                        </label>
                        <input
                          type="text"
                          value={blocksDraft[blk.key] ?? blk.value}
                          onChange={(e) =>
                            setBlocksDraft({ ...blocksDraft, [blk.key]: e.target.value })
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={savingBusy}
                    className="inline-flex items-center gap-2 rounded-lg gold-gradient px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A]"
                  >
                    <Save className="h-4 w-4" />
                    <span>Simpan Konten Editorial</span>
                  </button>
                </form>
              )}

              {activeTab === 'audit' && (
                <div className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6">
                  <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                    Audit Log Keamanan & Perubahan ({data.auditLogs.length})
                  </h2>
                  <div className="mt-4 divide-y divide-[#D0A64B]/15 text-sm">
                    {data.auditLogs.map((log) => (
                      <div key={log.id} className="py-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <span className="font-mono-tabular text-xs font-bold text-[#D0A64B]">
                            {log.action}
                          </span>
                          <span className="mx-2 text-[#FFFFFF]/40">·</span>
                          <span className="font-medium">{log.actor}</span>
                          <span className="mx-2 text-[#FFFFFF]/40">→</span>
                          <span>{log.target}</span>
                          <p className="text-xs text-[#FFFFFF]/70">{log.detail}</p>
                        </div>
                        <span className="font-mono-tabular text-xs text-[#FFFFFF]/60 shrink-0">
                          {new Date(log.createdAt).toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'vault' && (
                <AdminVaultPanel
                  entries={vaultEntries}
                  loading={vaultLoading}
                  busy={vaultBusy}
                  onReload={loadVault}
                  onSave={handleSaveVaultEntry}
                  onDelete={handleDeleteVaultEntry}
                  onToast={onToast}
                />
              )}

              {activeTab === 'account' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveAccount}
                    className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2 text-[#D0A64B]">
                      <UserCheck className="h-4 w-4" />
                      <h2 className="font-editorial text-lg font-bold">Profil & Email</h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="account-name-input"
                          className="block text-xs font-semibold text-[#FFFFFF]/75"
                        >
                          Nama
                        </label>
                        <input
                          id="account-name-input"
                          type="text"
                          required
                          value={accName}
                          onChange={(e) => setAccName(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="account-email-input"
                          className="block text-xs font-semibold text-[#FFFFFF]/75"
                        >
                          Email
                        </label>
                        <input
                          id="account-email-input"
                          type="email"
                          required
                          value={accEmail}
                          onChange={(e) => setAccEmail(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingBusy}
                      className="inline-flex items-center gap-2 rounded-lg gold-gradient px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A]"
                    >
                      <Save className="h-4 w-4" />
                      <span>Simpan Profil</span>
                    </button>
                  </form>

                  <form
                    onSubmit={handleChangePassword}
                    className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2 text-[#D0A64B]">
                      <KeyRound className="h-4 w-4" />
                      <h2 className="font-editorial text-lg font-bold">Ubah Kata Sandi</h2>
                    </div>
                    <p className="text-xs text-[#FFFFFF]/75">
                      Minimal 8 karakter dengan kombinasi huruf dan angka/simbol. Mengubah kata sandi
                      secara otomatis merotasi token sesi aktif.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="current-password-input"
                          className="block text-xs font-semibold text-[#FFFFFF]/75"
                        >
                          Kata Sandi Saat Ini
                        </label>
                        <input
                          id="current-password-input"
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="new-password-input"
                          className="block text-xs font-semibold text-[#FFFFFF]/75"
                        >
                          Kata Sandi Baru
                        </label>
                        <input
                          id="new-password-input"
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="confirm-new-password-input"
                          className="block text-xs font-semibold text-[#FFFFFF]/75"
                        >
                          Konfirmasi Sandi Baru
                        </label>
                        <input
                          id="confirm-new-password-input"
                          type="password"
                          required
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingBusy}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#541344] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#FFFFFF] hover:bg-[#6B183F]"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>Perbarui Kata Sandi</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function AspirasiAdminCard({
  item,
  highlighted = false,
  onSave,
  onDelete,
}: {
  item: AspirasiItem;
  highlighted?: boolean;
  onSave: (id: string, status: AspirasiStatus, note: string) => Promise<void>;
  onDelete: (item: AspirasiItem) => Promise<void>;
}) {
  const [status, setStatus] = useState<AspirasiStatus>(item.status);
  const [note, setNote] = useState(item.adminNote);

  useEffect(() => {
    setStatus(item.status);
    setNote(item.adminNote);
  }, [item.id, item.status, item.adminNote]);

  const unresponded = isUnrespondedAspirasi(item);

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 transition-colors ${
        highlighted
          ? 'border-amber-400 bg-[#2B1932] ring-1 ring-amber-400/50'
          : unresponded
            ? 'border-amber-400/45 bg-[#221626]'
            : 'border-[#D0A64B]/20 bg-[#17131A]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tabular font-bold text-[#D0A64B]">
            {item.trackingCode} · {item.category}
          </span>
          {unresponded && (
            <span className="rounded-md border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Belum Ditanggapi
            </span>
          )}
        </div>
        <span className="text-[#FFFFFF]/65">
          {item.name} ({item.email})
        </span>
      </div>
      <p className="text-sm text-[#FFFFFF]">{item.message}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as AspirasiStatus)}
          className="h-9 rounded-lg border border-[#D0A64B]/25 bg-[#221626] px-3 text-xs"
        >
          <option value="Diterima">Diterima</option>
          <option value="Ditinjau">Ditinjau</option>
          <option value="Ditindaklanjuti">Ditindaklanjuti</option>
          <option value="Selesai">Selesai</option>
        </select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan tindak lanjut…"
          className="h-9 rounded-lg border border-[#D0A64B]/25 bg-[#221626] px-3 text-xs sm:col-span-2"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSave(item.id, status, note)}
          className="wacana-icon-glossy-gold rounded-lg px-3.5 py-1.5 text-xs font-bold text-[#17131A]"
        >
          Simpan Tindak Lanjut
        </button>
        <button
          type="button"
          onClick={() => onDelete(item)}
          aria-label={`Hapus aspirasi ${item.trackingCode}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-950/50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Hapus</span>
        </button>
      </div>
    </div>
  );
}
