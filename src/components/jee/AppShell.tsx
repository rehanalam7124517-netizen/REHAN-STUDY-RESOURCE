import React, { useEffect, useState } from 'react';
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
  color: string;
  bg: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', group: 'study', color: '#2563EB', bg: 'var(--hue-blue-bg)', icon: LayoutDashboard },
  { id: 'schedule', label: 'Smart Schedule', shortLabel: 'Schedule', group: 'study', color: '#0D9488', bg: 'var(--hue-teal-bg)', icon: CalendarClock },
  { id: 'lectures', label: 'Lectures', shortLabel: 'Lectures', group: 'study', color: '#4F46E5', bg: 'var(--hue-violet-bg)', icon: Video },
  { id: 'practice', label: 'Practice Sets', shortLabel: 'Practice', group: 'study', color: '#7C3AED', bg: 'var(--hue-violet-bg)', icon: ClipboardList },
  { id: 'pdfs', label: 'PDF Library', shortLabel: 'PDFs', group: 'study', color: '#D97706', bg: 'var(--hue-amber-bg)', icon: FileText },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes', group: 'tools', color: '#059669', bg: 'var(--hue-teal-bg)', icon: BookOpen },
  { id: 'bookmarks', label: 'Bookmarks', shortLabel: 'Saved', group: 'tools', color: '#E11D48', bg: 'var(--hue-rose-bg)', icon: Bookmark },
  { id: 'revision', label: 'Revision', shortLabel: 'Revise', group: 'tools', color: '#6D28D9', bg: 'var(--hue-violet-bg)', icon: RotateCw },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', group: 'tools', color: '#0284C7', bg: 'var(--hue-blue-bg)', icon: BarChart3 },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', group: 'tools', color: '#475569', bg: 'var(--surface-subtle)', icon: Settings },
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

  useEffect(() => {
    if (!sheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sheetOpen]);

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
            className={`w-full h-10 px-2.5 rounded-full flex items-center gap-2.5 text-[13px] transition-all whitespace-nowrap ${
              active
                ? 'ss-active-pill font-semibold'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] font-medium'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                active ? 'bg-white/22 text-white' : ''
              }`}
              style={!active ? { backgroundColor: item.bg, color: item.color } : undefined}
            >
              <Icon size={14} strokeWidth={active ? 2.25 : 2} />
            </span>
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
        {/* Clean Slim Top Bar with slim colorful accent ribbon */}
        <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] ss-glass safe-top">
          <div className="ss-top-ribbon" aria-hidden="true" />
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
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
      <div className="lg:hidden pointer-events-none fixed bottom-0 inset-x-0 z-30 px-2.5 sm:px-6 pt-5 bg-gradient-to-t from-[var(--surface-canvas)] via-[var(--surface-canvas)]/85 to-transparent safe-bottom">
        <nav
          aria-label="Main navigation"
          className="pointer-events-auto w-full h-[62px] mb-2.5 rounded-full ss-ios-tabbar p-1.5"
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
                      ? 'ss-active-pill font-semibold'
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

      {/* Mobile Full-Screen Menu */}
      {sheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="StudySync Menu"
          className="lg:hidden fixed inset-0 z-50 bg-[var(--surface-canvas)] flex flex-col ss-page-enter"
        >
          <div className="shrink-0 bg-[var(--surface-sidebar)] border-b border-[var(--border-hairline)] safe-top">
            <div className="ss-top-ribbon" aria-hidden="true" />
            <div className="h-14 px-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="./apple-touch-icon.png"
                  alt="StudySync Duo"
                  className="w-7 h-7 rounded-lg shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-[17px] font-bold tracking-tight leading-none truncate">
                    StudySync Duo
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                    JEE {snapshot.userSettings?.targetExamYear || 2028}
                    {isBacklog ? ` · ${totalPending} pending` : ' · All clear'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="ss-icon-btn w-9 h-9 bg-[var(--surface-subtle)] flex items-center justify-center"
                >
                  {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close menu"
                  className="ss-icon-btn w-9 h-9 bg-[var(--surface-subtle)] flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
            <div className="space-y-2.5">
              <div className="px-1 text-xs font-semibold text-[var(--text-muted)]">
                Study Workspace
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_ITEMS.filter((n) => n.group === 'study').map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  const count = getItemCount(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigate(item.id);
                        setSheetOpen(false);
                      }}
                      className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition active:scale-[0.98] ${
                        active
                          ? 'ss-active-pill border-transparent'
                          : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          active ? 'bg-white/22 text-white' : ''
                        }`}
                        style={!active ? { backgroundColor: item.bg, color: item.color } : undefined}
                      >
                        <Icon size={17} strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-semibold truncate">{item.shortLabel}</div>
                        {count > 0 ? (
                          <div className={`text-[11px] tabular-nums ${active ? 'text-white/85' : 'text-[var(--text-muted)]'}`}>
                            {count} left
                          </div>
                        ) : (
                          <div className={`text-[11px] truncate ${active ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                            Open
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="px-1 text-xs font-semibold text-[var(--text-muted)]">
                Review &amp; Tools
              </div>
              <div className="ss-group">
                {NAV_ITEMS.filter((n) => n.group === 'tools').map((item) => {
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
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.bg, color: item.color }}
                      >
                        <Icon size={17} strokeWidth={2.1} />
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      <ChevronRight size={17} className="text-[var(--text-muted)] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            <PWAInstallButton />
          </div>

          <div className="shrink-0 p-4 border-t border-[var(--border-hairline)] bg-[var(--surface-sidebar)] safe-bottom">
            {user ? (
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center text-sm font-bold shrink-0">
                    {(user.displayName || 'J')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{user.displayName || 'Student'}</div>
                  <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void signOutUser();
                    setSheetOpen(false);
                  }}
                  className="ss-btn-secondary px-4 h-9 text-xs inline-flex items-center justify-center gap-1.5 text-[var(--tone-danger)] shrink-0"
                >
                  <LogOut size={14} /> Sign Out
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
      )}
      <AuthModal />
    </div>
  );
};
