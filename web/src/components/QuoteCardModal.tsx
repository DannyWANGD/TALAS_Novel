import React, { useEffect, useRef, useState } from 'react';
import { Download, Copy, Check, X } from 'lucide-react';
import { CURATED_QUOTES } from '../data/lore';

interface QuoteCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialText?: string;
  chapterId?: number;
  chapterTitle?: string;
  volumeTitle?: string;
}

type PaperTone = 'xuan' | 'ink';

const TONES: Record<
  PaperTone,
  {
    label: string;
    bg: string;
    border: string;
    hairline: string;
    text: string;
    muted: string;
    accent: string;
    sealText: string;
  }
> = {
  xuan: {
    label: '生宣素白',
    bg: '#f6f3ec',
    border: '#1f1d1a',
    hairline: '#d6cfc2',
    text: '#1f1d1a',
    muted: '#736c61',
    accent: '#9b2d1f',
    sealText: '#f6f3ec',
  },
  ink: {
    label: '松烟墨底',
    bg: '#151412',
    border: '#bfb6a5',
    hairline: '#302c27',
    text: '#e3dccd',
    muted: '#8c8477',
    accent: '#b84231',
    sealText: '#f4efe4',
  },
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let cur = '';
    for (const ch of para) {
      const next = cur + ch;
      if (ctx.measureText(next).width > maxWidth && cur.length > 0) {
        lines.push(cur);
        cur = ch;
      } else {
        cur = next;
      }
    }
    if (cur) lines.push(cur);
  }
  return lines;
}

