import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  List,
  Moon,
  Search,
  Share2,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ChapterData, NovelManifest, SoundPreset } from '../types';
import { ambientAudio } from '../utils/ambientAudio';
import { CloudDivider, ScrollFrame } from './ClassicalOrnaments';

interface ReaderPageProps {
  manifest: NovelManifest;
  chapterId: number;
  resumePosition?: boolean;
  theme: 'xuan' | 'ink';
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onChangeSoundPreset: (p: SoundPreset) => void;
  onSelectChapter: (id: number) => void;
  onBackHome: () => void;
}

const CHAPTER_CACHE = new Map<number, ChapterData>();
const CN_VOL = ['一', '二', '三', '四', '五', '六', '七', '八'];

export const ReaderPage: React.FC<ReaderPageProps> = ({
  manifest,
  chapterId,
  resumePosition = false,
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onChangeSoundPreset,
  onSelectChapter,
  onBackHome,
}) => {
  const [chapter, setChapter] = useState<ChapterData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [scrollPct, setScrollPct] = useState<number>(0);

  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [tocSearch, setTocSearch] = useState<string>('');
  const [copiedCurrent, setCopiedCurrent] = useState<boolean>(false);

  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = localStorage.getItem('talas_font_size');
    if (saved) return Math.min(24, Math.max(16, Number(saved)));
    return typeof window !== 'undefined' && window.innerWidth < 640 ? 18 : 19;
  });

  const articleRef = useRef<HTMLElement | null>(null);

  // Scroll-anchored font resize so the active paragraph stays right in place
  const adjustFontSize = useCallback(
    (delta: number) => {
      const next = Math.min(24, Math.max(16, fontSize + delta));
      if (next === fontSize) return;
      const article = articleRef.current;
      const anchor = article
        ? Array.from(article.querySelectorAll<HTMLElement>('[data-block-idx]')).find(
            (el) => el.getBoundingClientRect().bottom > 80
          )
        : null;
      const prevTop = anchor ? anchor.getBoundingClientRect().top : null;

      setFontSize(next);
      localStorage.setItem('talas_font_size', String(next));

      if (anchor && prevTop !== null && prevTop <= 200) {
        requestAnimationFrame(() => {
          const nextTop = anchor.getBoundingClientRect().top;
          window.scrollBy(0, nextTop - prevTop);
        });
      }
    },
    [fontSize]
  );

  // Lazy load chapter JSON + prefetch next chapter
  useEffect(() => {
    let cancelled = false;
    const padded = String(chapterId).padStart(3, '0');

    const restoreOrTop = () => {
      if (resumePosition) {
        const savedIdx = localStorage.getItem(`talas_para_${chapterId}`);
        if (savedIdx) {
          requestAnimationFrame(() => {
            const el = articleRef.current?.querySelector<HTMLElement>(
              `[data-block-idx="${savedIdx}"]`
            );
            if (el) {
              const y = el.getBoundingClientRect().top + window.scrollY - 80;
              window.scrollTo({ top: Math.max(0, y), behavior: 'instant' as ScrollBehavior });
              return;
            }
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };

    const load = async () => {
      if (CHAPTER_CACHE.has(chapterId)) {
        setChapter(CHAPTER_CACHE.get(chapterId)!);
        setLoading(false);
        setError(null);
        restoreOrTop();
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
          restoreOrTop();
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
  }, [chapterId, manifest.totalChapters, resumePosition]);

  // Follow chapter ambient sound preset gently when enabled
  useEffect(() => {
    if (chapter) {
      onChangeSoundPreset(chapter.sound);
    }
  }, [chapter, onChangeSoundPreset]);

  // Reading progress bar + paragraph position bookmarking
  useEffect(() => {
    let saveTimer = 0;
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(
        docH <= 0
          ? 100
          : Math.min(100, Math.max(0, Math.round((window.scrollY / docH) * 100)))
      );

      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        if (!articleRef.current || window.scrollY < 120) return;
        const blocks = articleRef.current.querySelectorAll<HTMLElement>('[data-block-idx]');
        for (const el of blocks) {
          if (el.getBoundingClientRect().top >= 64) {
            const idx = el.getAttribute('data-block-idx');
            if (idx) localStorage.setItem(`talas_para_${chapterId}`, idx);
            break;
          }
        }
      }, 280);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.clearTimeout(saveTimer);
      window.removeEventListener('scroll', onScroll);
    };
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
        setTocOpen(false);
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

  const prevMeta = chapterId > 1 ? manifest.chapters[chapterId - 2] : null;
  const nextMeta = chapterId < manifest.totalChapters ? manifest.chapters[chapterId] : null;

  const filteredChapters = useMemo(() => {
    const q = tocSearch.trim();
    if (!q) return manifest.chapters;
    return manifest.chapters.filter(
      (c) => c.title.includes(q) || c.volumeTitle.includes(q) || String(c.id) === q
    );
  }, [manifest.chapters, tocSearch]);

  const handleCopyChapterLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?ch=${chapterId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCurrent(true);
      window.setTimeout(() => setCopiedCurrent(false), 1800);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedCurrent(true);
      window.setTimeout(() => setCopiedCurrent(false), 1800);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Thin Top Reading Progress Line */}
      <div className="fixed left-0 right-0 top-0 z-40 h-[2px] bg-transparent">
        <div
          className="h-full bg-[var(--accent)] transition-[width] duration-150"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      {/* CLEAN STICKY READING TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex h-13 max-w-[820px] items-center justify-between px-4 py-2.5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="flex shrink-0 items-center gap-1 text-xs tracking-[0.12em] text-[var(--ink-secondary)] transition hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5 stroke-[1.7]" />
              <span>首页</span>
            </button>
            <span className="h-3 w-px shrink-0 bg-[var(--border-strong)]" />
            <button
              type="button"
              onClick={() => setTocOpen(true)}
              className="truncate text-left font-song text-sm tracking-[0.1em] text-[var(--ink)] hover:text-[var(--accent)]"
            >
              {chapter ? `第${chapter.id}章 · ${chapter.title}` : '怛罗斯川'}
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-3 text-xs text-[var(--ink-secondary)] sm:gap-4">
            <button
              type="button"
              onClick={() => adjustFontSize(-1)}
              aria-label="减小字号"
              className="px-1 transition hover:text-[var(--ink)]"
              title="减小字号"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => adjustFontSize(1)}
              aria-label="增大字号"
              className="px-1 transition hover:text-[var(--ink)]"
              title="增大字号"
            >
              A+
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label="风雪微音"
              title={soundOn ? '关闭风雪微音' : '开启风雪微音'}
              className={`transition ${soundOn ? 'text-[var(--accent)]' : 'hover:text-[var(--ink)]'}`}
            >
              {soundOn ? (
                <Volume2 className="h-4 w-4 stroke-[1.6]" />
              ) : (
                <VolumeX className="h-4 w-4 stroke-[1.6]" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="切换昼夜模式"
              title={theme === 'xuan' ? '切换青墨夜读' : '切换宣纸日读'}
              className="transition hover:text-[var(--ink)]"
            >
              {theme === 'xuan' ? (
                <Moon className="h-4 w-4 stroke-[1.6]" />
              ) : (
                <Sun className="h-4 w-4 stroke-[1.6]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setTocOpen(true)}
              aria-label="目录"
              title="全书目录"
              className="transition hover:text-[var(--ink)]"
            >
              <List className="h-4 w-4 stroke-[1.6]" />
            </button>

            <button
              type="button"
              onClick={handleCopyChapterLink}
              aria-label="分享本章链接"
              title="复制本章链接"
              className="hidden items-center gap-1 transition hover:text-[var(--ink)] sm:flex"
            >
              {copiedCurrent ? (
                <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
              ) : (
                <Share2 className="h-3.5 w-3.5 stroke-[1.6]" />
              )}
              <span>{copiedCurrent ? '已复制' : '分享'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* CLEAN SERENE READING COLUMN */}
      <main className="mx-auto max-w-[720px] px-5 pb-24 pt-8 sm:px-10 sm:pt-12">
        {loading ? (
          <div className="flex min-h-[55vh] items-center justify-center text-xs tracking-[0.28em] text-[var(--ink-muted)]">
            正在载入正文……
          </div>
        ) : error || !chapter ? (
          <div className="py-24 text-center">
            <p className="text-sm text-[var(--accent)]">{error || '章节不存在'}</p>
            <button
              type="button"
              onClick={onBackHome}
              className="mt-4 border border-[var(--border-strong)] px-4 py-2 text-xs tracking-[0.16em]"
            >
              返回首页
            </button>
          </div>
        ) : (
          <motion.article
            ref={articleRef}
            key={chapter.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Volume Classical Scroll Painting Banner Above Chapter Title */}
            {chapter.volumeArt && (
              <figure className="mb-7 sm:mb-8">
                <ScrollFrame>
                  <div className="overflow-hidden bg-[var(--bg-subtle)]">
                    <img
                      src={`${import.meta.env.BASE_URL}${chapter.volumeArt}`}
                      alt={`第${CN_VOL[chapter.volumeId - 1]}卷《${chapter.volumeTitle}》画卷`}
                      className="aspect-[16/7] w-full object-cover object-center sm:aspect-[21/8]"
                    />
                  </div>
                  <figcaption className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2 font-kai text-[11px] tracking-[0.18em] text-[var(--ink-muted)]">
                    <span className="text-[var(--ink-secondary)]">
                      第{CN_VOL[chapter.volumeId - 1]}卷 · {chapter.volumeTitle}
                    </span>
                    <span>{chapter.yearSpan} · {chapter.location}</span>
                  </figcaption>
                </ScrollFrame>
              </figure>
            )}

            {/* Clean Classical Chapter Heading */}
            <header className="mb-8 border-b border-[var(--border)] pb-6 sm:mb-10">
              <div className="font-kai text-xs tracking-[0.2em] text-[var(--gold)]">
                第{CN_VOL[chapter.volumeId - 1]}卷 · {chapter.volumeTitle} · {chapter.yearSpan}
              </div>
              <h1 className="mt-2.5 font-song text-2xl font-medium tracking-[0.16em] text-[var(--ink)] sm:text-4xl">
                {chapter.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tracking-[0.1em] text-[var(--ink-muted)]">
                <span>第 {chapter.id} / {manifest.totalChapters} 章</span>
                <span>·</span>
                <span>{chapter.cjkCount.toLocaleString()} 字</span>
                <span>·</span>
                <span>约 {chapter.readMinutes} 分钟</span>
              </div>
            </header>

            {/* Pure Literary Prose */}
            <div
              className="novel-prose font-song font-normal"
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.92 }}
            >
              {chapter.blocks.map((block, idx) => {
                if (block.type === 'divider') {
                  return (
                    <div
                      key={idx}
                      data-block-idx={idx}
                      className="my-9 flex items-center justify-center gap-3 text-[var(--gold)]/70"
                      aria-hidden="true"
                    >
                      <span className="h-px w-8 bg-[var(--border-strong)]" />
                      <span className="text-[10px]">◇</span>
                      <span className="h-px w-8 bg-[var(--border-strong)]" />
                    </div>
                  );
                }

                if (block.type === 'excerpt') {
                  return (
                    <blockquote
                      key={idx}
                      data-block-idx={idx}
                      className="excerpt-block my-6 border-l-2 border-[var(--gold)] bg-[var(--bg-subtle)]/55 px-4 py-3 text-[0.94em] leading-relaxed text-[var(--ink-secondary)]"
                    >
                      {block.text}
                    </blockquote>
                  );
                }

                return (
                  <p key={idx} data-block-idx={idx}>
                    {block.text}
                  </p>
                );
              })}
            </div>

            {/* Chapter 80 Serene Closing Colophon */}
            {chapter.id === 80 && (
              <div className="mt-12">
                <CloudDivider label="全书终 · 大历九年秋 · 广州南窗" />
              </div>
            )}

            {/* Clear Bottom Prev / TOC / Next Navigation */}
            <footer className="mt-14 border-t border-[var(--border)] pt-8">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {prevMeta ? (
                  <button
                    type="button"
                    onClick={() => {
                      ambientAudio.playPageTurn();
                      onSelectChapter(prevMeta.id);
                    }}
                    className="group border border-[var(--border)] bg-[var(--bg-card)] px-5 py-4 text-left transition hover:border-[var(--ink)]"
                  >
                    <div className="text-[11px] tracking-[0.18em] text-[var(--ink-muted)]">
                      ← 上一章 · 第{prevMeta.id}章
                    </div>
                    <div className="mt-1.5 font-song text-base tracking-[0.1em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                      {prevMeta.title}
                    </div>
                  </button>
                ) : (
                  <div className="hidden border border-[var(--border)]/60 px-5 py-4 sm:block">
                    <div className="text-[11px] tracking-[0.18em] text-[var(--ink-muted)]">
                      卷首
                    </div>
                    <div className="mt-1.5 text-sm text-[var(--ink-muted)]">
                      天宝八载冬 · 龟兹起卷
                    </div>
                  </div>
                )}

                {nextMeta ? (
                  <button
                    type="button"
                    onClick={() => {
                      ambientAudio.playPageTurn();
                      onSelectChapter(nextMeta.id);
                    }}
                    className="group border border-[var(--border)] bg-[var(--bg-card)] px-5 py-4 text-right transition hover:border-[var(--ink)]"
                  >
                    <div className="text-[11px] tracking-[0.18em] text-[var(--ink-muted)]">
                      下一章 · 第{nextMeta.id}章 →
                    </div>
                    <div className="mt-1.5 font-song text-base tracking-[0.1em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                      {nextMeta.title}
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="group border border-[var(--border)] bg-[var(--bg-card)] px-5 py-4 text-right transition hover:border-[var(--ink)]"
                  >
                    <div className="text-[11px] tracking-[0.18em] text-[var(--accent)]">
                      全书终 · 八卷八十章
                    </div>
                    <div className="mt-1.5 font-song text-base tracking-[0.1em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                      返回首页 →
                    </div>
                  </button>
                )}
              </div>

              <div className="mt-6 flex items-center justify-center gap-6 text-xs tracking-[0.16em] text-[var(--ink-muted)]">
                <button
                  type="button"
                  onClick={onBackHome}
                  className="transition hover:text-[var(--ink)]"
                >
                  返回首页
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setTocOpen(true)}
                  className="transition hover:text-[var(--ink)]"
                >
                  全书目录
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={handleCopyChapterLink}
                  className="transition hover:text-[var(--ink)]"
                >
                  {copiedCurrent ? '本章链接已复制' : '分享本章给朋友'}
                </button>
              </div>
            </footer>
          </motion.article>
        )}
      </main>

      {/* CLEAN SLIDE-OVER 80-CHAPTER DIRECTORY DRAWER */}
      <AnimatePresence>
        {tocOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex bg-black/40"
            onClick={() => setTocOpen(false)}
          >
            <motion.aside
              initial={{ x: -360 }}
              animate={{ x: 0 }}
              exit={{ x: -360 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-[360px] flex-col border-r border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <span className="font-song text-base font-medium tracking-[0.18em]">
                  全书目录
                </span>
                <button
                  type="button"
                  onClick={() => setTocOpen(false)}
                  aria-label="关闭目录"
                  className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="border-b border-[var(--border)] px-5 py-3">
                <div className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5">
                  <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={tocSearch}
                    onChange={(e) => setTocSearch(e.target.value)}
                    placeholder="检索章名或章号"
                    className="w-full bg-transparent text-xs text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                {manifest.volumes.map((vol) => {
                  const volChs = filteredChapters.filter((c) => c.volumeId === vol.id);
                  if (volChs.length === 0) return null;
                  return (
                    <div key={vol.id} className="mb-6">
                      <div className="mb-2 flex items-baseline justify-between border-b border-[var(--border)] pb-1.5">
                        <span className="text-xs font-medium tracking-[0.14em] text-[var(--ink)]">
                          第{CN_VOL[vol.id - 1]}卷 · {vol.title}
                        </span>
                        <span className="text-[10px] text-[var(--ink-muted)]">
                          {vol.yearSpan}
                        </span>
                      </div>

                      <div className="divide-y divide-[var(--border)]/60">
                        {volChs.map((c) => {
                          const active = c.id === chapterId;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                ambientAudio.playPageTurn();
                                onSelectChapter(c.id);
                                setTocOpen(false);
                              }}
                              className={`flex w-full items-baseline gap-3 py-2.5 text-left transition ${
                                active
                                  ? 'font-medium text-[var(--accent)]'
                                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                              }`}
                            >
                              <span className="w-6 shrink-0 font-mono text-[11px] text-[var(--ink-muted)]">
                                {String(c.id).padStart(2, '0')}
                              </span>
                              <span className="truncate font-song text-sm tracking-[0.08em]">
                                {c.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
