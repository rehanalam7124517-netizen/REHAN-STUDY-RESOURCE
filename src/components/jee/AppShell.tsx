import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Atom,
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Cloud,
  CloudOff,
  FileText,
  Flame,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Settings,
  Sigma,
  Sparkles,
  Sun,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { NavSection } from '../../types/jee';
import { OfflinePill, PWAInstallButton } from './PWAInstallButton';
import { AppUpdateBanner } from './AppUpdateBanner';
import { AuthModal } from './AuthModal';
import { FloatingPomodoroBar } from './FloatingPomodoroBar';
import { StudyDeskDecor } from './StudyDeskDecor';
import { ScrollToTopButton } from './ScrollToTopButton';
import { isNativeCapacitorApp } from '../../services/appUpdater';

type SidebarCategoryId = 'core' | 'prep' | 'review' | 'system';

const SIDEBAR_GROUPS_KEY = 'studysync_sidebar_groups_v1';

const SIDEBAR_CATEGORIES: { id: SidebarCategoryId; label: string; defaultOpen: boolean }[] = [
  { id: 'core', label: 'Core Study', defaultOpen: true },
  { id: 'prep', label: 'Prep & Track', defaultOpen: true },
  { id: 'review', label: 'Review & Vault', defaultOpen: false },
  { id: 'system', label: 'System', defaultOpen: true },
];

export const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  group: 'study' | 'tools';
  category: SidebarCategoryId;
  color: string;
  bg: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', group: 'study', category: 'core', color: '#2563EB', bg: 'var(--hue-blue-bg)', icon: LayoutDashboard },
  { id: 'ai_tutor', label: 'AI Tutor', shortLabel: 'AI Chat', group: 'tools', category: 'core', color: '#7C3AED', bg: 'var(--hue-violet-bg)', icon: Sparkles },
  { id: 'schedule', label: 'Smart Schedule', shortLabel: 'Schedule', group: 'study', category: 'core', color: '#0D9488', bg: 'var(--hue-teal-bg)', icon: CalendarClock },
  { id: 'lectures', label: 'Lectures', shortLabel: 'Lectures', group: 'study', category: 'core', color: '#4F46E5', bg: 'var(--hue-violet-bg)', icon: Video },
  { id: 'practice', label: 'Practice Sets', shortLabel: 'Practice', group: 'study', category: 'core', color: '#7C3AED', bg: 'var(--hue-violet-bg)', icon: ClipboardList },
  { id: 'pdfs', label: 'PDF Library', shortLabel: 'PDFs', group: 'study', category: 'core', color: '#D97706', bg: 'var(--hue-amber-bg)', icon: FileText },
  { id: 'syllabus', label: 'Syllabus', shortLabel: 'Syllabus', group: 'tools', category: 'prep', color: '#059669', bg: 'var(--hue-teal-bg)', icon: ListChecks },
  { id: 'weightage', label: 'Weightage Map', shortLabel: 'Weightage', group: 'tools', category: 'prep', color: '#D97706', bg: 'var(--hue-amber-bg)', icon: Flame },
  { id: 'foundation', label: '10th Bridge', shortLabel: '10th Base', group: 'tools', category: 'prep', color: '#0D9488', bg: 'var(--hue-teal-bg)', icon: Layers },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', group: 'tools', category: 'prep', color: '#0284C7', bg: 'var(--hue-blue-bg)', icon: BarChart3 },
  { id: 'formulas', label: 'Formula Vault', shortLabel: 'Formulas', group: 'tools', category: 'review', color: '#7C3AED', bg: 'var(--hue-violet-bg)', icon: Sigma },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes', group: 'tools', category: 'review', color: '#059669', bg: 'var(--hue-teal-bg)', icon: BookOpen },
  { id: 'mistakes', label: 'Mistake Log', shortLabel: 'Mistakes', group: 'tools', category: 'review', color: '#E11D48', bg: 'var(--hue-rose-bg)', icon: AlertCircle },
  { id: 'revision', label: 'Revision', shortLabel: 'Revise', group: 'tools', category: 'review', color: '#6D28D9', bg: 'var(--hue-violet-bg)', icon: RotateCw },
  { id: 'bookmarks', label: 'Bookmarks', shortLabel: 'Saved', group: 'tools', category: 'review', color: '#E11D48', bg: 'var(--hue-rose-bg)', icon: Bookmark },
  { id: 'reference', label: 'Reference Hub', shortLabel: 'Reference', group: 'tools', category: 'review', color: '#0284C7', bg: 'var(--hue-blue-bg)', icon: Atom },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', group: 'tools', category: 'system', color: '#475569', bg: 'var(--surface-subtle)', icon: Settings },
];

