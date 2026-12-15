import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  FastForward,
  Link2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Subtitles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnimeEpisode,
  AnimeSeries,
  WatchHistoryEntry,
} from '../types/anime';
import {
  computeProgressPercent,
  formatTimecode,
  getActiveSubtitleCue,
  validateCustomStreamUrl,
} from '../utils/catalogLogic';

interface AnimePlayerProps {
  anime: AnimeSeries;
  initialEpisodeNumber?: number;
  initialProgressSeconds?: number;
  inWatchlist: boolean;
  customStreamUrl?: string;
  historyEntry?: WatchHistoryEntry;
  onBack: () => void;
  onToggleWatchlist: (anime: AnimeSeries) => void;
  onSaveProgress: (
    anime: AnimeSeries,
    episode: AnimeEpisode,
    progressSeconds: number
  ) => void;
  onSaveCustomStream: (animeId: string, url: string) => void;
  onClearCustomStream: (animeId: string) => void;
}

export const AnimePlayer: React.FC<AnimePlayerProps> = ({
  anime,
  initialEpisodeNumber = 1,
  initialProgressSeconds = 0,
  inWatchlist,
  customStreamUrl,
  onBack,
  onToggleWatchlist,
  onSaveProgress,
  onSaveCustomStream,
  onClearCustomStream,
}) => {
  const initialEp =
    anime.episodes.find((ep) => ep.number === initialEpisodeNumber) ||
    anime.episodes[0];

  const [currentEpisode, setCurrentEpisode] = useState<AnimeEpisode>(initialEp);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(initialProgressSeconds);
  const [subtitleLang, setSubtitleLang] = useState<'tr' | 'en' | 'off'>('tr');
  const [quality, setQuality] = useState<'1080p' | '720p' | '480p'>('1080p');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [sourceInput, setSourceInput] = useState(customStreamUrl || '');
  const [sourceError, setSourceError] = useState('');
  const [videoError, setVideoError] = useState('');

  const playerShellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedSecRef = useRef<number>(-1);

  // Sync when episode or anime changes
  useEffect(() => {
    const targetEp =
      anime.episodes.find((ep) => ep.number === initialEpisodeNumber) ||
      anime.episodes[0];
    setCurrentEpisode(targetEp);
    setCurrentTime(initialProgressSeconds);
    setIsPlaying(false);
    lastSavedSecRef.current = -1;
  }, [anime.id, initialEpisodeNumber, initialProgressSeconds, anime.episodes]);

  useEffect(() => {
    setSourceInput(customStreamUrl || '');
    setVideoError('');
  }, [customStreamUrl, anime.id]);

  // Built-in Canvas anime scene playback timer
  useEffect(() => {
    if (customStreamUrl) return;
    if (!isPlaying) return;

    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = Math.min(currentEpisode.durationSeconds, prev + 0.25 * playbackRate);
        if (next >= currentEpisode.durationSeconds) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [isPlaying, playbackRate, currentEpisode.durationSeconds, customStreamUrl]);

  // Persist watch history every ~3 seconds or on pause
  useEffect(() => {
    const floored = Math.floor(currentTime);
    if (floored > 0 && Math.abs(floored - lastSavedSecRef.current) >= 3) {
      lastSavedSecRef.current = floored;
      onSaveProgress(anime, currentEpisode, floored);
    }
  }, [currentTime, anime, currentEpisode, onSaveProgress]);

  // Animated Canvas background for built-in stream engine
  useEffect(() => {
    if (customStreamUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 97) % 1280,
      y: (i * 53) % 720,
      vx: ((i % 5) - 2) * 0.45 + 0.3,
      vy: (i % 4) * 0.55 + 0.6,
      size: (i % 4) + 2,
      alpha: 0.25 + (i % 6) * 0.1,
    }));

    const drawFrame = (tick: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Base atmospheric tint per anime theme
      const grad = ctx.createLinearGradient(0, 0, w, h);
      if (anime.sceneTheme === 'orbital-mecha') {
        grad.addColorStop(0, 'rgba(9, 15, 36, 0.45)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
      } else if (anime.sceneTheme === 'spirit-forest') {
        grad.addColorStop(0, 'rgba(6, 28, 24, 0.45)');
        grad.addColorStop(1, 'rgba(9, 9, 11, 0.72)');
      } else if (anime.sceneTheme === 'clockwork-sky') {
        grad.addColorStop(0, 'rgba(42, 24, 12, 0.4)');
        grad.addColorStop(1, 'rgba(9, 9, 11, 0.72)');
      } else {
        grad.addColorStop(0, 'rgba(28, 9, 18, 0.45)');
        grad.addColorStop(1, 'rgba(9, 9, 11, 0.72)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle motion particles (sakura, embers, lanterns, stars)
      const speedMul = isPlaying ? playbackRate : 0.15;
      for (const p of particles) {
        p.x = (p.x + p.vx * speedMul + w) % w;
        p.y = (p.y + p.vy * speedMul + h) % h;

        ctx.beginPath();
        if (anime.sceneTheme === 'highway-velocity') {
          ctx.strokeStyle = `rgba(244, 63, 94, ${p.alpha})`;
          ctx.lineWidth = 2;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 36, p.y);
          ctx.stroke();
        } else if (anime.sceneTheme === 'spirit-forest' || anime.sceneTheme === 'clockwork-sky') {
          ctx.fillStyle = `rgba(251, 191, 36, ${p.alpha})`;
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (anime.sceneTheme === 'orbital-mecha') {
          ctx.fillStyle = `rgba(147, 197, 253, ${p.alpha})`;
          ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(251, 113, 133, ${p.alpha})`;
          ctx.ellipse(
            p.x,
            p.y,
            p.size * 1.4,
            p.size * 0.75,
            (tick * 0.001 + p.x) % Math.PI,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      if (isPlaying) {
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(0);
    if (isPlaying) {
      animId = window.requestAnimationFrame(drawFrame);
    }
    return () => {
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [isPlaying, playbackRate, anime.sceneTheme, customStreamUrl]);

  // Direct HTML5 <video> sync when user supplies custom HTTPS MP4/WebM URL
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !customStreamUrl) return;
    vid.playbackRate = playbackRate;
  }, [playbackRate, customStreamUrl]);

  const togglePlay = () => {
    if (customStreamUrl && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {
          setVideoError('Video akışı başlatılamadı. HTTPS MP4/WebM bağlantısını kontrol edin.');
        });
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
        onSaveProgress(anime, currentEpisode, Math.floor(currentTime));
      }
      return;
    }

    setIsPlaying((prev) => {
      const next = !prev;
      if (!next) {
        onSaveProgress(anime, currentEpisode, Math.floor(currentTime));
      }
      return next;
    });
  };

  const seekTo = (targetSeconds: number) => {
    const clamped = Math.max(
      0,
      Math.min(currentEpisode.durationSeconds, targetSeconds)
    );
    setCurrentTime(clamped);
    if (customStreamUrl && videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
    onSaveProgress(anime, currentEpisode, Math.floor(clamped));
  };

  const selectEpisode = (ep: AnimeEpisode) => {
    setCurrentEpisode(ep);
    setCurrentTime(0);
    setIsPlaying(true);
    onSaveProgress(anime, ep, 0);
  };

  const handleFullscreen = async () => {
    const el = playerShellRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const handleSaveSource = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCustomStreamUrl(sourceInput);
    if (!check.valid) {
      setSourceError(check.error || 'Geçersiz URL');
      return;
    }
    setSourceError('');
    setVideoError('');
    onSaveCustomStream(anime.id, check.normalizedUrl);
    setShowSourceModal(false);
  };

  const activeCue =
    subtitleLang === 'off'
      ? null
      : getActiveSubtitleCue(currentEpisode.cues, currentTime);

  const progressPct = computeProgressPercent(
    currentTime,
    currentEpisode.durationSeconds
  );

  return (
    <section aria-label="Anime oynatıcı" className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-[#131318] px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kataloğa Dön</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSourceModal(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-[#131318] px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:border-rose-500/40 hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <Link2 className="h-4 w-4 text-rose-400" />
            <span>{customStreamUrl ? 'Özel Akış Bağlı' : 'Kaynak Bağla (MP4)'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleWatchlist(anime)}
            aria-pressed={inWatchlist}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-[#131318] px-4 py-2 text-xs sm:text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0"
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
        </div>
      </div>

      {/* Main Split: Player + Episode Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Widescreen Player & Info */}
        <div className="space-y-5 lg:col-span-8">
          <div
            ref={playerShellRef}
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl"
          >
            <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
              {customStreamUrl ? (
                <video
                  ref={videoRef}
                  src={customStreamUrl}
                  playsInline
                  onTimeUpdate={(e) =>
                    setCurrentTime(e.currentTarget.currentTime)
                  }
                  onEnded={() => setIsPlaying(false)}
                  onError={() =>
                    setVideoError(
                      'Harici video akışı yüklenemedi. CORS veya geçerli MP4/WebM bağlantısı gereklidir.'
                    )
                  }
                  className="h-full w-full object-contain bg-black"
                />
              ) : (
                <>
                  <img
                    src={anime.bannerImage}
                    alt={`${anime.title} — ${currentEpisode.title}`}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover transition-transform duration-700 ${
                      isPlaying ? 'scale-[1.03]' : 'scale-100'
                    }`}
                  />
                  <canvas
                    ref={canvasRef}
                    width={1280}
                    height={720}
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  />
                </>
              )}

              {/* Subtle playback vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40"
              />

              {/* Top player header strip */}
              <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 sm:p-4 text-xs text-zinc-200">
                <div className="truncate font-medium">
                  {anime.title} · Bölüm {currentEpisode.number}:{' '}
                  {currentEpisode.title}
                </div>
                <div className="tabular-nums text-zinc-300 shrink-0 ml-3">
                  {quality} · {playbackRate}x
                </div>
              </div>

              {/* Center Play/Pause trigger when paused */}
              {!isPlaying && !videoError && (
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Oynatmayı başlat"
                  className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-rose-600/95 text-white shadow-xl transition-transform hover:scale-105 hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Play className="h-7 w-7 fill-current translate-x-0.5" />
                </button>
              )}

              {videoError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-6 text-center">
                  <p className="max-w-md text-sm text-rose-300">{videoError}</p>
                  <button
                    type="button"
                    onClick={() => onClearCustomStream(anime.id)}
                    className="mt-4 min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Dahili Onichann Oynatıcısına Dön
                  </button>
                </div>
              )}

              {/* Synchronized Subtitle Overlay */}
              {activeCue && (
                <div className="pointer-events-none absolute inset-x-4 bottom-20 flex justify-center sm:bottom-24">
                  <p className="max-w-2xl rounded-lg bg-black/75 px-3.5 py-1.5 text-center text-sm sm:text-base font-medium leading-snug text-white shadow-lg">
                    {subtitleLang === 'tr' ? activeCue.tr : activeCue.en}
                  </p>
                </div>
              )}

              {/* Bottom Controls Bar */}
              <div className="absolute inset-x-0 bottom-0 space-y-2 p-3 sm:p-4">
                {/* Timeline scrubber */}
                <div className="flex items-center gap-3">
                  <span className="w-12 text-right font-mono text-xs text-zinc-200 tabular-nums">
                    {formatTimecode(currentTime)}
                  </span>
                  <input
                    type="range"
                    aria-label="Bölüm zaman çizelgesi"
                    min={0}
                    max={currentEpisode.durationSeconds}
                    value={Math.min(currentTime, currentEpisode.durationSeconds)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-rose-500"
                  />
                  <span className="w-12 font-mono text-xs text-zinc-400 tabular-nums">
                    {formatTimecode(currentEpisode.durationSeconds)}
                  </span>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => seekTo(currentTime - 10)}
                      aria-label="10 saniye geri sar"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-200 hover:bg-white/10"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => seekTo(currentTime + 10)}
                      aria-label="10 saniye ileri sar"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-200 hover:bg-white/10"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => seekTo(currentTime + 85)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-black/60 px-2.5 text-xs font-medium text-zinc-100 hover:border-rose-500/50 hover:bg-black/80 whitespace-nowrap"
                    >
                      <FastForward className="h-3.5 w-3.5 text-rose-400" />
                      <span>İntro Atla</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSubtitleLang((prev) =>
                          prev === 'tr' ? 'en' : prev === 'en' ? 'off' : 'tr'
                        )
                      }
                      aria-label="Altyazı dilini değiştir"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-xs font-medium text-zinc-100 hover:bg-white/20 whitespace-nowrap"
                    >
                      <Subtitles className="h-3.5 w-3.5 text-rose-400" />
                      <span>
                        {subtitleLang === 'tr'
                          ? 'TR Altyazı'
                          : subtitleLang === 'en'
                          ? 'EN Sub'
                          : 'Altyazı Kapalı'}
                      </span>
                    </button>

                    <select
                      aria-label="Oynatma hızı"
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(Number(e.target.value))}
                      className="min-h-[40px] rounded-lg bg-white/10 px-2 text-xs font-medium text-zinc-100 outline-none hover:bg-white/20"
                    >
                      <option value={0.75} className="bg-zinc-900">
                        0.75x
                      </option>
                      <option value={1} className="bg-zinc-900">
                        1.0x
                      </option>
                      <option value={1.25} className="bg-zinc-900">
                        1.25x
                      </option>
                      <option value={1.5} className="bg-zinc-900">
                        1.5x
                      </option>
                      <option value={2} className="bg-zinc-900">
                        2.0x
                      </option>
                    </select>

                    <select
                      aria-label="Görüntü kalitesi"
                      value={quality}
                      onChange={(e) =>
                        setQuality(e.target.value as '1080p' | '720p' | '480p')
                      }
                      className="hidden sm:block min-h-[40px] rounded-lg bg-white/10 px-2 text-xs font-medium text-zinc-100 outline-none hover:bg-white/20"
                    >
                      <option value="1080p" className="bg-zinc-900">
                        1080p FHD
                      </option>
                      <option value="720p" className="bg-zinc-900">
                        720p HD
                      </option>
                      <option value="480p" className="bg-zinc-900">
                        480p
                      </option>
                    </select>

                    <button
                      type="button"
                      onClick={handleFullscreen}
                      aria-label={
                        isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran yap'
                      }
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4" />
                      ) : (
                        <Maximize2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Series & Episode Metadata */}
          <div className="rounded-2xl border border-white/8 bg-[#131318] p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
              <span className="text-rose-400 font-medium">{anime.studio}</span>
              <span aria-hidden="true">·</span>
              <span>{anime.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{anime.year}</span>
              <span aria-hidden="true">·</span>
              <span>★ {anime.rating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>%{progressPct} İzlendi</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold text-white">
              {anime.title} — {currentEpisode.number}. Bölüm:{' '}
              {currentEpisode.title}
            </h1>
            <p className="mt-1 text-xs text-zinc-400">{anime.nativeTitle}</p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {currentEpisode.synopsis}
            </p>
          </div>
        </div>

        {/* Right: Episode Selector List */}
        <aside
          aria-label="Bölüm listesi"
          className="rounded-2xl border border-white/8 bg-[#131318] p-4 sm:p-5 lg:col-span-4"
        >
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <h2 className="font-display text-base font-semibold text-white">
              Bölümler
            </h2>
            <span className="text-xs text-zinc-400 tabular-nums">
              {anime.episodes.length} / {anime.totalEpisodes} Bölüm
            </span>
          </div>

          <div className="mt-3 space-y-2 max-h-[480px] overflow-y-auto pr-1">
            {anime.episodes.map((ep) => {
              const isSelected = ep.number === currentEpisode.number;
              return (
                <button
                  key={ep.number}
                  type="button"
                  onClick={() => selectEpisode(ep)}
                  className={`flex w-full min-h-[56px] items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-rose-500/50 bg-rose-500/10 text-white'
                      : 'border-white/6 bg-zinc-900/50 text-zinc-300 hover:border-white/15 hover:bg-zinc-900'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
                      <span className={isSelected ? 'text-rose-400 font-semibold' : ''}>
                        Bölüm {ep.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimecode(ep.durationSeconds)}</span>
                    </div>
                    <div className="mt-0.5 truncate text-sm font-medium text-zinc-100">
                      {ep.title}
                    </div>
                  </div>
                  <Play
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? 'text-rose-400 fill-current' : 'text-zinc-500'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Custom HTTPS Stream Modal */}
      {showSourceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-stream-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#131318] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3
                id="custom-stream-title"
                className="font-display text-lg font-semibold text-white"
              >
                Doğrudan Video Akışı Bağla
              </h3>
              <button
                type="button"
                aria-label="Kaynak penceresini kapat"
                onClick={() => setShowSourceModal(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Kendi yasal HTTPS MP4 veya WebM video bağlantınızı ekleyerek
              doğrudan oynatıcı içinde izleyebilirsiniz. YouTube bağlantıları
              yerleştirilmez.
            </p>

            <form onSubmit={handleSaveSource} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="stream-url-input"
                  className="block text-xs font-medium text-zinc-300"
                >
                  HTTPS Video URL
                </label>
                <input
                  id="stream-url-input"
                  type="url"
                  value={sourceInput}
                  onChange={(e) => setSourceInput(e.target.value)}
                  placeholder="https://cdn.example.com/anime/bolum-01.mp4"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
                />
                {sourceError && (
                  <p className="mt-2 text-xs text-rose-400">{sourceError}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                {customStreamUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClearCustomStream(anime.id);
                      setShowSourceModal(false);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/12 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
                  >
                    <Trash2 className="h-4 w-4 text-rose-400" />
                    <span>Bağlantıyı Kaldır</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500"
                >
                  Kaydet ve Oynat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
