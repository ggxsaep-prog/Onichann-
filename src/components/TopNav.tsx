import React from 'react';
import { LogOut, User as UserIcon } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppTab } from '../types/anime';

interface TopNavProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}) => {
  const navItems: { id: AppTab; label: string }[] = [
    { id: 'discover', label: 'Keşfet' },
    { id: 'categories', label: 'Kategoriler' },
    { id: 'library', label: 'Listem' },
    { id: 'apk', label: 'APK & Store' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[52px] md:h-16 max-w-7xl items-center justify-between gap-8 px-4 md:px-8">
        {/* Zone 1: Single-element text wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('discover')}
          className="font-display text-xl font-bold tracking-tight text-white transition-colors hover:text-rose-400 focus-visible:outline-2 focus-visible:outline-rose-500 whitespace-nowrap shrink-0"
        >
          Onichann
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Ana menü"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive =
              activeTab === item.id ||
              (activeTab === 'player' && item.id === 'discover');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-rose-500 ${
                  isActive
                    ? 'text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-rose-500"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {authLoading ? (
            <span className="text-xs text-zinc-500 whitespace-nowrap shrink-0">
              Yükleniyor...
            </span>
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              aria-label={`Çıkış yap (${user.displayName || 'Hesabım'})`}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/12 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-rose-500/40 hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Kullanıcı'}
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="h-4 w-4 text-rose-400" />
              )}
              <span className="max-w-[110px] truncate">
                {user.displayName?.split(' ')[0] || 'Hesabım'}
              </span>
              <LogOut className="h-3.5 w-3.5 text-zinc-400" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-rose-500 whitespace-nowrap shrink-0"
            >
              Giriş Yap
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
