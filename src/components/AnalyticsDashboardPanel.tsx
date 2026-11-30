import { BarChart3, BookOpen, Download, Eye, Loader2, RefreshCw, TrendingUp, Users } from 'lucide-react';
import { formatIndonesianDate } from '../lib/wacana-utils.ts';
import type { AnalyticsSummary } from '../types/wacana.ts';

interface AnalyticsDashboardPanelProps {
  analytics: AnalyticsSummary;
  liveConnected: boolean;
  refreshing: boolean;
  exporting: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
}

export function AnalyticsDashboardPanel({
  analytics,
  liveConnected,
  refreshing,
  exporting,
  onRefresh,
  onExportCsv,
}: AnalyticsDashboardPanelProps) {
  const maxTrendValue = Math.max(
    1,
    ...analytics.recentTrend.map((point) => Math.max(point.uniqueVisitors, point.articleReads))
  );
  const maxArticleReads = Math.max(1, analytics.topArticles[0]?.reads || 1);

  return (
    <section
      aria-label="Dashboard Analitik Real-time"
      className="rounded-2xl border border-[#D0A64B]/30 bg-[#221626] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D0A64B]/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="wacana-icon-glossy flex h-7 w-7 items-center justify-center rounded-lg border text-[#D0A64B]">
              <BarChart3 className="wacana-icon-shine h-3.5 w-3.5" />
            </span>
            <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">
              Analitik Pengunjung & Artikel
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#FFFFFF]/65">
            Pantau kunjungan unik dan peringkat artikel terpopuler secara langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="analytics-live-status"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D0A64B]/25 bg-[#17131A] px-2.5 py-1 text-[11px] font-medium text-[#FFFFFF]/85"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            <span>{liveConnected ? 'Real-time Aktif' : 'Menghubungkan…'}</span>
          </span>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Perbarui analitik"
            className="wacana-icon-glossy inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium text-[#D0A64B] disabled:opacity-60"
          >
            <RefreshCw className={`wacana-icon-shine h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Perbarui</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={exporting}
            data-testid="analytics-export-csv"
            aria-label="Unduh laporan analitik CSV"
            className="wacana-icon-glossy-gold inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold text-[#17131A] disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>{exporting ? 'Mengunduh…' : 'Unduh CSV'}</span>
          </button>
        </div>
      </div>

      {/* Primary Real-Time Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-[#D0A64B]/20 bg-[#17131A] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#FFFFFF]/70">
            <span>Kunjungan Unik</span>
            <Users className="wacana-icon-shine h-4 w-4 text-[#D0A64B]" />
          </div>
          <p
            data-testid="analytics-unique-visitors"
            className="font-mono-tabular mt-2 text-3xl font-bold text-[#D0A64B]"
          >
            {analytics.totalUniqueVisitors}
          </p>
          <p className="mt-1 text-xs text-[#FFFFFF]/65 font-mono-tabular">
            Hari ini: {analytics.todayUniqueVisitors} unik
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#D0A64B]/20 bg-[#17131A] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#FFFFFF]/70">
            <span>Pembacaan Artikel</span>
            <BookOpen className="wacana-icon-shine h-4 w-4 text-[#D0A64B]" />
          </div>
          <p
            data-testid="analytics-total-reads"
            className="font-mono-tabular mt-2 text-3xl font-bold text-[#FFFFFF]"
          >
            {analytics.totalArticleReads}
          </p>
          <p className="mt-1 text-xs text-[#FFFFFF]/65 font-mono-tabular">
            {analytics.topArticles.length} artikel aktif terbaca
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#D0A64B]/20 bg-[#17131A] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#FFFFFF]/70">
            <span>Total Tayangan Portal</span>
            <Eye className="wacana-icon-shine h-4 w-4 text-[#D0A64B]" />
          </div>
          <p
            data-testid="analytics-page-views"
            className="font-mono-tabular mt-2 text-3xl font-bold text-[#FFFFFF]"
          >
            {analytics.totalPageViews}
          </p>
          <p className="mt-1 text-xs text-[#FFFFFF]/65 font-mono-tabular">
            Diperbarui {formatIndonesianDate(analytics.lastUpdatedAt)}
          </p>
        </div>
      </div>

      {/* 7-Day Trend + Top Most-Read Articles */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#D0A64B]/20 bg-[#17131A] p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#D0A64B]">
              Tren 7 Hari Terakhir
            </h3>
            <TrendingUp className="h-4 w-4 shrink-0 text-[#D0A64B]/80" />
          </div>

          <div className="mt-4 space-y-2.5">
            {analytics.recentTrend.map((point) => (
              <div key={point.date} className="flex min-w-0 items-center gap-2.5 text-xs">
                <span className="w-12 shrink-0 font-mono-tabular text-[11px] text-[#FFFFFF]/75">
                  {point.label}
                </span>
                <div className="min-w-0 flex-1">
                  <progress
                    value={point.uniqueVisitors}
                    max={maxTrendValue}
                    aria-label={`Kunjungan unik ${point.label}`}
                    className="wacana-progress block h-2 w-full min-w-0"
                  />
                </div>
                <span className="shrink-0 whitespace-nowrap text-right font-mono-tabular text-[11px] text-[#D0A64B]">
                  {point.uniqueVisitors} unik · {point.articleReads} baca
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#D0A64B]/20 bg-[#17131A] p-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#D0A64B]">
              Artikel Paling Banyak Dibaca
            </h3>
            <span className="shrink-0 font-mono-tabular text-[11px] text-[#FFFFFF]/65">
              Top {Math.max(1, analytics.topArticles.length)}
            </span>
          </div>

          {analytics.topArticles.length === 0 ? (
            <div className="mt-4 rounded-lg border border-[#D0A64B]/15 bg-[#221626]/60 p-6 text-center">
              <p className="text-sm text-[#FFFFFF]/75">
                Belum ada pembacaan artikel tercatat. Buka artikel di portal untuk mulai merekam
                pembacaan secara real-time.
              </p>
            </div>
          ) : (
            <ol data-testid="analytics-top-articles" className="mt-3 space-y-3">
              {analytics.topArticles.map((article, idx) => (
                <li
                  key={article.id}
                  className="min-w-0 rounded-lg border border-[#D0A64B]/15 bg-[#221626]/80 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="font-mono-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#D0A64B]/35 bg-[#17131A] text-xs font-bold text-[#D0A64B]">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#FFFFFF]">
                          {article.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#FFFFFF]/65">
                          {article.category} · {article.authorName}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular shrink-0 rounded-md bg-[#541344] px-2 py-0.5 text-xs font-bold text-[#D0A64B]">
                      {article.reads} dibaca
                    </span>
                  </div>
                  <progress
                    value={article.reads}
                    max={maxArticleReads}
                    aria-label={`Proporsi pembacaan ${article.title}`}
                    className="wacana-progress mt-2.5 block h-1.5 w-full min-w-0"
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