export const QuoteCardModal: React.FC<QuoteCardModalProps> = ({
  isOpen,
  onClose,
  initialText,
  chapterId = 80,
  chapterTitle = '怛罗斯川',
  volumeTitle = '长安不闻',
}) => {
  const [quoteText, setQuoteText] = useState(initialText?.trim() || CURATED_QUOTES[0].text);
  const [metaChId, setMetaChId] = useState(chapterId);
  const [metaChTitle, setMetaChTitle] = useState(chapterTitle);
  const [metaVolTitle, setMetaVolTitle] = useState(volumeTitle);
  const [tone, setTone] = useState<PaperTone>('xuan');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialText && initialText.trim()) {
      setQuoteText(initialText.trim().slice(0, 140));
    }
    setMetaChId(chapterId);
    setMetaChTitle(chapterTitle);
    setMetaVolTitle(volumeTitle);
  }, [isOpen, initialText, chapterId, chapterTitle, volumeTitle]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 900;
    const H = 1280;
    canvas.width = W;
    canvas.height = H;

    const t = TONES[tone];

    // Pure matte archival background
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle crisp architectural bookplate border (0px radius)
    ctx.strokeStyle = t.hairline;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // Top editorial header row
    ctx.fillStyle = t.muted;
    ctx.font = '400 20px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`第 ${String(metaChId).padStart(2, '0')} 章 · 卷《${metaVolTitle}》`, 104, 134);

    // Vertical book title + crisp square cinnabar chop on top-right
    ctx.fillStyle = t.text;
    ctx.font = '600 30px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    const titleChars = ['怛', '罗', '斯', '川'];
    titleChars.forEach((ch, idx) => {
      ctx.fillText(ch, W - 122, 132 + idx * 38);
    });

    // Small square cinnabar chop below title
    ctx.fillStyle = t.accent;
    ctx.fillRect(W - 138, 268, 32, 32);
    ctx.fillStyle = t.sealText;
    ctx.font = '600 18px "Noto Serif SC", serif';
    ctx.fillText('川', W - 122, 290);

    // Fine top horizontal hairline
    ctx.strokeStyle = t.hairline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(104, 166);
    ctx.lineTo(W - 180, 166);
    ctx.stroke();

    // Generous whitespace quote body
    const cleanQuote = quoteText.trim() || '背旗之日，非第五日始也。';
    const fontSize = cleanQuote.length > 72 ? 33 : cleanQuote.length > 36 ? 39 : 46;
    const lineHeight = Math.round(fontSize * 1.9);
    ctx.fillStyle = t.text;
    ctx.font = `400 ${fontSize}px "Noto Serif SC", "Songti SC", serif`;
    ctx.textAlign = 'left';

    const lines = wrapLines(ctx, cleanQuote, W - 260);
    const totalH = lines.length * lineHeight;
    let y = Math.max(360, Math.floor((H - 260 - totalH) / 2) + 80);

    // Short vermilion vertical bar beside first line
    ctx.fillStyle = t.accent;
    ctx.fillRect(104, y - fontSize + 8, 3, Math.min(totalH - 12, 54));

    ctx.fillStyle = t.text;
    for (const line of lines.slice(0, 9)) {
      ctx.fillText(line, 126, y);
      y += lineHeight;
    }

    // Bottom horizontal hairline + attribution
    ctx.strokeStyle = t.hairline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(104, H - 196);
    ctx.lineTo(W - 104, H - 196);
    ctx.stroke();

    ctx.fillStyle = t.text;
    ctx.font = '500 24px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`《${metaChTitle}》`, 104, H - 140);

    ctx.fillStyle = t.muted;
    ctx.font = '400 18px "Noto Serif SC", serif';
    ctx.textAlign = 'right';
    ctx.fillText('天宝八载 — 大历九年', W - 104, H - 140);
  }, [isOpen, quoteText, tone, metaChId, metaChTitle, metaVolTitle]);

  if (!isOpen) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `怛罗斯川_第${metaChId}章_${metaChTitle}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopyShare = async () => {
    const url = `${window.location.origin}${window.location.pathname}?ch=${metaChId}`;
    const text = `「${quoteText.trim()}」\n——《怛罗斯川》第${metaChId}章《${metaChTitle}》\n${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden border border-[var(--hairline-strong)] bg-[var(--bg)] text-[var(--ink)] lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 border border-[var(--hairline)] bg-[var(--bg)] p-2 text-[var(--ink-secondary)] transition hover:border-[var(--ink)] hover:text-[var(--ink)]"
          aria-label="关闭"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Preview */}
        <div className="flex items-center justify-center border-b border-[var(--hairline)] bg-[var(--bg-subtle)] p-6 lg:w-[46%] lg:border-b-0 lg:border-r">
          <canvas
            ref={canvasRef}
            className="max-h-[56vh] max-w-full w-auto border border-[var(--hairline-strong)] lg:max-h-[64vh]"
          />
        </div>

        {/* Editor Controls */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-7">
          <div className="border-b border-[var(--hairline)] pb-4">
            <div className="text-[11px] tracking-[0.28em] text-[var(--accent)]">藏书票 · 书笺</div>
            <h3 className="mt-1.5 font-serif text-xl font-medium tracking-wide">
              印制摘录书笺
            </h3>
          </div>

          {/* Paper tone */}
          <div>
            <div className="mb-2 text-[11px] tracking-[0.2em] text-[var(--ink-muted)]">纸色</div>
            <div className="grid grid-cols-2 border border-[var(--hairline)]">
              {(Object.keys(TONES) as PaperTone[]).map((k, idx) => (
                <button
                  key={k}
                  onClick={() => setTone(k)}
                  className={`py-2.5 text-xs tracking-widest transition ${
                    idx === 0 ? 'border-r border-[var(--hairline)]' : ''
                  } ${
                    tone === k
                      ? 'bg-[var(--ink)] text-[var(--bg)]'
                      : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {TONES[k].label}
                </button>
              ))}
            </div>
          </div>

          {/* Textarea */}
          <div>
            <div className="mb-2 text-[11px] tracking-[0.2em] text-[var(--ink-muted)]">
              摘录文句
            </div>
            <textarea
              rows={3}
              value={quoteText}
              onChange={(e) => setQuoteText(e.target.value.slice(0, 140))}
              className="w-full border border-[var(--hairline-strong)] bg-transparent px-3.5 py-2.5 font-serif text-sm leading-relaxed text-[var(--ink)] outline-none transition focus:border-[var(--ink)]"
            />
          </div>

          {/* Curated quick picks */}
          <div>
            <div className="mb-2 text-[11px] tracking-[0.2em] text-[var(--ink-muted)]">
              卷中名句
            </div>
            <div className="divide-y divide-[var(--hairline)] border border-[var(--hairline)]">
              {CURATED_QUOTES.slice(0, 5).map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuoteText(q.text);
                    setMetaChId(q.chapterId);
                    setMetaChTitle(q.chapterTitle);
                    setMetaVolTitle(q.volumeTitle);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                >
                  <span className="truncate">{q.text}</span>
                  <span className="shrink-0 text-[10px] text-[var(--ink-muted)]">
                    {q.chapterTitle}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={handleDownload}
              className="flex items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2.5 text-xs tracking-widest text-[var(--bg)] transition hover:opacity-85"
            >
              <Download className="h-3.5 w-3.5" />
              保存书笺
            </button>
            <button
              onClick={handleCopyShare}
              className="flex items-center justify-center gap-2 border border-[var(--hairline-strong)] bg-transparent px-4 py-2.5 text-xs tracking-widest text-[var(--ink)] transition hover:border-[var(--ink)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? '已复制' : '复制文案'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
