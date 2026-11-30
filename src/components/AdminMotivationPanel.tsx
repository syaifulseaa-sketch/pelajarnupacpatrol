import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Quote,
  RotateCcw,
  Save,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  generateSmartMotivations,
  getMilestoneStageLabel,
  MOTIVATION_MILESTONES,
} from '../lib/motivation-engine.ts';
import type {
  MotivationMilestone,
  MotivationSettings,
  MotivationSourceMode,
  MotivationTone,
  Publication,
  PublicationCategory,
  ReadingMotivationItem,
} from '../types/wacana.ts';

interface AdminMotivationPanelProps {
  settings: MotivationSettings;
  publications: Publication[];
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onSaved: () => Promise<void>;
  onToast: (title: string, desc?: string, variant?: 'default' | 'error') => void;
}

const CATEGORIES: PublicationCategory[] = [
  'Berita',
  'Opini',
  'Pendidikan',
  'Kaderisasi',
  'Komunikasi',
  'Dokumentasi',
];

const TONE_OPTIONS: Array<{ value: MotivationTone; label: string; desc: string }> = [
  { value: 'inspiratif', label: 'Inspiratif', desc: 'Hangat, menggugah semangat belajar & berkarya' },
  { value: 'reflektif', label: 'Reflektif', desc: 'Tenang, mengajak merenungkan makna gagasan' },
  { value: 'akademik', label: 'Akademik', desc: 'Runtun, bernalar kritis, dan ilmiah' },
  { value: 'gerakan', label: 'Pergerakan', desc: 'Tegas, berorientasi pengabdian & aksi kader' },
];

const MODE_OPTIONS: Array<{ value: MotivationSourceMode; label: string; desc: string }> = [
  {
    value: 'auto',
    label: 'Otomatis Cerdas (AI / Kategori)',
    desc: 'Menggunakan motivasi khusus artikel/kategori jika tersedia, atau analisis topik otomatis.',
  },
  {
    value: 'ai',
    label: 'Prioritas AI Gemini',
    desc: 'Mengutamakan kalimat motivasi hasil analisis AI dengan cadangan cerdas kategori.',
  },
  {
    value: 'manual',
    label: 'Manual Admin & Kategori',
    desc: 'Menampilkan teks motivasi yang dikurasi manual oleh redaksi/admin.',
  },
];

function buildMilestoneMap(items?: ReadingMotivationItem[]): Record<MotivationMilestone, string> {
  const map: Record<MotivationMilestone, string> = {
    20: '',
    40: '',
    60: '',
    80: '',
    100: '',
  };
  for (const item of items || []) {
    if (MOTIVATION_MILESTONES.includes(item.milestone)) {
      map[item.milestone] = item.text || '';
    }
  }
  return map;
}