const PRIMARY_TABS: NavSection[] = ['dashboard', 'schedule', 'lectures', 'practice', 'pdfs'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    activeLectureId,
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
    activeHeaderTimer,
  } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<SidebarCategoryId, boolean>>(() => {
    const defaults: Record<SidebarCategoryId, boolean> = {
      core: true,
      prep: true,
      review: false,
      system: true,
    };
    try {
      const raw = localStorage.getItem(SIDEBAR_GROUPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<SidebarCategoryId, boolean>>;
        return { ...defaults, ...parsed };
      }
    } catch {
      // ignore storage errors
    }
    return defaults;
  });
  const isNativeApp = isNativeCapacitorApp();

  // Always auto-expand the category containing the active route
  useEffect(() => {
    const currentItem = NAV_ITEMS.find((n) => n.id === activeSection);
    if (!currentItem) return;
    setOpenGroups((prev) => {
      if (prev[currentItem.category]) return prev;
      const next = { ...prev, [currentItem.category]: true };
      try {
        localStorage.setItem(SIDEBAR_GROUPS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, [activeSection]);

  const toggleGroup = (id: SidebarCategoryId) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(SIDEBAR_GROUPS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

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
        className={`ss-icon-btn h-[32px] px-2 inline-flex items-center gap-1.5 text-[11.5px] font-medium whitespace-nowrap shrink-0 ${tone}`}
      >
        {icon}
        <span className="hidden md:inline text-[var(--text-secondary)]">{label}</span>
      </button>
    );
  };

  const renderSidebarNavGroup = (
    catId: SidebarCategoryId,
    title: string,
    items: typeof NAV_ITEMS
  ) => {
    const isOpen = openGroups[catId];
    const groupCount = items.reduce((sum, it) => sum + getItemCount(it.id), 0);
    const hasActive = items.some((it) => it.id === activeSection);

    return (
      <div key={catId} className="space-y-1">
        <button
          type="button"
          onClick={() => toggleGroup(catId)}
          aria-expanded={isOpen}
          className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wide uppercase text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/70 transition-colors"
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            {isOpen ? (
              <ChevronDown size={13} className="shrink-0 opacity-75" />
            ) : (
              <ChevronRight size={13} className="shrink-0 opacity-75" />
            )}
            <span className="truncate">{title}</span>
          </span>
          {!isOpen && groupCount > 0 ? (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums bg-[var(--accent-soft)] text-[var(--accent-text)]">
              {groupCount > 99 ? '99+' : groupCount}
            </span>
          ) : !isOpen && hasActive ? (
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
          ) : (
            <span className="text-[10px] font-medium tabular-nums opacity-60">
              {items.length}
            </span>
          )}
        </button>

        {isOpen && (
          <div className="space-y-0.5 pl-0.5">
            {items.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              const count = getItemCount(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full h-9.5 px-2.5 rounded-full flex items-center gap-2.5 text-[13px] transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                    active
                      ? 'ss-dock-pill-active font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] hover:translate-x-0.5 font-medium'
                  }`}
                >
                  <span
                    className={`w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 ${
                      active ? 'bg-white/22 text-white scale-105' : ''
                    }`}
                    style={!active ? { backgroundColor: item.bg, color: item.color } : undefined}
                  >
                    <Icon size={13.5} strokeWidth={active ? 2.25 : 2} />
                  </span>
                  <span className="flex-1 text-left truncate">{item.label}</span>
                  {count > 0 && (
                    <span
                      className={`text-[11px] tabular-nums ${
                        active ? 'text-white/95 font-semibold' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const targetExamYear = snapshot.userSettings?.targetExamYear || 2028;
  const daysToJee = Math.max(
    0,
    Math.ceil((new Date(targetExamYear, 0, 24).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  return (
    <div className="relative w-full max-w-full overflow-x-clip min-h-screen flex bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <StudyDeskDecor />
      <OfflinePill />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex relative z-10 flex-col w-[224px] shrink-0 sticky top-0 h-screen bg-[var(--surface-sidebar)]/95 backdrop-blur-md border-r border-[var(--border-hairline)] overflow-hidden">
        <div className="ss-top-ribbon h-[2.5px] shrink-0" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -left-10 w-36 h-36 rounded-full blur-2xl opacity-18"
          style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-28 -right-10 w-36 h-36 rounded-full blur-2xl opacity-16"
          style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 220 180"
          className="pointer-events-none select-none absolute right-0 top-24 w-44 h-36 opacity-[0.09]"
        >
          <circle cx="170" cy="60" r="38" fill="none" stroke="#4F46E5" strokeWidth="1" strokeDasharray="3 5" className="ss-spin-slow" />
          <path d="M188 112l1.8 4.6 4.6 1.8-4.6 1.8-1.8 4.6-1.8-4.6-4.6-1.8 4.6-1.8z" fill="#F59E0B" className="ss-twinkle" />
          <circle cx="132" cy="142" r="2.2" fill="#0D9488" className="ss-spark-drift" />
        </svg>
        <div className="relative z-10 h-[50px] px-4 flex items-center gap-2.5 border-b border-[var(--border-hairline)] shrink-0">
          <img
            src="./apple-touch-icon.png"
            alt="Rehan Study Point"
            className="w-6.5 h-6.5 rounded-lg shrink-0 ring-2 ring-blue-500/20 shadow-sm"
          />
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="font-display text-[14.5px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 truncate"
          >
            Rehan Study Point
          </button>
        </div>

        <nav
          aria-label="Workspace navigation"
          className="flex-1 overflow-y-auto px-2.5 py-4 space-y-3.5"
        >
          {SIDEBAR_CATEGORIES.map((cat) =>
            renderSidebarNavGroup(
              cat.id,
              cat.label,
              NAV_ITEMS.filter((n) => n.category === cat.id)
            )
          )}
        </nav>

        <div className="p-3 border-t border-[var(--border-hairline)] space-y-2.5 shrink-0">
          {/* Compact decorated JEE Goal Card */}
          <div className="relative overflow-hidden rounded-2xl p-3 text-white ss-banner-blue ss-banner-sheen border border-white/20 shadow-md">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/75 to-transparent"
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 120 60"
              className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-30"
            >
              <circle cx="95" cy="30" r="24" fill="none" stroke="white" strokeWidth="1" strokeDasharray="3 4" className="ss-spin-slow" />
              <ellipse cx="95" cy="30" rx="34" ry="11" fill="none" stroke="white" strokeWidth="1" transform="rotate(-18 95 30)" />
              <circle cx="105" cy="14" r="2.5" fill="#FDE68A" className="ss-twinkle" />
              <path d="M74 44l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2z" fill="#BAE6FD" className="ss-spark-drift" />
            </svg>
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-medium text-white/80">Target Mission</div>
                <div className="font-display text-[14px] font-bold leading-tight tabular-nums">
                  JEE {targetExamYear}
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="font-display text-[15px] font-bold text-[#FDE68A] leading-none">
                  {daysToJee}d
                </div>
                <div className="text-[9.5px] text-white/75 mt-0.5">to go</div>
              </div>
            </div>
            <div className="relative z-10 flex items-center gap-1.5 mt-2">
              {snapshot.subjects.map((sub) => (
                <span
                  key={sub.id}
                  className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-white/18 text-white/95"
                >
                  {sub.shortName}
                </span>
              ))}
            </div>
          </div>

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

      {/* Main Column (no z-index stacking trap so fixed z-[120] fullscreen players & modals stay above APK bottom dock) */}
      <div className="relative flex-1 w-full max-w-full flex flex-col min-w-0 overflow-x-clip">
        {/* Clean Balanced Sleek Top Bar */}
        <header className="sticky top-0 z-20 w-full border-b border-[var(--border-hairline)] ss-glass-strong safe-top">
          <div className="ss-top-ribbon h-[3px]" aria-hidden="true" />
          <div className="w-full max-w-none mx-auto px-2.5 sm:px-3.5 lg:px-5 h-[46px] sm:h-[48px] lg:h-[52px] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="More options"
                className={`lg:hidden ss-icon-btn w-[34px] h-[34px] -ml-1 flex items-center justify-center shrink-0 ${
                  isMoreActive ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]' : ''
                }`}
              >
                <Menu size={19} strokeWidth={2} />
              </button>
              <img
                src="./apple-touch-icon.png"
                alt="Rehan Study Point"
                className="lg:hidden w-[26px] h-[26px] rounded-lg shrink-0 ring-2 ring-blue-500/20 shadow-sm"
              />
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className="hidden lg:flex w-7.5 h-7.5 rounded-xl items-center justify-center shrink-0 ring-1 ring-black/5 dark:ring-white/10 shadow-sm"
                  style={{
                    backgroundColor: activeNav.bg,
                    color: activeNav.color,
                    boxShadow: `0 4px 12px color-mix(in srgb, ${activeNav.color} 18%, transparent)`,
                  }}
                >
                  <activeNav.icon size={15} strokeWidth={2.2} />
                </span>
                <div className="flex items-baseline gap-2 min-w-0">
                  <h1 className="font-display text-[16px] sm:text-[17.5px] font-bold tracking-tight truncate text-[var(--text-primary)] leading-none">
                    {activeNav.label}
                  </h1>
                  <span className="hidden sm:inline text-[11.5px] text-[var(--text-muted)] whitespace-nowrap shrink-0 tabular-nums">
                    JEE {snapshot.userSettings?.targetExamYear || 2028}
                    {isBacklog ? ` · ${totalPending} pending` : ' · All clear'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {activeHeaderTimer && (
                <button
                  type="button"
                  onClick={activeHeaderTimer.onToggle}
                  disabled={activeHeaderTimer.submitted}
                  aria-label={
                    activeHeaderTimer.submitted
                      ? 'Final time'
                      : activeHeaderTimer.running
                        ? 'Pause timer'
                        : 'Start timer'
                  }
                  className={`h-[32px] px-2.5 sm:px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-bold tabular-nums border-[1.5px] transition-colors shrink-0 ${
                    activeHeaderTimer.submitted
                      ? 'border-emerald-500/60 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 cursor-default'
                      : activeHeaderTimer.running
                        ? 'border-violet-600 bg-violet-600 text-white shadow-sm'
                        : 'border-slate-400 dark:border-slate-500 bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-violet-600'
                  }`}
                >
                  <Clock size={13} className="shrink-0" />
                  <span className="font-mono">{activeHeaderTimer.formatted}</span>
                  {!activeHeaderTimer.submitted && (
                    <span className="inline-flex items-center gap-0.5 text-[10.5px] font-extrabold opacity-95">
                      {activeHeaderTimer.running ? (
                        <Pause size={11} />
                      ) : (
                        <>
                          <Play size={11} />
                          <span className="hidden sm:inline">Start</span>
                        </>
                      )}
                    </span>
                  )}
                </button>
              )}
              <div className={activeHeaderTimer ? 'hidden sm:flex items-center' : 'flex items-center'}>
                {renderSyncButton()}
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="lg:hidden ss-icon-btn w-[32px] h-[32px] flex items-center justify-center shrink-0"
              >
                {theme === 'dark' ? <Sun size={16} strokeWidth={1.85} /> : <Moon size={16} strokeWidth={1.85} />}
              </button>
              <button
                type="button"
                onClick={() => openAddLectureWizard()}
                aria-label="Add lecture"
                className="sm:hidden ss-btn-primary w-[32px] h-[32px] flex items-center justify-center shrink-0"
              >
                <Plus size={16} strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => openAddLectureWizard()}
                className="hidden sm:inline-flex ss-btn-primary h-[32px] px-3.5 text-[12px] items-center gap-1.5 shrink-0"
              >
                <Plus size={15} strokeWidth={2.2} />
                Add Lecture
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main
          className={`flex-1 w-full max-w-none mx-auto px-2 sm:px-3 lg:px-4 min-w-0 ss-page-enter ${
            activeSection === 'ai_tutor'
              ? `flex flex-col pt-2 ${isNativeApp && !activeLectureId ? 'pb-[66px] lg:pb-2.5' : 'pb-2'}`
              : `pt-2.5 ${isNativeApp && !activeLectureId ? 'pb-[72px] lg:pb-6' : 'pb-6'}`
          }`}
          key={activeSection}
        >
          <AppUpdateBanner />
          {children}
        </main>
      </div>

      {/* Mobile Floating Bottom Navigation Dock — shown on Android APK only, hidden while watching a lecture */}
      {isNativeApp && !activeLectureId && (
        <div className="lg:hidden pointer-events-none fixed bottom-0 inset-x-0 z-[60] px-1.5 sm:px-2.5 pt-2 bg-gradient-to-t from-[var(--surface-canvas)] via-[var(--surface-canvas)]/88 to-transparent safe-bottom">
          <nav
            aria-label="Main navigation"
            className="pointer-events-auto w-full h-[54px] mb-1.5 rounded-full ss-ios-tabbar ss-dock-rim p-1"
          >
            <div className="w-full h-full grid grid-cols-5 items-center gap-0.5">
              {PRIMARY_TABS.map((id) => {
                const item = NAV_ITEMS.find((n) => n.id === id)!;
                const Icon = item.icon;
                const active = activeSection === id && !sheetOpen;
                const badge = getItemCount(id);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSheetOpen(false);
                      navigate(id);
                    }}
                    className={`relative h-full rounded-full flex flex-col items-center justify-center gap-[1.5px] text-[9.5px] tracking-tight transition-all duration-150 active:scale-95 whitespace-nowrap ${
                      active
                        ? 'ss-dock-pill-active font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] font-medium'
                    }`}
                  >
                    <div className="relative flex items-center justify-center">
                      <Icon
                        size={17}
                        strokeWidth={active ? 2.25 : 1.85}
                        className={`transition-transform duration-150 ${active ? 'scale-105' : ''}`}
                      />
                      {badge > 0 && (
                        <span
                          className={`absolute -top-1 -right-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8.5px] font-bold flex items-center justify-center tabular-nums leading-none shadow-sm ${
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
      )}

      {/* Mobile Full-Screen Menu */}
      {sheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="StudySync Menu"
          className="lg:hidden fixed inset-0 z-40 bg-[var(--surface-canvas)] flex flex-col ss-page-enter overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-20 -right-16 w-56 h-56 rounded-full blur-3xl opacity-22"
            style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-28 -left-16 w-56 h-56 rounded-full blur-3xl opacity-20"
            style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 240 200"
            className="pointer-events-none absolute right-2 bottom-24 w-48 h-40 opacity-[0.15]"
          >
            <g fill="none" stroke="#4F46E5" strokeWidth="1.2">
              <circle cx="150" cy="110" r="56" strokeDasharray="4 6" className="ss-spin-slow" />
              <ellipse cx="150" cy="110" rx="70" ry="22" transform="rotate(-22 150 110)" />
              <circle cx="150" cy="110" r="5" fill="#7C3AED" stroke="none" className="ss-pulse-soft" />
              <path fill="#F59E0B" stroke="none" className="ss-twinkle" d="M62 42l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z" />
              <circle cx="204" cy="64" r="3" fill="#EC4899" stroke="none" className="ss-spark-drift" />
              <text x="165" y="42" fill="#2563EB" stroke="none" fontSize="18" fontWeight="800">∑</text>
              <text x="48" y="156" fill="#0D9488" stroke="none" fontSize="18" fontWeight="800">∫</text>
            </g>
          </svg>
          <div className="relative z-10 shrink-0 bg-[var(--surface-sidebar)] border-b border-[var(--border-hairline)] safe-top">
            <div className="ss-top-ribbon h-[3px]" aria-hidden="true" />
            <div className="h-14 px-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="./apple-touch-icon.png"
                  alt="Rehan Study Point"
                  className="w-7 h-7 rounded-lg shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-[16.5px] font-bold tracking-tight leading-none truncate">
                    Rehan Study Point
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

          <div className="relative z-10 flex-1 overflow-y-auto px-4 py-5 space-y-5">
            {/* Quick Mission Strip inside Mobile Menu */}
            <div className="relative overflow-hidden rounded-2xl p-3.5 text-white ss-banner-blue ss-banner-sheen border border-white/20 shadow-md flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-medium text-white/80">Target Mission</div>
                <div className="font-display text-[15px] font-bold leading-tight tabular-nums">
                  JEE {targetExamYear}
                </div>
                <div className="text-[11px] text-white/85 mt-0.5">
                  {isBacklog ? `${totalPending} pending in queue` : 'All subjects clear'}
                </div>
              </div>
              <div className="text-right tabular-nums shrink-0 px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 backdrop-blur-sm">
                <div className="font-display text-[18px] font-extrabold text-[#FDE68A] leading-none">
                  {daysToJee}d
                </div>
                <div className="text-[9.5px] text-white/80 mt-0.5">to go</div>
              </div>
            </div>

            {/* Primary Navigation inside Drawer on Web only (since bottom dock is hidden on web) */}
            {!isNativeApp && (
              <div className="space-y-2.5">
                <div className="px-1 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    Navigation
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {PRIMARY_TABS.length} pages
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {PRIMARY_TABS.map((id) => {
                    const item = NAV_ITEMS.find((n) => n.id === id)!;
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    const badge = getItemCount(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          navigate(item.id);
                          setSheetOpen(false);
                        }}
                        className="ss-drawer-tile relative overflow-hidden px-3 py-2.5 flex items-center gap-3 text-left w-full"
                        style={{
                          background: active
                            ? `linear-gradient(145deg, ${item.bg} 0%, var(--surface-card) 92%)`
                            : `linear-gradient(155deg, color-mix(in srgb, ${item.color} 6%, var(--surface-card)) 0%, var(--surface-card) 85%)`,
                          borderColor: active
                            ? item.color
                            : `color-mix(in srgb, ${item.color} 18%, transparent)`,
                        }}
                      >
                        <span
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
                          style={{
                            background: `linear-gradient(135deg, ${item.color} 0%, color-mix(in srgb, ${item.color} 72%, #0F172A) 100%)`,
                            boxShadow: `0 4px 12px color-mix(in srgb, ${item.color} 28%, transparent)`,
                          }}
                        >
                          <Icon size={16} strokeWidth={2.2} />
                        </span>
                        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                          <div className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                            {item.label}
                          </div>
                          {active ? (
                            <span
                              className="text-[10.5px] font-semibold shrink-0"
                              style={{ color: item.color }}
                            >
                              Current
                            </span>
                          ) : badge > 0 ? (
                            <span className="text-[11px] font-semibold text-[var(--text-muted)] shrink-0 tabular-nums">
                              {badge} pending
                            </span>
                          ) : null}
                        </div>
                        <ChevronRight
                          size={15}
                          className="shrink-0 opacity-50"
                          style={{ color: item.color }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Single-Column List for Study Tools */}
            <div className="space-y-2.5">
              <div className="px-1 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Study Tools
                </span>
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {NAV_ITEMS.filter((n) => n.group === 'tools').length} tools
                </span>
              </div>
              <div className="flex flex-col gap-2">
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
                      className="ss-drawer-tile relative overflow-hidden px-3 py-2.5 flex items-center gap-3 text-left w-full"
                      style={{
                        background: active
                          ? `linear-gradient(145deg, ${item.bg} 0%, var(--surface-card) 92%)`
                          : `linear-gradient(155deg, color-mix(in srgb, ${item.color} 6%, var(--surface-card)) 0%, var(--surface-card) 85%)`,
                        borderColor: active
                          ? item.color
                          : `color-mix(in srgb, ${item.color} 18%, transparent)`,
                      }}
                    >
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
                        style={{
                          background: `linear-gradient(135deg, ${item.color} 0%, color-mix(in srgb, ${item.color} 72%, #0F172A) 100%)`,
                          boxShadow: `0 4px 12px color-mix(in srgb, ${item.color} 28%, transparent)`,
                        }}
                      >
                        <Icon size={16} strokeWidth={2.2} />
                      </span>
                      <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                        <div className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                          {item.label}
                        </div>
                        {active && (
                          <span
                            className="text-[10.5px] font-semibold shrink-0"
                            style={{ color: item.color }}
                          >
                            Current
                          </span>
                        )}
                      </div>
                      <ChevronRight
                        size={15}
                        className="shrink-0 opacity-50"
                        style={{ color: item.color }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <PWAInstallButton />
          </div>

          <div
            className={`shrink-0 px-4 pt-3.5 border-t border-[var(--border-hairline)] bg-[var(--surface-sidebar)] safe-bottom ${
              isNativeApp ? 'pb-[76px]' : 'pb-4'
            }`}
          >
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
      <FloatingPomodoroBar
        liftForDock={isNativeApp && !activeLectureId}
        hidden={sheetOpen}
      />
      <ScrollToTopButton
        liftForDock={isNativeApp && !activeLectureId}
        hidden={sheetOpen}
      />
      <AuthModal />
    </div>
  );
};
