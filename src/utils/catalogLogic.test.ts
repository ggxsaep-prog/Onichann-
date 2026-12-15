import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeProgressPercent,
  filterAnimeCatalog,
  formatTimecode,
  generateAssetLinksJson,
  generateTwaManifestJson,
  getActiveSubtitleCue,
  validateCustomStreamUrl,
} from './catalogLogic';
import type { AnimeSeries } from '../types/anime';

const sampleCatalog: AnimeSeries[] = [
  {
    id: 'solo-leveling',
    title: 'Solo Leveling',
    nativeTitle: '俺だけレベルアップな件',
    studio: 'A-1 Pictures',
    year: 2024,
    genre: 'Aksiyon',
    rating: 8.7,
    totalEpisodes: 12,
    synopsis: 'Zayıf bir avcının gölge ordusuyla yükselişi.',
    coverImage: '/src/assets/images/poster_kuro_blade_1797307751486.jpg',
    bannerImage: '/src/assets/images/hero_neon_tokyo_1797307752025.jpg',
    sceneTheme: 'torii-embers',
    episodes: [],
  },
  {
    id: 'frieren',
    title: 'Sousou no Frieren',
    nativeTitle: '葬送のフリーレン',
    studio: 'Madhouse',
    year: 2023,
    genre: 'Fantastik',
    rating: 9.3,
    totalEpisodes: 28,
    synopsis: 'Ölümsüz bir elf büyücünün insanlığı anlama yolculuğu.',
    coverImage: '/src/assets/images/poster_chrono_atelier_1797307755811.jpg',
    bannerImage: '/src/assets/images/poster_chrono_atelier_1797307755811.jpg',
    sceneTheme: 'clockwork-sky',
    episodes: [],
  },
];

test('filterAnimeCatalog filters by genre and query case-insensitively', () => {
  assert.equal(filterAnimeCatalog(sampleCatalog, { genre: 'Tümü' }).length, 2);
  assert.equal(filterAnimeCatalog(sampleCatalog, { genre: 'Fantastik' }).length, 1);
  assert.equal(filterAnimeCatalog(sampleCatalog, { query: 'madhouse' })[0].id, 'frieren');
  assert.equal(filterAnimeCatalog(sampleCatalog, { query: 'level' })[0].id, 'solo-leveling');
});

test('formatTimecode formats seconds cleanly', () => {
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(65), '01:05');
  assert.equal(formatTimecode(3661), '1:01:01');
  assert.equal(formatTimecode(-10), '00:00');
});

test('computeProgressPercent clamps between 0 and 100', () => {
  assert.equal(computeProgressPercent(120, 240), 50);
  assert.equal(computeProgressPercent(300, 240), 100);
  assert.equal(computeProgressPercent(10, 0), 0);
});

test('getActiveSubtitleCue matches timestamp range', () => {
  const cues = [
    { start: 2, end: 6, tr: 'Birinci replik', en: 'First line' },
    { start: 8, end: 12, tr: 'İkinci replik', en: 'Second line' },
  ];
  assert.equal(getActiveSubtitleCue(cues, 4)?.tr, 'Birinci replik');
  assert.equal(getActiveSubtitleCue(cues, 7), null);
});

test('validateCustomStreamUrl allows HTTPS direct streams and rejects YouTube/HTTP', () => {
  assert.equal(validateCustomStreamUrl('https://cdn.onichann.app/ep1.mp4').valid, true);
  assert.equal(validateCustomStreamUrl('http://cdn.onichann.app/ep1.mp4').valid, false);
  assert.equal(validateCustomStreamUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ').valid, false);
  assert.equal(validateCustomStreamUrl('https://youtu.be/abc123').valid, false);
});

test('APK assetlinks and twa-manifest generators produce valid JSON with packageId', () => {
  const cfg = {
    packageId: 'com.onichann.anime',
    appName: 'Onichann',
    hostDomain: 'onichann.example.com',
    versionName: '1.2.0',
    versionCode: 4,
    sha256Fingerprint: 'AA:BB:CC',
  };
  const assetLinks = JSON.parse(generateAssetLinksJson(cfg));
  assert.equal(assetLinks[0].target.package_name, 'com.onichann.anime');
  assert.equal(assetLinks[0].target.sha256_cert_fingerprints[0], 'AA:BB:CC');

  const twa = JSON.parse(generateTwaManifestJson(cfg));
  assert.equal(twa.packageId, 'com.onichann.anime');
  assert.equal(twa.appVersionCode, 4);
  assert.equal(twa.host, 'onichann.example.com');
});
