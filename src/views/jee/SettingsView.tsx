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
  Settings,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import {
  checkForAppUpdate,
  formatFileSizeMb,
  getInstalledAppVersion,
  type RemoteApkRelease,
} from '../../services/appUpdater';
import {
  clearAllLecturesAndPracticeSets,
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
    signOutUser,
    openAuthModal,
    resendVerificationEmail,
    refreshAuthUser,
    syncNow,
    requestConfirm,
    toast,
  } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const settings = snapshot.userSettings;
  const [targetYear, setTargetYear] = useState(settings?.targetExamYear ?? 2028);
  const [dailyHours, setDailyHours] = useState(settings?.dailyStudyTargetHours ?? 8);
  const [initLec, setInitLec] = useState(settings?.initialBacklogLectures ?? 0);
  const [initPs, setInitPs] = useState(settings?.initialBacklogPracticeSets ?? 0);
  const [defaultSpeed, setDefaultSpeed] = useState(settings?.defaultPlaybackSpeed ?? 1);
  const [notifications, setNotifications] = useState(settings?.notificationsEnabled ?? false);
  const [sundayReminder, setSundayReminder] = useState(settings?.sundayReminderEnabled ?? true);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [latestRelease, setLatestRelease] = useState<RemoteApkRelease | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);
  const installedVersion = getInstalledAppVersion();

  const liveUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateMessage(null);
    const result = await checkForAppUpdate();
    setCheckingUpdate(false);
    if (result.error) {
      setUpdateMessage(result.error);
      toast(result.error, 'info');
      return;
    }
    setLatestRelease(result.latest);
    if (result.hasUpdate && result.latest) {
      setUpdateMessage(`New APK available: v${result.latest.versionName}`);
      toast(`Update available: v${result.latest.versionName}`, 'success');
    } else if (result.latest) {
      setUpdateMessage(
        installedVersion.versionCode > 0
          ? `Up to date (v${installedVersion.versionName})`
          : `Latest APK ready: v${result.latest.versionName}`
      );
      toast('Checked latest APK release.', 'info');
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserSettings({
      targetExamYear: Number(targetYear) || 2028,
      dailyStudyTargetHours: Math.max(1, Math.min(18, Number(dailyHours) || 8)),
      initialBacklogLectures: Math.max(0, Number(initLec) || 0),
      initialBacklogPracticeSets: Math.max(0, Number(initPs) || 0),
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
      <PageBanner
        tone="blue"
        icon={Settings}
        title="Settings & Sync"
        subtitle="Manage Android APK updates, cloud sync, appearance, targets, and backups."
        statValue={`v${installedVersion.versionName}`}
        statLabel="Version"
      />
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

      {/* Mobile App & APK */}
      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold text-[var(--text-muted)]">
          Mobile App &amp; Android APK
        </h3>
        <div className="ss-group relative">
          <div
            data-ss-ribbon="true"
            aria-hidden="true"
            className="pointer-events-none h-[3px] w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
          />
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src="./apple-touch-icon.png"
                alt="Rehan Study Point"
                className="w-12 h-12 rounded-2xl ring-2 ring-blue-500/20 shadow-md shrink-0"
              />
              <div>
                <h4 className="font-display text-[15px] font-bold">Install Rehan Study Point</h4>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                  {isInstalled
                    ? 'Running as an installed standalone app.'
                    : isInstallable
                      ? 'Ready for one-tap installation on your phone or desktop.'
                      : isIOS
                        ? 'In Safari, tap Share then Add to Home Screen.'
                        : 'Open in Chrome to install, or download the Android APK below.'}
                </p>
              </div>
            </div>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                className="ss-btn-primary w-full sm:w-auto px-5 h-10 text-xs inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Download size={15} /> Install Now
              </button>
            )}
          </div>

          <div className="p-5 space-y-3 bg-[var(--surface-subtle)]/40">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Smartphone size={15} className="text-[var(--accent-text)]" />
                <span>Android APK Auto-Update</span>
              </div>
              <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
                v{installedVersion.versionName}
                {installedVersion.commitSha ? ` (${installedVersion.commitSha})` : ''}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Every push builds a fresh <code className="font-mono">StudySync-Duo.apk</code> via GitHub Actions and notifies the installed app inside the home screen.
              {updateMessage && (
                <span className="block mt-1.5 font-semibold text-[var(--text-primary)]">
                  {updateMessage}
                </span>
              )}
            </p>
            <div className="grid grid-cols-4 gap-1.5 w-full">
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={() => void handleCheckUpdate()}
                className="ss-btn-primary px-2 h-9 text-[11px] sm:text-xs w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <RefreshCw size={12} className={`shrink-0 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span className="truncate">{checkingUpdate ? 'Wait' : 'Update'}</span>
              </button>
              <a
                href={
                  latestRelease?.downloadUrl ||
                  'https://github.com/rehanalam7124517-netizen/REHAN-STUDY-RESOURCE/releases/download/latest-apk/StudySync-Duo.apk'
                }
                download="StudySync-Duo.apk"
                rel="noreferrer"
                className="ss-btn-secondary px-2 h-9 text-[11px] sm:text-xs w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Download size={12} className="shrink-0" />
                <span className="truncate">
                  {latestRelease?.sizeBytes
                    ? `APK ${formatFileSizeMb(latestRelease.sizeBytes)}`
                    : 'APK'}
                </span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="ss-btn-secondary px-2 h-9 text-[11px] sm:text-xs w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                {copiedUrl ? <Check size={12} className="shrink-0 text-[var(--tone-success)]" /> : <Copy size={12} className="shrink-0" />}
                <span className="truncate">{copiedUrl ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href="https://www.pwabuilder.com/"
                target="_blank"
                rel="noreferrer"
                className="ss-btn-secondary px-2 h-9 text-[11px] sm:text-xs w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <span className="truncate">PWA</span> <ExternalLink size={12} className="shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Account & Cloud Sync */}
      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold text-[var(--text-muted)]">
          Account &amp; Cloud Sync
        </h3>
        <div className="ss-group">
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md"
                style={{
                  background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
                  boxShadow: '0 5px 14px rgba(37, 99, 235, 0.30)',
                }}
              >
                <Cloud size={18} />
              </div>
              <div className="min-w-0">
                <h4 className="font-display text-sm font-semibold">Cloud Sync (Firebase)</h4>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {user
                    ? `${user.displayName || 'Student'} · ${user.email}`
                    : 'Offline-first local mode — sign in to sync across devices.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => void syncNow()}
                    className="ss-btn-secondary w-full sm:w-auto px-4 h-10 sm:h-9 text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw size={13} /> Sync Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="ss-btn-secondary w-full sm:w-auto px-4 h-10 sm:h-9 text-xs inline-flex items-center justify-center gap-1.5 text-[var(--tone-danger)]"
                  >
                    <LogOut size={13} /> Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="col-span-2 ss-btn-primary w-full sm:w-auto px-5 h-10 sm:h-9 text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <LogIn size={14} /> Sign In / Create Account
                </button>
              )}
            </div>
          </div>

          {user && !user.emailVerified && (
            <div className="p-4 bg-[var(--tone-warning-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-primary)]">
                Verify your email address (<strong>{user.email}</strong>) to enable cloud sync across devices.
              </p>
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => void resendVerificationEmail()}
                  className="ss-btn-secondary w-full sm:w-auto px-3.5 h-9 sm:h-8 text-xs inline-flex items-center justify-center whitespace-nowrap"
                >
                  Resend Link
                </button>
                <button
                  type="button"
                  onClick={() => void refreshAuthUser()}
                  className="ss-btn-primary w-full sm:w-auto px-3.5 h-9 sm:h-8 text-xs inline-flex items-center justify-center whitespace-nowrap"
                >
                  I&apos;ve Verified
                </button>
              </div>
            </div>
          )}

          <div className="px-5 py-3 text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Status: <strong className="text-[var(--text-primary)] capitalize">{syncState.status}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Pending: <strong className="tabular-nums text-[var(--text-primary)]">{syncState.pendingCount}</strong>
            </span>
            {syncState.lastSyncedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>Last synced: {new Date(syncState.lastSyncedAt).toLocaleString('en-IN')}</span>
              </>
            )}
            {syncState.errorMessage && (
              <span className="text-[var(--tone-danger)] w-full mt-1">{syncState.errorMessage}</span>
            )}
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold text-[var(--text-muted)]">Display</h3>
        <div className="ss-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-sm font-semibold">Appearance</h4>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Switch between cool alabaster light and obsidian slate dark mode.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="ss-btn-secondary w-full sm:w-auto px-4 h-10 sm:h-9 text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
        </div>
      </section>

      {/* Study Preferences */}
      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold text-[var(--text-muted)]">
          Study Preferences
        </h3>
        <form onSubmit={(e) => void handleSavePrefs(e)} className="ss-card p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Target Exam Year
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
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Daily Target (hrs)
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
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Initial Lectures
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
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Initial Practice Sets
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Default Playback Speed
              </label>
              <ProSelect
                value={String(defaultSpeed)}
                onChange={(v) => setDefaultSpeed(Number(v))}
                ariaLabel="Default Playback Speed"
                size="md"
                options={[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => ({
                  value: String(s),
                  label: `${s}x`,
                  description: s === 1 ? 'Normal speed' : s > 1 ? 'Faster lecture pace' : 'Slower review pace',
                }))}
              />
            </div>
            <div className="flex flex-col justify-end gap-2 text-xs text-[var(--text-secondary)]">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={sundayReminder}
                  onChange={(e) => setSundayReminder(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                Sunday release reminder
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={notifications}
                  onChange={(e) => setNotifications(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                Study reminders
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-row justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => void handleInitializeConfiguredQueue()}
              className="ss-btn-secondary w-full sm:w-auto px-4 h-10 text-xs inline-flex items-center justify-center whitespace-nowrap"
            >
              Sync {initLec}+{initPs} Queue
            </button>
            <button
              type="submit"
              className="ss-btn-primary w-full sm:w-auto px-5 h-10 text-xs inline-flex items-center justify-center whitespace-nowrap"
            >
              Save Preferences
            </button>
          </div>
        </form>
      </section>

      {/* Data Safety */}
      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold text-[var(--text-muted)]">
          Data Safety &amp; Backup
        </h3>
        <div className="ss-group">
          <div className="p-5 grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="ss-btn-secondary px-3 h-10 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Download size={14} /> Export
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="ss-btn-secondary px-3 h-10 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Upload size={14} /> Restore
            </button>
            <button
              type="button"
              onClick={() => void handleMigrateLegacy()}
              className="ss-btn-secondary px-3 h-10 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <DatabaseBackup size={14} /> Import v1
            </button>
          </div>

          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              Remove all lectures ({snapshot.lectures.length}) and practice sets ({snapshot.practiceSets.length}) while keeping subjects, PDFs, and notes.
            </p>
            <button
              type="button"
              disabled={snapshot.lectures.length === 0 && snapshot.practiceSets.length === 0}
              onClick={() =>
                requestConfirm({
                  title: 'Clear All Lectures & Practice Sets?',
                  message: `This removes ${snapshot.lectures.length} lecture(s) and ${snapshot.practiceSets.length} practice set(s) so you can upload fresh ones later.`,
                  confirmLabel: 'Remove All',
                  danger: true,
                  onConfirm: async () => {
                    await clearAllLecturesAndPracticeSets();
                    toast('All lectures and practice sets removed.', 'info');
                  },
                })
              }
              className="w-full sm:w-auto px-5 h-10 sm:h-9 rounded-full bg-[var(--tone-warning-soft)] text-[var(--tone-warning)] hover:bg-[var(--tone-warning)] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shrink-0 disabled:opacity-40"
            >
              <Trash2 size={14} /> Clear Lectures &amp; Sets
            </button>
          </div>

          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              Clear local IndexedDB cache and reset workspace to empty subjects.
            </p>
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
              className="w-full sm:w-auto px-5 h-10 sm:h-9 rounded-full bg-[var(--tone-danger-soft)] text-[var(--tone-danger)] hover:bg-[var(--tone-danger)] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <Trash2 size={14} /> Reset Local Data
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
