import { extractYouTubeVideoId } from '../data/jeeDefaults';
import { isSafeHttpUrl } from './sharedLibraryService';

export interface AutoFilledLectureMeta {
  title?: string;
  chapterName?: string;
  subjectId?: string;
  durationMinutes?: number;
  durationSeconds?: number;
  authorName?: string;
  thumbnailUrl?: string;
  source: 'YOUTUBE' | 'DIRECT_URL' | 'LOCAL_VIDEO';
}

const NOISE_PATTERNS: RegExp[] = [
  /\b(physics\s*wallah|pw\s*(vidyapeeth|jee|neet|alakh|english)?|alakh\s*pandey|rajwant\s*sir|saleem\s*sir|pankaj\s*sir|amit\s*mahajan|sachin\s*sir|tarun\s*sir|ashish\s*sir|mohit\s*tyagi|competishun|unacademy(\s*jee)?|vedantu(\s*jee)?|allen(\s*digital)?|apni\s*kaksha|nv\s*sir|esaral|motion\s*education|aakash)\b/gi,
  /\b(jee\s*(main(s)?|advanced|adv|202\d)?|neet(\s*202\d)?|cbse|ncert|board(s)?|class\s*(9|10|11|12)(th)?|11th|12th|dropper|foundation|one\s*shot|full\s*chapter|complete\s*chapter|marathon|live(\s*now)?|manzil|arjuna|lakshya|prayas|yakeen|bounce\s*back|rank\s*booster|revision|pyq(s)?|in\s*\d+\s*(hour|hr|min)s?|hindi|english|hinglish)\b/gi,
  /#[a-zA-Z0-9_]+/g,
  /\[[^\]]*\]/g,
  /\([^)]*(jee|neet|202\d|class|pw|live|hindi|english|shot|lec|part)[^)]*\)/gi,
];

const SUBJECT_KEYWORDS: Array<{ id: string; keywords: RegExp }> = [
  {
    id: 'sub_physics',
    keywords:
      /\b(physics|kinematics|motion|projectile|newton|nlm|friction|work\s*energy|power|circular\s*motion|centre\s*of\s*mass|center\s*of\s*mass|com|momentum|collision|rotational|rotation|torque|moment\s*of\s*inertia|gravitation|shm|simple\s*harmonic|wave(s)?|sound|doppler|fluid(s)?|elasticity|surface\s*tension|viscosity|thermal|heat|calorimetry|ktg|thermodynamics|electrostatics|gauss|capacitor|capacitance|current\s*electricity|ohm|kirchhoff|magnetism|magnetic|emi|faraday|alternating\s*current|\bac\b|optics|ray\s*optics|wave\s*optics|lens|mirror|prism|modern\s*physics|photoelectric|bohr|nuclear|atom(s)?|semiconductor|logic\s*gate|unit(s)?\s*(and|&)?\s*dimension|vector(s)?|error\s*analysis)\b/i,
  },
  {
    id: 'sub_organic_chem',
    keywords:
      /\b(organic|goc|isomerism|hydrocarbon(s)?|alkane|alkene|alkyne|haloalkane|haloarene|alcohol|phenol|ether|aldehyde|ketone|carboxylic|amine(s)?|biomolecule(s)?|polymer(s)?|iupac|reaction\s*mechanism|sn1|sn2|aromatic|benzene)\b/i,
  },
  {
    id: 'sub_inorganic_chem',
    keywords:
      /\b(inorganic|periodic(\s*table)?|chemical\s*bonding|hybridization|vsepr|metallurgy|p[\s-]*block|d[\s-]*block|f[\s-]*block|s[\s-]*block|coordination(\s*compounds)?|salt\s*analysis)\b/i,
  },
  {
    id: 'sub_physical_chem',
    keywords:
      /\b(physical\s*chem|chemistry|chem|mole\s*concept|stoichiometry|atomic\s*structure|structure\s*of\s*atom|gaseous\s*state|states\s*of\s*matter|equilibrium|ionic\s*equilibrium|ph\b|buffer|redox|solutions|colligative|electrochemistry|nernst|chemical\s*kinetics|surface\s*chemistry|solid\s*state)\b/i,
  },
  {
    id: 'sub_maths',
    keywords:
      /\b(math(s|ematics)?|quadratic|sequence\s*(and|&)?\s*series|ap\b|gp\b|hp\b|binomial|permutation|combination|p\s*(&|and)\s*c|complex\s*number|matrices|matrix|determinant|trigonometry|trigonometric|inverse\s*trig|itf|straight\s*line|circle(s)?|conic|parabola|ellipse|hyperbola|limit(s)?|continuity|differentiability|differentiation|derivative(s)?|aod|application\s*of\s*derivative|integration|integral|definite\s*integration|indefinite\s*integration|differential\s*equation|area\s*under\s*curve|3d\s*geometry|probability|bayes|statistics|relation(s)?\s*(and|&)?\s*function|sets|logarithm|calculus|algebra|coordinate\s*geometry)\b/i,
  },
];

