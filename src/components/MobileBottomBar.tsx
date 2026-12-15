import React from 'react';
import { Bookmark, Compass, Grid2x2, Smartphone } from 'lucide-react';
import type { AppTab } from '../types/anime';

interface MobileBottomBarProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  activeTab,
  onNavigate,
}) => {
  const tabs: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'discover', label: 'Keşfet', icon: Compass },
    { id: 'categories', label: 'Kategoriler', icon: Grid2x2 },
    { id: 'library', label: 'Listem', icon: Bookmark },
    { id: 'apk', label: 'APK', icon: Smartphone },
  ];

  return (
    <nav
      aria-label="Mobil alt menü"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#09090b]/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="grid h-16 grid-cols-4 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeTab === tab.id ||
            (activeTab === 'player' && tab.id === 'discover');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-rose-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
