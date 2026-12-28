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
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const SUBJECT_OPTIONS: SubjectOption[] = [
  { id: 'All Subjects', label: 'All', color: '#4F46E5', icon: Sparkles },
  { id: 'Physics', label: 'Physics', color: '#2563EB', icon: Atom },
  { id: 'Chemistry', label: 'Chem', color: '#0D9488', icon: FlaskConical },
  { id: 'Mathematics', label: 'Maths', color: '#6366F1', icon: Calculator },
  { id: 'Biology', label: 'Bio', color: '#059669', icon: Leaf },
];

const STARTER_PROMPTS = [
  {
    title: 'Torque & Angular Momentum',
    prompt: 'Rotational Motion me Torque aur Angular Momentum ko simple Hinglish me example ke sath samjha do.',
    subject: 'Physics',
    color: '#2563EB',
  },
  {
    title: 'Zero-Backlog Study Cycle',
    prompt: 'Pending lectures ko Full Lecture → Practice Sheet → Revision cycle me bina backlog ke kaise finish karu?',
    subject: 'All Subjects',
    color: '#4F46E5',
  },
  {
    title: 'SN1 vs SN2 Traps',
    prompt: 'SN1 aur SN2 reaction ka difference aur JEE ke common traps short bullets me batao.',
    subject: 'Chemistry',
    color: '#0D9488',
  },
  {
    title: 'King Property Trick',
    prompt: 'Definite Integration ke King Property wale questions jaldi kaise solve karein? 1 example do.',
    subject: 'Mathematics',
    color: '#6366F1',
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
          className="px-1.5 py-0.5 rounded-md text-[12px] font-mono bg-slate-500/12 dark:bg-slate-400/15 text-indigo-700 dark:text-indigo-300"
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
        <ul key={`ul-${keyIdx}`} className="space-y-1 pl-4 my-1.5 list-disc marker:text-indigo-500/75">
          {listItems}
        </ul>
      );
    } else {
      elements.push(
        <ol key={`ol-${keyIdx}`} className="space-y-1 pl-4 my-1.5 list-decimal marker:text-indigo-500/80 marker:font-semibold">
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
      elements.push(<hr key={`hr-${i}`} className="my-2.5 border-[var(--border-hairline)]" />);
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
          className={`font-display font-bold text-[var(--text-primary)] tracking-tight ${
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
        <li key={`li-${i}`} className="text-[13.5px] leading-relaxed text-[var(--text-primary)]/95">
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
        <li key={`oi-${i}`} className="text-[13.5px] leading-relaxed text-[var(--text-primary)]/95">
          {renderInlineText(olMatch[2], `ol-${i}`)}
        </li>
      );
      return;
    }

    flushList(i);
    elements.push(
      <p key={`p-${i}`} className="text-[13.5px] leading-[1.6] text-[var(--text-primary)]/95">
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
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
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
  }, [messages, sending]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 80;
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
    setError(null);
    setLastFailedText(null);
    setSending(true);
    setStreamingMsgId(aiMsgId);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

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
        setError('Empty response received. Please try again.');
        setLastFailedText(text);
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
        setLastFailedText(text);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setSending(false);
      setStreamingMsgId(null);
    }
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
    const cleanTitle = firstLine.replace(/^[#*\-\s•]+/, '').replace(/\*\*/g, '').slice(0, 64) || 'AI Tutor Note';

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
    setLastFailedText(null);
    try {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // ignore
    }
    toast('Chat cleared. Ready for a fresh doubt!', 'info');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Compact Full-Viewport Chat Workspace */}
      <div className="ss-card flex flex-col overflow-hidden border border-[var(--border-hairline)] shadow-sm h-[calc(100dvh-70px)] sm:h-[calc(100dvh-74px)] lg:h-[calc(100dvh-78px)] max-h-[960px]">
        {/* Subtle Accent Hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full shrink-0 bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#0D9488]"
        />

        {/* Ultra-Compact Single-Strip Toolbar (saves vertical space) */}
        <div className="shrink-0 px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            {/* Left identity */}
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white shadow-xs shrink-0"
                style={{
                  background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 60%, #0D9488 100%)',
                }}
              >
                <Sparkles size={14} />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-[13.5px] font-bold text-[var(--text-primary)] truncate">
                  AI Tutor
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      sending ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                    }`}
                  />
                  {sending ? 'Replying…' : 'Fast'}
                </span>
              </div>
            </div>

            {/* Desktop inline subject selector */}
            <div className="hidden md:flex items-center gap-1 p-0.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              {SUBJECT_OPTIONS.map((sub) => {
                const Icon = sub.icon;
                const active = selectedSubject === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubject(sub.id)}
                    className={`h-6.5 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition whitespace-nowrap ${
                      active
                        ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    style={active ? { color: sub.color } : undefined}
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
                  className="h-7 px-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-rose-500/18 transition"
                >
                  <Square size={10} className="fill-current" />
                  Stop
                </button>
              )}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  aria-label="Clear chat"
                  title="Clear chat"
                  className="w-7 h-7 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 text-[var(--text-muted)] flex items-center justify-center transition"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Mobile slim scrollable subject selector */}
          <div className="md:hidden flex items-center gap-1 overflow-x-auto no-scrollbar pt-2 -mx-0.5 px-0.5">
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
                      ? 'bg-[var(--surface-card)] shadow-xs border-indigo-500/40 text-[var(--text-primary)]'
                      : 'bg-[var(--surface-subtle)]/70 border-transparent text-[var(--text-muted)]'
                  }`}
                  style={active ? { color: sub.color, borderColor: `color-mix(in srgb, ${sub.color} 45%, transparent)` } : undefined}
                >
                  <Icon size={11} />
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Messages Viewport */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3.5 sm:py-4 space-y-3.5 bg-[var(--surface-canvas)]/35"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center max-w-xl mx-auto py-3 space-y-4">
              <div className="text-center space-y-1.5">
                <div
                  className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center text-white shadow-sm"
                  style={{
                    background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 55%, #0D9488 100%)',
                  }}
                >
                  <Bot size={20} />
                </div>
                <h2 className="font-display text-[17px] sm:text-[18.5px] font-bold text-[var(--text-primary)] tracking-tight">
                  Ask any JEE / NEET doubt
                </h2>
                <p className="text-[12px] text-[var(--text-muted)] max-w-sm mx-auto leading-snug">
                  Fast, structured answers in Hinglish or English. Pick a prompt below or type your question.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => void sendMessage(item.prompt, item.subject)}
                    className="group rounded-xl p-3 border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-indigo-500/40 hover:shadow-xs transition text-left space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: item.color }}
                      >
                        {item.subject}
                      </span>
                      <Sparkles
                        size={11}
                        className="opacity-35 group-hover:opacity-100 transition"
                        style={{ color: item.color }}
                      />
                    </div>
                    <div className="text-[12.5px] font-semibold text-[var(--text-primary)] leading-tight">
                      {item.title}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-snug">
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
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-white shadow-xs"
                      style={{
                        background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 60%, #0D9488 100%)',
                      }}
                    >
                      {isLiveStreaming && !msg.text ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Bot size={14} />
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
                        className="rounded-2xl rounded-br-sm px-3.5 py-2 text-[13.5px] leading-relaxed text-white whitespace-pre-wrap break-words shadow-xs"
                        style={{
                          background: `linear-gradient(135deg, ${activeSubMeta.color} 0%, #3730A3 100%)`,
                        }}
                      >
                        {msg.text}
                      </div>
                    ) : (
                      <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-[var(--surface-card)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                        {msg.text ? (
                          <FormattedAiText text={msg.text} streaming={isLiveStreaming} />
                        ) : (
                          <div className="inline-flex items-center gap-2 text-[12px] text-[var(--text-muted)] py-0.5">
                            <span>Thinking</span>
                            <span className="inline-flex gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce"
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
                      <div className="flex items-center gap-2.5 px-1 text-[10.5px] text-[var(--text-muted)]">
                        <span className="tabular-nums">{formatMessageTime(msg.createdAt)}</span>
                        {!isUser && msg.text && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg.id, msg.text)}
                              className="inline-flex items-center gap-1 font-medium hover:text-[var(--text-primary)] transition"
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
                              className="inline-flex items-center gap-1 font-medium hover:text-indigo-600 dark:hover:text-indigo-400 transition disabled:text-emerald-600"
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
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle size={14} className="shrink-0" />
                <span className="break-words">{error}</span>
              </div>
              {lastFailedText && (
                <button
                  type="button"
                  onClick={() => void sendMessage(lastFailedText)}
                  className="ss-btn-secondary h-7 px-2.5 text-[11px] inline-flex items-center gap-1 shrink-0"
                >
                  <RefreshCw size={11.5} /> Retry
                </button>
              )}
            </div>
          )}
        </div>

        {/* Compact Pinned Composer */}
        <form
          onSubmit={handleSubmit}
          className="shrink-0 px-2.5 sm:px-4 py-2 sm:py-2.5 border-t border-[var(--border-hairline)] bg-[var(--surface-card)]"
        >
          <div className="flex items-end gap-2 rounded-xl border border-slate-300/90 dark:border-slate-700 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 bg-[var(--surface-canvas)]/70 p-1.5 pl-3 transition">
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
              placeholder={`Message ${selectedSubject === 'All Subjects' ? 'AI Tutor' : selectedSubject}…`}
              className="flex-1 min-w-0 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none resize-none max-h-[116px] leading-snug py-1.5"
            />
            {sending ? (
              <button
                type="button"
                onClick={stopGeneration}
                aria-label="Stop generating"
                className="w-9 h-9 rounded-lg bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 shadow-xs transition active:scale-95"
              >
                <Square size={13} className="fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="w-9 h-9 rounded-lg text-white flex items-center justify-center shrink-0 shadow-xs transition active:scale-95 disabled:opacity-40"
                style={{
                  background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 60%, #0D9488 100%)',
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
