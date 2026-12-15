import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Package,
  ShieldCheck,
  Smartphone,
  Square,
} from 'lucide-react';
import type { ApkConfig } from '../types/anime';
import {
  generateAssetLinksJson,
  generateCapacitorConfigTs,
  generateTwaManifestJson,
} from '../utils/catalogLogic';
import { PWAInstallButton } from './PWAInstallButton';

const CHECKLIST_STORAGE_KEY = 'onichann_playstore_checklist_v1';
const CONFIG_STORAGE_KEY = 'onichann_apk_config_v1';

const PLAY_STORE_STEPS = [
  {
    id: 'pwa-icons',
    label: '192x192, 512x512 ve Maskable 512x512 Android uygulama ikonları hazırlandı',
  },
  {
    id: 'https-host',
    label: 'Uygulama HTTPS alan adında yayında ve manifest.webmanifest doğrulandı',
  },
  {
    id: 'sha256-assetlinks',
    label: 'Play Console App Signing SHA-256 parmak izi .well-known/assetlinks.json içine eklendi',
  },
  {
    id: 'apk-aab-build',
    label: 'Bubblewrap (TWA) veya Capacitor ile imzalı APK ve Play Store AAB paketi derlendi',
  },
  {
    id: 'store-listing',
    label: 'Google Play Console gizlilik politikası, içerik derecelendirmesi ve ekran görüntüleri tamamlandı',
  },
];

