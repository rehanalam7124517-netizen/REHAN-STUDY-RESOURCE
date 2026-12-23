export interface RemoteApkRelease {
  versionCode: number;
  versionName: string;
  commitSha: string;
  publishedAt: string;
  sizeBytes: number;
  signedRelease: boolean;
  downloadUrl: string;
  releaseUrl: string;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  installed: {
    versionCode: number;
    versionName: string;
    commitSha: string;
  };
  latest: RemoteApkRelease | null;
  error?: string;
}

const GITHUB_RELEASE_API =
  'https://api.github.com/repos/rehanalam7124517-netizen/REHAN-STUDY-RESOURCE/releases/tags/latest-apk';
const FALLBACK_APK_URL =
  'https://github.com/rehanalam7124517-netizen/REHAN-STUDY-RESOURCE/releases/download/latest-apk/StudySync-Duo.apk';
const FALLBACK_RELEASE_URL =
  'https://github.com/rehanalam7124517-netizen/REHAN-STUDY-RESOURCE/releases/tag/latest-apk';
const DISMISSED_KEY = 'studysync_dismissed_apk_version';

export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
  );
}

export function getInstalledAppVersion() {
  return {
    versionCode: typeof __APP_VERSION_CODE__ === 'number' ? __APP_VERSION_CODE__ : 0,
    versionName: typeof __APP_VERSION_NAME__ === 'string' ? __APP_VERSION_NAME__ : '1.0.0',
    commitSha: typeof __APP_COMMIT_SHA__ === 'string' ? __APP_COMMIT_SHA__ : '',
  };
}

export function isUpdateDismissed(versionCode: number): boolean {
  try {
    return Number(localStorage.getItem(DISMISSED_KEY) || 0) === versionCode;
  } catch {
    return false;
  }
}

export function dismissUpdateVersion(versionCode: number): void {
  try {
    localStorage.setItem(DISMISSED_KEY, String(versionCode));
  } catch {
    // ignore storage quota errors
  }
}

export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  const installed = getInstalledAppVersion();
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { hasUpdate: false, installed, latest: null, error: 'Offline — connect to check for updates.' };
  }

  try {
    const res = await fetch(GITHUB_RELEASE_API, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) {
      throw new Error(`GitHub returned ${res.status}`);
    }
    const data = (await res.json()) as {
      name?: string;
      body?: string;
      published_at?: string;
      html_url?: string;
      assets?: { name?: string; size?: number; updated_at?: string; browser_download_url?: string }[];
    };

    const apkAsset = data.assets?.find((a) => a.name?.endsWith('.apk')) || data.assets?.[0];
    let parsedMeta: Partial<RemoteApkRelease> | null = null;
    const markerMatch = data.body?.match(/<!--VERSION:(\{.*?\})-->/);
    if (markerMatch?.[1]) {
      try {
        parsedMeta = JSON.parse(markerMatch[1]) as Partial<RemoteApkRelease>;
      } catch {
        parsedMeta = null;
      }
    }

    const latest: RemoteApkRelease = {
      versionCode: Number(parsedMeta?.versionCode || 0),
      versionName: String(parsedMeta?.versionName || data.name || 'Latest'),
      commitSha: String(parsedMeta?.commitSha || ''),
      publishedAt: String(parsedMeta?.publishedAt || apkAsset?.updated_at || data.published_at || ''),
      sizeBytes: Number(parsedMeta?.sizeBytes || apkAsset?.size || 0),
      signedRelease: Boolean(parsedMeta?.signedRelease),
      downloadUrl: String(parsedMeta?.downloadUrl || apkAsset?.browser_download_url || FALLBACK_APK_URL),
      releaseUrl: String(parsedMeta?.releaseUrl || data.html_url || FALLBACK_RELEASE_URL),
    };

    const hasUpdate =
      latest.versionCode > 0 &&
      installed.versionCode > 0 &&
      latest.versionCode > installed.versionCode;

    return { hasUpdate, installed, latest };
  } catch (err) {
    return {
      hasUpdate: false,
      installed,
      latest: null,
      error: err instanceof Error ? err.message : 'Unable to check for updates.',
    };
  }
}

export function formatFileSizeMb(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
