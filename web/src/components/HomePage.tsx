import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  Moon,
  Search,
  Share2,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { NovelManifest } from '../types';
import { ambientAudio } from '../utils/ambientAudio';
import { CloudDivider, RedSeal, ScrollFrame } from './ClassicalOrnaments';

interface HomePageProps {
  manifest: NovelManifest;
  lastReadChapter: number | null;
  theme: 'xuan' | 'ink';
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenChapter: (id: number, resumePosition?: boolean) => void;
}

const CN_VOL = ['一', '二', '三', '四', '五', '六', '七', '八'];

export const HomePage: React.FC<HomePageProps> = ({
  manifest,
  lastReadChapter,
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onOpenChapter,
}) => {
  const [activeVol, setActiveVol] = useState<number>(() => {
    if (!lastReadChapter) return 1;
    const found = manifest.chapters.find((c) => c.id === lastReadChapter);
    return found ? found.volumeId : 1;
  });
  const [showAllVolumes, setShowAllVolumes] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const base = import.meta.env.BASE_URL;

  const lastMeta = useMemo(
    () => (lastReadChapter ? manifest.chapters.find((c) => c.id === lastReadChapter) : null),
    [lastReadChapter, manifest.chapters]
  );

  const currentVolume = useMemo(
    () => manifest.volumes.find((v) => v.id === activeVol) || manifest.volumes[0],
    [manifest.volumes, activeVol]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return manifest.chapters.filter(
      (c) => c.title.includes(q) || c.volumeTitle.includes(q) || String(c.id) === q
    );
  }, [manifest.chapters, searchQuery]);

  const handleShareSite = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback if clipboard API unavailable in restricted webview
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="xuan-backdrop min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* CLEAN CLASSICAL STICKY HEADER */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <RedSeal text="怛" size="sm" />
            <span className="font-song text-base font-medium tracking-[0.22em]">
              怛罗斯川
            </span>
          </div>

          <nav className="flex items-center gap-4 text-xs tracking-[0.16em] text-[var(--ink-secondary)] sm:gap-6">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="transition hover:text-[var(--ink)]"
            >
              目录
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className={`flex items-center gap-1 transition ${
                soundOn ? 'text-[var(--accent)]' : 'hover:text-[var(--ink)]'
              }`}
              title={soundOn ? '关闭风雪微音' : '开启风雪微音'}
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 stroke-[1.6]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 stroke-[1.6]" />
              )}
              <span className="hidden sm:inline">{soundOn ? '风雪微音' : '微音'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex items-center gap-1 transition hover:text-[var(--ink)]"
              title={theme === 'xuan' ? '切换青墨夜读' : '切换宣纸日读'}
            >
              {theme === 'xuan' ? (
                <Moon className="h-3.5 w-3.5 stroke-[1.6]" />
              ) : (
                <Sun className="h-3.5 w-3.5 stroke-[1.6]" />
              )}
              <span className="hidden sm:inline">{theme === 'xuan' ? '夜读' : '日读'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareSite}
              className="flex items-center gap-1 border border-[var(--border-strong)] px-2.5 py-1 text-[11px] tracking-[0.14em] text-[var(--ink)] transition hover:border-[var(--ink)]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 text-[var(--accent)]" />
                  <span>已复制</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3 w-3 stroke-[1.6]" />
                  <span>分享</span>
                </>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* SECTION 1: CLEAN CLASSICAL HERO WITH RENDERED COVER ART */}
      <section className="mx-auto max-w-[1120px] px-4 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Rendered Cover Painting — First on mobile for immediate visual charm, Right on desktop */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="order-1 lg:order-2 lg:col-span-7"
          >
            <ScrollFrame>
              <div className="relative overflow-hidden bg-[#e7dfd1]">
                <img
                  src={`${base}art/cover.jpg`}
                  alt="怛罗斯川 · 雪岭孤骑与青绿山水画幅"
                  className="aspect-[16/11] w-full object-cover object-[50%_72%] sm:aspect-[16/11] lg:aspect-[5/4]"
                />
                {/* Delicate classical vertical colophon tag kept cleanly inside upper-right sky */}
                <div className="pointer-events-none absolute right-4 top-4 hidden flex-col items-center gap-2 sm:right-5 sm:top-5 sm:flex">
                  <span className="vertical-rl font-kai text-[11px] tracking-[0.34em] text-[#2c251d]/85 [text-shadow:0_0_12px_rgba(247,244,236,0.92)]">
                    天宝十载
                  </span>
                  <span className="flex h-5 w-5 items-center justify-center bg-[#9a2b22]/90 font-song text-[10px] text-[#f7f4ec]">
                    川
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-[11px] tracking-[0.18em] text-[var(--ink-muted)]">
                  <span className="font-kai text-[var(--ink-secondary)]">雪岭安西 · 葱岭风雪与孤骑</span>
                  <span>盛唐青绿设色</span>
                </div>
              </div>
            </ScrollFrame>
          </motion.div>

          {/* Clean Upright Book Title, Compelling Subtitle & Immediate Reading Actions */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="order-2 flex flex-col lg:order-1 lg:col-span-5"
          >
            <div className="flex items-center gap-2.5 text-xs tracking-[0.22em] text-[var(--gold)]">
              <span className="inline-block h-px w-6 bg-[var(--gold)]" />
              <span>天宝八载 — 大历九年</span>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <h1 className="font-song text-4xl font-semibold tracking-[0.2em] text-[var(--ink)] sm:text-5xl">
                怛罗斯川
              </h1>
              <span
                className="vertical-rl border border-[var(--accent)]/60 px-1 py-1.5 font-kai text-[10px] tracking-[0.22em] text-[var(--accent)]"
                aria-hidden="true"
              >
                盛唐西域
              </span>
            </div>

            <p className="mt-4 font-song text-lg font-medium tracking-[0.14em] text-[var(--accent)] sm:text-xl">
              盛唐向西的最后三千里
            </p>

            <p className="mt-4 text-sm leading-[1.95] text-[var(--ink-secondary)] sm:text-[15px]">
              天宝八载冬，大雪夜封龟兹。一封葱岭之西的急书，将安西文书吏杜衡卷入石国风云、万里西征与怛罗斯川血战。
            </p>

            {/* Clear Primary & Secondary Action Buttons */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => {
                  ambientAudio.playPageTurn();
                  onOpenChapter(lastMeta ? lastMeta.id : 1, Boolean(lastMeta));
                }}
                className="group flex items-center justify-center gap-2.5 border border-[var(--ink)] bg-[var(--ink)] px-6 py-3 text-sm tracking-[0.18em] text-[var(--bg)] transition hover:opacity-90"
              >
                <BookOpen className="h-4 w-4 stroke-[1.6]" />
                <span>
                  {lastMeta
                    ? `继续阅读 · 第${lastMeta.id}章`
                    : '开始阅读 · 第一章'}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={scrollToCatalog}
                className="flex items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-card)] px-5 py-3 text-sm tracking-[0.18em] text-[var(--ink)] transition hover:border-[var(--ink)]"
              >
                八卷目录
              </button>
            </div>

            {lastMeta && lastMeta.id > 1 && (
              <div className="mt-3 flex items-center gap-3 text-xs text-[var(--ink-muted)]">
                <span>上次读至：第{lastMeta.id}章《{lastMeta.title}》</span>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => {
                    ambientAudio.playPageTurn();
                    onOpenChapter(1, false);
                  }}
                  className="text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--ink)]"
                >
                  从第一章重读
                </button>
              </div>
            )}

            {/* Quiet Book Specs */}
            <div className="mt-8 grid grid-cols-3 border-t border-[var(--border)] pt-5 text-center sm:text-left">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[var(--ink-muted)]">全书规模</div>
                <div className="mt-1 font-song text-sm font-medium tracking-[0.08em]">
                  八卷 · 八十章
                </div>
              </div>
              <div className="border-l border-[var(--border)] pl-3 sm:pl-4">
                <div className="text-[11px] tracking-[0.16em] text-[var(--ink-muted)]">全书字数</div>
                <div className="mt-1 font-song text-sm font-medium tracking-[0.08em]">
                  {(manifest.totalCjk / 10000).toFixed(1)} 万字
                </div>
              </div>
              <div className="border-l border-[var(--border)] pl-3 sm:pl-4">
                <div className="text-[11px] tracking-[0.16em] text-[var(--ink-muted)]">行迹所至</div>
                <div className="mt-1 whitespace-nowrap font-song text-sm font-medium tracking-[0.06em]">
                  安西·河中·长安
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: RENDERED CLASSICAL ARTWORK GALLERY */}
      <section className="mx-auto max-w-[1120px] px-4 py-10 sm:px-8 sm:py-14">
        <CloudDivider label="西域风物 · 渲染画卷" />

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Wide Silk Road Twilight Panorama */}
          <figure className="lg:col-span-7">
            <ScrollFrame className="h-full">
              <div className="flex h-full flex-col overflow-hidden">
                <div className="overflow-hidden bg-[#1b2427]">
                  <img
                    src={`${base}art/panorama.jpg`}
                    alt="河中烽燧 · 龟兹至怛罗斯青绿山水长卷"
                    className="h-[220px] w-full object-cover object-center transition duration-700 hover:scale-[1.02] sm:h-[300px]"
                  />
                </div>
                <figcaption className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-song text-sm font-medium tracking-[0.14em] text-[var(--ink)]">
                      河中烽燧
                    </div>
                    <div className="mt-0.5 font-kai text-xs tracking-[0.1em] text-[var(--ink-muted)]">
                      黄沙古道连雪岭，一川河水向西流
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      ambientAudio.playPageTurn();
                      onOpenChapter(41, false);
                    }}
                    className="shrink-0 whitespace-nowrap text-xs tracking-[0.14em] text-[var(--accent)] hover:underline"
                  >
                    卷五 · 怛罗斯 →
                  </button>
                </figcaption>
              </div>
            </ScrollFrame>
          </figure>

          {/* Sunlit Guangzhou Desk Epilogue Illustration */}
          <figure className="lg:col-span-5">
            <ScrollFrame className="h-full">
              <div className="flex h-full flex-col overflow-hidden">
                <div className="overflow-hidden bg-[#2b2017]">
                  <img
                    src={`${base}art/epilogue.jpg`}
                    alt="南窗旧案 · 广州秋阳与旧笺细毫"
                    className="h-[220px] w-full object-cover object-center transition duration-700 hover:scale-[1.02] sm:h-[300px]"
                  />
                </div>
                <figcaption className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-song text-sm font-medium tracking-[0.14em] text-[var(--ink)]">
                      南窗旧案
                    </div>
                    <div className="mt-0.5 font-kai text-xs tracking-[0.1em] text-[var(--ink-muted)]">
                      十年西行尘未歇，一窗秋阳照旧笺
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      ambientAudio.playPageTurn();
                      onOpenChapter(71, false);
                    }}
                    className="shrink-0 whitespace-nowrap text-xs tracking-[0.14em] text-[var(--accent)] hover:underline"
                  >
                    卷八 · 归唐 →
                  </button>
                </figcaption>
              </div>
            </ScrollFrame>
          </figure>
        </div>
      </section>

      {/* SECTION 3: CRYSTAL-CLEAR EIGHT-VOLUME DIRECTORY */}
      <section id="catalog" className="mx-auto max-w-[1120px] scroll-mt-16 px-4 py-10 sm:px-8 sm:py-16">
        <CloudDivider label="全书目录 · 八卷八十章" />

        {/* Search & View Switch */}
        <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex w-full items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 py-2 sm:max-w-xs">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索章名、卷名或章号……"
              className="w-full bg-transparent text-xs tracking-[0.06em] text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="shrink-0 whitespace-nowrap text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                清除
              </button>
            )}
          </div>

          {!searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setShowAllVolumes((v) => !v)}
              className="self-start text-xs tracking-[0.16em] text-[var(--ink-secondary)] underline decoration-[var(--border-strong)] underline-offset-4 transition hover:text-[var(--ink)] sm:self-auto"
            >
              {showAllVolumes ? '按卷分页浏览' : '展开全部八十章'}
            </button>
          )}
        </div>

        {/* Search Mode */}
        {searchQuery.trim() ? (
          <div className="mt-6 border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-7">
            <div className="mb-4 text-xs tracking-[0.14em] text-[var(--ink-muted)]">
              找到 {searchResults.length} 个相关章节
            </div>
            {searchResults.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
                未找到匹配的章节，请更换关键词试试。
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                {searchResults.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      ambientAudio.playPageTurn();
                      onOpenChapter(ch.id, false);
                    }}
                    className="group flex items-baseline justify-between border-b border-[var(--border)] py-3 text-left transition hover:border-[var(--ink)]"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {String(ch.id).padStart(2, '0')}
                      </span>
                      <span className="font-song text-[15px] tracking-[0.1em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                        {ch.title}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      卷{CN_VOL[ch.volumeId - 1]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : showAllVolumes ? (
          /* All 8 Volumes Expanded Cleanly */
          <div className="mt-6 space-y-6">
            {manifest.volumes.map((vol) => {
              const volChapters = manifest.chapters.filter((c) => c.volumeId === vol.id);
              return (
                <div
                  key={vol.id}
                  className="border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-7"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-3.5">
                    <h3 className="font-song text-lg font-medium tracking-[0.16em]">
                      第{CN_VOL[vol.id - 1]}卷 · {vol.title}
                    </h3>
                    <span className="text-xs tracking-[0.12em] text-[var(--ink-muted)]">
                      {vol.yearSpan} · {vol.location}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                    {volChapters.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          ambientAudio.playPageTurn();
                          onOpenChapter(ch.id, false);
                        }}
                        className="group flex items-baseline justify-between border-b border-[var(--border)]/70 py-3 text-left transition hover:border-[var(--ink)]"
                      >
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {String(ch.id).padStart(2, '0')}
                          </span>
                          <span className="font-song text-[15px] tracking-[0.1em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                            {ch.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          约 {ch.readMinutes} 分钟
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Crisp Volume Tabs + Active Volume 10-Chapter Card */
          <div className="mt-6">
            {/* Clean Volume Tabs — spacious 4x2 grid on desktop, smooth scroll on mobile */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-[var(--border)] pb-3.5 sm:grid sm:grid-cols-4 sm:overflow-visible">
              {manifest.volumes.map((vol) => {
                const selected = vol.id === activeVol;
                return (
                  <button
                    key={vol.id}
                    type="button"
                    onClick={() => setActiveVol(vol.id)}
                    className={`shrink-0 whitespace-nowrap border px-3 py-2 text-center text-xs tracking-[0.14em] transition ${
                      selected
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                        : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                    }`}
                  >
                    卷{CN_VOL[vol.id - 1]} · {vol.title}
                  </button>
                );
              })}
            </div>

            {/* Active Volume Details & 10-Chapter Grid */}
            {currentVolume && (
              <div className="mt-5 border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-8">
                <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end">
                  <div>
                    <div className="font-kai text-xs tracking-[0.2em] text-[var(--gold)]">
                      {currentVolume.yearSpan} · {currentVolume.location}
                    </div>
                    <h3 className="mt-1.5 font-song text-2xl font-medium tracking-[0.18em]">
                      第{CN_VOL[currentVolume.id - 1]}卷 · {currentVolume.title}
                    </h3>
                  </div>
                  <div className="text-xs tracking-[0.12em] text-[var(--ink-muted)]">
                    第 {currentVolume.chapterStart}–{currentVolume.chapterEnd} 章 ·{' '}
                    {(currentVolume.cjkCount / 10000).toFixed(1)} 万字
                  </div>
                </div>

                <p className="mt-4 text-sm leading-[1.9] text-[var(--ink-secondary)]">
                  {currentVolume.summary}
                </p>

                <div className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                  {manifest.chapters
                    .filter((c) => c.volumeId === currentVolume.id)
                    .map((ch) => {
                      const isLastRead = lastReadChapter === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            ambientAudio.playPageTurn();
                            onOpenChapter(ch.id, false);
                          }}
                          className="group flex items-baseline justify-between border-b border-[var(--border)] py-3.5 text-left transition hover:border-[var(--ink)]"
                        >
                          <div className="flex items-baseline gap-3">
                            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                              {String(ch.id).padStart(2, '0')}
                            </span>
                            <span
                              className={`font-song text-[15px] tracking-[0.12em] transition ${
                                isLastRead
                                  ? 'font-medium text-[var(--accent)]'
                                  : 'text-[var(--ink)] group-hover:text-[var(--accent)]'
                              }`}
                            >
                              {ch.title}
                            </span>
                          </div>
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {isLastRead ? '上次读至' : `约 ${ch.readMinutes} 分钟`}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SIMPLE CLASSICAL FOOTER WITH WECHAT SHARE BUTTON */}
      <footer className="mt-8 border-t border-[var(--border)] bg-[var(--bg-card)]/60">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:px-8 sm:text-left">
          <div className="text-xs tracking-[0.18em] text-[var(--ink-muted)]">
            《怛罗斯川》 · 八卷八十章 · 盛唐向西的最后三千里
          </div>
          <button
            type="button"
            onClick={handleShareSite}
            className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs tracking-[0.16em] text-[var(--ink-secondary)] transition hover:border-[var(--ink)] hover:text-[var(--ink)]"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>链接已复制，可粘贴分享</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 stroke-[1.6]" />
                <span>复制链接分享给朋友</span>
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};
