import React, { useState } from 'react';
import { Bookmark, Clock, Play, Trash2 } from 'lucide-react';
import type {
  AnimeSeries,
  WatchHistoryEntry,
  WatchlistEntry,
  WatchlistStatus,
} from '../types/anime';
import { computeProgressPercent, formatTimecode } from '../utils/catalogLogic';

interface LibraryViewProps {
  watchlist: WatchlistEntry[];
  history: WatchHistoryEntry[];
  catalog: AnimeSeries[];
  onWatchAnime: (animeId: string, episodeNumber?: number, progressSeconds?: number) => void;
  onUpdateWatchlistStatus: (animeId: string, status: WatchlistStatus) => void;
  onRemoveWatchlist: (animeId: string) => void;
  onExplore: () => void;
}

const STATUS_LABELS: Record<WatchlistStatus, string> = {
  watching: 'İzleniyor',
  planned: 'İzlenecek',
  completed: 'Tamamlandı',
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  watchlist,
  history,
  onWatchAnime,
  onUpdateWatchlistStatus,
  onRemoveWatchlist,
  onExplore,
}) => {
  const [subTab, setSubTab] = useState<'watchlist' | 'history'>('watchlist');

  return (
    <section aria-label="Kişisel kütüphane" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Kütüphanem
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            İzleme listeniz ve kaldığınız bölüm ilerlemeleri burada saklanır.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Kütüphane sekmeleri"
          className="inline-flex rounded-xl border border-white/10 bg-[#131318] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'watchlist'}
            onClick={() => setSubTab('watchlist')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              subTab === 'watchlist'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Bookmark className="h-4 w-4" />
            <span>İzleme Listem ({watchlist.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'history'}
            onClick={() => setSubTab('history')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              subTab === 'history'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>İzleme Geçmişi ({history.length})</span>
          </button>
        </div>
      </div>

      {subTab === 'watchlist' ? (
        watchlist.length === 0 ? (
          <div className="rounded-2xl border border-white/8 bg-[#131318] p-10 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-zinc-600" />
            <h2 className="mt-3 font-display text-lg font-semibold text-white">
              İzleme listeniz henüz boş
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Beğendiğiniz animeleri listenize ekleyerek kolayca takip
              edebilirsiniz.
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Animeleri Keşfet
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {watchlist.map((item) => (
              <div
                key={item.animeId}
                className="flex items-center gap-4 rounded-2xl border border-white/8 bg-[#131318] p-3.5"
              >
                <img
                  src={item.coverImage}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-24 w-18 shrink-0 rounded-lg object-cover bg-zinc-900"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onWatchAnime(item.animeId)}
                      className="text-left font-display text-base font-semibold text-white hover:text-rose-400 line-clamp-1"
                    >
                      {item.title}
                    </button>
                    <div className="text-xs text-zinc-400 tabular-nums">
                      {item.genre} · {item.totalEpisodes} Bölüm
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`${item.title} izleme durumu`}
                      value={item.status}
                      onChange={(e) =>
                        onUpdateWatchlistStatus(
                          item.animeId,
                          e.target.value as WatchlistStatus
                        )
                      }
                      className="min-h-[38px] rounded-lg border border-white/10 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 outline-none focus:border-rose-500"
                    >
                      {(Object.keys(STATUS_LABELS) as WatchlistStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {STATUS_LABELS[st]}
                          </option>
                        )
                      )}
                    </select>

                    <button
                      type="button"
                      onClick={() => onWatchAnime(item.animeId)}
                      aria-label={`${item.title} izle`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>İzle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveWatchlist(item.animeId)}
                      aria-label={`${item.title} listeden kaldır`}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : history.length === 0 ? (
        <div className="rounded-2xl border border-white/8 bg-[#131318] p-10 text-center">
          <Clock className="mx-auto h-10 w-10 text-zinc-600" />
          <h2 className="mt-3 font-display text-lg font-semibold text-white">
            İzleme geçmişiniz boş
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Bir bölüm izlemeye başladığınızda kaldığınız dakika burada görünür.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            İzlemeye Başla
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {history.map((entry) => {
            const pct = computeProgressPercent(
              entry.progressSeconds,
              entry.durationSeconds
            );
            return (
              <div
                key={entry.animeId}
                className="flex items-center gap-4 rounded-2xl border border-white/8 bg-[#131318] p-3.5"
              >
                <img
                  src={entry.coverImage}
                  alt={entry.title}
                  referrerPolicy="no-referrer"
                  className="h-24 w-18 shrink-0 rounded-lg object-cover bg-zinc-900"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <div className="font-display text-base font-semibold text-white line-clamp-1">
                      {entry.title}
                    </div>
                    <div className="text-xs text-zinc-400 truncate tabular-nums">
                      Bölüm {entry.episodeNumber}: {entry.episodeTitle}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400 tabular-nums">
                      <span>{formatTimecode(entry.progressSeconds)}</span>
                      <span>{formatTimecode(entry.durationSeconds)}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-rose-500"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onWatchAnime(
                        entry.animeId,
                        entry.episodeNumber,
                        entry.progressSeconds
                      )
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Devam Et</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
