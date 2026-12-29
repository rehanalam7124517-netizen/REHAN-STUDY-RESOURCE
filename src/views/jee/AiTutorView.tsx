import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  BookPlus,
  Bot,
  Calculator,
  Check,
  Copy,
  FlaskConical,
  Leaf,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTodayStr } from '../../data/jeeDefaults';
import { saveNote } from '../../services/jeeStore';
import { streamAiChat, type AiChatMessage } from '../../services/aiStudyService';

const CHAT_STORAGE_KEY = 'studysync_ai_tutor_chat_v1';

interface SubjectOption {
  id: string;
  label: string;
  color: string;
  tint: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const SUBJECT_OPTIONS: SubjectOption[] = [
  { id: 'All Subjects', label: 'All', color: '#6366F1', tint: 'rgba(99,102,241,0.16)', icon: Sparkles },
  { id: 'Physics', label: 'Physics', color: '#2563EB', tint: 'rgba(37,99,235,0.16)', icon: Atom },
  { id: 'Chemistry', label: 'Chem', color: '#0D9488', tint: 'rgba(13,148,136,0.16)', icon: FlaskConical },
  { id: 'Mathematics', label: 'Maths', color: '#7C3AED', tint: 'rgba(124,58,237,0.16)', icon: Calculator },
  { id: 'Biology', label: 'Bio', color: '#059669', tint: 'rgba(5,150,105,0.16)', icon: Leaf },
];

const STARTER_PROMPTS = [
  {
    title: 'Torque & Angular Momentum',
    prompt: 'Rotational Motion me Torque aur Angular Momentum ko simple Hinglish me example ke sath samjha do.',
    subject: 'Physics',
    color: '#2563EB',
    glow: 'from-blue-500/18 via-sky-500/8 to-transparent',
    border: 'border-blue-400/35 hover:border-blue-500/60',
  },
  {
    title: 'Zero-Backlog Study Cycle',
    prompt: 'Pending lectures ko Full Lecture → Practice Sheet → Revision cycle me bina backlog ke kaise finish karu?',
    subject: 'All Subjects',
    color: '#6366F1',
    glow: 'from-indigo-500/18 via-violet-500/8 to-transparent',
    border: 'border-indigo-400/35 hover:border-indigo-500/60',
  },
  {
    title: 'SN1 vs SN2 Traps',
    prompt: 'SN1 aur SN2 reaction ka difference aur JEE ke common traps short bullets me batao.',
    subject: 'Chemistry',
    color: '#0D9488',
    glow: 'from-teal-500/18 via-emerald-500/8 to-transparent',
    border: 'border-teal-400/35 hover:border-teal-500/60',
  },
  {
    title: 'King Property Trick',
    prompt: 'Definite Integration ke King Property wale questions jaldi kaise solve karein? 1 example do.',
    subject: 'Mathematics',
    color: '#7C3AED',
    glow: 'from-violet-500/18 via-purple-500/8 to-transparent',
    border: 'border-violet-400/35 hover:border-violet-500/60',
  },
];

function loadChatHistory(): AiChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is AiChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as AiChatMessage).role === 'user' || (m as AiChatMessage).role === 'model') &&
          typeof (m as AiChatMessage).text === 'string' &&
          typeof (m as AiChatMessage).id === 'string'
      )
      .slice(-40);
  } catch {
    return [];
  }
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

