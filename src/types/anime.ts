export type AnimeGenre =
  | 'Tümü'
  | 'Aksiyon'
  | 'Fantastik'
  | 'Bilim Kurgu'
  | 'Gizem'
  | 'Dram';

export type WatchlistStatus = 'watching' | 'planned' | 'completed';

export type AppTab = 'discover' | 'categories' | 'library' | 'apk' | 'player';

export type SceneTheme =
  | 'tokyo-rain'
  | 'torii-embers'
  | 'orbital-mecha'
  | 'spirit-forest'
  | 'clockwork-sky'
  | 'highway-velocity';

export interface SubtitleCue {
  start: number;
  end: number;
  tr: string;
  en: string;
}

export interface AnimeEpisode {
  number: number;
  title: string;
  durationSeconds: number;
  synopsis: string;
  cues: SubtitleCue[];
}

export interface AnimeSeries {
  id: string;
  anilistId?: number;
  title: string;
  nativeTitle: string;
  studio: string;
  year: number;
  genre: Exclude<AnimeGenre, 'Tümü'>;
  rating: number;
  totalEpisodes: number;
  synopsis: string;
  coverImage: string;
  fallbackCoverImage?: string;
  bannerImage: string;
  sceneTheme: SceneTheme;
  isFeatured?: boolean;
  episodes: AnimeEpisode[];
}

export interface WatchlistEntry {
  animeId: string;
  title: string;
  coverImage: string;
  genre: string;
  totalEpisodes: number;
  status: WatchlistStatus;
  addedAtMs: number;
  updatedAtMs: number;
}

export interface WatchHistoryEntry {
  animeId: string;
  title: string;
  coverImage: string;
  episodeNumber: number;
  episodeTitle: string;
  progressSeconds: number;
  durationSeconds: number;
  updatedAtMs: number;
}

export interface CustomStreamEntry {
  animeId: string;
  streamUrl: string;
  updatedAtMs: number;
}

export interface ApkConfig {
  packageId: string;
  appName: string;
  hostDomain: string;
  versionName: string;
  versionCode: number;
  sha256Fingerprint: string;
}
