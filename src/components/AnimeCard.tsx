import React, { useState } from 'react';
import { Bookmark, Check, Film, Play } from 'lucide-react';
import type { AnimeSeries, WatchHistoryEntry } from '../types/anime';
import { computeProgressPercent, formatTimecode } from '../utils/catalogLogic';

interface AnimeCardProps {
  anime: AnimeSeries;
  inWatchlist: boolean;
  historyEntry?: WatchHistoryEntry;
  onSelect: (anime: AnimeSeries, episodeNumber?: number) => void;
  onToggleWatchlist: (anime: AnimeSeries) => void;
}

export const AnimeCard: React.FC<AnimeCardProps> = ({
  anime,
  inWatchlist,
  historyEntry,
  onSelect,
  onToggleWatchlist,
}) => {
  const [imgSrc, setImgSrc] = useState(anime.coverImage);
  const [imgFailed, setImgFailed] = useState(false);

  const progressPct = historyEntry
    ? computeProgressPercent(
        historyEntry.progressSeconds,
        historyEntry.durationSeconds
      )
    : 0;

  const handleImageError = () => {
    if (
      anime.fallbackCoverImage &&
      imgSrc !== anime.fallbackCoverImage
    ) {
      setImgSrc(anime.fallbackCoverImage);
      return;
    }
    setImgFailed(true);
  };

  return (
    <article className="group flex flex-col">
      <div className="relative overflow-hidden rounded-xl border border-white/8 bg-[#131318]">
        <button
          type="button"
          onClick={() => onSelect(anime, historyEntry?.episodeNumber)}
          aria-label={`${anime.title} izle`}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-rose-500"
        >
          <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900">
            {!imgFailed ? (
              <img
                src={imgSrc}
                alt={anime.title}
                referrerPolicy="no-referrer"
                onError={handleImageError}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center">
                <Film className="h-8 w-8 text-rose-500/80" />
                <span className="mt-2 font-display text-sm font-semibold text-zinc-200 line-clamp-2">
                  {anime.title}
                </span>
              </div>
            )}

            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80"
            />

            <span
              aria-hidden="true"
              className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-rose-600/95 text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100"
            >
              <Play className="h-4 w-4 fill-current translate-x-0.5" />
            </span>

            {historyEntry && (
              <div className="absolute inset-x-0 bottom-0">
                <div className="px-3 pb-1.5 text-[11px] font-medium text-zinc-200 tabular-nums">
                  Bölüm {historyEntry.episodeNumber} ·{' '}
                  {formatTimecode(historyEntry.progressSeconds)}
                </div>
                <div className="h-1 w-full bg-white/20">
                  <div
                    className="h-full bg-rose-500"
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onToggleWatchlist(anime)}
          aria-label={
            inWatchlist
              ? `${anime.title} izleme listesinden çıkar`
              : `${anime.title} izleme listesine ekle`
          }
          aria-pressed={inWatchlist}
          className="absolute right-2.5 top-2.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/15 bg-black/70 text-white backdrop-blur-sm transition-colors hover:border-rose-500/60 hover:bg-black/90 focus-visible:outline-2 focus-visible:outline-rose-500"
        >
          {inWatchlist ? (
            <Check className="h-4 w-4 text-rose-400" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="mt-2.5 flex flex-col gap-1 px-0.5">
        <button
          type="button"
          onClick={() => onSelect(anime, historyEntry?.episodeNumber)}
          className="text-left font-display text-sm sm:text-base font-semibold text-zinc-100 transition-colors hover:text-rose-400 line-clamp-1"
        >
          {anime.title}
        </button>
        <div className="flex items-center gap-1.5 text-xs text-zinc-400 tabular-nums truncate">
          <span>{anime.genre}</span>
          <span aria-hidden="true">·</span>
          <span>{anime.year}</span>
          <span aria-hidden="true">·</span>
          <span>{anime.totalEpisodes} Böl</span>
          <span aria-hidden="true">·</span>
          <span className="text-zinc-200">★ {anime.rating.toFixed(1)}</span>
        </div>
      </div>
    </article>
  );
};
