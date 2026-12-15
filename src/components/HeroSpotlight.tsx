import React, { useState } from 'react';
import { Bookmark, Check, Play } from 'lucide-react';
import type { AnimeSeries } from '../types/anime';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroSpotlightProps {
  anime: AnimeSeries;
  inWatchlist: boolean;
  onWatch: (anime: AnimeSeries) => void;
  onToggleWatchlist: (anime: AnimeSeries) => void;
  onOpenApkHub: () => void;
}

export const HeroSpotlight: React.FC<HeroSpotlightProps> = ({
  anime,
  inWatchlist,
  onWatch,
  onToggleWatchlist,
  onOpenApkHub,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      aria-label="Öne çıkan anime"
      className="relative overflow-hidden rounded-2xl border border-white/8 bg-[#131318]"
    >
      <div className="relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/9] w-full">
        {!imgFailed ? (
          <img
            src={anime.bannerImage}
            alt={anime.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-rose-950/60 via-zinc-900 to-zinc-950" />
        )}

        {/* Measured multi-stop scrim for guaranteed WCAG AA contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/65 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#09090b]/95 via-[#09090b]/55 to-transparent"
        />

        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-10">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold text-rose-400">
              Haftanın Seçkisi
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-medium text-zinc-300 tabular-nums">
              <span>{anime.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{anime.year}</span>
              <span aria-hidden="true">·</span>
              <span>{anime.totalEpisodes} Bölüm</span>
              <span aria-hidden="true">·</span>
              <span>★ {anime.rating.toFixed(1)}</span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl text-balance">
              {anime.title}
            </h1>

            <p className="mt-2.5 line-clamp-2 sm:line-clamp-3 text-sm sm:text-base leading-relaxed text-zinc-300">
              {anime.synopsis}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onWatch(anime)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Şimdi İzle</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(anime)}
                aria-pressed={inWatchlist}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 whitespace-nowrap shrink-0"
              >
                {inWatchlist ? (
                  <>
                    <Check className="h-4 w-4 text-rose-400" />
                    <span>Listemde</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    <span>Listeme Ekle</span>
                  </>
                )}
              </button>

              <PWAInstallButton variant="hero" onOpenApkHub={onOpenApkHub} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
