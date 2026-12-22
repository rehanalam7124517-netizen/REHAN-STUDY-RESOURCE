import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Cloud,
  CloudOff,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  RotateCw,
  Settings,
  Sun,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { NavSection } from '../../types/jee';
import { OfflinePill, PWAInstallButton } from './PWAInstallButton';

export const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'schedule', label: 'Smart Schedule', shortLabel: 'Schedule', icon: CalendarClock },
  { id: 'lectures', label: 'Lectures', shortLabel: 'Lectures', icon: Video },
  { id: 'practice', label: 'Practice Sets', shortLabel: 'Practice', icon: ClipboardList },
  { id: 'pdfs', label: 'PDF Library', shortLabel: 'PDFs', icon: FileText },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes', icon: BookOpen },
  { id: 'bookmarks', label: 'Bookmarks', shortLabel: 'Saved', icon: Bookmark },
  { id: 'revision', label: 'Revision', shortLabel: 'Revise', icon: RotateCw },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const PRIMARY_TABS: NavSection[] = ['dashboard', 'schedule', 'lectures', 'practice'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    navigate,
    modeSummary,
    syncState,
    theme,
    toggleTheme,
    user,
    signInWithGoogle,
    signOutUser,
    syncNow,
    snapshot,
  } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];
  const isBacklog = modeSummary.mode === 'BACKLOG';

  const renderSyncBadge = () => {
    let icon = <CloudOff size={12} />;
    let tone = 'text-[var(--text-muted)]';

    if (syncState.status === 'syncing') {
      icon = <RefreshCw size={12} className="animate-spin" />;
      tone = 'text-[#0071E3] dark:text-[#0A84FF]';
    } else if (syncState.status === 'synced') {
      icon = <CheckCircle2 size={12} />;
      tone = 'text-[#34C759]';
    } else if (syncState.status === 'pending') {
      icon = <Cloud size={12} />;
      tone = 'text-[#FF9500]';
    } else if (syncState.status === 'offline') {
      icon = <CloudOff size={12} />;
      tone = 'text-[#FF9500]';
    } else if (syncState.status === 'error') {
      icon = <AlertTriangle size={12} />;
      tone = 'text-[#FF3B30]';
    }

    return (
      <button
        type="button"
        onClick={() => void syncNow()}
        title={syncState.errorMessage || 'Tap to sync'}
        aria-label="Sync status"
        className={`w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition active:scale-90 ${tone}`}
      >
        {icon}
      </button>
    );
  };

  const isMoreActive = !PRIMARY_TABS.includes(activeSection);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <OfflinePill />

      {/* Ultra-Slim Native iOS Translucent Top Navigation Bar (36px) */}
      <header className="sticky top-0 z-20 px-3 sm:px-5 border-b border-[var(--border-hairline)]/80 ss-glass safe-top">
        <div className="w-full h-9 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <img
              src="./apple-touch-icon.png"
              alt="StudySync"
              className="w-5 h-5 rounded-[5px] border border-[var(--border-hairline)] shrink-0"
            />
            <h1 className="text-[13.5px] font-semibold tracking-tight truncate">{activeNav.label}</h1>
            <span className="hidden sm:inline text-[10.5px] font-medium text-[var(--text-muted)] truncate">
              · JEE {snapshot.userSettings?.targetExamYear || 2028}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span
              className={`text-[9.5px] font-semibold px-1.5 py-[2px] rounded-full leading-none ${
                isBacklog
                  ? 'bg-[#FF9500]/14 text-[#CC7700] dark:text-[#FF9F0A]'
                  : 'bg-[#34C759]/14 text-[#248A3D] dark:text-[#30D158]'
              }`}
            >
              {isBacklog ? `${modeSummary.pendingLectures + modeSummary.pendingPracticeSets} left` : 'Clear'}
            </span>
            {renderSyncBadge()}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition active:scale-90"
            >
              {theme === 'dark' ? <Sun size={13} strokeWidth={1.9} /> : <Moon size={13} strokeWidth={1.9} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container (true full-screen width) */}
      <main
        className="flex-1 px-3 sm:px-5 py-3 pb-20 w-full min-w-0 ss-page-enter"
        key={activeSection}
      >
        {children}
      </main>

      {/* Ultra-Slim Floating iOS-Style Glass Tab Bar */}
      <div className="pointer-events-none fixed bottom-0 inset-x-0 z-30 px-3 pb-1.5 safe-bottom">
        <nav
          aria-label="Main navigation"
          className="pointer-events-auto w-full rounded-full ss-ios-tabbar px-1 py-[3px]"
        >
          <div className="w-full grid grid-cols-5 h-[36px] items-center">
            {PRIMARY_TABS.map((id) => {
              const item = NAV_ITEMS.find((n) => n.id === id)!;
              const Icon = item.icon;
              const active = activeSection === id;
              const badge =
                id === 'lectures'
                  ? modeSummary.pendingLectures
                  : id === 'practice'
                    ? modeSummary.pendingPracticeSets
                    : 0;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  className={`relative h-full mx-0.5 rounded-full flex flex-col items-center justify-center gap-0 text-[8.5px] font-medium tracking-[-0.01em] transition-all duration-150 active:scale-92 ${
                    active
                      ? 'bg-black/[0.07] dark:bg-white/[0.14] text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Icon size={15} strokeWidth={active ? 2.2 : 1.75} />
                    {badge > 0 && (
                      <span className="absolute -top-1 -right-1.5 min-w-[11px] h-[11px] px-0.5 rounded-full bg-[#FF3B30] text-white text-[7px] font-bold flex items-center justify-center tabular-nums leading-none">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </div>
                  <span className="leading-[1.1] mt-[1px]">{item.shortLabel}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className={`relative h-full mx-0.5 rounded-full flex flex-col items-center justify-center gap-0 text-[8.5px] font-medium tracking-[-0.01em] transition-all duration-150 active:scale-92 ${
                isMoreActive
                  ? 'bg-black/[0.07] dark:bg-white/[0.14] text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Menu size={15} strokeWidth={isMoreActive ? 2.2 : 1.75} />
              <span className="leading-[1.1] mt-[1px]">More</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Native iOS Bottom Sheet Menu (Full-width rows) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-md flex items-end justify-center"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-[28px] bg-[var(--surface-canvas)] border-t border-[var(--border-hairline)] p-4 pb-8 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto safe-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[var(--text-muted)]/30 mx-auto" />
            <div className="flex items-center justify-between px-1">
              <div className="text-[18px] font-bold tracking-tight">More</div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-full bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--text-muted)]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Full-width grouped iOS list */}
            <div className="ss-group">
              {NAV_ITEMS.filter((n) => !PRIMARY_TABS.includes(n.id)).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.id);
                      setSheetOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 h-14 text-left text-[15px] font-semibold transition active:bg-[var(--surface-subtle)] ${
                      active
                        ? 'bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/60'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#0071E3] text-white'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                    <span className="flex-1 truncate">{item.label}</span>
                    <ChevronRight size={17} className="text-[var(--text-muted)] shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Install App + Account Full-width actions */}
            <div className="space-y-2.5">
              <PWAInstallButton />
              {user ? (
                <div className="ss-card p-3.5 space-y-3">
                  <div className="flex items-center gap-3">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#0071E3]/15 text-[#0071E3] flex items-center justify-center text-sm font-bold">
                        {(user.displayName || 'J')[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold truncate">{user.displayName || 'Student'}</div>
                      <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void signOutUser();
                      setSheetOpen(false);
                    }}
                    className="w-full ss-btn-secondary h-11 text-sm inline-flex items-center justify-center gap-2 text-[#FF3B30]"
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void signInWithGoogle();
                    setSheetOpen(false);
                  }}
                  className="w-full ss-btn-primary h-12 text-sm inline-flex items-center justify-center gap-2"
                >
                  <LogIn size={16} /> Sign in with Google
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
