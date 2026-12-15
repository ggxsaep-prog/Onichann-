import type { AnimeGenre, AnimeSeries, SceneTheme } from '../types/anime';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

interface AniListMedia {
  id: number;
  title: {
    romaji: string;
    english: string | null;
    native: string | null;
  };
  description: string | null;
  episodes: number | null;
  averageScore: number | null;
  seasonYear: number | null;
  genres: string[];
  studios: {
    nodes: { name: string }[];
  };
  coverImage: {
    large: string | null;
  };
  bannerImage: string | null;
}

const GENRE_MAP: Record<string, Exclude<AnimeGenre, 'Tümü'>> = {
  Action: 'Aksiyon',
  Adventure: 'Aksiyon',
  Fantasy: 'Fantastik',
  'Sci-Fi': 'Bilim Kurgu',
  Mecha: 'Bilim Kurgu',
  Mystery: 'Gizem',
  Psychological: 'Gizem',
  Thriller: 'Gizem',
  Drama: 'Dram',
  SliceOfLife: 'Dram',
};

const FALLBACK_IMAGES: Record<Exclude<AnimeGenre, 'Tümü'>, string> = {
  Aksiyon: '/src/assets/images/poster_kuro_blade_1797307751486.jpg',
  Fantastik: '/src/assets/images/poster_chrono_atelier_1797307755811.jpg',
  'Bilim Kurgu': '/src/assets/images/poster_astral_drift_1797307753479.jpg',
  Gizem: '/src/assets/images/poster_komorebi_spirits_1797307754759.jpg',
  Dram: '/src/assets/images/poster_iron_circuit_1797307756092.jpg',
};

const SCENE_MAP: Record<Exclude<AnimeGenre, 'Tümü'>, SceneTheme> = {
  Aksiyon: 'torii-embers',
  Fantastik: 'clockwork-sky',
  'Bilim Kurgu': 'orbital-mecha',
  Gizem: 'spirit-forest',
  Dram: 'tokyo-rain',
};

function stripHtml(raw: string | null): string {
  if (!raw) return 'AniList üzerinden alınan resmi anime özeti.';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 320);
}

export async function searchAniListAnime(searchTerm: string): Promise<AnimeSeries[]> {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 8) {
        media(type: ANIME, search: $search, sort: POPULARITY_DESC, isAdult: false) {
          id
          title {
            romaji
            english
            native
          }
          description(asHtml: false)
          episodes
          averageScore
          seasonYear
          genres
          studios(isMain: true) {
            nodes {
              name
            }
          }
          coverImage {
            large
          }
          bannerImage
        }
      }
    }
  `;

  const response = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      query,
      variables: searchTerm.trim() ? { search: searchTerm.trim() } : {},
    }),
  });

  if (!response.ok) {
    throw new Error(`AniList API yanıt vermedi (${response.status})`);
  }

  const json = (await response.json()) as {
    data?: { Page?: { media?: AniListMedia[] } };
  };

  const mediaList = json.data?.Page?.media ?? [];

  return mediaList.map((item) => {
    const mappedGenre: Exclude<AnimeGenre, 'Tümü'> =
      item.genres.map((g) => GENRE_MAP[g]).find(Boolean) ?? 'Aksiyon';
    const fallbackCover = FALLBACK_IMAGES[mappedGenre];
    const episodeCount = Math.max(1, Math.min(item.episodes ?? 12, 24));
    const displayTitle = item.title.english || item.title.romaji;

    return {
      id: `anilist-${item.id}`,
      anilistId: item.id,
      title: displayTitle,
      nativeTitle: item.title.native || item.title.romaji,
      studio: item.studios.nodes[0]?.name || 'Japonya Stüdyosu',
      year: item.seasonYear || 2024,
      genre: mappedGenre,
      rating: item.averageScore ? Number((item.averageScore / 10).toFixed(1)) : 8.2,
      totalEpisodes: item.episodes ?? 12,
      synopsis: stripHtml(item.description),
      coverImage: item.coverImage.large || fallbackCover,
      fallbackCoverImage: fallbackCover,
      bannerImage: item.bannerImage || fallbackCover,
      sceneTheme: SCENE_MAP[mappedGenre],
      episodes: Array.from({ length: Math.min(episodeCount, 12) }, (_, idx) => {
        const epNum = idx + 1;
        return {
          number: epNum,
          title: `${displayTitle} — ${epNum}. Bölüm`,
          durationSeconds: 1440,
          synopsis: `${displayTitle} serisinin ${epNum}. bölümü. Kendi yasal MP4/HLS akışınızı bağlayabilir veya Onichann interaktif oynatıcısını kullanabilirsiniz.`,
          cues: [
            {
              start: 1,
              end: 6,
              tr: `${displayTitle} — ${epNum}. Bölüm başlıyor.`,
              en: `${displayTitle} — Episode ${epNum} begins.`,
            },
            {
              start: 7,
              end: 13,
              tr: 'Kendi MP4 veya WebM bağlantınızı sağ üstteki "Kaynak Bağla" menüsünden ekleyebilirsiniz.',
              en: 'Bind your own HTTPS MP4 or WebM stream from the Source menu.',
            },
            {
              start: 14,
              end: 21,
              tr: 'İzleme ilerlemeniz Onichann kütüphanenize otomatik olarak kaydedilir.',
              en: 'Your watch progress is saved automatically to your Onichann library.',
            },
          ],
        };
      }),
    };
  });
}
