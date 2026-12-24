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
  Plus,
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
import { AppUpdateBanner } from './AppUpdateBanner';
import { AuthModal } from './AuthModal';

export const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  group: 'study' | 'tools';
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', group: 'study', icon: LayoutDashboard },
  { id: 'schedule', label: 'Smart Schedule', shortLabel: 'Schedule', group: 'study', icon: CalendarClock },
  { id: 'lectures', label: 'Lectures', shortLabel: 'Lectures', group: 'study', icon: Video },
  { id: 'practice', label: 'Practice Sets', shortLabel: 'Practice', group: 'study', icon: ClipboardList },
  { id: 'pdfs', label: 'PDF Library', shortLabel: 'PDFs', group: 'study', icon: FileText },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes', group: 'tools', icon: BookOpen },
  { id: 'bookmarks', label: 'Bookmarks', shortLabel: 'Saved', group: 'tools', icon: Bookmark },
  { id: 'revision', label: 'Revision', shortLabel: 'Revise', group: 'tools', icon: RotateCw },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', group: 'tools', icon: BarChart3 },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', group: 'tools', icon: Settings },
];

const PRIMARY_TABS: NavSection[] = ['dashboard', 'schedule', 'lectures', 'practice', 'pdfs'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    navigate,
    modeSummary,
    syncState,
    theme,
    toggleTheme,
    user,
    openAuthModal,
    openAddLectureWizard,
    signOutUser,
    syncNow,
    snapshot,
  } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];
  const isBacklog = modeSummary.mode === 'BACKLOG';
  const totalPending = modeSummary.pendingLectures + modeSummary.pendingPracticeSets;
  const isMoreActive = !PRIMARY_TABS.includes(activeSection);

  const getItemCount = (id: NavSection): number => {
    if (id === 'lectures') return modeSummary.pendingLectures;
    if (id === 'practice') return modeSummary.pendingPracticeSets;
    return 0;
  };

  const renderSyncButton = () => {
    let icon = <CloudOff size={16} strokeWidth={1.85} />;
    let tone = 'text-[var(--text-muted)]';
    let label = 'Local only';

    if (syncState.status === 'syncing') {
      icon = <RefreshCw size={16} strokeWidth={1.85} className="animate-spin" />;
      tone = 'text-[var(--accent-text)]';
      label = 'Syncing';
    } else if (syncState.status === 'synced') {
      icon = <CheckCircle2 size={16} strokeWidth={1.85} />;
      tone = 'text-[var(--tone-success)]';
      label = 'Synced';
    } else if (syncState.status === 'pending') {
      icon = <Cloud size={16} strokeWidth={1.85} />;
      tone = 'text-[var(--tone-warning)]';
      label = 'Pending';
    } else if (syncState.status === 'offline') {
      icon = <CloudOff size={16} strokeWidth={1.85} />;
      tone = 'text-[var(--tone-warning)]';
      label = 'Offline';
    } else if (syncState.status === 'error') {
      icon = <AlertTriangle size={16} strokeWidth={1.85} />;
      tone = 'text-[var(--tone-danger)]';
      label = 'Sync error';
    }

    return (
      <button
        type="button"
        onClick={() => void syncNow()}
        title={syncState.errorMessage || `${label} — Tap to sync`}
        aria-label="Sync status"
        className={`ss-icon-btn h-9 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${tone}`}
      >
        {icon}
        <span className="hidden md:inline text-[var(--text-secondary)]">{label}</span>
      </button>
    );
  };

  const renderSidebarNavGroup = (title: string, items: typeof NAV_ITEMS) => (
    <div className="space-y-1">
      <div className="px-3 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
        {title}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        const count = getItemCount(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.id)}
            className={`w-full h-9 px-3.5 rounded-full flex items-center gap-2.5 text-[13px] transition-all whitespace-nowrap ${
              active
                ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-[var(--accent-shadow)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] font-medium'
            }`}
          >
            <Icon size={16} strokeWidth={active ? 2.15 : 1.75} className="shrink-0" />
            <span className="flex-1 text-left truncate">{item.label}</span>
            {count > 0 && (
              <span
                className={`text-[11px] tabular-nums ${
                  active ? 'text-white/90 font-semibold' : 'text-[var(--text-muted)]'
                }`}
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <OfflinePill />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex flex-col w-[248px] shrink-0 sticky top-0 h-screen bg-[var(--surface-sidebar)] border-r border-[var(--border-hairline)]">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-[var(--border-hairline)] shrink-0">
          <img
            src="./apple-touch-icon.png"
            alt="StudySync Duo"
            className="w-7 h-7 rounded-lg shrink-0"
          />
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="font-display text-[15.5px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            StudySync Duo
          </button>
        </div>

        <nav
          aria-label="Workspace navigation"
          className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
        >
          {renderSidebarNavGroup(
            'Study',
            NAV_ITEMS.filter((n) => n.group === 'study')
          )}
          {renderSidebarNavGroup(
            'Review & Tools',
            NAV_ITEMS.filter((n) => n.group === 'tools')
          )}
        </nav>

        <div className="p-3 border-t border-[var(--border-hairline)] space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full h-9 px-3.5 rounded-full flex items-center justify-between text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
          >
            <span className="inline-flex items-center gap-2.5">
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </span>
          </button>

          {user ? (
            <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-[var(--surface-subtle)]">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Student'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center text-xs font-bold shrink-0">
                  {(user.displayName || user.email || 'S')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate text-[var(--text-primary)]">
                  {user.displayName || 'Student'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOutUser()}
                title="Sign out"
                aria-label="Sign out"
                className="ss-icon-btn w-7 h-7 flex items-center justify-center shrink-0 hover:text-[var(--tone-danger)]"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="w-full ss-btn-secondary h-9 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <LogIn size={14} /> Sign In
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Slim Top Bar */}
        <header className="sticky top-0 z-20 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-hairline)] ss-glass safe-top">
          <div className="max-w-7xl mx-auto w-full h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="More options"
                className={`lg:hidden ss-icon-btn w-9 h-9 -ml-1.5 flex items-center justify-center shrink-0 ${
                  isMoreActive ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]' : ''
                }`}
              >
                <Menu size={19} strokeWidth={2} />
              </button>
              <img
                src="./apple-touch-icon.png"
                alt="StudySync"
                className="lg:hidden w-6 h-6 rounded-md shrink-0"
              />
              <div className="flex items-baseline gap-2 min-w-0">
                <h1 className="font-display text-[17px] lg:text-[18px] font-semibold tracking-tight truncate text-[var(--text-primary)]">
                  {activeNav.label}
                </h1>
                <span className="hidden sm:inline text-xs text-[var(--text-muted)] whitespace-nowrap shrink-0 tabular-nums">
                  JEE {snapshot.userSettings?.targetExamYear || 2028}
                  {isBacklog ? ` · ${totalPending} pending` : ' · All clear'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {renderSyncButton()}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="lg:hidden ss-icon-btn w-9 h-9 flex items-center justify-center shrink-0"
              >
                {theme === 'dark' ? <Sun size={16} strokeWidth={1.85} /> : <Moon size={16} strokeWidth={1.85} />}
              </button>
              <button
                type="button"
                onClick={() => openAddLectureWizard()}
                aria-label="Add lecture"
                className="sm:hidden ss-btn-primary w-9 h-9 flex items-center justify-center shrink-0"
              >
                <Plus size={17} strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => openAddLectureWizard()}
                className="hidden sm:inline-flex ss-btn-primary h-9 px-4 text-xs items-center gap-1.5 shrink-0"
              >
                <Plus size={15} strokeWidth={2.2} />
                Add Lecture
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main
          className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 lg:pb-12 min-w-0 ss-page-enter"
          key={activeSection}
        >
          <AppUpdateBanner />
          {children}
        </main>
      </div>

      {/* Mobile Floating Bottom Navigation Dock with subtle fade floor */}
      <div className="lg:hidden pointer-events-none fixed bottom-0 inset-x-0 z-30 px-3 sm:px-6 pt-5 bg-gradient-to-t from-[var(--surface-canvas)] via-[var(--surface-canvas)]/85 to-transparent safe-bottom">
        <nav
          aria-label="Main navigation"
          className="pointer-events-auto max-w-lg mx-auto w-full h-[60px] mb-3 rounded-full ss-ios-tabbar p-1.5"
        >
          <div className="w-full h-full grid grid-cols-5 items-center gap-1">
            {PRIMARY_TABS.map((id) => {
              const item = NAV_ITEMS.find((n) => n.id === id)!;
              const Icon = item.icon;
              const active = activeSection === id;
              const badge = getItemCount(id);

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  className={`relative h-full rounded-full flex flex-col items-center justify-center gap-0.5 text-[10px] tracking-tight transition-all duration-150 active:scale-95 whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-[var(--accent-shadow)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] font-medium'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Icon size={18} strokeWidth={active ? 2.2 : 1.75} />
                    {badge > 0 && (
                      <span
                        className={`absolute -top-1 -right-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8.5px] font-bold flex items-center justify-center tabular-nums leading-none ${
                          active
                            ? 'bg-white text-[var(--tone-danger)]'
                            : 'bg-[var(--tone-danger)] text-white'
                        }`}
                      >
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </div>
                  <span className="leading-none">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Mobile Bottom Sheet Menu */}
      {sheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl bg-[var(--surface-canvas)] border-t border-[var(--border-hairline)] p-4 pb-8 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto safe-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[var(--text-muted)]/30 mx-auto" />
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display text-lg font-bold tracking-tight">More</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close menu"
                className="ss-icon-btn w-9 h-9 bg-[var(--surface-subtle)] flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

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
                    className={`w-full flex items-center gap-3.5 px-4 h-14 text-left text-[15px] font-medium transition active:bg-[var(--surface-subtle)] ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                        : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/70'
                    }`}
                  >
                    <Icon size={18} className="shrink-0 opacity-85" />
                    <span className="flex-1 truncate">{item.label}</span>
                    <ChevronRight size={17} className="text-[var(--text-muted)] shrink-0" />
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <PWAInstallButton />
              {user ? (
                <div className="ss-card p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center text-sm font-bold">
                        {(user.displayName || 'J')[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{user.displayName || 'Student'}</div>
                      <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void signOutUser();
                      setSheetOpen(false);
                    }}
                    className="w-full ss-btn-secondary h-11 text-sm inline-flex items-center justify-center gap-2 text-[var(--tone-danger)]"
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    openAuthModal();
                    setSheetOpen(false);
                  }}
                  className="w-full ss-btn-primary h-11 text-sm inline-flex items-center justify-center gap-2"
                >
                  <LogIn size={16} /> Sign In / Create Account
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <AuthModal />
    </div>
  );
};
