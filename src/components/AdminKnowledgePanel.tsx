import { useEffect, useState, type FormEvent } from 'react';
import { BookMarked, FilePlus2, Pencil, Save, Trash2 } from 'lucide-react';
import type { KnowledgeEntry, KnowledgeRepository } from '../types/wacana.ts';

interface AdminKnowledgePanelProps {
  repositories: KnowledgeRepository[];
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onSaved: () => Promise<void>;
  onToast: (title: string, desc?: string, variant?: 'default' | 'error') => void;
  focusSelection?: { repoId: string; entryId?: string } | null;
  onClearFocus?: () => void;
}

export function AdminKnowledgePanel({
  repositories,
  apiFetch,
  onSaved,
  onToast,
  focusSelection,
  onClearFocus,
}: AdminKnowledgePanelProps) {
  const [selectedRepoId, setSelectedRepoId] = useState<string>(repositories[0]?.id || '');

  // Repository metadata draft
  const [repoNumber, setRepoNumber] = useState('');
  const [repoTitle, setRepoTitle] = useState('');
  const [repoDescription, setRepoDescription] = useState('');
  const [repoUpdatedLabel, setRepoUpdatedLabel] = useState('');
  const [repoTotalEntries, setRepoTotalEntries] = useState(0);
  const [savingRepo, setSavingRepo] = useState(false);

  // Entry create/edit draft
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryCode, setEntryCode] = useState('');
  const [entryTitle, setEntryTitle] = useState('');
  const [entryAuthor, setEntryAuthor] = useState('Tim Redaksi WACANA');
  const [entryUpdatedAt, setEntryUpdatedAt] = useState('');
  const [entrySummary, setEntrySummary] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);

  useEffect(() => {
    if (!selectedRepoId && repositories.length > 0) {
      setSelectedRepoId(repositories[0].id);
    } else if (selectedRepoId && !repositories.some((r) => r.id === selectedRepoId)) {
      setSelectedRepoId(repositories[0]?.id || '');
    }
  }, [repositories, selectedRepoId]);

  const currentRepo = repositories.find((r) => r.id === selectedRepoId) || repositories[0] || null;

  useEffect(() => {
    if (!currentRepo) return;
    setRepoNumber(currentRepo.number);
    setRepoTitle(currentRepo.title);
    setRepoDescription(currentRepo.description);
    setRepoUpdatedLabel(currentRepo.updatedLabel);
    setRepoTotalEntries(currentRepo.totalEntries);
  }, [currentRepo?.id, currentRepo?.number, currentRepo?.title, currentRepo?.description, currentRepo?.updatedLabel, currentRepo?.totalEntries]);

  function resetEntryForm() {
    setEditingEntryId(null);
    setEntryCode('');
    setEntryTitle('');
    setEntryAuthor('Tim Redaksi WACANA');
    setEntryUpdatedAt('');
    setEntrySummary('');
    setEntryContent('');
  }

  function startEditingEntry(entry: KnowledgeEntry) {
    setEditingEntryId(entry.id);
    setEntryCode(entry.code);
    setEntryTitle(entry.title);
    setEntryAuthor(entry.author);
    setEntryUpdatedAt(entry.updatedAt);
    setEntrySummary(entry.summary);
    setEntryContent(entry.content);
  }

  useEffect(() => {
    if (!focusSelection) return;
    const targetRepo = repositories.find((r) => r.id === focusSelection.repoId);
    if (!targetRepo) return;
    setSelectedRepoId(targetRepo.id);
    if (focusSelection.entryId) {
      const targetEntry = targetRepo.entries.find((e) => e.id === focusSelection.entryId);
      if (targetEntry) {
        startEditingEntry(targetEntry);
      }
    } else {
      resetEntryForm();
    }
    onClearFocus?.();
  }, [focusSelection, repositories, onClearFocus]);

  async function handleSaveRepository(e: FormEvent) {
    e.preventDefault();
    if (!currentRepo) return;
    setSavingRepo(true);
    try {
      await apiFetch(`/api/content/repositories/${currentRepo.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          number: repoNumber.trim(),
          title: repoTitle.trim(),
          description: repoDescription.trim(),
          updatedLabel: repoUpdatedLabel.trim(),
          totalEntries: Number.isFinite(repoTotalEntries) ? Math.max(0, repoTotalEntries) : 0,
        }),
      });
      onToast('Repositori diperbarui', repoTitle.trim() || currentRepo.title);
      await onSaved();
    } catch (err) {
      onToast('Gagal memperbarui repositori', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingRepo(false);
    }
  }

  async function handleSaveEntry(e: FormEvent) {
    e.preventDefault();
    if (!currentRepo) return;
    setSavingEntry(true);
    try {
      const payload = {
        code: entryCode.trim(),
        title: entryTitle.trim(),
        author: entryAuthor.trim(),
        updatedAt: entryUpdatedAt.trim(),
        summary: entrySummary.trim(),
        content: entryContent.trim(),
      };
      if (editingEntryId) {
        await apiFetch(`/api/content/repositories/${currentRepo.id}/entries/${editingEntryId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Dokumen pengetahuan diperbarui', entryTitle.trim());
      } else {
        await apiFetch(`/api/content/repositories/${currentRepo.id}/entries`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Dokumen pengetahuan ditambahkan', entryTitle.trim());
      }
      resetEntryForm();
      await onSaved();
    } catch (err) {
      onToast('Gagal menyimpan dokumen', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSavingEntry(false);
    }
  }

  async function handleDeleteEntry(entry: KnowledgeEntry) {
    if (!currentRepo) return;
    try {
      await apiFetch(`/api/content/repositories/${currentRepo.id}/entries/${entry.id}`, {
        method: 'DELETE',
      });
      if (editingEntryId === entry.id) {
        resetEntryForm();
      }
      onToast('Dokumen dihapus', entry.title);
      await onSaved();
    } catch (err) {
      onToast('Gagal menghapus dokumen', err instanceof Error ? err.message : undefined, 'error');
    }
  }

  if (!currentRepo) {
    return (
      <div className="rounded-xl border border-[#D0A64B]/25 bg-[#221626] p-6 text-sm text-[#FFFFFF]/75">
        Repositori Pusat Pengetahuan belum tersedia.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Repository Selector */}
      <div className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-5">
        <div className="flex items-center gap-2.5 text-[#D0A64B]">
          <span className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-lg border">
            <BookMarked className="wacana-icon-shine h-4 w-4" />
          </span>
          <div>
            <h2 className="font-editorial text-lg font-bold">
              Kelola Pusat Pengetahuan ({repositories.length} Repositori)
            </h2>
            <p className="text-xs text-[#FFFFFF]/70">
              Pilih modul repositori untuk menyunting informasi indeks atau menambah/mengubah dokumen di dalamnya.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {repositories.map((repo) => {
            const active = repo.id === currentRepo.id;
            return (
              <button
                key={repo.id}
                type="button"
                onClick={() => {
                  setSelectedRepoId(repo.id);
                  resetEntryForm();
                }}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-[#D0A64B] bg-gradient-to-br from-[#541344] to-[#6B183F] text-[#FFFFFF] shadow-md shadow-black/30'
                    : 'border-[#D0A64B]/20 bg-[#17131A] text-[#FFFFFF]/80 hover:border-[#D0A64B]/60'
                }`}
              >
                <span className="font-mono-tabular text-[11px] font-bold text-[#D0A64B]">
                  {repo.number} · {repo.entries.length} Dokumen
                </span>
                <p className="mt-1 line-clamp-2 text-xs font-semibold">{repo.title}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Repository Metadata Form */}
      <form
        onSubmit={handleSaveRepository}
        className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
      >
        <h3 className="font-editorial text-base font-bold text-[#D0A64B]">
          Informasi Repositori {currentRepo.number}
        </h3>
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Nomor Modul</label>
            <input
              type="text"
              required
              value={repoNumber}
              onChange={(e) => setRepoNumber(e.target.value)}
              placeholder="01"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Judul Repositori</label>
            <input
              type="text"
              required
              value={repoTitle}
              onChange={(e) => setRepoTitle(e.target.value)}
              placeholder="Judul modul pengetahuan…"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Total Arsip Tercatat</label>
            <input
              type="number"
              min={0}
              value={repoTotalEntries}
              onChange={(e) => setRepoTotalEntries(Number(e.target.value) || 0)}
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Deskripsi Singkat</label>
            <input
              type="text"
              value={repoDescription}
              onChange={(e) => setRepoDescription(e.target.value)}
              placeholder="Deskripsi cakupan dokumen…"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Label Pembaruan</label>
            <input
              type="text"
              value={repoUpdatedLabel}
              onChange={(e) => setRepoUpdatedLabel(e.target.value)}
              placeholder="Diperbarui Nov 2026"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingRepo}
          className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{savingRepo ? 'Menyimpan…' : 'Simpan Info Repositori'}</span>
        </button>
      </form>

      {/* Entry Create / Edit Form */}
      <form
        onSubmit={handleSaveEntry}
        className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-editorial text-base font-bold text-[#D0A64B]">
            {editingEntryId
              ? `Sunting Dokumen · ${currentRepo.title}`
              : `Tambah Dokumen Baru ke ${currentRepo.title}`}
          </h3>
          {editingEntryId && (
            <button
              type="button"
              onClick={resetEntryForm}
              className="rounded-lg border border-[#D0A64B]/30 px-3 py-1 text-xs font-semibold text-[#FFFFFF]"
            >
              Batal Sunting
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Kode Dokumen</label>
            <input
              type="text"
              value={entryCode}
              onChange={(e) => setEntryCode(e.target.value)}
              placeholder={`DOC-${currentRepo.number}-01`}
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Judul Dokumen</label>
            <input
              type="text"
              required
              minLength={3}
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              placeholder="Judul modul, pedoman, atau direktori…"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Tanggal / Versi</label>
            <input
              type="text"
              value={entryUpdatedAt}
              onChange={(e) => setEntryUpdatedAt(e.target.value)}
              placeholder="28 November 2026"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Penyusun / Penulis</label>
            <input
              type="text"
              value={entryAuthor}
              onChange={(e) => setEntryAuthor(e.target.value)}
              placeholder="Tim Kaderisasi / Sekretaris PAC"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#FFFFFF]/75">Ringkasan Dokumen</label>
            <input
              type="text"
              value={entrySummary}
              onChange={(e) => setEntrySummary(e.target.value)}
              placeholder="Ringkasan singkat isi dokumen…"
              className="mt-1 h-10 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] px-3 text-sm text-[#FFFFFF]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#FFFFFF]/75">Isi Lengkap Dokumen</label>
          <textarea
            rows={4}
            required
            minLength={10}
            value={entryContent}
            onChange={(e) => setEntryContent(e.target.value)}
            placeholder="Uraian lengkap isi pedoman, direktori, atau risalah…"
            className="mt-1 w-full rounded-lg border border-[#D0A64B]/25 bg-[#17131A] p-3 text-sm text-[#FFFFFF]"
          />
        </div>

        <button
          type="submit"
          disabled={savingEntry}
          className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] disabled:opacity-60"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>{editingEntryId ? 'Simpan Perubahan Dokumen' : 'Tambah Dokumen'}</span>
        </button>
      </form>

      {/* Entries List */}
      <div className="rounded-2xl border border-[#D0A64B]/25 bg-[#221626] p-6">
        <h3 className="font-editorial text-base font-bold text-[#D0A64B]">
          Daftar Dokumen di {currentRepo.title} ({currentRepo.entries.length})
        </h3>
        {currentRepo.entries.length === 0 ? (
          <p className="mt-4 text-sm text-[#FFFFFF]/70">
            Belum ada dokumen pada repositori ini.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#D0A64B]/15">
            {currentRepo.entries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-mono-tabular text-xs font-semibold text-[#D0A64B]">
                    {entry.code} · {entry.updatedAt} · {entry.author}
                  </p>
                  <p className="font-semibold text-[#FFFFFF]">{entry.title}</p>
                  {entry.summary && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#FFFFFF]/70">{entry.summary}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditingEntry(entry)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D0A64B]/30 px-3 py-1.5 text-xs hover:border-[#D0A64B]"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#D0A64B]" />
                    <span>Sunting</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry)}
                    aria-label={`Hapus dokumen ${entry.title}`}
                    className="rounded-md border border-rose-500/40 p-1.5 text-rose-300 hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