export function AdminMotivationPanel({
  settings,
  publications,
  apiFetch,
  onSaved,
  onToast,
}: AdminMotivationPanelProps) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [mode, setMode] = useState<MotivationSourceMode>(settings.mode);
  const [tone, setTone] = useState<MotivationTone>(settings.tone);
  const [customByCategory, setCustomByCategory] = useState<
    Partial<Record<PublicationCategory, ReadingMotivationItem[]>>
  >(settings.customByCategory || {});

  const [selectedCategory, setSelectedCategory] = useState<PublicationCategory>('Pendidikan');
  const [categoryDraft, setCategoryDraft] = useState<Record<MotivationMilestone, string>>(() =>
    buildMilestoneMap(settings.customByCategory?.Pendidikan)
  );

  const [selectedPubId, setSelectedPubId] = useState<string>(publications[0]?.id || '');
  const [previewItems, setPreviewItems] = useState<ReadingMotivationItem[]>([]);
  const [previewProvider, setPreviewProvider] = useState<'ai' | 'fallback' | 'manual'>('fallback');
  const [savingSettings, setSavingSettings] = useState(false);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [savingToArticle, setSavingToArticle] = useState(false);

  useEffect(() => {
    setEnabled(settings.enabled);
    setMode(settings.mode);
    setTone(settings.tone);
    setCustomByCategory(settings.customByCategory || {});
    setCategoryDraft(buildMilestoneMap(settings.customByCategory?.[selectedCategory]));
  }, [settings]);

  useEffect(() => {
    setCategoryDraft(buildMilestoneMap(customByCategory[selectedCategory]));
  }, [selectedCategory, customByCategory]);

  const selectedPublication = useMemo(
    () => publications.find((p) => p.id === selectedPubId) || publications[0] || null,
    [publications, selectedPubId]
  );

  useEffect(() => {
    if (!selectedPublication) {
      setPreviewItems([]);
      return;
    }
    if (selectedPublication.customMotivations && selectedPublication.customMotivations.length > 0) {
      setPreviewItems(selectedPublication.customMotivations);
      setPreviewProvider('manual');
    } else {
      setPreviewItems(generateSmartMotivations(selectedPublication, tone));
      setPreviewProvider('fallback');
    }
  }, [selectedPublication?.id]);

  async function saveGlobalMotivationSettings(
    nextCustomByCategory: Partial<Record<PublicationCategory, ReadingMotivationItem[]>>
  ) {
    setSavingSettings(true);
    try {
      await apiFetch('/api/content/motivation-settings', {
        method: 'PUT',
        body: JSON.stringify({
          enabled,
          mode,
          tone,
          customByCategory: nextCustomByCategory,
        }),
      });
      await onSaved();
      onToast(
        'Pengaturan motivasi disimpan',
        `Status: ${enabled ? 'Aktif' : 'Nonaktif'} · Gaya: ${tone}`
      );
    } catch (err) {
      onToast(
        'Gagal menyimpan pengaturan motivasi',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveGlobalOnly() {
    await saveGlobalMotivationSettings(customByCategory);
  }

  async function handleSaveCategoryMotivations() {
    const items: ReadingMotivationItem[] = MOTIVATION_MILESTONES.map((milestone) => ({
      id: `cat-${selectedCategory}-${milestone}`,
      milestone,
      text: (categoryDraft[milestone] || '').trim(),
      source: 'manual' as const,
    })).filter((item) => Boolean(item.text));

    const updatedMap: Partial<Record<PublicationCategory, ReadingMotivationItem[]>> = {
      ...customByCategory,
    };
    if (items.length > 0) {
      updatedMap[selectedCategory] = items;
    } else {
      delete updatedMap[selectedCategory];
    }
    setCustomByCategory(updatedMap);
    await saveGlobalMotivationSettings(updatedMap);
  }

  async function handleResetCategory() {
    const updatedMap: Partial<Record<PublicationCategory, ReadingMotivationItem[]>> = {
      ...customByCategory,
    };
    delete updatedMap[selectedCategory];
    setCustomByCategory(updatedMap);
    setCategoryDraft({ 20: '', 40: '', 60: '', 80: '', 100: '' });
    await saveGlobalMotivationSettings(updatedMap);
  }

  async function handleGenerateArticlePreview() {
    if (!selectedPublication) return;
    setGeneratingPreview(true);
    try {
      const json = await apiFetch('/api/motivation/generate', {
        method: 'POST',
        body: JSON.stringify({
          title: selectedPublication.title,
          excerpt: selectedPublication.excerpt,
          body: selectedPublication.body,
          pullQuote: selectedPublication.pullQuote || '',
          category: selectedPublication.category,
          tone,
        }),
      });
      if (Array.isArray(json.motivations)) {
        setPreviewItems(json.motivations);
        setPreviewProvider(json.provider === 'ai' ? 'ai' : 'fallback');
        onToast(
          'Pratinjau motivasi dibuat',
          json.provider === 'ai'
            ? 'Dihasilkan oleh AI Gemini sesuai alur artikel.'
            : 'Dihasilkan oleh mesin cerdas berdasarkan topik artikel.'
        );
      }
    } catch (err) {
      onToast(
        'Gagal membuat pratinjau motivasi',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setGeneratingPreview(false);
    }
  }

  async function handleSavePreviewToArticle() {
    if (!selectedPublication || previewItems.length === 0) return;
    setSavingToArticle(true);
    try {
      await apiFetch(`/api/content/publications/${selectedPublication.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          motivationEnabled: true,
          customMotivations: previewItems,
        }),
      });
      await onSaved();
      onToast(
        'Motivasi khusus artikel disimpan',
        `"${selectedPublication.title}" kini memakai motivasi hasil kurasi.`
      );
    } catch (err) {
      onToast(
        'Gagal menyimpan motivasi artikel',
        err instanceof Error ? err.message : undefined,
        'error'
      );
    } finally {
      setSavingToArticle(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Global Controls */}
      <section className="rounded-2xl border border-[#D0A64B]/30 bg-[#221626] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#D0A64B]/20 pb-4">
          <div className="flex items-start gap-3">
            <span className="wacana-icon-glossy mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-[#D0A64B]">
              <Sparkles className="wacana-icon-shine h-5 w-5" />
            </span>
            <div>
              <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
                Dynamic Reading Motivation (Motivasi Membaca Cerdas)
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#FFFFFF]/75">
                Menampilkan refleksi inspiratif bertahap pada progres baca 20%, 40%, 60%, 80%,
                hingga pesan penutup di 100% sesuai isi dan kategori artikel.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((prev) => !prev)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
              enabled
                ? 'border-[#D0A64B]/70 bg-[#541344] text-[#D0A64B]'
                : 'border-[#D0A64B]/25 bg-[#17131A] text-[#FFFFFF]/65'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                enabled ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]' : 'bg-zinc-500'
              }`}
            />
            <span>{enabled ? 'Fitur Aktif' : 'Fitur Nonaktif'}</span>
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D0A64B]">
              Sumber & Prioritas Motivasi
            </p>
            <div className="space-y-2">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMode(opt.value)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    mode === opt.value
                      ? 'border-[#D0A64B] bg-[#541344]/85 text-[#FFFFFF]'
                      : 'border-[#D0A64B]/20 bg-[#17131A] text-[#FFFFFF]/75 hover:border-[#D0A64B]/45'
                  }`}
                >
                  <p className="text-xs font-bold text-[#D0A64B]">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#FFFFFF]/70">
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D0A64B]">
              Gaya Bahasa Motivasi
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTone(opt.value)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    tone === opt.value
                      ? 'border-[#D0A64B] bg-[#541344]/85 text-[#FFFFFF]'
                      : 'border-[#D0A64B]/20 bg-[#17131A] text-[#FFFFFF]/75 hover:border-[#D0A64B]/45'
                  }`}
                >
                  <p className="text-xs font-bold text-[#D0A64B]">{opt.label}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#FFFFFF]/70">
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleSaveGlobalOnly()}
          disabled={savingSettings}
          data-testid="motivation-save-global"
          className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
        >
          {savingSettings ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Simpan Pengaturan Global</span>
        </button>
      </section>

      {/* Manual Category Motivation Editor */}
      <section className="rounded-2xl border border-[#D0A64B]/30 bg-[#221626] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-editorial text-base font-bold text-[#D0A64B]">
              Kurasi Motivasi Manual per Kategori
            </h3>
            <p className="mt-0.5 text-xs text-[#FFFFFF]/70">
              Opsional: tetapkan kutipan khusus untuk setiap kategori. Kosongkan jika ingin
              mengikuti analisis otomatis artikel.
            </p>
          </div>
          <select
            aria-label="Pilih kategori motivasi"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as PublicationCategory)}
            className="h-10 rounded-xl border border-[#D0A64B]/30 bg-[#17131A] px-3 text-xs font-semibold text-[#FFFFFF]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                Kategori: {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {MOTIVATION_MILESTONES.map((milestone) => (
            <div
              key={milestone}
              className={milestone === 100 ? 'md:col-span-2' : undefined}
            >
              <label className="block text-[11px] font-semibold text-[#D0A64B]">
                Progres {milestone}% · {getMilestoneStageLabel(milestone)}
              </label>
              <textarea
                rows={2}
                value={categoryDraft[milestone]}
                onChange={(e) =>
                  setCategoryDraft((prev) => ({ ...prev, [milestone]: e.target.value }))
                }
                placeholder={`Tulis motivasi ${getMilestoneStageLabel(milestone).toLowerCase()} untuk kategori ${selectedCategory}…`}
                className="mt-1 w-full rounded-xl border border-[#D0A64B]/25 bg-[#17131A] p-2.5 text-xs text-[#FFFFFF] placeholder:text-[#FFFFFF]/40"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleSaveCategoryMotivations()}
            disabled={savingSettings}
            className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-[#17131A] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Simpan Kategori {selectedCategory}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleResetCategory()}
            disabled={savingSettings}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D0A64B]/30 px-3.5 py-2 text-xs font-semibold text-[#FFFFFF]/80 hover:border-[#D0A64B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Gunakan Otomatis</span>
          </button>
        </div>
      </section>

      {/* AI / Smart Preview & Direct Article Assignment */}
      <section className="rounded-2xl border border-[#D0A64B]/30 bg-[#221626] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-editorial text-base font-bold text-[#D0A64B]">
              Pratinjau & Generator Motivasi Artikel (AI & Cerdas)
            </h3>
            <p className="mt-0.5 text-xs text-[#FFFFFF]/70">
              Pilih artikel untuk menguji hasil generasi motivasi sesuai isi naskah sebelum
              dipublikasikan.
            </p>
          </div>
          <span className="font-mono-tabular inline-flex items-center gap-1.5 rounded-lg border border-[#D0A64B]/30 bg-[#17131A] px-2.5 py-1 text-[11px] font-semibold text-[#D0A64B]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              Sumber:{' '}
              {previewProvider === 'ai'
                ? 'AI Gemini'
                : previewProvider === 'manual'
                  ? 'Kurasi Artikel'
                  : 'Cerdas Kategori'}
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            aria-label="Pilih artikel untuk pratinjau motivasi"
            value={selectedPublication?.id || ''}
            onChange={(e) => setSelectedPubId(e.target.value)}
            className="h-10 flex-1 rounded-xl border border-[#D0A64B]/30 bg-[#17131A] px-3 text-xs text-[#FFFFFF]"
          >
            {publications.map((pub) => (
              <option key={pub.id} value={pub.id}>
                [{pub.category}] {pub.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void handleGenerateArticlePreview()}
            disabled={!selectedPublication || generatingPreview}
            data-testid="motivation-generate-preview"
            className="wacana-icon-glossy inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold text-[#D0A64B] disabled:opacity-60"
          >
            {generatingPreview ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="wacana-icon-shine h-4 w-4" />
            )}
            <span>{generatingPreview ? 'Menganalisis Artikel…' : 'Buat & Pratinjau Motivasi'}</span>
          </button>
        </div>

        {selectedPublication && (
          <div className="space-y-3" data-testid="motivation-preview-list">
            {previewItems.map((item) => (
              <div
                key={item.milestone}
                className="rounded-xl border border-[#D0A64B]/20 bg-[#17131A] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#D0A64B]">
                    <Quote className="h-3.5 w-3.5" />
                    <span>
                      Progres {item.milestone}% · {getMilestoneStageLabel(item.milestone)}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#FFFFFF]/55">
                    {item.source}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={item.text}
                  onChange={(e) => {
                    const nextText = e.target.value;
                    setPreviewItems((prev) =>
                      prev.map((m) =>
                        m.milestone === item.milestone
                          ? { ...m, text: nextText, source: 'manual' }
                          : m
                      )
                    );
                  }}
                  className="w-full rounded-lg border border-[#D0A64B]/20 bg-[#221626] p-2.5 text-xs leading-relaxed text-[#FFFFFF]"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={() => void handleSavePreviewToArticle()}
              disabled={savingToArticle || previewItems.length === 0}
              data-testid="motivation-save-article"
              className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-[#17131A] disabled:opacity-60"
            >
              {savingToArticle ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Simpan Motivasi ke Artikel Ini</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