/** Safe inline formatter for **bold** and `code` tokens without raw HTML injection. */
function renderInlineText(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="px-1.5 py-0.5 rounded-md text-[12px] font-mono bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 border border-indigo-400/20"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

/** Crisp structured formatter for AI replies (headings, bullets, numbered lists, dividers). */
const FormattedAiText: React.FC<{ text: string; streaming?: boolean }> = ({ text, streaming }) => {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const flushList = (keyIdx: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === 'ul') {
      elements.push(
        <ul key={`ul-${keyIdx}`} className="space-y-1 pl-4 my-1.5 list-disc marker:text-indigo-500">
          {listItems}
        </ul>
      );
    } else {
      elements.push(
        <ol key={`ol-${keyIdx}`} className="space-y-1 pl-4 my-1.5 list-decimal marker:text-indigo-500 marker:font-semibold">
          {listItems}
        </ol>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, i) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(i);
      return;
    }

    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flushList(i);
      elements.push(<hr key={`hr-${i}`} className="my-2.5 border-indigo-400/20" />);
      return;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushList(i);
      const level = headingMatch[1].length;
      const content = headingMatch[2].replace(/\*\*/g, '');
      elements.push(
        <div
          key={`h-${i}`}
          className={`font-display font-bold text-indigo-700 dark:text-indigo-300 tracking-tight ${
            i > 0 ? 'mt-2.5' : ''
          } ${level <= 2 ? 'text-[14.5px]' : 'text-[13.5px]'}`}
        >
          {content}
        </div>
      );
      return;
    }

    const ulMatch = line.match(/^[-•*]\s+(.+)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        flushList(i);
        listType = 'ul';
      }
      listItems.push(
        <li key={`li-${i}`} className="text-[13.5px] leading-relaxed text-[var(--text-primary)]">
          {renderInlineText(ulMatch[1], `ul-${i}`)}
        </li>
      );
      return;
    }

    const olMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        flushList(i);
        listType = 'ol';
      }
      listItems.push(
        <li key={`oi-${i}`} className="text-[13.5px] leading-relaxed text-[var(--text-primary)]">
          {renderInlineText(olMatch[2], `ol-${i}`)}
        </li>
      );
      return;
    }

    flushList(i);
    elements.push(
      <p key={`p-${i}`} className="text-[13.5px] leading-[1.6] text-[var(--text-primary)]">
        {renderInlineText(line, `p-${i}`)}
      </p>
    );
  });

  flushList(lines.length);

  return (
    <div className="space-y-1.5 break-words">
      {elements}
      {streaming && (
        <span
          aria-hidden="true"
          className="inline-block w-[6px] h-[14px] rounded-[2px] bg-indigo-500 animate-pulse align-middle ml-1"
        />
      )}
    </div>
  );
};