const KNOWN_CHAPTERS = [
  'Units and Dimensions',
  'Basic Maths',
  'Vectors',
  'Kinematics',
  'Motion in a Straight Line',
  'Motion in a Plane',
  'Projectile Motion',
  'Laws of Motion',
  'Friction',
  'Work Energy and Power',
  'Circular Motion',
  'Centre of Mass',
  'Rotational Motion',
  'Gravitation',
  'Mechanical Properties of Solids',
  'Fluid Mechanics',
  'Thermal Properties of Matter',
  'Thermodynamics',
  'Kinetic Theory of Gases',
  'Simple Harmonic Motion',
  'Waves',
  'Electrostatics',
  'Capacitance',
  'Current Electricity',
  'Moving Charges and Magnetism',
  'Magnetism and Matter',
  'Electromagnetic Induction',
  'Alternating Current',
  'Electromagnetic Waves',
  'Ray Optics',
  'Wave Optics',
  'Modern Physics',
  'Semiconductors',
  'Mole Concept',
  'Atomic Structure',
  'Periodic Table',
  'Chemical Bonding',
  'States of Matter',
  'Chemical Equilibrium',
  'Ionic Equilibrium',
  'Redox Reactions',
  'Solutions',
  'Electrochemistry',
  'Chemical Kinetics',
  'Coordination Compounds',
  'General Organic Chemistry',
  'GOC',
  'IUPAC Nomenclature',
  'Isomerism',
  'Hydrocarbons',
  'Haloalkanes and Haloarenes',
  'Alcohols Phenols and Ethers',
  'Aldehydes Ketones and Carboxylic Acids',
  'Amines',
  'Biomolecules',
  'Sets',
  'Relations and Functions',
  'Trigonometry',
  'Inverse Trigonometric Functions',
  'Quadratic Equations',
  'Complex Numbers',
  'Sequence and Series',
  'Binomial Theorem',
  'Permutations and Combinations',
  'Straight Lines',
  'Circles',
  'Parabola',
  'Ellipse',
  'Hyperbola',
  'Limits Continuity and Differentiability',
  'Differentiation',
  'Application of Derivatives',
  'Indefinite Integration',
  'Definite Integration',
  'Differential Equations',
  'Matrices',
  'Determinants',
  '3D Geometry',
  'Probability',
  'Statistics',
];

