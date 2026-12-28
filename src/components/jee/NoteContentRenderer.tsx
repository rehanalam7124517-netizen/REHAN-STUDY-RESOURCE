import React from 'react';

interface NoteContentRendererProps {
  content: string;
  accentColor?: string;
}

type Block =
  | { type: 'h1'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'hr' }
  | { type: 'code'; lang: string; text: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'p'; lines: string[] };

const TABLE_SEP_RE = /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/;

function splitTableRow(line: string): string[] {
  let clean = line.trim();
  if (clean.startsWith('|')) clean = clean.slice(1);
  if (clean.endsWith('|')) clean = clean.slice(0, -1);
  return clean.split('|').map((cell) => cell.trim());
}

function parseBlocks(raw: string): Block[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced formula / code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      blocks.push({ type: 'code', lang, text: buf.join('\n') });
      continue;
    }

    // Horizontal divider
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      blocks.push({
        type: level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3',
        text: hMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      TABLE_SEP_RE.test(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Callout / blockquote
    if (trimmed.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', lines: qLines });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Regular paragraph
    const pLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith('```') ||
        next.startsWith('#') ||
        next.startsWith('>') ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next) ||
        /^[-*•]\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        (next.includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1]))
      ) {
        break;
      }
      pLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'p', lines: pLines });
  }

  return blocks;
}

function renderInline(text: string, accentColor: string): React.ReactNode[] {
  const tokenRe = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|==[^=\n]+==)/g;
  const parts = text.split(tokenRe);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
      return (
        <mark
          key={idx}
          className="px-1 py-0.5 rounded text-[var(--text-primary)] font-medium"
          style={{
            backgroundColor: `color-mix(in srgb, ${accentColor} 18%, transparent)`,
          }}
        >
          {part.slice(2, -2)}
        </mark>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.9em] px-1.5 py-0.5 rounded-md border border-[var(--border-hairline)] text-[var(--text-primary)]"
          style={{
            backgroundColor: `color-mix(in srgb, ${accentColor} 8%, var(--surface-subtle))`,
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-[var(--text-primary)]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Strips formatting markers so note cards show crisp, human-readable previews.
 */
export function toNotePreviewText(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, (block) =>
      block
        .replace(/```[a-zA-Z0-9_-]*\n?/, '')
        .replace(/```$/, '')
        .trim()
    )
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\|?[\s:|-]+\|$/gm, '')
    .replace(/\|/g, ' · ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/==([^=\n]+)==/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/^(-{3,}|\*{3,}|_{3,})$/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export const NoteContentRenderer: React.FC<NoteContentRendererProps> = ({
  content,
  accentColor = '#0D9488',
}) => {
  const blocks = React.useMemo(() => parseBlocks(content), [content]);

  if (!content.trim()) {
    return (
      <p className="text-sm text-[var(--text-muted)] italic">
        Nothing written yet.
      </p>
    );
  }

  return (
    <div className="space-y-4 text-[14.5px] leading-[1.72] text-[var(--text-secondary)]">
      {blocks.map((block, idx) => {
        if (block.type === 'hr') {
          return <hr key={idx} className="border-[var(--border-hairline)] my-5" />;
        }

        if (block.type === 'h1') {
          return (
            <h2
              key={idx}
              className="font-display text-[21px] sm:text-[23px] font-bold tracking-tight text-[var(--text-primary)] pt-2 pb-1.5 border-b border-[var(--border-hairline)]"
              style={{ textWrap: 'balance' }}
            >
              {renderInline(block.text, accentColor)}
            </h2>
          );
        }

        if (block.type === 'h2') {
          return (
            <h3
              key={idx}
              className="font-display text-[17.5px] sm:text-[18.5px] font-bold tracking-tight text-[var(--text-primary)] pt-2"
              style={{ textWrap: 'balance' }}
            >
              {renderInline(block.text, accentColor)}
            </h3>
          );
        }

        if (block.type === 'h3') {
          return (
            <h4
              key={idx}
              className="font-display text-[15.5px] font-semibold text-[var(--text-primary)] pt-1"
            >
              {renderInline(block.text, accentColor)}
            </h4>
          );
        }

        if (block.type === 'code') {
          return (
            <div
              key={idx}
              className="rounded-xl border p-4 overflow-x-auto"
              style={{
                borderColor: `color-mix(in srgb, ${accentColor} 28%, var(--border-hairline))`,
                backgroundColor: `color-mix(in srgb, ${accentColor} 7%, var(--surface-subtle))`,
              }}
            >
              {block.lang && (
                <div
                  className="text-[11px] font-semibold mb-1.5"
                  style={{ color: accentColor }}
                >
                  {block.lang}
                </div>
              )}
              <pre className="font-mono text-[13.5px] leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
                {block.text}
              </pre>
            </div>
          );
        }

        if (block.type === 'quote') {
          return (
            <div
              key={idx}
              className="rounded-xl border p-4 space-y-1.5 text-[14px]"
              style={{
                borderColor: `color-mix(in srgb, ${accentColor} 26%, var(--border-hairline))`,
                backgroundColor: `color-mix(in srgb, ${accentColor} 8%, var(--surface-card))`,
              }}
            >
              {block.lines.map((line, qIdx) => (
                <p key={qIdx} className="leading-relaxed text-[var(--text-primary)]">
                  {renderInline(line, accentColor)}
                </p>
              ))}
            </div>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="space-y-1.5 pl-5 list-disc marker:text-[var(--text-muted)]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="leading-[1.68]">
                  {renderInline(item, accentColor)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="space-y-1.5 pl-5 list-decimal tabular-nums marker:font-semibold marker:text-[var(--text-primary)]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="leading-[1.68]">
                  {renderInline(item, accentColor)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border-hairline)] overflow-x-auto bg-[var(--surface-card)]"
            >
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead>
                  <tr
                    style={{
                      backgroundColor: `color-mix(in srgb, ${accentColor} 10%, var(--surface-subtle))`,
                    }}
                  >
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)] border-b border-[var(--border-hairline)] whitespace-nowrap"
                      >
                        {renderInline(header, accentColor)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="hover:bg-[var(--surface-subtle)]/50 transition-colors"
                    >
                      {block.headers.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-3.5 py-2.5 text-[var(--text-secondary)] tabular-nums"
                        >
                          {renderInline(row[cIdx] || '', accentColor)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={idx} className="leading-[1.72]">
            {block.lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInline(line, accentColor)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};