export const AiTutorView: React.FC = () => {
  const { snapshot, toast } = useApp();
  const [messages, setMessages] = useState<AiChatMessage[]>(loadChatHistory);
  const [selectedSubject, setSelectedSubject] = useState<string>('All Subjects');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canRetryLast, setCanRetryLast] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedNoteIds, setSavedNoteIds] = useState<Record<string, boolean>>({});

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !shouldAutoScrollRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, sending, error]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 90;
  };

  const activeSubMeta =
    SUBJECT_OPTIONS.find((s) => s.id === selectedSubject) || SUBJECT_OPTIONS[0];

  const studentContext = useMemo(() => {
    const today = getTodayStr();
    const pendingLec = snapshot.lectures.filter((l) => l.status !== 'COMPLETED').length;
    const dueRev = snapshot.revisionTasks.filter((r) => !r.completed && r.dueDate <= today).length;
    const openMist = snapshot.mistakeLogs.filter((m) => !m.resolved).length;
    return `Pending lectures: ${pendingLec}, Due revisions: ${dueRev}, Open mistakes: ${openMist}. Study preference: complete Full Lecture -> Practice Sheet -> Revision per lecture.`;
  }, [snapshot.lectures, snapshot.mistakeLogs, snapshot.revisionTasks]);

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
    setStreamingMsgId(null);
  };

  const runStreamForHistory = async (
    historyForApi: Array<{ role: 'user' | 'model'; text: string }>,
    subjectToUse: string,
    aiMsgId: string
  ) => {
    setError(null);
    setCanRetryLast(false);
    setSending(true);
    setStreamingMsgId(aiMsgId);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const fullReply = await streamAiChat(
        {
          messages: historyForApi,
          subject: subjectToUse,
          examYear: snapshot.userSettings?.targetExamYear || 2028,
          studentContext,
        },
        {
          signal: controller.signal,
          onDelta: (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, text: m.text + chunk } : m))
            );
          },
        }
      );

      if (!fullReply.trim()) {
        setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
        setError('Empty response received. Please tap Retry.');
        setCanRetryLast(true);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.filter((m) => (m.id === aiMsgId ? m.text.trim().length > 0 : true))
        );
      } else {
        setMessages((prev) =>
          prev.filter((m) => (m.id === aiMsgId ? m.text.trim().length > 0 : true))
        );
        setError(err instanceof Error ? err.message : 'Unable to reach AI Tutor right now.');
        setCanRetryLast(true);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setSending(false);
      setStreamingMsgId(null);
    }
  };

  const sendMessage = async (textRaw: string, subjectOverride?: string) => {
    const text = textRaw.trim();
    if (!text || sending) return;

    const subjectToUse = subjectOverride || selectedSubject;
    if (subjectOverride && subjectOverride !== selectedSubject) {
      setSelectedSubject(subjectOverride);
    }

    const userMsg: AiChatMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };

    const aiMsgId = `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const placeholderAiMsg: AiChatMessage = {
      id: aiMsgId,
      role: 'model',
      text: '',
      createdAt: new Date().toISOString(),
    };

    const historyForApi = [...messages, userMsg]
      .filter((m) => m.text.trim().length > 0)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    shouldAutoScrollRef.current = true;
    setMessages((prev) => [...prev, userMsg, placeholderAiMsg]);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    await runStreamForHistory(historyForApi, subjectToUse, aiMsgId);
  };

  /** Retries the existing last user message WITHOUT creating a duplicate bubble! */
  const retryLastMessage = async () => {
    if (sending) return;
    const lastUserIndex = [...messages].map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) return;

    const historyBase = messages
      .slice(0, lastUserIndex + 1)
      .filter((m) => m.text.trim().length > 0);
    const historyForApi = historyBase
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    const aiMsgId = `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const placeholderAiMsg: AiChatMessage = {
      id: aiMsgId,
      role: 'model',
      text: '',
      createdAt: new Date().toISOString(),
    };

    shouldAutoScrollRef.current = true;
    setMessages((prev) => [...prev.slice(0, lastUserIndex + 1), placeholderAiMsg]);

    await runStreamForHistory(historyForApi, selectedSubject, aiMsgId);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handleSaveReplyToNotes = async (msg: AiChatMessage) => {
    if (savedNoteIds[msg.id] || !msg.text.trim()) return;
    const subObj = snapshot.subjects.find((s) =>
      selectedSubject === 'All Subjects'
        ? true
        : s.name.toLowerCase().includes(selectedSubject.toLowerCase().slice(0, 4))
    );
    const firstLine = msg.text.split('\n').find((l) => l.trim().length > 0) || 'AI Tutor Note';
    const cleanTitle =
      firstLine.replace(/^[#*\-\s•]+/, '').replace(/\*\*/g, '').slice(0, 64) || 'AI Tutor Note';

    await saveNote({
      subjectId: subObj?.id || snapshot.subjects[0]?.id || 'sub_physics',
      title: `AI: ${cleanTitle}`,
      content: msg.text,
      noteType: 'IMPORTANT',
      isPinned: false,
      markedForRevision: true,
    });
    setSavedNoteIds((prev) => ({ ...prev, [msg.id]: true }));
    toast('Saved AI explanation to your Notes!', 'success');
  };

  const handleClearChat = () => {
    stopGeneration();
    setMessages([]);
    setError(null);
    setCanRetryLast(false);
    try {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // ignore
    }
    toast('Chat cleared. Ready for a fresh doubt!', 'info');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Translucent Frosted Aurora Chat Shell — blends with the wallpaper, zero flat white box */}
      <div
        className="relative flex flex-col overflow-hidden rounded-[22px] border border-indigo-400/30 dark:border-indigo-400/22 shadow-[0_12px_36px_rgba(79,70,229,0.12)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.45)] h-[calc(100dvh-70px)] sm:h-[calc(100dvh-74px)] lg:h-[calc(100dvh-78px)] max-h-[960px] bg-gradient-to-br from-indigo-500/[0.11] via-violet-500/[0.06] to-teal-500/[0.11] dark:from-indigo-950/70 dark:via-slate-900/72 dark:to-teal-950/60 backdrop-blur-xl"
      >
        {/* Subtle decorative corner glow orbs (non-blocking) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-52 h-52 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-teal-500/16 blur-3xl"
        />

        {/* Top Luminous Gradient Edge */}
        <div
          aria-hidden="true"
          className="relative z-10 h-[2.5px] w-full shrink-0 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
        />

        {/* Compact Frosted Single-Strip Header */}
        <div className="relative z-10 shrink-0 px-3 py-2 border-b border-indigo-400/20 dark:border-indigo-300/12 bg-gradient-to-r from-indigo-500/[0.10] via-purple-500/[0.06] to-teal-500/[0.10] dark:from-slate-900/55 dark:via-indigo-950/45 dark:to-slate-900/55 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            {/* Left identity */}
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              <div
                className="w-7 h-7 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0 ring-1 ring-white/30"
                style={{
                  background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #0D9488 100%)',
                }}
              >
                <Sparkles size={13.5} />
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-display text-[13.5px] font-bold text-[var(--text-primary)] truncate">
                  AI Tutor
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold border whitespace-nowrap ${
                    sending
                      ? 'bg-amber-500/15 border-amber-400/35 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  <Zap size={9} className={sending ? 'animate-pulse' : ''} />
                  {sending ? 'Live' : 'Fast'}
                </span>
              </div>
            </div>

            {/* Desktop inline subject selector */}
            <div className="hidden md:flex items-center gap-1 p-0.5 rounded-xl bg-indigo-500/[0.09] dark:bg-white/[0.06] border border-indigo-400/20">
              {SUBJECT_OPTIONS.map((sub) => {
                const Icon = sub.icon;
                const active = selectedSubject === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubject(sub.id)}
                    className={`h-6.5 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition whitespace-nowrap ${
                      active
                        ? 'text-white shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/25 dark:hover:bg-white/10'
                    }`}
                    style={
                      active
                        ? { background: `linear-gradient(135deg, ${sub.color} 0%, #4F46E5 100%)` }
                        : undefined
                    }
                  >
                    <Icon size={11.5} />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              {sending && (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="h-7 px-2.5 rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-rose-500/25 transition"
                >
                  <Square size={9.5} className="fill-current" />
                  Stop
                </button>
              )}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  aria-label="Clear chat"
                  title="Clear chat"
                  className="w-7 h-7 rounded-lg border border-indigo-400/25 bg-indigo-500/[0.08] dark:bg-white/[0.06] hover:bg-rose-500/18 hover:text-rose-600 dark:hover:text-rose-300 hover:border-rose-400/40 text-[var(--text-secondary)] flex items-center justify-center transition"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Mobile slim scrollable subject selector */}
          <div className="md:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 -mx-0.5 px-0.5">
            {SUBJECT_OPTIONS.map((sub) => {
              const Icon = sub.icon;
              const active = selectedSubject === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubject(sub.id)}
                  className={`h-6.5 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 border transition whitespace-nowrap ${
                    active
                      ? 'text-white border-transparent shadow-sm'
                      : 'bg-indigo-500/[0.08] dark:bg-white/[0.06] border-indigo-400/20 text-[var(--text-secondary)]'
                  }`}
                  style={
                    active
                      ? { background: `linear-gradient(135deg, ${sub.color} 0%, #4F46E5 100%)` }
                      : undefined
                  }
                >
                  <Icon size={11} />
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Transparent Scrollable Messages Area (wallpaper subtly visible behind!) */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3.5 sm:py-4 space-y-3.5"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center max-w-xl mx-auto py-3 space-y-4">
              <div className="text-center space-y-2">
                <div
                  className="w-12 h-12 mx-auto rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 ring-2 ring-white/30"
                  style={{
                    background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #0D9488 100%)',
                  }}
                >
                  <Bot size={23} />
                </div>
                <h2 className="font-display text-[18px] sm:text-[20px] font-extrabold bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-600 dark:from-blue-300 dark:via-indigo-300 dark:to-teal-300 bg-clip-text text-transparent tracking-tight">
                  Kya doubt discuss karein aaj?
                </h2>
                <p className="text-[12px] text-[var(--text-secondary)] max-w-sm mx-auto leading-snug">
                  Instant structured answers in Hinglish or English. Pick a topic below or type your question.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => void sendMessage(item.prompt, item.subject)}
                    className={`group relative overflow-hidden rounded-2xl p-3.5 border backdrop-blur-md bg-gradient-to-br ${item.glow} ${item.border} bg-indigo-50/35 dark:bg-slate-900/45 hover:shadow-md transition-all active:scale-[0.985] text-left space-y-1`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ color: item.color }}
                      >
                        {item.subject}
                      </span>
                      <Sparkles
                        size={12}
                        className="opacity-50 group-hover:opacity-100 group-hover:rotate-12 transition"
                        style={{ color: item.color }}
                      />
                    </div>
                    <div className="font-display text-[13px] font-bold text-[var(--text-primary)] leading-tight">
                      {item.title}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 leading-snug">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isLiveStreaming = streamingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div
                      className="w-7.5 h-7.5 rounded-xl flex items-center justify-center shrink-0 mt-0.5 text-white shadow-md shadow-indigo-500/20 ring-1 ring-white/25"
                      style={{
                        background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 60%, #0D9488 100%)',
                      }}
                    >
                      {isLiveStreaming && !msg.text ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Bot size={15} />
                      )}
                    </div>
                  )}

                  <div
                    className={`max-w-[90%] sm:max-w-[82%] space-y-1 ${
                      isUser ? 'flex flex-col items-end' : 'flex-1 min-w-0 max-w-[90%] sm:max-w-[84%]'
                    }`}
                  >
                    {isUser ? (
                      <div
                        className="rounded-2xl rounded-br-sm px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white whitespace-pre-wrap break-words shadow-md shadow-indigo-500/20 ring-1 ring-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${activeSubMeta.color} 0%, #4F46E5 55%, #7C3AED 100%)`,
                        }}
                      >
                        {msg.text}
                      </div>
                    ) : (
                      <div className="relative overflow-hidden rounded-2xl rounded-tl-sm px-3.5 py-2.5 pl-4 backdrop-blur-md bg-gradient-to-br from-indigo-100/65 via-purple-50/50 to-teal-100/55 dark:from-indigo-950/65 dark:via-slate-900/60 dark:to-teal-950/55 border border-indigo-300/45 dark:border-indigo-400/25 shadow-sm">
                        {/* Subtle vertical accent bar */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
                        />
                        {msg.text ? (
                          <FormattedAiText text={msg.text} streaming={isLiveStreaming} />
                        ) : (
                          <div className="inline-flex items-center gap-2 text-[12px] font-medium text-indigo-700 dark:text-indigo-300 py-0.5">
                            <span>Instant reply aa raha hai</span>
                            <span className="inline-flex gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce"
                                style={{ animationDelay: '0.1s' }}
                              />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-bounce"
                                style={{ animationDelay: '0.2s' }}
                              />
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Subtle metadata & actions */}
                    {(!isLiveStreaming || isUser) && (
                      <div className="flex items-center gap-2.5 px-1 text-[10.5px] text-[var(--text-secondary)]">
                        <span className="tabular-nums opacity-80">{formatMessageTime(msg.createdAt)}</span>
                        {!isUser && msg.text && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg.id, msg.text)}
                              className="inline-flex items-center gap-1 font-semibold hover:text-indigo-600 dark:hover:text-indigo-300 transition"
                            >
                              {copiedId === msg.id ? (
                                <Check size={11} className="text-emerald-600" />
                              ) : (
                                <Copy size={11} />
                              )}
                              {copiedId === msg.id ? 'Copied' : 'Copy'}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(savedNoteIds[msg.id])}
                              onClick={() => void handleSaveReplyToNotes(msg)}
                              className="inline-flex items-center gap-1 font-semibold hover:text-teal-600 dark:hover:text-teal-300 transition disabled:text-emerald-600"
                            >
                              {savedNoteIds[msg.id] ? (
                                <Check size={11} />
                              ) : (
                                <BookPlus size={11} />
                              )}
                              {savedNoteIds[msg.id] ? 'Saved' : 'Save Note'}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {error && (
            <div className="rounded-2xl border border-rose-400/45 bg-rose-500/14 backdrop-blur-md p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-rose-800 dark:text-rose-200 shadow-sm">
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle size={15} className="shrink-0 mt-0.5 text-rose-600 dark:text-rose-300" />
                <span className="break-words leading-snug font-medium">{error}</span>
              </div>
              {canRetryLast && (
                <button
                  type="button"
                  onClick={() => void retryLastMessage()}
                  className="self-end sm:self-center h-7.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 shadow-xs transition active:scale-95"
                >
                  <RefreshCw size={12} /> Retry
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sleek Frosted Tinted Bottom Composer */}
        <form
          onSubmit={handleSubmit}
          className="relative z-10 shrink-0 px-2.5 sm:px-4 py-2 sm:py-2.5 border-t border-indigo-400/20 dark:border-indigo-300/12 bg-gradient-to-r from-indigo-500/[0.10] via-purple-500/[0.06] to-teal-500/[0.10] dark:from-slate-900/55 dark:via-indigo-950/45 dark:to-slate-900/55 backdrop-blur-md"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-indigo-400/35 dark:border-indigo-300/25 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/25 bg-indigo-50/45 dark:bg-slate-900/60 backdrop-blur-sm p-1.5 pl-3.5 transition shadow-xs">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(116, e.target.scrollHeight)}px`;
              }}
              onKeyDown={handleKeyDown}
              placeholder={`Ask ${selectedSubject === 'All Subjects' ? 'any JEE/NEET doubt' : selectedSubject}…`}
              className="flex-1 min-w-0 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none resize-none max-h-[116px] leading-snug py-1.5"
            />
            {sending ? (
              <button
                type="button"
                onClick={stopGeneration}
                aria-label="Stop generating"
                className="w-9 h-9 rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 shadow-md transition active:scale-95"
              >
                <Square size={13} className="fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/25 transition active:scale-95 disabled:opacity-40"
                style={{
                  background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #0D9488 100%)',
                }}
              >
                <Send size={15} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
