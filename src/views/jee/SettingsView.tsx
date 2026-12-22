import React, { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  DatabaseBackup,
  Download,
  ExternalLink,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import {
  exportWorkspaceJson,
  importWorkspaceJson,
  initializeBacklogBundle,
  migrateLegacyLocalStorageData,
  resetWorkspace,
  updateUserSettings,
} from '../../services/jeeStore';

export const SettingsView: React.FC = () => {
  const {
    user,
    snapshot,
    syncState,
    theme,
    toggleTheme,
    signInWithGoogle,
    signOutUser,
    syncNow,
    requestConfirm,
    toast,
  } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const settings = snapshot.userSettings;
  const [targetYear, setTargetYear] = useState(settings?.targetExamYear ?? 2028);
  const [dailyHours, setDailyHours] = useState(settings?.dailyStudyTargetHours ?? 8);
  const [initLec, setInitLec] = useState(settings?.initialBacklogLectures ?? 24);
  const [initPs, setInitPs] = useState(settings?.initialBacklogPracticeSets ?? 24);
  const [defaultSpeed, setDefaultSpeed] = useState(settings?.defaultPlaybackSpeed ?? 1);
  const [notifications, setNotifications] = useState(settings?.notificationsEnabled ?? false);
  const [sundayReminder, setSundayReminder] = useState(settings?.sundayReminderEnabled ?? true);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  const liveUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserSettings({
      targetExamYear: Number(targetYear) || 2028,
      dailyStudyTargetHours: Math.max(1, Math.min(18, Number(dailyHours) || 8)),
      initialBacklogLectures: Math.max(0, Number(initLec) || 24),
      initialBacklogPracticeSets: Math.max(0, Number(initPs) || 24),
      defaultPlaybackSpeed: Number(defaultSpeed) || 1,
      notificationsEnabled: notifications,
      sundayReminderEnabled: sundayReminder,
    });
    toast('Preferences saved.', 'success');
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopiedUrl(true);
      toast('App URL copied for PWABuilder APK setup.', 'success');
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast('Could not copy automatically. Select and copy the URL manually.', 'info');
    }
  };

  const handleExport = async () => {
    const json = await exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studysync-jee2028-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup JSON exported.', 'success');
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      await importWorkspaceJson(text);
      toast('Backup restored successfully.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to import backup.', 'error');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const handleMigrateLegacy = async () => {
    const res = await migrateLegacyLocalStorageData();
    const total = res.migratedNotes + res.migratedTasks + res.migratedSessions;
    if (total === 0) {
      toast('No legacy StudySync v1 records found in localStorage.', 'info');
    } else {
      toast(
        `Migrated ${res.migratedNotes} notes, ${res.migratedTasks} backlog items, ${res.migratedSessions} timer sessions.`,
        'success'
      );
    }
  };

  const handleInitializeConfiguredQueue = async () => {
    const res = await initializeBacklogBundle(Number(initLec) || 0, Number(initPs) || 0);
    toast(
      `Queue synced: +${res.lecturesAdded} lectures, +${res.practiceSetsAdded} practice sets.`,
      'success'
    );
  };

  return (
    <div className="space-y-6 w-full">
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImport(f);
        }}
      />

      {/* iOS Grouped Card: Android App & APK */}
      <div className="space-y-2">
        <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Mobile App &amp; Android APK
        </div>
        <div className="ss-group">
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src="./apple-touch-icon.png"
                alt="StudySync Duo"
                className="w-12 h-12 rounded-[13px] shadow-sm border border-[var(--border-hairline)] shrink-0"
              />
              <div>
                <h3 className="text-[15px] font-bold tracking-tight">Install StudySync Duo</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                  {isInstalled
                    ? 'Running as an installed standalone app.'
                    : isInstallable
                      ? 'Ready for one-tap installation on your phone or desktop.'
                      : isIOS
                        ? 'In Safari, tap Share → Add to Home Screen.'
                        : 'Open in Chrome and tap Install App, or package a signed .apk below.'}
                </p>
              </div>
            </div>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                className="ss-btn-primary w-full sm:w-auto px-5 h-12 text-sm inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Download size={16} /> Install Now
              </button>
            )}
          </div>

          <div className="p-5 space-y-3 bg-[var(--surface-subtle)]/40">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Smartphone size={15} className="text-[#0071E3] dark:text-[#0A84FF]" />
              <span>Generate Signed Android APK (TWA / PWABuilder)</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              This app ships with a complete Web App Manifest, 192px/512px/maskable Apple-style PNG icons, and offline service worker. To build a signed <code className="font-mono">.apk</code> file directly for Android, paste your published app URL into <strong>PWABuilder</strong> (Google Trusted Web Activity).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
              >
                {copiedUrl ? <Check size={15} className="text-[#34C759]" /> : <Copy size={15} />}
                {copiedUrl ? 'Copied URL' : 'Copy App URL'}
              </button>
              <a
                href="https://www.pwabuilder.com/"
                target="_blank"
                rel="noreferrer"
                className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
              >
                Open PWABuilder <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* iOS Grouped Card: Account & Cloud Sync */}
      <div className="space-y-2">
        <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          iCloud-Style Sync (Firebase)
        </div>
        <div className="ss-group">
          <div className="p-5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[#0071E3]/12 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center">
                <Cloud size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold">Account &amp; Sync</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {user
                    ? `${user.displayName || 'Student'} · ${user.email}`
                    : 'Offline-first local mode — sign in to sync across devices.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => void syncNow()}
                    className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
                  >
                    <RefreshCw size={15} /> Sync Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="sm:col-span-2 ss-btn-primary w-full px-4 h-12 text-sm inline-flex items-center justify-center gap-2"
                >
                  <LogIn size={16} /> Sign in with Google
                </button>
              )}
            </div>
          </div>

          <div className="px-5 py-3.5 text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Status: <strong className="text-[var(--text-primary)]">{syncState.status}</strong>
            </span>
            <span>
              Pending: <strong className="tabular-nums text-[var(--text-primary)]">{syncState.pendingCount}</strong>
            </span>
            {syncState.lastSyncedAt && (
              <span>Last synced: {new Date(syncState.lastSyncedAt).toLocaleString('en-IN')}</span>
            )}
            {syncState.errorMessage && (
              <span className="text-[#FF3B30] w-full">{syncState.errorMessage}</span>
            )}
          </div>
        </div>
      </div>

      {/* iOS Grouped Card: Appearance */}
      <div className="space-y-2">
        <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Display
        </div>
        <div className="ss-group">
          <div className="p-5 space-y-3">
            <div>
              <h3 className="text-sm font-bold">Appearance</h3>
              <p className="text-xs text-[var(--text-muted)]">
                Switch between Apple Light (#F5F5F7) and True OLED Dark (#000000).
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </button>
          </div>
        </div>
      </div>

      {/* Study Preferences */}
      <div className="space-y-2">
        <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Study Preferences
        </div>
        <form onSubmit={(e) => void handleSavePrefs(e)} className="ss-card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                Target Examination Year
              </label>
              <input
                type="number"
                min={2025}
                max={2035}
                value={targetYear}
                onChange={(e) => setTargetYear(Number(e.target.value))}
                className="ss-input px-3.5 h-10 text-sm w-full tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                Daily Study Target (hours)
              </label>
              <input
                type="number"
                min={1}
                max={18}
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="ss-input px-3.5 h-10 text-sm w-full tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                Initial Backlog Lectures
              </label>
              <input
                type="number"
                min={0}
                max={200}
                value={initLec}
                onChange={(e) => setInitLec(Number(e.target.value))}
                className="ss-input px-3.5 h-10 text-sm w-full tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                Initial Backlog Practice Sets
              </label>
              <input
                type="number"
                min={0}
                max={200}
                value={initPs}
                onChange={(e) => setInitPs(Number(e.target.value))}
                className="ss-input px-3.5 h-10 text-sm w-full tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                Default Playback Speed
              </label>
              <select
                value={defaultSpeed}
                onChange={(e) => setDefaultSpeed(Number(e.target.value))}
                className="ss-input px-3.5 h-10 text-sm w-full"
              >
                {[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col justify-end gap-2 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={sundayReminder}
                  onChange={(e) => setSundayReminder(e.target.checked)}
                />
                Sunday release reminder
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={notifications}
                  onChange={(e) => setNotifications(e.target.checked)}
                />
                Study reminders
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void handleInitializeConfiguredQueue()}
              className="ss-btn-secondary w-full px-4 h-12 text-sm"
            >
              Sync {initLec}+{initPs} Queue
            </button>
            <button type="submit" className="ss-btn-primary w-full px-6 h-12 text-sm">
              Save Preferences
            </button>
          </div>
        </form>
      </div>

      {/* Data Safety */}
      <div className="space-y-2">
        <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Data Safety &amp; Backup
        </div>
        <div className="ss-group">
          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
            >
              <Download size={15} /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
            >
              <Upload size={15} /> Restore Backup
            </button>
            <button
              type="button"
              onClick={() => void handleMigrateLegacy()}
              className="ss-btn-secondary w-full px-4 h-11 text-sm inline-flex items-center justify-center gap-2"
            >
              <DatabaseBackup size={15} /> Import v1 Data
            </button>
          </div>

          <div className="p-5 space-y-3">
            <div className="text-xs text-[var(--text-muted)]">
              Clear local IndexedDB cache and reset workspace to empty subjects.
            </div>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Reset Local Workspace?',
                  message:
                    'This clears all locally cached lectures, practice sets, notes, PDFs, and schedules on this device. Export a JSON backup first if needed.',
                  confirmLabel: 'Reset Data',
                  danger: true,
                  onConfirm: async () => {
                    await resetWorkspace();
                    toast('Local workspace reset.', 'info');
                  },
                })
              }
              className="w-full px-4 h-12 rounded-full bg-[#FF3B30]/12 text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
            >
              <Trash2 size={15} /> Reset Local Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
