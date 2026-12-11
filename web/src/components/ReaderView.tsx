import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  List,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  SlidersHorizontal,
  Share2,
  Check,
  Search,
  X,
  Bookmark,
} from 'lucide-react';
import type { ChapterData, NovelManifest, SoundPreset } from '../types';
import { ambientAudio, SOUND_PRESETS } from '../utils/ambientAudio';

interface ReaderViewProps {
  manifest: NovelManifest;
  chapterId: number;
  theme: 'xuan' | 'ink';
  onToggleTheme: () => void;
  soundOn: boolean;
  soundPreset: SoundPreset;
  soundVolume: number;
  autoSoundFollow: boolean;
  onToggleSound: () => void;
  onChangeSoundPreset: (p: SoundPreset) => void;
  onChangeSoundVolume: (v: number) => void;
  onToggleAutoSoundFollow: () => void;
  onSelectChapter: (id: number) => void;
  onBackCover: () => void;
  onOpenQuoteCard: (text: string, ch: ChapterData) => void;
}

const CHAPTER_CACHE = new Map<number, ChapterData>();

function toChineseNum(num: number): string {
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (num <= 10) return num === 10 ? '十' : digits[num];
  const tens = Math.floor(num / 10);
  const ones = num % 10;
  return `${tens === 1 ? '' : digits[tens]}十${ones === 0 ? '' : digits[ones]}`;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  manifest,
  chapterId,
  theme,
  onToggleTheme,
  soundOn,
  soundPreset,
  soundVolume,
  autoSoundFollow,
  onToggleSound,
  onChangeSoundPreset,
  onChangeSoundVolume,
  onToggleAutoSoundFollow,
  onSelectChapter,
  onBackCover,
  onOpenQuoteCard,
}) => {
  const [chapter, setChapter] = useState<ChapterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scrollPct, setScrollPct] = useState(0);

  const [drawerMode, setDrawerMode] = useState<'none' | 'toc' | 'settings'>('none');
  const [tocSearch, setTocSearch] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copiedCurrent, setCopiedCurrent] = useState(false);

  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = localStorage.getItem('talas_font_size');
    return saved ? Math.min(23, Math.max(15, Number(saved))) : 18;
  });
  const [lineHeight, setLineHeight] = useState<number>(() => {
    const saved = localStorage.getItem('talas_line_height');
    return saved ? Math.min(2.35, Math.max(1.75, Number(saved))) : 2.1;
  });

  const [selectionState, setSelectionState] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);

  const articleRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    localStorage.setItem('talas_font_size', String(fontSize));
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem('talas_line_height', String(lineHeight));
  }, [lineHeight]);

  // Lazy load chapter JSON
  useEffect(() => {
    let cancelled = false;
    const padded = String(chapterId).padStart(3, '0');

    const load = async () => {
      if (CHAPTER_CACHE.has(chapterId)) {
        setChapter(CHAPTER_CACHE.get(chapterId)!);
        setLoading(false);
        setError(null);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}data/chapters/${padded}.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: ChapterData = await res.json();
        CHAPTER_CACHE.set(chapterId, data);
        if (!cancelled) {
          setChapter(data);
          setLoading(false);
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
      } catch {
        if (!cancelled) {
          setError('章节加载失败，请刷新重试。');
          setLoading(false);
        }
      }
    };

    void load();

    if (chapterId < manifest.totalChapters && !CHAPTER_CACHE.has(chapterId + 1)) {
      const nextPad = String(chapterId + 1).padStart(3, '0');
      fetch(`${import.meta.env.BASE_URL}data/chapters/${nextPad}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d: ChapterData | null) => {
          if (d) CHAPTER_CACHE.set(chapterId + 1, d);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [chapterId, manifest.totalChapters]);

  // Follow chapter atmosphere sound when audio is enabled
  useEffect(() => {
    if (chapter && autoSoundFollow) {
      onChangeSoundPreset(chapter.sound);
    }
  }, [chapter, autoSoundFollow, onChangeSoundPreset]);

  // Scroll progress
  useEffect(() => {
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (docH <= 0) {
        setScrollPct(100);
        return;
      }
      setScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / docH) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [chapterId, loading]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setDrawerMode('none');
      } else if (e.key === 'ArrowLeft' && chapterId > 1) {
        ambientAudio.playPageTurn();
        onSelectChapter(chapterId - 1);
      } else if (e.key === 'ArrowRight' && chapterId < manifest.totalChapters) {
        ambientAudio.playPageTurn();
        onSelectChapter(chapterId + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chapterId, manifest.totalChapters, onSelectChapter]);

  // Subtle selection bar for quote card
  useEffect(() => {
    const handleSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setSelectionState(null);
        return;
      }
      const text = sel.toString().trim();
      if (text.length < 6 || text.length > 220) {
        setSelectionState(null);
        return;
      }
      if (
        articleRef.current &&
        sel.anchorNode &&
        !articleRef.current.contains(sel.anchorNode)
      ) {
        setSelectionState(null);
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      setSelectionState({
        text: text.slice(0, 140),
        x: Math.min(window.innerWidth - 80, Math.max(80, rect.left + rect.width / 2)),
        y: Math.max(60, rect.top - 44),
      });
    };
    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('touchend', handleSelection);
    return () => {
      document.removeEventListener('mouseup', handleSelection);
      document.removeEventListener('touchend', handleSelection);
    };
  }, []);

  const currentVol = useMemo(
    () => manifest.volumes.find((v) => v.id === (chapter?.volumeId || 1)),
    [manifest.volumes, chapter]
  );

  const prevMeta = chapterId > 1 ? manifest.chapters[chapterId - 2] : null;
  const nextMeta = chapterId < manifest.totalChapters ? manifest.chapters[chapterId] : null;

  const filteredChapters = useMemo(() => {
    const q = tocSearch.trim();
    if (!q) return manifest.chapters;
    return manifest.chapters.filter(
      (c) =>
        c.title.includes(q) ||
        c.volumeTitle.includes(q) ||
        String(c.id) === q
    );
  }, [manifest.chapters, tocSearch]);

  const copyChapterUrl = async (id: number, isCurrent = false) => {
    const url = `${window.location.origin}${window.location.pathname}?ch=${id}`;
    try {
      await navigator.clipboard.writeText(url);
      if (isCurrent) {
        setCopiedCurrent(true);
        window.setTimeout(() => setCopiedCurrent(false), 1800);
      } else {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId(null), 1800);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Razor-thin 1.5px Cinnabar Progress Thread across very top */}
      <div className="fixed left-0 right-0 top-0 z-40 h-[1.5px] bg-transparent">
        <div
          className="h-full bg-[var(--accent)] transition-[width] duration-150"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      {/* DESKTOP: Fixed Left Architectural Book-Spine Rail (64px wide, 0px corners, pure hairlines) */}
      <aside className="fixed bottom-0 left-0 top-0 z-30 hidden w-16 flex-col items-center justify-between border-r border-[var(--hairline)] bg-[var(--bg)] py-7 lg:flex">
        {/* Top Brand Spine — Click to return to Book Cover */}
        <button
          onClick={onBackCover}
          className="group flex flex-col items-center gap-3 text-[var(--ink)]"
          title="返回书封首页"
        >
          <span className="flex h-6 w-6 items-center justify-center bg-[var(--accent)] text-[11px] font-semibold text-[#f6f3ec]">
            怛
          </span>
          <span className="vertical-rl font-serif text-sm font-medium tracking-[0.38em] transition group-hover:text-[var(--accent)]">
            怛罗斯川
          </span>
        </button>

        {/* Middle Vertical Chapter Position */}
        <div className="vertical-rl select-none text-[11px] tracking-[0.28em] text-[var(--ink-muted)]">
          {chapter ? `卷${toChineseNum(chapter.volumeId)} · 第${toChineseNum(chapter.id)}章` : ''}
        </div>

        {/* Bottom Quiet Architectural Controls */}
        <div className="flex flex-col items-center gap-4 text-[var(--ink-secondary)]">
          <button
            onClick={() => setDrawerMode(drawerMode === 'toc' ? 'none' : 'toc')}
            className="p-1.5 transition hover:text-[var(--ink)]"
            title="目录"
          >
            <List className="h-4 w-4 stroke-[1.5]" />
          </button>

          <button
            onClick={onToggleSound}
            className={`relative p-1.5 transition ${
              soundOn ? 'text-[var(--accent)]' : 'hover:text-[var(--ink)]'
            }`}
            title={soundOn ? '关闭环境微音' : '开启环境微音'}
          >
            {soundOn ? (
              <div className="flex h-4 w-4 items-end justify-center gap-[2px]">
                <span className="wave-1 inline-block h-2.5 w-[1.5px] bg-current" />
                <span className="wave-2 inline-block h-3.5 w-[1.5px] bg-current" />
                <span className="wave-3 inline-block h-2 w-[1.5px] bg-current" />
              </div>
            ) : (
              <VolumeX className="h-4 w-4 stroke-[1.5]" />
            )}
          </button>

          <button
            onClick={() => setDrawerMode(drawerMode === 'settings' ? 'none' : 'settings')}
            className="p-1.5 transition hover:text-[var(--ink)]"
            title="字号与音韵设置"
          >
            <SlidersHorizontal className="h-4 w-4 stroke-[1.5]" />
          </button>

          <button
            onClick={onToggleTheme}
            className="p-1.5 transition hover:text-[var(--ink)]"
            title={theme === 'xuan' ? '切换松烟夜读' : '切换生宣日读'}
          >
            {theme === 'xuan' ? (
              <Moon className="h-4 w-4 stroke-[1.5]" />
            ) : (
              <Sun className="h-4 w-4 stroke-[1.5]" />
            )}
          </button>

          {chapter && (
            <button
              onClick={() => onOpenQuoteCard('', chapter)}
              className="p-1.5 transition hover:text-[var(--accent)]"
              title="印制金句书笺"
            >
              <Bookmark className="h-4 w-4 stroke-[1.5]" />
            </button>
          )}

          <button
            onClick={() => copyChapterUrl(chapterId, true)}
            className="p-1.5 transition hover:text-[var(--ink)]"
            title="复制本章链接"
          >
            {copiedCurrent ? (
              <Check className="h-4 w-4 stroke-[1.6] text-[var(--accent)]" />
            ) : (
              <Share2 className="h-4 w-4 stroke-[1.5]" />
            )}
          </button>
        </div>
      </aside>

      {/* MOBILE & TABLET: Razor-Thin Editorial Top Header */}
      <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-[var(--hairline)] bg-[var(--bg)]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackCover}
            className="flex h-5 w-5 items-center justify-center bg-[var(--accent)] text-[10px] font-semibold text-[#f6f3ec]"
            title="返回书封"
          >
            怛
          </button>
          <button
            onClick={() => setDrawerMode('toc')}
            className="text-left font-serif text-sm font-medium tracking-[0.14em]"
          >
            {chapter ? `第${chapter.id}章 · ${chapter.title}` : '怛罗斯川'}
          </button>
        </div>

        <div className="flex items-center gap-3 text-[var(--ink-secondary)]">
          <button onClick={onToggleSound} aria-label="环境微音">
            {soundOn ? (
              <Volume2 className="h-4 w-4 stroke-[1.5] text-[var(--accent)]" />
            ) : (
              <VolumeX className="h-4 w-4 stroke-[1.5]" />
            )}
          </button>
          <button onClick={onToggleTheme} aria-label="切换昼夜">
            {theme === 'xuan' ? (
              <Moon className="h-4 w-4 stroke-[1.5]" />
            ) : (
              <Sun className="h-4 w-4 stroke-[1.5]" />
            )}
          </button>
          <button onClick={() => setDrawerMode('settings')} aria-label="排版设置">
            <SlidersHorizontal className="h-4 w-4 stroke-[1.5]" />
          </button>
          <button onClick={() => copyChapterUrl(chapterId, true)} aria-label="分享本章">
            {copiedCurrent ? (
              <Check className="h-4 w-4 text-[var(--accent)]" />
            ) : (
              <Share2 className="h-4 w-4 stroke-[1.5]" />
            )}
          </button>
        </div>
      </header>

      {/* Subtle Floating Selection Action (0px sharp ink bar) */}
      <AnimatePresence>
        {selectionState && chapter && (
          <motion.button
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 3 }}
            transition={{ duration: 0.18 }}
            style={{
              left: selectionState.x,
              top: selectionState.y,
              transform: 'translateX(-50%)',
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              onOpenQuoteCard(selectionState.text, chapter);
              setSelectionState(null);
            }}
            className="fixed z-40 border border-[var(--ink)] bg-[var(--ink)] px-3.5 py-1.5 text-xs tracking-[0.18em] text-[var(--bg)] transition hover:opacity-90"
          >
            印制书笺
          </motion.button>
        )}
      </AnimatePresence>

      {/* MAIN EDITORIAL READING STAGE — Generous Whitespace, Direct to Prose */}
      <main className="mx-auto max-w-[760px] px-6 pb-32 pt-12 sm:px-12 sm:pt-20 lg:pl-24">
        {loading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <span className="text-xs tracking-[0.35em] text-[var(--ink-muted)]">
              展卷中……
            </span>
          </div>
        ) : error || !chapter ? (
          <div className="py-24 text-center">
            <p className="text-sm text-[var(--accent)]">{error || '章节不存在'}</p>
          </div>
        ) : (
          <motion.article
            ref={articleRef}
            key={chapter.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Opening Book Masthead on Chapter 1 (Quiet, Literary, Immediate) */}
            {chapter.id === 1 && (
              <div className="mb-14 flex flex-col justify-between gap-4 border-b border-[var(--hairline)] pb-8 sm:flex-row sm:items-end">
                <div>
                  <div className="text-[11px] tracking-[0.32em] text-[var(--ink-muted)]">
                    天宝八载 — 大历九年 · 八卷八十章
                  </div>
                  <div className="mt-2 font-serif text-2xl font-light tracking-[0.35em] text-[var(--ink)]">
                    怛罗斯川
                  </div>
                </div>
                <div className="text-xs tracking-[0.16em] text-[var(--ink-muted)]">
                  背旗之日，非第五日始也。
                </div>
              </div>
            )}

            {/* Asymmetric Print-Magazine Chapter Opener */}
            <header className="mb-14 border-b border-[var(--hairline)] pb-10">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-8">
                  <div className="flex items-center gap-3 text-[11px] tracking-[0.26em] text-[var(--ink-muted)]">
                    <span>卷{toChineseNum(chapter.volumeId)} · {chapter.volumeTitle}</span>
                    <span>/</span>
                    <span>第{toChineseNum(chapter.id)}章</span>
                  </div>
                  <h1 className="mt-4 font-serif text-3xl font-medium tracking-[0.18em] text-[var(--ink)] sm:text-5xl">
                    {chapter.title}
                  </h1>
                </div>

                <div className="flex flex-col gap-1 border-t border-[var(--hairline)] pt-3 text-[11px] tracking-[0.12em] text-[var(--ink-muted)] sm:col-span-4 sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 sm:text-right">
                  <span>{chapter.yearSpan}</span>
                  <span>{chapter.location}</span>
                  <span>{chapter.cjkCount.toLocaleString()} 字 · 约 {chapter.readMinutes} 分钟</span>
                </div>
              </div>

              {/* Volume epigraph quietly shown on first chapter of each volume */}
              {currentVol && chapter.id === currentVol.chapterStart && (
                <p className="mt-7 border-l border-[var(--accent)] pl-4 text-xs leading-6 tracking-[0.08em] text-[var(--ink-secondary)]">
                  {currentVol.epigraph}
                </p>
              )}
            </header>

            {/* Pure Literary Prose */}
            <div
              className="novel-prose space-y-6 font-serif font-normal"
              style={{ fontSize: `${fontSize}px`, lineHeight }}
            >
              {chapter.blocks.map((block, idx) => {
                if (block.type === 'divider') {
                  return (
                    <div
                      key={idx}
                      className="my-12 flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <span className="h-px w-12 bg-[var(--hairline-strong)]" />
                    </div>
                  );
                }
                if (block.type === 'excerpt') {
                  return (
                    <blockquote
                      key={idx}
                      className="excerpt-block my-8 border-l border-[var(--accent)] py-1 pl-5 text-[0.94em] leading-relaxed text-[var(--ink-secondary)]"
                    >
                      {block.text}
                    </blockquote>
                  );
                }
                return <p key={idx}>{block.text}</p>;
              })}
            </div>

            {/* Chapter 80 Silent Museum Endpiece Art Plate */}
            {chapter.id === 80 && (
              <figure className="mt-16 border border-[var(--hairline)]">
                <img
                  src={`${import.meta.env.BASE_URL}art/epilogue.jpg`}
                  alt="终幕画幅 · 广州南窗旧案与海风翻纸"
                  className="h-auto w-full object-cover"
                />
                <figcaption className="border-t border-[var(--hairline)] px-4 py-3 text-right text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
                  全书终 · 广州珠江口旧书斋
                </figcaption>
              </figure>
            )}

            {/* Quiet Editorial Chapter Footer & Prev/Next Hairline Bar */}
            <footer className="mt-20 border-t border-[var(--hairline)] pt-10">
              <div className="mb-10 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--ink-muted)]">
                <span className="tracking-[0.14em]">
                  第 {String(chapter.id).padStart(2, '0')} / {manifest.totalChapters} 章 · 划选文句可印制书笺
                </span>
                <div className="flex items-center gap-6">
                  <button
                    onClick={onBackCover}
                    className="editorial-link tracking-[0.16em] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    返回书封
                  </button>
                  <button
                    onClick={() => onOpenQuoteCard('', chapter)}
                    className="editorial-link tracking-[0.16em] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    印制书笺
                  </button>
                  <button
                    onClick={() => copyChapterUrl(chapter.id, true)}
                    className="editorial-link tracking-[0.16em] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    {copiedCurrent ? '链接已复制' : '复制本章链接'}
                  </button>
                  <button
                    onClick={() => setDrawerMode('toc')}
                    className="editorial-link tracking-[0.16em] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    全书目录
                  </button>
                </div>
              </div>

              {/* Architectural 2-column Prev / Next */}
              <div className="grid grid-cols-1 border border-[var(--hairline)] sm:grid-cols-2">
                {prevMeta ? (
                  <button
                    onClick={() => {
                      ambientAudio.playPageTurn();
                      onSelectChapter(prevMeta.id);
                    }}
                    className="group border-b border-[var(--hairline)] p-6 text-left transition hover:bg-[var(--bg-subtle)] sm:border-b-0 sm:border-r"
                  >
                    <div className="text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
                      ← 上一章 · 第{prevMeta.id}章
                    </div>
                    <div className="mt-2 font-serif text-lg font-medium tracking-[0.12em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                      {prevMeta.title}
                    </div>
                  </button>
                ) : (
                  <div className="hidden border-r border-[var(--hairline)] p-6 sm:block">
                    <div className="text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
                      卷首
                    </div>
                    <div className="mt-2 text-sm text-[var(--ink-muted)]">
                      天宝八载冬 · 龟兹起卷
                    </div>
                  </div>
                )}

                {nextMeta ? (
                  <button
                    onClick={() => {
                      ambientAudio.playPageTurn();
                      onSelectChapter(nextMeta.id);
                    }}
                    className="group p-6 text-right transition hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
                      下一章 · 第{nextMeta.id}章 →
                    </div>
                    <div className="mt-2 font-serif text-lg font-medium tracking-[0.12em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                      {nextMeta.title}
                    </div>
                  </button>
                ) : (
                  <button
                    onClick={onBackCover}
                    className="group p-6 text-right transition hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="text-[11px] tracking-[0.22em] text-[var(--accent)]">
                      全书终 · 八卷八十章
                    </div>
                    <div className="mt-2 font-serif text-base tracking-[0.12em] text-[var(--ink-secondary)] group-hover:text-[var(--ink)]">
                      返回艺术书封 →
                    </div>
                  </button>
                )}
              </div>
            </footer>
          </motion.article>
        )}
      </main>

      {/* ARCHITECTURAL SLIDE-OUT DRAWER (TOC or Quiet Settings) */}
      <AnimatePresence>
        {drawerMode !== 'none' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex bg-black/35"
            onClick={() => setDrawerMode('none')}
          >
            <motion.aside
              initial={{ x: -380 }}
              animate={{ x: 0 }}
              exit={{ x: -380 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-[380px] flex-col border-r border-[var(--hairline-strong)] bg-[var(--bg)] text-[var(--ink)]"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[var(--hairline)] px-6 py-5">
                <div className="flex items-center gap-5 text-xs tracking-[0.22em]">
                  <button
                    onClick={() => setDrawerMode('toc')}
                    className={`pb-1 transition ${
                      drawerMode === 'toc'
                        ? 'border-b border-[var(--accent)] font-medium text-[var(--ink)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    全书目录
                  </button>
                  <button
                    onClick={() => setDrawerMode('settings')}
                    className={`pb-1 transition ${
                      drawerMode === 'settings'
                        ? 'border-b border-[var(--accent)] font-medium text-[var(--ink)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    版式与音韵
                  </button>
                </div>
                <button
                  onClick={() => setDrawerMode('none')}
                  className="p-1 text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
                  aria-label="关闭抽屉"
                >
                  <X className="h-4 w-4 stroke-[1.5]" />
                </button>
              </div>

              {drawerMode === 'toc' ? (
                <>
                  {/* Colophon summary + Minimal search */}
                  <div className="border-b border-[var(--hairline)] px-6 py-4">
                    <div className="flex items-baseline justify-between">
                      <span className="font-serif text-base font-medium tracking-[0.2em]">
                        怛罗斯川
                      </span>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        八卷八十章 · {(manifest.totalCjk / 10000).toFixed(1)}万字
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2 border-b border-[var(--hairline-strong)] pb-1.5">
                      <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      <input
                        type="text"
                        value={tocSearch}
                        onChange={(e) => setTocSearch(e.target.value)}
                        placeholder="检索章名、卷名或章号"
                        className="w-full bg-transparent text-xs text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
                      />
                    </div>
                  </div>

                  {/* Clean Hairline 80-Chapter Index */}
                  <div className="flex-1 overflow-y-auto px-6 py-4">
                    {manifest.volumes.map((vol) => {
                      const volChs = filteredChapters.filter((c) => c.volumeId === vol.id);
                      if (volChs.length === 0) return null;
                      return (
                        <div key={vol.id} className="mb-7">
                          <div className="mb-2 flex items-baseline justify-between border-b border-[var(--hairline)] pb-1.5">
                            <span className="text-xs font-medium tracking-[0.18em] text-[var(--ink)]">
                              卷{toChineseNum(vol.id)} · {vol.title}
                            </span>
                            <span className="text-[10px] tracking-wider text-[var(--ink-muted)]">
                              {vol.yearSpan}
                            </span>
                          </div>

                          <div className="divide-y divide-[var(--hairline)]/60">
                            {volChs.map((c) => {
                              const active = c.id === chapterId;
                              return (
                                <div
                                  key={c.id}
                                  className={`group flex items-center justify-between py-2.5 text-xs transition ${
                                    active
                                      ? 'text-[var(--accent)]'
                                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                                  }`}
                                >
                                  <button
                                    onClick={() => {
                                      ambientAudio.playPageTurn();
                                      onSelectChapter(c.id);
                                      setDrawerMode('none');
                                    }}
                                    className="flex min-w-0 flex-1 items-baseline gap-3 text-left"
                                  >
                                    <span className="w-6 shrink-0 font-mono text-[11px] text-[var(--ink-muted)]">
                                      {String(c.id).padStart(2, '0')}
                                    </span>
                                    <span className="truncate font-serif text-sm tracking-[0.1em]">
                                      {c.title}
                                    </span>
                                  </button>

                                  <button
                                    onClick={() => copyChapterUrl(c.id, false)}
                                    className="ml-2 shrink-0 text-[10px] tracking-wider text-[var(--ink-muted)] opacity-0 transition hover:text-[var(--ink)] group-hover:opacity-100"
                                    title="复制本章链接"
                                  >
                                    {copiedId === c.id ? '已复制' : '链接'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                /* Quiet Typography & Web Audio Settings */
                <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
                  {/* Paper Mode */}
                  <div>
                    <div className="mb-3 text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
                      纸色
                    </div>
                    <div className="grid grid-cols-2 border border-[var(--hairline)]">
                      <button
                        onClick={() => theme !== 'xuan' && onToggleTheme()}
                        className={`border-r border-[var(--hairline)] py-2.5 text-xs tracking-[0.2em] transition ${
                          theme === 'xuan'
                            ? 'bg-[var(--ink)] text-[var(--bg)]'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        生宣日读
                      </button>
                      <button
                        onClick={() => theme !== 'ink' && onToggleTheme()}
                        className={`py-2.5 text-xs tracking-[0.2em] transition ${
                          theme === 'ink'
                            ? 'bg-[var(--ink)] text-[var(--bg)]'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        松烟夜读
                      </button>
                    </div>
                  </div>

                  {/* Font size & line height */}
                  <div className="space-y-5">
                    <div>
                      <div className="mb-2 flex justify-between text-[11px] tracking-[0.2em] text-[var(--ink-muted)]">
                        <span>字号</span>
                        <span className="font-mono">{fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={23}
                        step={1}
                        value={fontSize}
                        onChange={(e) => setFontSize(Number(e.target.value))}
                        className="editorial-range w-full"
                      />
                    </div>

                    <div>
                      <div className="mb-2 flex justify-between text-[11px] tracking-[0.2em] text-[var(--ink-muted)]">
                        <span>行距</span>
                        <span className="font-mono">{lineHeight.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={1.75}
                        max={2.35}
                        step={0.05}
                        value={lineHeight}
                        onChange={(e) => setLineHeight(Number(e.target.value))}
                        className="editorial-range w-full"
                      />
                    </div>
                  </div>

                  {/* Web Audio Ambient Soundscape */}
                  <div className="border-t border-[var(--hairline)] pt-6">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
                        环境微音（可选）
                      </span>
                      <button
                        onClick={onToggleSound}
                        className={`border px-3 py-1 text-[11px] tracking-[0.18em] transition ${
                          soundOn
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[#f6f3ec]'
                            : 'border-[var(--hairline-strong)] text-[var(--ink-secondary)] hover:border-[var(--ink)]'
                        }`}
                      >
                        {soundOn ? '开启中' : '关闭'}
                      </button>
                    </div>

                    <div className="divide-y divide-[var(--hairline)] border border-[var(--hairline)]">
                      {SOUND_PRESETS.map((sp) => (
                        <button
                          key={sp.id}
                          onClick={() => {
                            onChangeSoundPreset(sp.id);
                            if (!soundOn) onToggleSound();
                          }}
                          className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition ${
                            soundPreset === sp.id
                              ? 'bg-[var(--bg-subtle)] text-[var(--ink)]'
                              : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]/60'
                          }`}
                        >
                          <span className="tracking-[0.12em]">{sp.name}</span>
                          <span className="text-[10px] text-[var(--ink-muted)]">{sp.desc}</span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-4">
                      <div className="mb-2 flex justify-between text-[11px] tracking-[0.2em] text-[var(--ink-muted)]">
                        <span>音量</span>
                        <span className="font-mono">{Math.round(soundVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.08}
                        max={0.9}
                        step={0.02}
                        value={soundVolume}
                        onChange={(e) => onChangeSoundVolume(Number(e.target.value))}
                        className="editorial-range w-full"
                      />
                    </div>

                    <label className="mt-4 flex cursor-pointer items-center justify-between text-xs text-[var(--ink-secondary)]">
                      <span className="tracking-[0.08em]">随卷次自动切换风雪 / 海潮</span>
                      <input
                        type="checkbox"
                        checked={autoSoundFollow}
                        onChange={onToggleAutoSoundFollow}
                        className="accent-[var(--accent)]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
