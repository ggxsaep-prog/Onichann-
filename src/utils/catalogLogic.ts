import type { AnimeSeries, ApkConfig, SubtitleCue } from '../types/anime';

export function filterAnimeCatalog(
  catalog: AnimeSeries[],
  options: { query?: string; genre?: string }
): AnimeSeries[] {
  const normalizedQuery = (options.query ?? '').trim().toLowerCase();
  const selectedGenre = options.genre ?? 'Tümü';

  return catalog.filter((anime) => {
    const matchesGenre =
      selectedGenre === 'Tümü' || anime.genre === selectedGenre;
    if (!matchesGenre) return false;
    if (!normalizedQuery) return true;

    return (
      anime.title.toLowerCase().includes(normalizedQuery) ||
      anime.nativeTitle.toLowerCase().includes(normalizedQuery) ||
      anime.studio.toLowerCase().includes(normalizedQuery) ||
      anime.genre.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function formatTimecode(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function computeProgressPercent(
  progressSeconds: number,
  durationSeconds: number
): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return 0;
  }
  const ratio = (Math.max(0, progressSeconds) / durationSeconds) * 100;
  return Math.min(100, Math.max(0, Math.round(ratio)));
}

export function getActiveSubtitleCue(
  cues: SubtitleCue[],
  currentTimeSeconds: number
): SubtitleCue | null {
  for (const cue of cues) {
    if (currentTimeSeconds >= cue.start && currentTimeSeconds <= cue.end) {
      return cue;
    }
  }
  return null;
}

export function validateCustomStreamUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Lütfen geçerli bir HTTPS video bağlantısı girin.',
    };
  }
  if (trimmed.length > 500) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Bağlantı 500 karakterden uzun olamaz.',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Geçersiz URL biçimi. Örnek: https://cdn.example.com/bolum1.mp4',
    };
  }
  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Android APK ve Play Store güvenliği için yalnızca HTTPS bağlantıları desteklenir.',
    };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtu.be'
  ) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Onichann YouTube yerleştirmelerini desteklemez; yalnızca doğrudan MP4/WebM/HLS akışı bağlayın.',
    };
  }
  return {
    valid: true,
    normalizedUrl: parsed.toString(),
  };
}

export function sanitizePackageId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '');
  if (!cleaned.includes('.')) {
    return 'com.onichann.anime';
  }
  return cleaned;
}

export function generateAssetLinksJson(config: ApkConfig): string {
  const pkg = sanitizePackageId(config.packageId);
  const fingerprint = config.sha256Fingerprint.trim() ||
    'REPLACE_WITH_YOUR_PLAY_CONSOLE_APP_SIGNING_SHA256_FINGERPRINT';
  const payload = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: pkg,
        sha256_cert_fingerprints: [fingerprint],
      },
    },
  ];
  return JSON.stringify(payload, null, 2);
}

export function generateTwaManifestJson(config: ApkConfig): string {
  const pkg = sanitizePackageId(config.packageId);
  const host = config.hostDomain.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '') ||
    'onichann.app';
  const payload = {
    packageId: pkg,
    host,
    name: config.appName.trim() || 'Onichann',
    launcherName: (config.appName.trim() || 'Onichann').slice(0, 12),
    display: 'standalone',
    themeColor: '#09090B',
    navigationColor: '#09090B',
    backgroundColor: '#09090B',
    enableNotifications: true,
    startUrl: '/',
    iconUrl: `https://${host}/pwa-512x512.png`,
    maskableIconUrl: `https://${host}/pwa-maskable-512x512.png`,
    monochromeIconUrl: `https://${host}/pwa-192x192.png`,
    appVersionName: config.versionName.trim() || '1.0.0',
    appVersionCode: Math.max(1, Math.floor(config.versionCode || 1)),
    generatorApp: 'bubblewrap-cli',
    webManifestUrl: `https://${host}/manifest.webmanifest`,
    fallbackType: 'customtabs',
    orientation: 'default',
    minSdkVersion: 23,
  };
  return JSON.stringify(payload, null, 2);
}

export function generateCapacitorConfigTs(config: ApkConfig): string {
  const pkg = sanitizePackageId(config.packageId);
  const appName = (config.appName.trim() || 'Onichann').replace(/'/g, "\\'");
  return `const config = {
  appId: '${pkg}',
  appName: '${appName}',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    backgroundColor: '#09090b',
    allowMixedContent: false,
    captureInput: true,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
`;
}
