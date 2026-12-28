import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  BookOpen,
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
  Trash2,
  Wand2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTodayStr } from '../../data/jeeDefaults';
import { saveNote } from '../../services/jeeStore';
import { requestAiChat, type AiChatMessage } from '../../services/aiStudyService';

const CHAT_STORAGE_KEY = 'studysync_ai_tutor_chat_v1';

interface SubjectOption {
  id: string;
  label: string;
  color: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const SUBJECT_OPTIONS: SubjectOption[] = [
  { id: 'All Subjects', label: 'All', color: '#7C3AED', icon: Sparkles },
  { id: 'Physics', label: 'Physics', color: '#2563EB', icon: Atom },
  { id: 'Chemistry', label: 'Chemistry', color: '#0D9488', icon: FlaskConical },
  { id: 'Mathematics', label: 'Maths', color: '#4F46E5', icon: Calculator },
  { id: 'Biology', label: 'Biology', color: '#059669', icon: Leaf },
];

const STARTER_PROMPTS = [
  {
    title: 'Explain a tough concept',
    prompt: 'Rotational Motion me Torque aur Angular Momentum ko simple Hinglish me example ke sath samjha do.',
    subject: 'Physics',
    color: '#2563EB',
  },
  {
    title: 'Complete study cycle strategy',
    prompt: 'Mere pending lectures ko Full Lecture → Practice Sheet → Revision cycle me bina backlog ke kaise complete karu?',
    subject: 'All Subjects',
    color: '#7C3AED',
  },
  {
    title: 'Organic mechanism trick',
    prompt: 'SN1 aur SN2 reaction me difference aur JEE ke common traps short bullet points me batao.',
    subject: 'Chemistry',
    color: '#0D9488',
  },
  {
    title: 'Calculus problem approach',
    prompt: 'Definite Integration ke King Property wale questions jaldi kaise solve karein? 1 quick example do.',
    subject: 'Mathematics',
    color: '#4F46E5',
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

export const AiTutorView: React.FC = () => {
  const { snapshot, toast } = useApp();
  const [messages, setMessages] = useState<AiChatMessage[]>(loadChatHistory);
  const [selectedSubject, setSelectedSubject] = useState<string>('All Subjects');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedNoteIds, setSavedNoteIds] = useState<Record<string, boolean>>({});

  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const activeSubMeta =
    SUBJECT_OPTIONS.find((s) => s.id === selectedSubject) || SUBJECT_OPTIONS[0];

  const studentContext = useMemo(() => {
    const today = getTodayStr();
    const pendingLec = snapshot.lectures.filter((l) => l.status !== 'COMPLETED').length;
    const dueRev = snapshot.revisionTasks.filter((r) => !r.completed && r.dueDate <= today).length;
    const openMist = snapshot.mistakeLogs.filter((m) => !m.resolved).length;
    return `Pending lectures: ${pendingLec}, Due revisions: ${dueRev}, Open mistakes: ${openMist}. Study preference: always complete Full Lecture -> Practice Sheet -> Revision per lecture.`;
  }, [snapshot.lectures, snapshot.mistakeLogs, snapshot.revisionTasks]);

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

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLastFailedText(null);
    setSending(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const res = await requestAiChat({
        messages: nextHistory.slice(-14).map((m) => ({ role: m.role, text: m.text })),
        subject: subjectToUse,
        examYear: snapshot.userSettings?.targetExamYear || 2028,
        studentContext,
      });

      const aiMsg: AiChatMessage = {
        id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'model',
        text: res.reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Tutor right now.');
      setLastFailedText(text);
    } finally {
      setSending(false);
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
    if (savedNoteIds[msg.id]) return;
    const subObj = snapshot.subjects.find((s) =>
      selectedSubject === 'All Subjects'
        ? true
        : s.name.toLowerCase().includes(selectedSubject.toLowerCase().slice(0, 4))
    );
    const firstLine = msg.text.split('\n').find((l) => l.trim().length > 0) || 'AI Tutor Note';
    const cleanTitle = firstLine.replace(/^[#*\-\s•]+/, '').slice(0, 64) || 'AI Tutor Note';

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
    <div className="space-y-4">
      {/* Decorated Cosmic Hero Banner */}
      <div
        className="relative overflow-hidden rounded-[22px] p-4 sm:p-6 text-white shadow-lg border border-white/20"
        style={{
          background:
            'linear-gradient(135deg, #312E81 0%, #5B21B6 38%, #6D28D9 68%, #0D9488 100%)',
        }}
      >
        {/* Top shimmer line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/80 to-transparent"
        />
        {/* Decorative SVG orbits & sparkles */}
        <svg
          aria-hidden="true"
          viewBox="0 0 280 140"
          className="pointer-events-none select-none absolute right-0 top-0 h-full w-auto opacity-30"
        >
          <circle
            cx="215"
            cy="70"
            r="52"
            fill="none"
            stroke="white"
            strokeWidth="1.2"
            strokeDasharray="4 6"
            className="ss-spin-slow"
          />
          <ellipse
            cx="215"
            cy="70"
            rx="78"
            ry="24"
            fill="none"
            stroke="white"
            strokeWidth="1.2"
            transform="rotate(-18 215 70)"
          />
          <circle cx="242" cy="30" r="3.5" fill="#FDE68A" className="ss-twinkle" />
          <path
            d="M150 28l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z"
            fill="#BAE6FD"
            className="ss-spark-drift"
          />
          <circle cx="172" cy="108" r="2.8" fill="#FBCFE8" className="ss-twinkle" />
        </svg>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/18 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0 shadow-md">
              <Sparkles size={22} className="text-[#FDE68A]" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-[20px] sm:text-[23px] font-bold tracking-tight leading-none">
                  AI Study Tutor
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/18 border border-white/25 text-[#FDE68A]">
                  JEE {snapshot.userSettings?.targetExamYear || 2028}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-white/85 leading-snug max-w-xl">
                Ask doubts, discuss tricky numericals, compare formulas, or plan your Full Lecture → Practice → Revision strategy in Hinglish or English.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            <div className="px-3 py-1.5 rounded-xl bg-white/14 border border-white/20 text-right tabular-nums backdrop-blur-sm">
              <div className="font-display text-[15px] font-bold leading-none">
                {messages.length}
              </div>
              <div className="text-[10px] text-white/75 mt-0.5">messages</div>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                aria-label="Clear conversation"
                title="Clear chat"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-rose-500/75 border border-white/25 flex items-center justify-center transition"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Subject Focus Pill Bar */}
        <div className="relative z-10 flex items-center gap-1.5 flex-wrap pt-4">
          {SUBJECT_OPTIONS.map((sub) => {
            const Icon = sub.icon;
            const active = selectedSubject === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubject(sub.id)}
                className={`h-7.5 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition border ${
                  active
                    ? 'bg-white text-[#312E81] border-white shadow-sm'
                    : 'bg-white/12 hover:bg-white/22 text-white border-white/20'
                }`}
              >
                <Icon size={12.5} />
                <span>{sub.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Decorated Chat Workspace */}
      <div
        className="ss-card relative overflow-hidden flex flex-col border-[1.5px] border-violet-500/20"
        style={{
          minHeight: '58vh',
          background:
            'linear-gradient(180deg, color-mix(in srgb, #7C3AED 4%, var(--surface-card)) 0%, var(--surface-card) 42%, color-mix(in srgb, #0D9488 4%, var(--surface-card)) 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none h-[2.5px] w-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#0D9488] opacity-75 shrink-0"
        />

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-5 space-y-4">
          {messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-4 sm:py-6 space-y-5 text-center">
              <div className="space-y-2">
                <div
                  className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center shadow-md border border-violet-500/25"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(124,58,237,0.16) 0%, rgba(13,148,136,0.16) 100%)',
                  }}
                >
                  <Wand2 size={24} className="text-violet-600 dark:text-violet-400" />
                </div>
                <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--text-primary)]">
                  Kya doubt discuss karein aaj?
                </h3>
                <p className="text-xs sm:text-[13px] text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
                  Type any Physics, Chemistry, Maths, or Biology question below — or tap a quick starter card to begin.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => void sendMessage(item.prompt, item.subject)}
                    className="group relative overflow-hidden rounded-2xl p-3.5 border border-[var(--border-hairline)] hover:border-violet-500/45 bg-[var(--surface-card)] hover:shadow-md transition-all text-left space-y-1.5"
                    style={{
                      background: `linear-gradient(145deg, color-mix(in srgb, ${item.color} 7%, var(--surface-card)) 0%, var(--surface-card) 85%)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10.5px] font-bold uppercase tracking-wider"
                        style={{ color: item.color }}
                      >
                        {item.subject}
                      </span>
                      <Sparkles
                        size={12.5}
                        className="opacity-50 group-hover:opacity-100 transition"
                        style={{ color: item.color }}
                      />
                    </div>
                    <div className="font-display text-[13.5px] font-bold text-[var(--text-primary)]">
                      {item.title}
                    </div>
                    <p className="text-[11.5px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 sm:gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 text-white shadow-sm"
                      style={{
                        background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 60%, #0D9488 100%)',
                      }}
                    >
                      <Bot size={16} />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] sm:max-w-[78%] space-y-1.5 ${
                      isUser ? 'items-end flex flex-col' : ''
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-[13.5px] leading-relaxed whitespace-pre-wrap break-words shadow-xs ${
                        isUser
                          ? 'text-white rounded-br-md'
                          : 'bg-[var(--surface-subtle)]/75 border border-[var(--border-hairline)] text-[var(--text-primary)] rounded-bl-md'
                      }`}
                      style={
                        isUser
                          ? {
                              background: `linear-gradient(135deg, ${activeSubMeta.color} 0%, #4F46E5 100%)`,
                            }
                          : undefined
                      }
                    >
                      {msg.text}
                    </div>

                    <div className="flex items-center gap-2 px-1 text-[10.5px] text-[var(--text-muted)]">
                      <span className="tabular-nums">{formatMessageTime(msg.createdAt)}</span>
                      {!isUser && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.text)}
                            className="inline-flex items-center gap-1 font-semibold hover:text-[var(--text-primary)] transition"
                          >
                            {copiedId === msg.id ? (
                              <Check size={11.5} className="text-emerald-600" />
                            ) : (
                              <Copy size={11.5} />
                            )}
                            {copiedId === msg.id ? 'Copied' : 'Copy'}
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(savedNoteIds[msg.id])}
                            onClick={() => void handleSaveReplyToNotes(msg)}
                            className="inline-flex items-center gap-1 font-semibold hover:text-violet-600 dark:hover:text-violet-400 transition disabled:text-emerald-600"
                          >
                            {savedNoteIds[msg.id] ? (
                              <Check size={11.5} />
                            ) : (
                              <BookPlus size={11.5} />
                            )}
                            {savedNoteIds[msg.id] ? 'Saved' : 'Save Note'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-2.5">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
                style={{
                  background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 60%, #0D9488 100%)',
                }}
              >
                <Loader2 size={15} className="animate-spin" />
              </div>
              <div className="rounded-2xl rounded-bl-md px-4 py-3 bg-[var(--surface-subtle)]/75 border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-muted)] inline-flex items-center gap-2">
                <span>Soch raha hoon...</span>
                <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce"
                    style={{ animationDelay: '0.12s' }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-bounce"
                    style={{ animationDelay: '0.24s' }}
                  />
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle size={15} className="shrink-0" />
                <span className="break-words">{error}</span>
              </div>
              {lastFailedText && (
                <button
                  type="button"
                  onClick={() => void sendMessage(lastFailedText)}
                  className="ss-btn-secondary h-7.5 px-2.5 text-[11px] inline-flex items-center gap-1 shrink-0"
                >
                  <RefreshCw size={12} /> Retry
                </button>
              )}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Sticky Composer Bar */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-[var(--border-hairline)] bg-[var(--surface-card)]/95 backdrop-blur-md space-y-2 shrink-0"
        >
          <div className="flex items-end gap-2 rounded-2xl border-[1.5px] border-slate-300/90 dark:border-slate-600 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20 bg-[var(--surface-canvas)]/70 p-2 pl-3.5 transition-all">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(130, e.target.scrollHeight)}px`;
              }}
              onKeyDown={handleKeyDown}
              placeholder={`Ask ${selectedSubject === 'All Subjects' ? 'any JEE/NEET doubt' : selectedSubject} in Hinglish or English...`}
              className="flex-1 min-w-0 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none resize-none max-h-[130px] leading-relaxed py-1"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-md transition active:scale-95 disabled:opacity-45"
              style={{
                background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 60%, #0D9488 100%)',
              }}
            >
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 px-1 text-[10.5px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <BookOpen size={11} /> Replies can be saved directly to Notes
            </span>
            <span className="hidden sm:inline">Enter to send · Shift+Enter new line</span>
          </div>
        </form>
      </div>
    </div>
  );
};
