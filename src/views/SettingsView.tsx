import React, { useState, useEffect } from 'react';
import {
  Download,
  Upload,
  Trash2,
  Smartphone,
  Save,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Share,
  MoreVertical,
  Package,
} from 'lucide-react';
import type { StudentId, StudentProfile } from '../types';
import { updateStudentProfile } from '../services/studentService';
import { resetStudentAllData } from '../services/resetService';

interface SettingsViewProps {
  activeStudent: StudentId;
  profiles: Record<StudentId, StudentProfile>;
  onRefreshAll: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  activeStudent,
  profiles,
  onRefreshAll,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallApp,
}) => {
  const currentProfile = profiles[activeStudent];

  const [dailyTarget, setDailyTarget] = useState<number>(currentProfile.dailyTarget || 8);
  const [exam, setExam] = useState<string>(currentProfile.exam || (activeStudent === 'rehan' ? 'JEE' : 'NEET'));
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    setDailyTarget(currentProfile.dailyTarget || 8);
    setExam(currentProfile.exam || (activeStudent === 'rehan' ? 'JEE' : 'NEET'));
  }, [activeStudent, currentProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateStudentProfile(activeStudent, {
        dailyTarget: Math.max(1, Math.min(24, Number(dailyTarget) || 8)),
        exam: exam.toUpperCase(),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
      onRefreshAll();
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetData = async () => {
    setIsResetting(true);
    try {
      await resetStudentAllData(activeStudent);
      setShowResetConfirm(false);
      onRefreshAll();
    } catch (err) {
      console.error('Reset error:', err);
    } finally {
      setIsResetting(false);
    }
  };

  const handleExportData = () => {
    const backup: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('studysync_')) {
        try {
          backup[key] = JSON.parse(localStorage.getItem(key) || '');
        } catch {
          backup[key] = localStorage.getItem(key);
        }
      }
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StudySync_Duo_Backup_${activeStudent}_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (typeof json === 'object' && json !== null) {
          Object.keys(json).forEach((key) => {
            if (key.startsWith('studysync_')) {
              localStorage.setItem(key, typeof json[key] === 'string' ? json[key] : JSON.stringify(json[key]));
            }
          });
          setImportStatus('Backup restored successfully');
          setTimeout(() => setImportStatus(null), 3500);
          onRefreshAll();
        }
      } catch {
        setImportStatus('Invalid JSON backup file');
        setTimeout(() => setImportStatus(null), 3500);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Group 1: Profile & Target Settings */}
      <div>
        <h3 className="text-[13px] font-semibold text-[#636366] px-4 mb-2">
          Profile & Goal · {currentProfile.name}
        </h3>
        <form onSubmit={handleSaveProfile} className="apple-card p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Exam Track
              </label>
              <input
                type="text"
                value={exam}
                onChange={(e) => setExam(e.target.value)}
                className="apple-input w-full min-h-[42px] px-3 text-[14px] font-semibold uppercase"
                required
              />
            </div>

            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Daily Target (Hours)
              </label>
              <input
                type="number"
                min="1"
                max="24"
                value={dailyTarget}
                onChange={(e) => setDailyTarget(Number(e.target.value))}
                className="apple-input w-full min-h-[42px] px-3 text-[14px] font-semibold tabular-nums"
                required
              />
            </div>
          </div>

          <div className="pt-2 border-t border-black/[0.06]">
            <p className="text-[12px] font-medium text-[#636366] mb-1">Subjects</p>
            <p className="text-[13px] text-[#1C1C1E]">
              {currentProfile.subjects.join(' · ')}
            </p>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className={`w-full min-h-[44px] rounded-[12px] text-[14px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all ${
              saveSuccess
                ? 'bg-[#34C759] text-white'
                : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
            }`}
          >
            {saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Configuration'}</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Group 2: Android App & APK Guide */}
      <div>
        <h3 className="text-[13px] font-semibold text-[#636366] px-4 mb-2">
          Install on Android & iPhone
        </h3>
        <div className="apple-card p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/icon.svg" alt="StudySync Icon" className="w-11 h-11 rounded-[12px] shadow-xs" />
              <div>
                <h4 className="text-[16px] font-semibold text-[#1C1C1E]">StudySync Duo App</h4>
                <p className="text-[12px] text-[#8E8E93]">
                  {isInstalled
                    ? 'Installed in standalone app mode'
                    : isInstallable
                    ? 'Ready for 1-tap Android install'
                    : 'Offline-capable Progressive Web App'}
                </p>
              </div>
            </div>
          </div>

          {isInstallable && !isInstalled && (
            <button
              onClick={onInstallApp}
              className="w-full min-h-[44px] rounded-[12px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold flex items-center justify-center gap-2 active:scale-[0.985] transition-all"
            >
              <Smartphone className="w-4 h-4" />
              <span>Install App on Device</span>
            </button>
          )}

          {/* Clear step-by-step instructions for Android / iOS / APK */}
          <div className="divide-y divide-black/[0.06] rounded-[14px] bg-[#F2F2F7]/80 px-3.5 text-[13px] text-[#3A3A3C]">
            <div className="py-3 flex items-start gap-2.5">
              <MoreVertical className="w-4 h-4 text-[#007AFF] mt-0.5 shrink-0" />
              <div>
                <span className="font-semibold text-[#1C1C1E] block">Android (Chrome WebAPK)</span>
                <span className="text-[12px] text-[#636366]">
                  Open this link in Chrome, tap <strong>⋮ Menu → Install app</strong> (or Add to Home screen) to install it as a native full-screen Android app.
                </span>
              </div>
            </div>

            {isIOS || true ? (
              <div className="py-3 flex items-start gap-2.5">
                <Share className="w-4 h-4 text-[#007AFF] mt-0.5 shrink-0" />
                <div>
                  <span className="font-semibold text-[#1C1C1E] block">iPhone / iPad (Safari)</span>
                  <span className="text-[12px] text-[#636366]">
                    Tap the <strong>Share</strong> button in Safari and choose <strong>Add to Home Screen</strong>.
                  </span>
                </div>
              </div>
            ) : null}

            <div className="py-3 flex items-start gap-2.5">
              <Package className="w-4 h-4 text-[#5856D6] mt-0.5 shrink-0" />
              <div>
                <span className="font-semibold text-[#1C1C1E] block">Standalone .APK Package</span>
                <span className="text-[12px] text-[#636366]">
                  To generate an installable <code>.apk</code> file from this published URL without Android Studio, paste the app URL into PWABuilder (<code>pwabuilder.com</code>) → Package for Android.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Group 3: Data Backup */}
      <div>
        <h3 className="text-[13px] font-semibold text-[#636366] px-4 mb-2">
          Data & Backup
        </h3>
        <div className="apple-inset-group divide-y divide-black/[0.06]">
          {importStatus && (
            <div className="px-4 py-3 bg-[#007AFF]/10 text-[13px] text-[#007AFF] font-medium flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{importStatus}</span>
            </div>
          )}

          <button
            onClick={handleExportData}
            className="w-full px-4 min-h-[48px] flex items-center justify-between text-left hover:bg-[#F9F9FB] active:bg-[#F2F2F7] transition-colors"
          >
            <span className="text-[15px] font-medium text-[#007AFF]">Export Backup (JSON)</span>
            <Download className="w-4 h-4 text-[#007AFF]" />
          </button>

          <label className="w-full px-4 min-h-[48px] flex items-center justify-between text-left hover:bg-[#F9F9FB] active:bg-[#F2F2F7] transition-colors cursor-pointer">
            <span className="text-[15px] font-medium text-[#007AFF]">Restore from Backup (JSON)</span>
            <Upload className="w-4 h-4 text-[#007AFF]" />
            <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
          </label>
        </div>
      </div>

      {/* Group 4: Destructive Reset */}
      <div>
        <h3 className="text-[13px] font-semibold text-[#636366] px-4 mb-2">
          Reset
        </h3>
        <div className="apple-card p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#FF3B30] mt-0.5 shrink-0" />
            <p className="text-[13px] text-[#636366] leading-relaxed">
              Clears all logged study hours, streaks, question records, notes, and plan progress for {currentProfile.name}.
            </p>
          </div>

          {!showResetConfirm ? (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="w-full min-h-[44px] rounded-[12px] bg-[#FF3B30]/10 hover:bg-[#FF3B30]/15 text-[#FF3B30] text-[14px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset All Logs for {currentProfile.name}</span>
            </button>
          ) : (
            <div className="p-3.5 rounded-[14px] bg-[#F2F2F7] space-y-2.5">
              <p className="text-[13px] font-semibold text-[#FF3B30]">
                Confirm Permanent Reset for {currentProfile.name}?
              </p>
              <div className="flex items-center gap-2">
                <button
                  disabled={isResetting}
                  onClick={handleResetData}
                  className="flex-1 min-h-[40px] rounded-[10px] bg-[#FF3B30] hover:bg-[#E0352B] text-white text-[13px] font-semibold active:scale-95 transition-all"
                >
                  {isResetting ? 'Resetting...' : 'Yes, Reset'}
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 min-h-[40px] rounded-[10px] bg-white text-[#1C1C1E] text-[13px] font-semibold hover:bg-[#E5E5EA] active:scale-95 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
