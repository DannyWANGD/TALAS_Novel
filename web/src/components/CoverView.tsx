import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowDown,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Bookmark,
  Plus,
  Minus,
} from 'lucide-react';
import type { NovelManifest } from '../types';
import { ambientAudio } from '../utils/ambientAudio';

interface CoverViewProps {
  manifest: NovelManifest;
  lastReadChapter: number | null;
  theme: 'xuan' | 'ink';
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenChapter: (id: number) => void;
  onOpenQuoteCard: (text?: string, chId?: number, chTitle?: string, volTitle?: string) => void;
}

function toChineseVol(n: number): string {
  return ['一', '二', '三', '四', '五', '六', '七', '八'][n - 1] || String(n);
}

export const CoverView: React.FC<CoverViewProps> = ({
  manifest,
  lastReadChapter,
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onOpenChapter,
  onOpenQuoteCard,
}) => {
  const [expandedVol, setExpandedVol] = useState<number>(1);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  const panoramaRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: panProgress } = useScroll({
    target: panoramaRef,
    offset: ['start end', 'end start'],
  });
  const panY = useTransform(panProgress, [0, 1], ['-10%', '10%']);
  const panScale = useTransform(panProgress, [0, 0.5, 1], [1.08, 1.02, 1.07]);

  const lastMeta = lastReadChapter
    ? manifest.chapters.find((c) => c.id === lastReadChapter)
    : null;

  const base = import.meta.env.BASE_URL;

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setMouseOffset({ x: nx * -14, y: ny * -10 });
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* TOP ARCHITECTURAL HAIRLINE HEADER */}
      <header className="sticky top-0 z-30 border-b border-[var(--hairline)] bg-[var(--bg)]/96 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 sm:px-10">
          <div className="flex items-center gap-3.5">
            <span className="flex h-6 w-6 items-center justify-center bg-[var(--accent)] text-[11px] font-semibold text-[#f6f3ec]">
              怛
            </span>
            <span className="font-serif text-sm font-medium tracking-[0.28em]">
              怛罗斯川
            </span>
            <span className="hidden h-3 w-px bg-[var(--hairline-strong)] sm:inline-block" />
            <span className="hidden text-[11px] tracking-[0.22em] text-[var(--ink-muted)] sm:inline">
              749 — 774 · 八卷八十章
            </span>
          </div>

          <nav className="flex items-center gap-5 text-xs tracking-[0.18em] text-[var(--ink-secondary)] sm:gap-7">
            <a href="#index-volumes" className="editorial-link hidden hover:text-[var(--ink)] md:inline-flex">
              八卷卷目
            </a>
            <button
              onClick={() => onOpenQuoteCard()}
              className="editorial-link hidden items-center gap-1 hover:text-[var(--ink)] md:inline-flex"
            >
              藏书笺
            </button>

            <button
              onClick={onToggleSound}
              className={`flex items-center gap-1.5 transition ${
                soundOn ? 'text-[var(--accent)]' : 'hover:text-[var(--ink)]'
              }`}
              title={soundOn ? '关闭风雪微音' : '开启风雪微音'}
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 stroke-[1.5]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 stroke-[1.5]" />
              )}
              <span className="hidden sm:inline">{soundOn ? '听风中' : '微音'}</span>
            </button>

            <button
              onClick={onToggleTheme}
              className="flex items-center gap-1 transition hover:text-[var(--ink)]"
              title={theme === 'xuan' ? '切换松烟夜读' : '切换生宣日读'}
            >
              {theme === 'xuan' ? (
                <Moon className="h-3.5 w-3.5 stroke-[1.5]" />
              ) : (
                <Sun className="h-3.5 w-3.5 stroke-[1.5]" />
              )}
              <span className="hidden sm:inline">{theme === 'xuan' ? '松烟' : '生宣'}</span>
            </button>

            <button
              onClick={() => {
                ambientAudio.playPageTurn();
                onOpenChapter(lastReadChapter || 1);
              }}
              className="border border-[var(--ink)] bg-[var(--ink)] px-3.5 py-1.5 text-[11px] tracking-[0.2em] text-[var(--bg)] transition hover:bg-transparent hover:text-[var(--ink)]"
            >
              {lastReadChapter ? `续读 · 第${lastReadChapter}章` : '展卷阅读'}
            </button>
          </nav>
        </div>
      </header>

      {/* SECTION 1: ASYMMETRIC MUSEUM BOOK COVER SPREAD */}
      <section
        onMouseMove={handleHeroMouseMove}
        className="relative mx-auto grid max-w-[1440px] grid-cols-1 border-b border-[var(--hairline)] lg:h-[calc(100vh-3.5rem)] lg:min-h-[620px] lg:max-h-[900px] lg:grid-cols-12"
      >
        {/* LEFT COLUMN (5 cols): Editorial Typography, Dramatic Scale Contrast & Negative Space */}
        <div className="relative z-20 flex flex-col justify-between px-6 py-10 sm:px-12 lg:col-span-5 lg:border-r lg:border-[var(--hairline)] lg:py-9 lg:pl-12 lg:pr-10">
          {/* Top Archival Spec */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-between border-b border-[var(--hairline)] pb-4 text-[11px] tracking-[0.24em] text-[var(--ink-muted)]"
          >
            <span>盛唐西域长篇历史小说</span>
            <span>{(manifest.totalCjk / 10000).toFixed(1)} 万字定本</span>
          </motion.div>

          {/* Centerpiece Monumental Title & Motto (Broken Grid Overlap onto Art on Desktop) */}
          <div className="my-12 lg:my-0">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <div className="mb-4 flex items-center gap-3">
                <span className="inline-block h-px w-8 bg-[var(--accent)]" />
                <span className="text-xs tracking-[0.3em] text-[var(--accent)]">
                  天宝八载 — 大历九年
                </span>
              </div>

              {/* Monumental Oversized Title breaking slightly across right border */}
              <h1 className="font-serif text-6xl font-medium leading-[1.08] tracking-[0.16em] text-[var(--ink)] sm:text-7xl lg:-mr-24 lg:text-[5.25rem]">
                怛罗斯川
              </h1>

              <p className="mt-5 font-serif text-lg tracking-[0.22em] text-[var(--ink-secondary)] sm:text-xl">
                背旗之日，非第五日始也。
              </p>

              <p className="mt-5 max-w-md text-sm leading-[2] tracking-[0.03em] text-[var(--ink-secondary)]">
                一封双层封泥的拔汗那急书，一场烧死译官的龟兹西厩夜火，将安西书记杜衡卷入石国降城、七百里绝水西征、五日怛罗斯血战与十年西海流亡。待安史劫余归抵长安，他才看清：击败盛唐西域的从非某一个叛徒，而是远方、多语、盟誓与人心彼此误读的沉重合力。
              </p>
            </motion.div>

            {/* Razor-Sharp 0px Editorial Actions */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <button
                onClick={() => {
                  ambientAudio.playPageTurn();
                  onOpenChapter(lastReadChapter || 1);
                }}
                className="group flex items-center gap-3 border border-[var(--ink)] bg-[var(--ink)] px-7 py-3.5 text-xs tracking-[0.24em] text-[var(--bg)] transition duration-300 hover:bg-transparent hover:text-[var(--ink)]"
              >
                <span>
                  {lastMeta
                    ? `续读 · 第${lastMeta.id}章《${lastMeta.title}》`
                    : '展卷启读 · 第一章'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              {lastReadChapter && lastReadChapter > 1 ? (
                <button
                  onClick={() => {
                    ambientAudio.playPageTurn();
                    onOpenChapter(1);
                  }}
                  className="editorial-link py-2 text-xs tracking-[0.2em] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  自第一章重读
                </button>
              ) : (
                <a
                  href="#index-volumes"
                  className="editorial-link gap-1.5 py-2 text-xs tracking-[0.2em] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <span>八卷书目</span>
                  <ArrowDown className="h-3 w-3" />
                </a>
              )}
            </motion.div>
          </div>

          {/* Bottom Colophon Ledger */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.4 }}
            className="grid grid-cols-3 border-t border-[var(--hairline)] pt-5 text-[11px]"
          >
            <div>
              <div className="tracking-[0.2em] text-[var(--ink-muted)]">体例</div>
              <div className="mt-1 font-serif text-sm tracking-[0.12em]">八卷 · 八十章</div>
            </div>
            <div className="border-l border-[var(--hairline)] pl-4">
              <div className="tracking-[0.2em] text-[var(--ink-muted)]">地理</div>
              <div className="mt-1 font-serif text-sm tracking-[0.12em]">安西 · 河中 · 长安</div>
            </div>
            <div className="border-l border-[var(--hairline)] pl-4">
              <div className="tracking-[0.2em] text-[var(--ink-muted)]">终章</div>
              <button
                onClick={() => onOpenChapter(80)}
                className="editorial-link mt-1 font-serif text-sm tracking-[0.12em] text-[var(--ink)] hover:text-[var(--accent)]"
              >
                第八十章 →
              </button>
            </div>
          </motion.div>
        </div>

        {/* RIGHT COLUMN (7 cols): Edge-to-Edge Bespoke Mineral Silk Cover Painting with Mask Reveal & Slow Breath */}
        <div className="relative min-h-[62vh] overflow-hidden bg-[#e8dfd0] lg:col-span-7 lg:h-full">
          <motion.div
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            transition={{ duration: 1.25, ease: [0.19, 1, 0.22, 1] }}
            className="relative h-full w-full overflow-hidden"
          >
            <motion.img
              src={`${base}art/cover.jpg`}
              alt="怛罗斯川 · 绢本青绿雪岭孤旗封面画作"
              animate={{
                x: mouseOffset.x,
                y: mouseOffset.y,
                scale: [1.03, 1.07, 1.03],
              }}
              transition={{
                x: { type: 'spring', stiffness: 45, damping: 24 },
                y: { type: 'spring', stiffness: 45, damping: 24 },
                scale: { duration: 24, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="h-full w-full object-cover object-[50%_76%]"
            />

            {/* Subtle dark-mode harmonization veil (keeps silk painting moody & rich in 松烟 mode) */}
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                theme === 'ink'
                  ? 'bg-gradient-to-r from-[#141311]/70 via-[#141311]/25 to-[#141311]/35 opacity-100'
                  : 'bg-gradient-to-r from-[#f6f3ec]/28 via-transparent to-transparent opacity-100'
              }`}
            />

            {/* Classical Vertical Painting Colophon floating in Upper-Right Negative Space */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.75 }}
              className="pointer-events-none absolute right-7 top-8 flex flex-col items-center gap-3 sm:right-10 sm:top-10"
            >
              <span
                className={`vertical-rl font-serif text-xs tracking-[0.42em] ${
                  theme === 'ink' ? 'text-[#ebe4d6]/85' : 'text-[#2b2620]/80'
                }`}
              >
                天宝十载 · 葱岭之西
              </span>
              <span className="flex h-7 w-7 items-center justify-center border border-[#f6f3ec]/70 bg-[#9b2d1f]/90 font-serif text-xs font-semibold text-[#f6f3ec]">
                川
              </span>
            </motion.div>

            {/* Bottom Caption Bar inside Plate */}
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-center justify-between bg-gradient-to-t from-black/55 via-black/20 to-transparent px-7 pb-6 pt-16 text-[11px] tracking-[0.22em] text-[#efe8da]/90">
              <span>PLATE I · 葱岭雪峡与孤旗</span>
              <span className="hidden sm:inline">安西四镇 · 怛罗斯川</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: FULL-BLEED SCROLL-LINKED TWILIGHT SILK ROAD PANORAMA */}
      <section
        ref={panoramaRef}
        className="relative h-[58vh] min-h-[420px] w-full overflow-hidden border-b border-[var(--hairline)] bg-[#141311]"
      >
        <motion.img
          src={`${base}art/panorama.jpg`}
          alt="丝路暮色青绿山水长卷"
          style={{ y: panY, scale: panScale }}
          className="h-[122%] w-full object-cover object-center opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#141311]/55 via-[#141311]/35 to-[#141311]/82" />

        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-6 py-10 text-[#efe8da] sm:px-12 sm:py-14">
          <div className="flex items-center justify-between text-[11px] tracking-[0.28em] text-[#cfc5b4]">
            <span>PLATE II · 河中与西域长卷</span>
            <span>龟兹 · 赭时 · 怛罗斯 · 撒马尔罕 · 木鹿</span>
          </div>

          <div className="max-w-2xl">
            <p className="font-serif text-2xl font-light leading-[1.7] tracking-[0.12em] text-[#f7f2e8] sm:text-3xl">
              “历史最沉重的地方，恰恰在于没有一个单独真凶可以替全局背锅。每一个理由都只偏了半寸，合在一起却压垮了整座山。”
            </p>
          </div>

          {/* 4 Minimalist Timeline Markers */}
          <div className="grid grid-cols-2 gap-4 border-t border-white/20 pt-5 text-xs sm:grid-cols-4">
            {[
              { year: '749 冬', label: '安西雪令 · 马厩夜火', ch: 1 },
              { year: '750 春', label: '石国无门 · 降门太静', ch: 12 },
              { year: '751 七月', label: '五日怛罗斯 · 惊鼓背旗', ch: 41 },
              { year: '762–774', label: '归海写史 · 失名者附录', ch: 71 },
            ].map((node) => (
              <button
                key={node.year}
                onClick={() => {
                  ambientAudio.playPageTurn();
                  onOpenChapter(node.ch);
                }}
                className="group text-left"
              >
                <div className="font-mono text-[11px] tracking-[0.2em] text-[#d6b87c]">
                  {node.year}
                </div>
                <div className="mt-1 font-serif text-xs tracking-[0.1em] text-[#f0e9db] transition group-hover:text-white sm:text-sm">
                  {node.label} →
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: EIGHT-VOLUME FINE-PRESS ARCHITECTURAL INDEX (ZERO ROUNDED CARDS!) */}
      <section
        id="index-volumes"
        className="mx-auto max-w-[1440px] border-b border-[var(--hairline)] px-6 py-20 sm:px-12 lg:py-28"
      >
        <div className="mb-14 grid grid-cols-1 gap-6 border-b border-[var(--hairline)] pb-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div className="text-[11px] tracking-[0.3em] text-[var(--accent)]">
              CONTENTS · 全帙总目
            </div>
            <h2 className="mt-3 font-serif text-3xl font-medium tracking-[0.2em] sm:text-4xl">
              八卷八十章
            </h2>
          </div>
          <p className="text-xs leading-7 tracking-[0.06em] text-[var(--ink-secondary)] lg:col-span-5 lg:text-right">
            自天宝八载龟兹飞雪起，至大历九年广州南窗海风止。点击任意卷次展开章回，即刻入卷阅读。
          </p>
        </div>

        {/* Architectural Accordion Ledger */}
        <div className="divide-y divide-[var(--hairline)] border-b border-[var(--hairline)]">
          {manifest.volumes.map((vol) => {
            const isOpen = expandedVol === vol.id;
            const volChs = manifest.chapters.filter((c) => c.volumeId === vol.id);
            return (
              <div key={vol.id}>
                <button
                  onClick={() => setExpandedVol(isOpen ? 0 : vol.id)}
                  className="group grid w-full grid-cols-12 items-baseline gap-4 py-6 text-left transition hover:bg-[var(--bg-subtle)]/60 sm:px-3"
                >
                  <div className="col-span-3 font-mono text-xs tracking-[0.2em] text-[var(--ink-muted)] sm:col-span-2">
                    VOL.0{vol.id}
                  </div>
                  <div className="col-span-7 sm:col-span-4">
                    <span className="font-serif text-xl font-medium tracking-[0.16em] text-[var(--ink)] transition group-hover:text-[var(--accent)] sm:text-2xl">
                      卷{toChineseVol(vol.id)} · {vol.title}
                    </span>
                  </div>
                  <div className="hidden text-xs tracking-[0.1em] text-[var(--ink-muted)] sm:col-span-4 sm:block">
                    {vol.yearSpan} · {vol.location}
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-3 text-xs text-[var(--ink-muted)]">
                    <span className="hidden md:inline">
                      第{vol.chapterStart}–{vol.chapterEnd}章
                    </span>
                    {isOpen ? (
                      <Minus className="h-4 w-4 stroke-[1.4] text-[var(--accent)]" />
                    ) : (
                      <Plus className="h-4 w-4 stroke-[1.4]" />
                    )}
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 gap-8 border-t border-[var(--hairline)] bg-[var(--bg-subtle)]/45 px-4 py-8 sm:px-8 lg:grid-cols-12">
                        {/* Left Volume Colophon */}
                        <div className="flex flex-col justify-between lg:col-span-4 lg:border-r lg:border-[var(--hairline)] lg:pr-8">
                          <div>
                            <p className="border-l border-[var(--accent)] pl-3.5 font-serif text-sm italic leading-7 text-[var(--ink)]">
                              “{vol.epigraph}”
                            </p>
                            <p className="mt-4 text-xs leading-7 text-[var(--ink-secondary)]">
                              {vol.summary}
                            </p>
                          </div>
                          <div className="mt-6 flex items-center justify-between border-t border-[var(--hairline)] pt-4 text-[11px] text-[var(--ink-muted)]">
                            <span>{vol.cjkCount.toLocaleString()} 净字</span>
                            <button
                              onClick={() => {
                                ambientAudio.playPageTurn();
                                onOpenChapter(vol.chapterStart);
                              }}
                              className="editorial-link text-[var(--ink)] hover:text-[var(--accent)]"
                            >
                              从此卷开读 →
                            </button>
                          </div>
                        </div>

                        {/* Right 10-Chapter Hairline Grid */}
                        <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:col-span-8">
                          {volChs.map((ch) => (
                            <button
                              key={ch.id}
                              onClick={() => {
                                ambientAudio.playPageTurn();
                                onOpenChapter(ch.id);
                              }}
                              className="group flex items-baseline justify-between border-b border-[var(--hairline)] py-3.5 text-left transition hover:border-[var(--ink)]"
                            >
                              <div className="flex items-baseline gap-3.5">
                                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                                  {String(ch.id).padStart(2, '0')}
                                </span>
                                <span className="font-serif text-base tracking-[0.14em] text-[var(--ink)] transition group-hover:text-[var(--accent)]">
                                  {ch.title}
                                </span>
                              </div>
                              <span className="text-[11px] text-[var(--ink-muted)]">
                                {ch.cjkCount.toLocaleString()} 字
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: CLOSING EPILOGUE DESK SPREAD (KINFOLK STILL-LIFE TRIBUTE) */}
      <section className="mx-auto max-w-[1440px] px-6 py-20 sm:px-12 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="overflow-hidden border border-[var(--hairline)] lg:col-span-7">
            <motion.img
              whileHover={{ scale: 1.025 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              src={`${base}art/epilogue.jpg`}
              alt="广州南窗斜阳与海风翻纸旧案静物"
              className="h-auto w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between lg:col-span-5 lg:pl-6">
            <div className="text-[11px] tracking-[0.28em] text-[var(--accent)]">
              PLATE III · 卷八终幕 · 广州旧书斋
            </div>

            <h3 className="mt-4 font-serif text-2xl font-medium leading-relaxed tracking-[0.14em] sm:text-3xl">
              案角四物压纸，
              <br />
              海风翻开新页。
            </h3>

            <p className="mt-6 text-sm leading-[2.1] text-[var(--ink-secondary)]">
              苏连细狼毫旧笔、半枚犹带火痕的安西硬灰封泥残片、十四页暗褐血渍犹存的《靴底军簿》，以及写满苏连、张小七、赵忠、王焕、孙顺、郑九、陈阿六与无数无名老卒姓名的《失名者附录》。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5 border-t border-[var(--hairline)] pt-7">
              <button
                onClick={() => {
                  ambientAudio.playPageTurn();
                  onOpenChapter(1);
                }}
                className="border border-[var(--ink)] bg-[var(--ink)] px-6 py-3 text-xs tracking-[0.22em] text-[var(--bg)] transition hover:bg-transparent hover:text-[var(--ink)]"
              >
                自第一章启卷
              </button>

              <button
                onClick={() => onOpenQuoteCard()}
                className="editorial-link gap-1.5 py-2 text-xs tracking-[0.2em] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <Bookmark className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>印制藏书票书笺</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* MINIMAL ARCHIVAL FOOTER */}
      <footer className="border-t border-[var(--hairline)] px-6 py-8 text-center text-[11px] tracking-[0.24em] text-[var(--ink-muted)]">
        《怛罗斯川》 · 八卷八十章 · {manifest.totalCjk.toLocaleString()} 净汉字 · 749 — 774
      </footer>
    </div>
  );
};
