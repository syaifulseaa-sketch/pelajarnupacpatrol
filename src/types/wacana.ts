export type PublicationCategory =
  | 'Berita'
  | 'Opini'
  | 'Pendidikan'
  | 'Kaderisasi'
  | 'Komunikasi'
  | 'Dokumentasi';

export type PublicationStatus = 'PUBLISHED' | 'DRAFT';

export interface GalleryPhoto {
  url: string;
  caption: string;
}

export type MotivationTone = 'inspiratif' | 'reflektif' | 'akademik' | 'gerakan';
export type MotivationSourceMode = 'auto' | 'ai' | 'manual';
export type MotivationMilestone = 20 | 40 | 60 | 80 | 100;

export interface ReadingMotivationItem {
  id: string;
  milestone: MotivationMilestone;
  text: string;
  source: 'ai' | 'manual' | 'category';
}

export interface MotivationSettings {
  enabled: boolean;
  mode: MotivationSourceMode;
  tone: MotivationTone;
  customByCategory: Partial<Record<PublicationCategory, ReadingMotivationItem[]>>;
}

export interface Publication {
  id: string;
  slug: string;
  kicker: string;
  title: string;
  excerpt: string;
  body: string;
  pullQuote?: string;
  authorName: string;
  authorRole: string;
  contributors?: string;
  category: PublicationCategory;
  image: string;
  gallery: GalleryPhoto[];
  featured: boolean;
  status: PublicationStatus;
  publishedAt: string;
  updatedAt?: string;
  order: number;
  readCount?: number;
  motivationEnabled?: boolean;
  customMotivations?: ReadingMotivationItem[];
}

export type AgendaStatus = 'open' | 'upcoming' | 'completed';

export interface AgendaItem {
  id: string;
  title: string;
  date: string;
  day: string;
  month: string;
  time: string;
  location: string;
  type: string;
  status: AgendaStatus;
  description: string;
  requirements?: string[];
  registrationUrl?: string;
  order: number;
}

export interface Leader {
  id: string;
  name: string;
  role: string;
  affiliation: string;
  bidang: string;
  bio: string;
  initials: string;
  period: string;
  archived: boolean;
  isPrimaryOwner?: boolean;
  order: number;
}

export interface TickerItem {
  id: string;
  text: string;
  link: string;
  category: string;
  priority: number;
  active: boolean;
  order: number;
}

export type AspirasiStatus = 'Diterima' | 'Ditinjau' | 'Ditindaklanjuti' | 'Selesai';

export interface AspirasiItem {
  id: string;
  trackingCode: string;
  name: string;
  email: string;
  category: string;
  message: string;
  status: AspirasiStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  summary: string;
  content: string;
  author: string;
  updatedAt: string;
  code: string;
}

export interface KnowledgeRepository {
  id: string;
  number: string;
  title: string;
  description: string;
  totalEntries: number;
  updatedLabel: string;
  entries: KnowledgeEntry[];
}

export interface SiteSettings {
  siteName: string;
  orgName: string;
  tagline: string;
  slogan: string;
  acronym: string;
  established: string;
  edition: string;
  positioning: string;
  region: string;
  naungan: string;
  email: string;
  copyright: string;
  colorMaroon: string;
  colorHeritage: string;
  colorRoyal: string;
  colorGold: string;
  fontHeading: string;
  fontBody: string;
  socialInstagram: string;
  socialYouTube: string;
  portalSopatraUrl: string;
  portalPendaftaranUrl: string;
}

export interface EditorialBlock {
  key: string;
  group: string;
  label: string;
  value: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface StorageModeInfo {
  mode: 'disk' | 'kv' | 'ephemeral';
  persistent: boolean;
  provider: 'filesystem' | 'vercel-kv' | 'upstash-redis' | 'memory-tmp';
}

export interface AuthStateInfo {
  requiresSetup: boolean;
  envOverrideActive: boolean;
  storageInfo?: StorageModeInfo;
}

export interface WacanaBundle {
  settings: SiteSettings;
  blocks: Record<string, EditorialBlock>;
  publications: Publication[];
  agendas: AgendaItem[];
  leaders: Leader[];
  ticker: TickerItem[];
  repositories: KnowledgeRepository[];
  motivationSettings?: MotivationSettings;
}

export type AdminTabId =
  | 'dashboard'
  | 'publications'
  | 'motivation'
  | 'leaders'
  | 'agenda'
  | 'ticker'
  | 'knowledge'
  | 'aspirasi'
  | 'identity'
  | 'appearance'
  | 'global'
  | 'blocks'
  | 'audit'
  | 'vault'
  | 'account';

export type VaultCategory =
  | 'Email / Gmail'
  | 'Media Sosial'
  | 'Website & Portal'
  | 'Nomor & Kontak'
  | 'Lainnya';

export interface AdminVaultEntry {
  id: string;
  label: string;
  category: VaultCategory;
  email: string;
  phone: string;
  username: string;
  password: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminVaultInput {
  label: string;
  category: VaultCategory;
  email?: string;
  phone?: string;
  username?: string;
  password?: string;
  notes?: string;
}

export interface BidangActivity {
  title: string;
  detail: string;
}

export type BidangActionTarget =
  | { type: 'category'; category: 'Semua' | PublicationCategory }
  | { type: 'section'; sectionId: string };

export interface BidangPillar {
  num: string;
  id: string;
  title: string;
  coordinator: string;
  desc: string;
  activities: BidangActivity[];
  programs: string[];
  outcomes: string;
  ctaLabel: string;
  actionTarget: BidangActionTarget;
  keywords: string[];
  featuredWide?: boolean;
}

export interface AnalyticsDailyBucket {
  visitors: string[];
  pageViews: number;
  articleReads: number;
}

export interface AnalyticsState {
  visitorHashes: string[];
  totalUniqueVisitors: number;
  totalPageViews: number;
  articleReads: Record<string, number>;
  dailyStats: Record<string, AnalyticsDailyBucket>;
  lastEventAt: string;
}

export interface AnalyticsDailyPoint {
  date: string;
  label: string;
  uniqueVisitors: number;
  pageViews: number;
  articleReads: number;
}

export interface TopArticleStat {
  id: string;
  title: string;
  category: PublicationCategory;
  authorName: string;
  publishedAt: string;
  reads: number;
  sharePercent: number;
}

export interface AnalyticsSummary {
  totalUniqueVisitors: number;
  todayUniqueVisitors: number;
  totalPageViews: number;
  totalArticleReads: number;
  topArticles: TopArticleStat[];
  recentTrend: AnalyticsDailyPoint[];
  lastUpdatedAt: string;
}