export const ApkPublishHub: React.FC = () => {
  const defaultHost =
    typeof window !== 'undefined' && window.location.hostname
      ? window.location.hostname
      : 'onichann.app';

  const [config, setConfig] = useState<ApkConfig>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ApkConfig;
    } catch {
      // ignore invalid storage
    }
    return {
      packageId: 'com.onichann.anime',
      appName: 'Onichann',
      hostDomain: defaultHost,
      versionName: '1.0.0',
      versionCode: 1,
      sha256Fingerprint: '',
    };
  });

  const [completedSteps, setCompletedSteps] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as string[];
    } catch {
      // ignore
    }
    return ['pwa-icons', 'https-host'];
  });

  const [activeFile, setActiveFile] = useState<
    'twa' | 'assetlinks' | 'capacitor'
  >('twa');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CHECKLIST_STORAGE_KEY,
        JSON.stringify(completedSteps)
      );
    } catch {
      // ignore
    }
  }, [completedSteps]);

  const twaContent = generateTwaManifestJson(config);
  const assetLinksContent = generateAssetLinksJson(config);
  const capacitorContent = generateCapacitorConfigTs(config);

  const activeContent =
    activeFile === 'twa'
      ? twaContent
      : activeFile === 'assetlinks'
      ? assetLinksContent
      : capacitorContent;

  const activeFilename =
    activeFile === 'twa'
      ? 'twa-manifest.json'
      : activeFile === 'assetlinks'
      ? 'assetlinks.json'
      : 'capacitor.config.ts';

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFile(label);
      window.setTimeout(() => setCopiedFile(null), 2000);
    } catch {
      // clipboard blocked fallback
    }
  };

  const handleDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleStep = (id: string) => {
    setCompletedSteps((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section aria-label="APK ve Play Store Yayın Merkezi" className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-white/8 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Android APK &amp; Google Play Store Merkezi
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Onichann hem doğrudan Android telefonunuza kurulabilir bir WebAPK
            olarak çalışır, hem de Bubblewrap (TWA) veya Capacitor ile imzalı
            APK / AAB dosyasına dönüştürülüp Google Play Store’a yüklenebilir.
          </p>
        </div>

        <PWAInstallButton variant="hub" />
      </div>

      {/* Config Form + Generated File Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/8 bg-[#131318] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5 text-white">
            <Package className="h-5 w-5 text-rose-400" />
            <h2 className="font-display text-lg font-semibold">
              Paket Kimliği ve Play Store Ayarları
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="pkg-id"
                className="block text-xs font-medium text-zinc-300"
              >
                Android Package ID (Play Store Kimliği)
              </label>
              <input
                id="pkg-id"
                type="text"
                value={config.packageId}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, packageId: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="app-name"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Uygulama Adı
                </label>
                <input
                  id="app-name"
                  type="text"
                  value={config.appName}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, appName: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="version-name"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Sürüm (Version)
                </label>
                <input
                  id="version-name"
                  type="text"
                  value={config.versionName}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      versionName: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label
                  htmlFor="host-domain"
                  className="block text-xs font-medium text-zinc-300"
                >
                  HTTPS Alan Adı (Host)
                </label>
                <input
                  id="host-domain"
                  type="text"
                  value={config.hostDomain}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, hostDomain: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="version-code"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Build No
                </label>
                <input
                  id="version-code"
                  type="number"
                  min={1}
                  value={config.versionCode}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      versionCode: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white tabular-nums focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="sha256-input"
                className="block text-xs font-medium text-zinc-300"
              >
                Play Console SHA-256 İmza Parmak İzi
              </label>
              <input
                id="sha256-input"
                type="text"
                value={config.sha256Fingerprint}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sha256Fingerprint: e.target.value,
                  }))
                }
                placeholder="Örn: 14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64..."
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-white placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Live Config Output & Download */}
        <div className="rounded-2xl border border-white/8 bg-[#131318] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-950 p-1">
              <button
                type="button"
                onClick={() => setActiveFile('twa')}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeFile === 'twa'
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                twa-manifest.json
              </button>
              <button
                type="button"
                onClick={() => setActiveFile('assetlinks')}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeFile === 'assetlinks'
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                assetlinks.json
              </button>
              <button
                type="button"
                onClick={() => setActiveFile('capacitor')}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeFile === 'capacitor'
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                capacitor.config.ts
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(activeContent, activeFilename)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                {copiedFile === activeFilename ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Kopyala</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleDownload(activeContent, activeFilename)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                <Download className="h-3.5 w-3.5" />
                <span>İndir</span>
              </button>
            </div>
          </div>

          <pre className="mt-4 max-h-64 overflow-auto rounded-xl border border-white/8 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-300">
            <code>{activeContent}</code>
          </pre>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/8 bg-zinc-950 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Smartphone className="h-4 w-4 text-rose-400" />
                <span>Yöntem 1: Bubblewrap ile APK &amp; AAB</span>
              </div>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-zinc-400">
                {`npm i -g @bubblewrap/cli\nbubblewrap update\nbubblewrap build`}
              </pre>
            </div>

            <div className="rounded-xl border border-white/8 bg-zinc-950 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-rose-400" />
                <span>Yöntem 2: Capacitor Android APK</span>
              </div>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-zinc-400">
                {`npm run build\nnpx cap add android\nnpx cap sync android\ncd android && ./gradlew assembleRelease`}
              </pre>
            </div>
          </div>
        </div>
      </div>

      {/* Play Store Readiness Checklist */}
      <div className="rounded-2xl border border-white/8 bg-[#131318] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <h2 className="font-display text-lg font-semibold text-white">
            Google Play Store Yayın Kontrol Listesi
          </h2>
          <span className="text-xs font-medium text-zinc-400 tabular-nums">
            {completedSteps.length} / {PLAY_STORE_STEPS.length} Tamamlandı
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {PLAY_STORE_STEPS.map((step) => {
            const done = completedSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => toggleStep(step.id)}
                className="flex w-full min-h-[44px] items-center gap-3 rounded-xl border border-white/6 bg-zinc-950/60 px-4 py-3 text-left transition-colors hover:border-white/15"
              >
                {done ? (
                  <CheckSquare className="h-5 w-5 shrink-0 text-rose-400" />
                ) : (
                  <Square className="h-5 w-5 shrink-0 text-zinc-500" />
                )}
                <span
                  className={`text-sm ${
                    done ? 'text-zinc-300 line-through' : 'text-zinc-100'
                  }`}
                >
                  {step.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
