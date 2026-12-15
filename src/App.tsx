import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Globe, Play, Search, WifiOff, X } from 'lucide-react';
import { ANIME_CATALOG, GENRE_FILTERS } from './data/animeCatalog';
import {
  auth,
  fetchUserCustomStreams,
  fetchUserHistory,
  fetchUserWatchlist,
  removeCustomStreamEntry,
  removeWatchlistEntry,
  saveCustomStreamEntry,
  saveHistoryEntry,
  saveWatchlistEntry,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './firebase';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  AnimeEpisode,
  AnimeGenre,
  AnimeSeries,
  AppTab,
  CustomStreamEntry,
  WatchHistoryEntry,
  WatchlistEntry,
  WatchlistStatus,
} from './types/anime';
import { searchAniListAnime } from './utils/anilistApi';
import { computeProgressPercent, filterAnimeCatalog } from './utils/catalogLogic';
import { AnimeCard } from './components/AnimeCard';
import { AnimePlayer } from './components/AnimePlayer';
import { ApkPublishHub } from './components/ApkPublishHub';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSpotlight } from './components/HeroSpotlight';
import { LibraryView } from './components/LibraryView';
import { MobileBottomBar } from './components/MobileBottomBar';
import { TopNav } from './components/TopNav';

const GUEST_WATCHLIST_KEY = 'onichann_guest_watchlist_v1';
const GUEST_HISTORY_KEY = 'onichann_guest_history_v1';
const GUEST_STREAMS_KEY = 'onichann_guest_streams_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  const [activeTab, setActiveTab] = useState<AppTab>('discover');
  const [selectedGenre, setSelectedGenre] = useState<AnimeGenre>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const [liveCatalog, setLiveCatalog] = useState<AnimeSeries[]>([]);
  const [anilistLoading, setAnilistLoading] = useState(false);
  const [anilistError, setAnilistError] = useState('');

  const [activeAnime, setActiveAnime] = useState<AnimeSeries>(ANIME_CATALOG[0]);
  const [playerInitialEpisode, setPlayerInitialEpisode] = useState(1);
  const [playerInitialProgress, setPlayerInitialProgress] = useState(0);

  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() =>
    readLocalJson<WatchlistEntry[]>(GUEST_WATCHLIST_KEY, [])
  );
  const [history, setHistory] = useState<WatchHistoryEntry[]>(() =>
    readLocalJson<WatchHistoryEntry[]>(GUEST_HISTORY_KEY, [])
  );
  const [customStreams, setCustomStreams] = useState<CustomStreamEntry[]>(() =>
    readLocalJson<CustomStreamEntry[]>(GUEST_STREAMS_KEY, [])
  );

  // Firebase connection & auth subscription
  useEffect(() => {
    testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        try {
          const [wl, hist, streams] = await Promise.all([
            fetchUserWatchlist(nextUser.uid),
            fetchUserHistory(nextUser.uid),
            fetchUserCustomStreams(nextUser.uid),
          ]);
          setWatchlist(wl);
          setHistory(hist);
          setCustomStreams(streams);
        } catch {
          setAuthNotice('Bulut verileri yüklenirken yerel kütüphane kullanılıyor.');
        }
      } else {
        setWatchlist(readLocalJson<WatchlistEntry[]>(GUEST_WATCHLIST_KEY, []));
        setHistory(readLocalJson<WatchHistoryEntry[]>(GUEST_HISTORY_KEY, []));
        setCustomStreams(
          readLocalJson<CustomStreamEntry[]>(GUEST_STREAMS_KEY, [])
        );
      }
    });
    return unsubscribe;
  }, []);

  // Persist guest changes locally when signed out
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_WATCHLIST_KEY, JSON.stringify(watchlist));
      } catch {
        // ignore quota
      }
    }
  }, [watchlist, user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(history));
      } catch {
        // ignore quota
      }
    }
  }, [history, user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_STREAMS_KEY, JSON.stringify(customStreams));
      } catch {
        // ignore quota
      }
    }
  }, [customStreams, user]);

  const combinedCatalog = useMemo(() => {
    const map = new Map<string, AnimeSeries>();
    for (const item of ANIME_CATALOG) {
      map.set(item.id, item);
    }
    for (const item of liveCatalog) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values());
  }, [liveCatalog]);

  const filteredCatalog = useMemo(
    () =>
      filterAnimeCatalog(combinedCatalog, {
        query: searchQuery,
        genre: selectedGenre,
      }),
    [combinedCatalog, searchQuery, selectedGenre]
  );

  const featuredAnime = ANIME_CATALOG[0];

  const handleSignIn = async () => {
    setAuthNotice('');
    try {
      await signInWithGoogle();
    } catch {
      setAuthNotice('Google ile giriş penceresi kapatıldı veya başlatılamadı.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  const handleOpenAnime = useCallback(
    (anime: AnimeSeries, episodeNumber?: number, progressSeconds?: number) => {
      const existingHistory = history.find((h) => h.animeId === anime.id);
      setActiveAnime(anime);
      setPlayerInitialEpisode(
        episodeNumber ?? existingHistory?.episodeNumber ?? 1
      );
      setPlayerInitialProgress(
        progressSeconds ??
          (episodeNumber &&
          existingHistory &&
          existingHistory.episodeNumber === episodeNumber
            ? existingHistory.progressSeconds
            : !episodeNumber && existingHistory
            ? existingHistory.progressSeconds
            : 0)
      );
      setActiveTab('player');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [history]
  );

  const handleOpenAnimeById = useCallback(
    (animeId: string, episodeNumber?: number, progressSeconds?: number) => {
      const found = combinedCatalog.find((a) => a.id === animeId);
      if (found) {
        handleOpenAnime(found, episodeNumber, progressSeconds);
      }
    },
    [combinedCatalog, handleOpenAnime]
  );

  const handleToggleWatchlist = useCallback(
    async (anime: AnimeSeries) => {
      const exists = watchlist.some((w) => w.animeId === anime.id);
      if (exists) {
        setWatchlist((prev) => prev.filter((w) => w.animeId !== anime.id));
        if (user) {
          await removeWatchlistEntry(user.uid, anime.id);
        }
        return;
      }

      const now = Date.now();
      const newEntry: WatchlistEntry = {
        animeId: anime.id,
        title: anime.title,
        coverImage: anime.coverImage,
        genre: anime.genre,
        totalEpisodes: anime.totalEpisodes,
        status: 'watching',
        addedAtMs: now,
        updatedAtMs: now,
      };
      setWatchlist((prev) => [newEntry, ...prev]);
      if (user) {
        await saveWatchlistEntry(user.uid, newEntry, true);
      }
    },
    [watchlist, user]
  );

  const handleUpdateWatchlistStatus = useCallback(
    async (animeId: string, status: WatchlistStatus) => {
      const current = watchlist.find((w) => w.animeId === animeId);
      if (!current) return;
      const updated: WatchlistEntry = {
        ...current,
        status,
        updatedAtMs: Date.now(),
      };
      setWatchlist((prev) =>
        prev.map((item) => (item.animeId === animeId ? updated : item))
      );
      if (user) {
        await saveWatchlistEntry(user.uid, updated, false);
      }
    },
    [watchlist, user]
  );

  const handleRemoveWatchlist = useCallback(
    async (animeId: string) => {
      setWatchlist((prev) => prev.filter((w) => w.animeId !== animeId));
      if (user) {
        await removeWatchlistEntry(user.uid, animeId);
      }
    },
    [user]
  );

  const handleSaveProgress = useCallback(
    async (anime: AnimeSeries, episode: AnimeEpisode, progressSeconds: number) => {
      const entry: WatchHistoryEntry = {
        animeId: anime.id,
        title: anime.title,
        coverImage: anime.coverImage,
        episodeNumber: episode.number,
        episodeTitle: episode.title,
        progressSeconds,
        durationSeconds: episode.durationSeconds,
        updatedAtMs: Date.now(),
      };
      setHistory((prev) => [
        entry,
        ...prev.filter((item) => item.animeId !== anime.id),
      ]);
      if (user) {
        await saveHistoryEntry(user.uid, entry);
      }
    },
    [user]
  );

  const handleSaveCustomStream = useCallback(
    async (animeId: string, streamUrl: string) => {
      const entry: CustomStreamEntry = {
        animeId,
        streamUrl,
        updatedAtMs: Date.now(),
      };
      setCustomStreams((prev) => [
        entry,
        ...prev.filter((item) => item.animeId !== animeId),
      ]);
      if (user) {
        await saveCustomStreamEntry(user.uid, animeId, streamUrl);
      }
    },
    [user]
  );

  const handleClearCustomStream = useCallback(
    async (animeId: string) => {
      setCustomStreams((prev) => prev.filter((item) => item.animeId !== animeId));
      if (user) {
        await removeCustomStreamEntry(user.uid, animeId);
      }
    },
    [user]
  );

  const handleAniListSearch = async () => {
    setAnilistLoading(true);
    setAnilistError('');
    try {
      const results = await searchAniListAnime(searchQuery);
      setLiveCatalog(results);
    } catch {
      setAnilistError(
        'AniList canlı veritabanına şu an ulaşılamıyor; yerel Onichann arşivi gösteriliyor.'
      );
    } finally {
      setAnilistLoading(false);
    }
  };

  const activeCustomStream = customStreams.find(
    (s) => s.animeId === activeAnime.id
  )?.streamUrl;

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#09090b] text-zinc-100 pb-24 md:pb-12">
        <TopNav
          activeTab={activeTab}
          onNavigate={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          user={user}
          authLoading={authLoading}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          {authNotice && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              <span>{authNotice}</span>
              <button
                type="button"
                aria-label="Bildirimi kapat"
                onClick={() => setAuthNotice('')}
                className="ml-3 text-amber-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeTab === 'player' && (
            <AnimePlayer
              anime={activeAnime}
              initialEpisodeNumber={playerInitialEpisode}
              initialProgressSeconds={playerInitialProgress}
              inWatchlist={watchlist.some((w) => w.animeId === activeAnime.id)}
              customStreamUrl={activeCustomStream}
              onBack={() => setActiveTab('discover')}
              onToggleWatchlist={handleToggleWatchlist}
              onSaveProgress={handleSaveProgress}
              onSaveCustomStream={handleSaveCustomStream}
              onClearCustomStream={handleClearCustomStream}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              watchlist={watchlist}
              history={history}
              catalog={combinedCatalog}
              onWatchAnime={handleOpenAnimeById}
              onUpdateWatchlistStatus={handleUpdateWatchlistStatus}
              onRemoveWatchlist={handleRemoveWatchlist}
              onExplore={() => setActiveTab('discover')}
            />
          )}

          {activeTab === 'apk' && <ApkPublishHub />}

          {(activeTab === 'discover' || activeTab === 'categories') && (
            <div className="space-y-8">
              {activeTab === 'discover' && !searchQuery && selectedGenre === 'Tümü' && (
                <HeroSpotlight
                  anime={featuredAnime}
                  inWatchlist={watchlist.some(
                    (w) => w.animeId === featuredAnime.id
                  )}
                  onWatch={(anime) => handleOpenAnime(anime)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onOpenApkHub={() => setActiveTab('apk')}
                />
              )}

              {/* Continue Watching Shelf */}
              {activeTab === 'discover' && history.length > 0 && !searchQuery && (
                <section aria-label="İzlemeye devam et" className="space-y-4">
                  <h2 className="font-display text-xl font-bold text-white">
                    İzlemeye Devam Et
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {history.slice(0, 3).map((item) => {
                      const pct = computeProgressPercent(
                        item.progressSeconds,
                        item.durationSeconds
                      );
                      return (
                        <button
                          key={item.animeId}
                          type="button"
                          onClick={() =>
                            handleOpenAnimeById(
                              item.animeId,
                              item.episodeNumber,
                              item.progressSeconds
                            )
                          }
                          className="flex items-center gap-3.5 rounded-xl border border-white/8 bg-[#131318] p-3 text-left transition-colors hover:border-rose-500/40 hover:bg-zinc-900"
                        >
                          <img
                            src={item.coverImage}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-16 w-12 shrink-0 rounded-lg object-cover bg-zinc-900"
                          />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="truncate font-display text-sm font-semibold text-white">
                              {item.title}
                            </div>
                            <div className="truncate text-xs text-zinc-400 tabular-nums">
                              Bölüm {item.episodeNumber} · {item.episodeTitle}
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full bg-rose-500"
                                style={{ width: `${Math.max(5, pct)}%` }}
                              />
                            </div>
                          </div>
                          <Play className="h-4 w-4 shrink-0 text-rose-400 fill-current" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Filter & Search Toolbar */}
              <section aria-label="Anime arşivi ve filtreler" className="space-y-5">
                {activeTab === 'categories' && (
                  <div className="border-b border-white/8 pb-4">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                      Kategoriler &amp; Anime Arşivi
                    </h1>
                    <p className="mt-1 text-sm text-zinc-400">
                      Türe göre filtreleyin veya AniList üzerinden yeni seriler arayın.
                    </p>
                  </div>
                )}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div
                    role="tablist"
                    aria-label="Tür filtreleri"
                    className="flex items-center gap-1.5 overflow-x-auto pb-1"
                  >
                    {GENRE_FILTERS.map((genre) => {
                      const active = selectedGenre === genre;
                      return (
                        <button
                          key={genre}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSelectedGenre(genre)}
                          className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-rose-600 text-white'
                              : 'bg-[#131318] text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                          }`}
                        >
                          {genre}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-72">
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        type="search"
                        aria-label="Anime veya stüdyo ara"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Anime, stüdyo veya tür ara..."
                        className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#131318] pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleAniListSearch}
                      disabled={anilistLoading}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#131318] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-rose-500/40 hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Globe className="h-4 w-4 text-rose-400" />
                      <span>
                        {anilistLoading ? 'Aranıyor...' : 'AniList’ten Getir'}
                      </span>
                    </button>
                  </div>
                </div>

                {anilistError && (
                  <p className="text-xs text-amber-300">{anilistError}</p>
                )}

                {filteredCatalog.length === 0 ? (
                  <div className="rounded-2xl border border-white/8 bg-[#131318] p-10 text-center">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Eşleşen anime bulunamadı
                    </h2>
                    <p className="mt-1 text-sm text-zinc-400">
                      Farklı bir arama terimi deneyin veya canlı AniList
                      veritabanından sorgulayın.
                    </p>
                    <div className="mt-5 flex justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedGenre('Tümü');
                        }}
                        className="min-h-[44px] rounded-xl border border-white/12 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/5"
                      >
                        Filtreleri Sıfırla
                      </button>
                      <button
                        type="button"
                        onClick={handleAniListSearch}
                        className="min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
                      >
                        AniList’te Ara
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="anime-grid"
                    className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-6"
                  >
                    {filteredCatalog.map((anime) => (
                      <AnimeCard
                        key={anime.id}
                        anime={anime}
                        inWatchlist={watchlist.some(
                          (w) => w.animeId === anime.id
                        )}
                        historyEntry={history.find(
                          (h) => h.animeId === anime.id
                        )}
                        onSelect={handleOpenAnime}
                        onToggleWatchlist={handleToggleWatchlist}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>

        <footer className="mx-auto mt-14 max-w-7xl border-t border-white/8 px-4 py-6 text-xs text-zinc-500 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Onichann · PWA &amp; Android Play Store Uyumlu Anime Platformu</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="hover:text-zinc-300"
              >
                Kütüphanem
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('apk')}
                className="hover:text-zinc-300"
              >
                APK &amp; Play Store
              </button>
            </div>
          </div>
        </footer>

        {!isOnline && (
          <div
            role="status"
            className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-zinc-900/95 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg md:bottom-4"
          >
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Çevrimdışı Mod — Önbellekteki veriler kullanılıyor.</span>
          </div>
        )}

        <MobileBottomBar
          activeTab={activeTab}
          onNavigate={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </ErrorBoundary>
  );
}