function cleanSegment(raw: string): string {
  let s = raw;
  for (const re of NOISE_PATTERNS) {
    s = s.replace(re, ' ');
  }
  s = s
    .replace(/\b(lecture|lec|part|ep|episode|class|day|ch|chapter)\s*[-:.#]?\s*\d+\b/gi, ' ')
    .replace(/\bL\s*[-:.#]?\s*\d+\b/g, ' ')
    .replace(/\s*[|/•—–·:]+\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[-–—:,.\s&|]+|[-–—:,.\s&|]+$/g, '')
    .trim();
  return s;
}

export function inferSubjectIdFromText(text: string): string | undefined {
  for (const entry of SUBJECT_KEYWORDS) {
    if (entry.keywords.test(text)) return entry.id;
  }
  return undefined;
}

export function inferChapterFromTitle(
  rawTitle: string,
  existingChapterTitles: string[] = []
): string | undefined {
  const lower = rawTitle.toLowerCase();

  // 1. Prefer an exact match against user's existing chapters (longest first)
  const sortedExisting = [...existingChapterTitles]
    .filter((t) => t && t.trim().length >= 3 && t.trim().toLowerCase() !== 'general' && t.trim().toLowerCase() !== 'shared')
    .sort((a, b) => b.length - a.length);
  for (const ch of sortedExisting) {
    if (lower.includes(ch.toLowerCase())) return ch;
  }

  // 2. Match well-known JEE chapter names (longest first so "Chemical Equilibrium" beats "Equilibrium")
  const sortedKnown = [...KNOWN_CHAPTERS].sort((a, b) => b.length - a.length);
  for (const ch of sortedKnown) {
    const escaped = ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    if (re.test(rawTitle)) return ch === 'GOC' ? 'General Organic Chemistry' : ch;
  }

  // 3. Fallback: pick the cleanest segment from title split by separators
  const parts = rawTitle
    .split(/\s*(?:\|\||[|•—–]| - | : )\s*/)
    .map(cleanSegment)
    .filter((p) => p.length >= 3 && p.length <= 55);

  if (parts.length > 0) {
    return parts[0].slice(0, 60);
  }

  const cleanedAll = cleanSegment(rawTitle);
  return cleanedAll.length >= 3 ? cleanedAll.slice(0, 60) : undefined;
}

export function humanizeFileName(rawName: string): string {
  try {
    rawName = decodeURIComponent(rawName);
  } catch {
    // ignore malformed URI escapes
  }
  const base = rawName.split('/').pop()?.split('?')[0].split('#')[0] || rawName;
  const noExt = base.replace(/\.(mp4|webm|mov|m4v|mkv|avi|ogg)$/i, '');
  const spaced = noExt.replace(/[_.-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!spaced) return 'Untitled Lecture';
  return spaced.replace(/\b[a-z]/g, (c) => c.toUpperCase()).slice(0, 120);
}

export function formatMinutesLabel(mins: number): string {
  if (!Number.isFinite(mins) || mins <= 0) return '';
  const rounded = Math.round(mins);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function formatExactSecondsLabel(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (s > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${m}m`;
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function loadYouTubeApiSafe(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.YT?.Player) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.getElementById('yt-iframe-api');
    if (!existing) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = () => {
        tag.remove();
        resolve(false);
      };
      document.head.appendChild(tag);
    }

    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.clearInterval(poll);
      window.clearTimeout(timeout);
      resolve(ok);
    };

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      finish(Boolean(window.YT?.Player));
    };

    const poll = window.setInterval(() => {
      if (window.YT?.Player) finish(true);
    }, 200);

    const timeout = window.setTimeout(() => finish(Boolean(window.YT?.Player)), 5500);
  });
}

async function probeYouTubeDurationSeconds(videoId: string): Promise<number | undefined> {
  const ready = await loadYouTubeApiSafe();
  const YTPlayer = window.YT?.Player;
  if (!ready || !YTPlayer || typeof document === 'undefined') return undefined;

  return new Promise((resolve) => {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-9999px';
    wrapper.style.top = '-9999px';
    wrapper.style.width = '1px';
    wrapper.style.height = '1px';
    wrapper.style.opacity = '0';
    wrapper.style.pointerEvents = 'none';
    const mount = document.createElement('div');
    wrapper.appendChild(mount);
    document.body.appendChild(wrapper);

    let settled = false;
    let instance: { getDuration: () => number; destroy: () => void } | null = null;

    const cleanup = (sec?: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      try {
        instance?.destroy();
      } catch {
        // ignore
      }
      wrapper.remove();
      resolve(sec && Number.isFinite(sec) && sec > 0 ? Math.round(sec) : undefined);
    };

    const timeout = window.setTimeout(() => cleanup(undefined), 5500);

    try {
      instance = new YTPlayer(mount, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        playerVars: {
          controls: 0,
          modestbranding: 1,
          playsinline: 1,
          ...(window.location.origin.startsWith('http') ? { origin: window.location.origin } : {}),
        },
        events: {
          onReady: (e) => {
            try {
              const target = e.target as {
                getDuration: () => number;
                getVideoData?: () => { video_id?: string };
              };
              const checkDur = () => {
                const vData = target.getVideoData?.();
                if (vData?.video_id && vData.video_id !== videoId) {
                  return undefined;
                }
                const dur = target.getDuration();
                // Sanity bound: ignore invalid or multi-day DVR windows
                if (Number.isFinite(dur) && dur > 0 && dur < 86400) {
                  return dur;
                }
                return undefined;
              };
              const dur = checkDur();
              if (dur) {
                cleanup(dur);
              } else {
                window.setTimeout(() => {
                  try {
                    cleanup(checkDur());
                  } catch {
                    cleanup(undefined);
                  }
                }, 400);
              }
            } catch {
              cleanup(undefined);
            }
          },
          onError: () => cleanup(undefined),
        },
      });
    } catch {
      cleanup(undefined);
    }
  });
}

export async function probeHtmlVideoDurationSeconds(src: string): Promise<number | undefined> {
  if (typeof document === 'undefined') return undefined;
  return new Promise((resolve) => {
    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.muted = true;
    vid.playsInline = true;

    let done = false;
    const finish = (sec?: number) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      vid.onloadedmetadata = null;
      vid.onerror = null;
      vid.removeAttribute('src');
      vid.load();
      resolve(sec && Number.isFinite(sec) && sec > 0 ? Math.round(sec) : undefined);
    };

    const timer = window.setTimeout(() => finish(undefined), 5000);
    vid.onloadedmetadata = () => finish(vid.duration);
    vid.onerror = () => finish(undefined);
    vid.src = src;
  });
}

export async function fetchYouTubeMetadata(
  rawUrl: string,
  existingChapterTitles: string[] = []
): Promise<AutoFilledLectureMeta | null> {
  const ytId = extractYouTubeVideoId(rawUrl);
  if (!ytId) return null;

  const watchUrl = `https://www.youtube.com/watch?v=${ytId}`;
  const thumbnailUrl = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;

  const oembedPromise = (async () => {
    const endpoints = [
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
    ];
    for (const ep of endpoints) {
      try {
        const resp = await fetchWithTimeout(ep, 5000);
        if (!resp.ok) continue;
        const data = (await resp.json()) as { title?: string; author_name?: string };
        if (data?.title && typeof data.title === 'string') {
          return {
            title: data.title.trim().slice(0, 180),
            authorName: typeof data.author_name === 'string' ? data.author_name.trim() : undefined,
          };
        }
      } catch {
        // try next endpoint
      }
    }
    return null;
  })();

  // Primary: server-side exact YouTube metadata (reads real lengthSeconds, immune to iframe quirks)
  const serverMetaPromise = (async () => {
    try {
      const resp = await fetchWithTimeout(`/api/youtube-meta?id=${encodeURIComponent(ytId)}`, 6500);
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        title?: string;
        authorName?: string;
        durationSeconds?: number;
        durationMinutes?: number;
        isLive?: boolean;
      };
      return data;
    } catch {
      return null;
    }
  })();

  const [serverMeta, oembed] = await Promise.all([serverMetaPromise, oembedPromise]);

  let durationSec =
    serverMeta?.durationSeconds && serverMeta.durationSeconds > 0 && serverMeta.durationSeconds < 86400
      ? Math.round(serverMeta.durationSeconds)
      : undefined;

  // Fallback to hidden IFrame probe ONLY if server could not read exact duration
  if (!durationSec && !serverMeta?.isLive) {
    durationSec = await probeYouTubeDurationSeconds(ytId);
  }

  const title = (oembed?.title || serverMeta?.title || '').trim() || undefined;
  const authorName = oembed?.authorName || serverMeta?.authorName || undefined;
  const chapterName = title ? inferChapterFromTitle(title, existingChapterTitles) : undefined;
  const subjectId = title
    ? inferSubjectIdFromText(`${title} ${authorName || ''}`)
    : undefined;
  const durationMinutes =
    durationSec && durationSec > 0
      ? Math.max(1, Math.min(1440, Math.round(durationSec / 60)))
      : undefined;

  return {
    source: 'YOUTUBE',
    title,
    chapterName,
    subjectId,
    durationSeconds: durationSec,
    durationMinutes,
    authorName,
    thumbnailUrl,
  };
}

export async function fetchDirectUrlMetadata(
  rawUrl: string,
  existingChapterTitles: string[] = []
): Promise<AutoFilledLectureMeta | null> {
  const trimmed = rawUrl.trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) return null;

  const title = humanizeFileName(trimmed);
  const chapterName = inferChapterFromTitle(title, existingChapterTitles);
  const subjectId = inferSubjectIdFromText(title);
  const durationSec = await probeHtmlVideoDurationSeconds(trimmed);
  const durationMinutes =
    durationSec && durationSec > 0 ? Math.max(1, Math.min(1440, Math.round(durationSec / 60))) : undefined;

  return {
    source: 'DIRECT_URL',
    title,
    chapterName,
    subjectId,
    durationSeconds: durationSec,
    durationMinutes,
  };
}

export async function readLocalVideoMetadata(
  file: File,
  existingChapterTitles: string[] = []
): Promise<AutoFilledLectureMeta> {
  const title = humanizeFileName(file.name);
  const chapterName = inferChapterFromTitle(title, existingChapterTitles);
  const subjectId = inferSubjectIdFromText(title);

  const objectUrl = URL.createObjectURL(file);
  let durationSec: number | undefined;
  try {
    durationSec = await probeHtmlVideoDurationSeconds(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  const durationMinutes =
    durationSec && durationSec > 0 ? Math.max(1, Math.min(1440, Math.round(durationSec / 60))) : undefined;

  return {
    source: 'LOCAL_VIDEO',
    title,
    chapterName,
    subjectId,
    durationSeconds: durationSec,
    durationMinutes,
  };
}
