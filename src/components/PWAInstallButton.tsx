import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'hub';
  onOpenApkHub?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'hero',
  onOpenApkHub,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [manifestStatus, setManifestStatus] = useState<'idle' | 'ok' | 'err'>(
    'idle'
  );

  const verifyManifest = async () => {
    try {
      const res = await fetch('/manifest.webmanifest');
      if (!res.ok) {
        setManifestStatus('err');
        return;
      }
      const data = (await res.json()) as { name?: string; icons?: unknown[] };
      setManifestStatus(
        data.name && Array.isArray(data.icons) && data.icons.length >= 2
          ? 'ok'
          : 'err'
      );
    } catch {
      setManifestStatus('err');
    }
  };

  if (isInstalled) {
    if (variant === 'hub') {
      return (
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300">
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>Uygulama Cihazda Kurulu</span>
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-rose-500/50 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0 text-rose-400" />
        <span>Uygulamayı Yükle (APK / PWA)</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 shrink-0 text-rose-400" />
          <span>iPhone / iPad’e Ekle</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131318] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3
                  id="ios-install-title"
                  className="font-display text-lg font-semibold text-white"
                >
                  Ana Ekrana Ekle
                </h3>
                <button
                  type="button"
                  aria-label="iOS kurulum penceresini kapat"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                1. Safari alt çubuğundaki <strong>Paylaş</strong> simgesine dokunun.
                <br />
                2. Aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğine basın.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'hub') {
    return (
      <button
        type="button"
        onClick={verifyManifest}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-rose-500/40 hover:bg-zinc-800 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-4 w-4 shrink-0 text-rose-400" />
        <span>
          {manifestStatus === 'ok'
            ? 'PWA Manifest & İkonlar Hazır'
            : manifestStatus === 'err'
            ? 'Manifest Derlemede Kontrol Edilir'
            : 'PWA Paketini Doğrula'}
        </span>
      </button>
    );
  }

  if (onOpenApkHub) {
    return (
      <button
        type="button"
        onClick={onOpenApkHub}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-rose-500/40 hover:bg-zinc-800 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-4 w-4 shrink-0 text-rose-400" />
        <span>APK &amp; Play Store</span>
      </button>
    );
  }

  return null;
};
