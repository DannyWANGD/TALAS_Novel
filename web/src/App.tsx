import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ChapterData, NovelManifest, SoundPreset } from './types';
import { CoverView, type CoverAct } from './components/CoverView';
import { ReaderView } from './components/ReaderView';
import { QuoteCardModal } from './components/QuoteCardModal';
import { ambientAudio } from './utils/ambientAudio';

function parseUrlChapter(): number | null {
  const params = new URLSearchParams(window.location.search);
  const qCh = params.get('ch');
  if (qCh) {
    const n = parseInt(qCh, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 80) return n;
  }
  const hashMatch = window.location.hash.match(/read\/(\d+)/);
  if (hashMatch) {
    const n = parseInt(hashMatch[1], 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 80) return n;
  }
  return null;
}

function chapterToAct(chapterId: number | null): '1' | '2' | '3' {
  if (!chapterId || chapterId <= 30) return '1';
  if (chapterId <= 60) return '2';
  return '3';
}

export const App: React.FC = () => {
  const [manifest, setManifest] = useState<NovelManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chapterId, setChapterId] = useState<number | null>(() => parseUrlChapter());
  const [resumePosition, setResumePosition] = useState<boolean>(false);
  const [seamlessDrum, setSeamlessDrum] = useState<boolean>(false);

  const [lastReadChapter, setLastReadChapter] = useState<number | null>(() => {
    const saved = localStorage.getItem('talas_last_chapter');
    const n = saved ? parseInt(saved, 10) : NaN;
    return !Number.isNaN(n) && n >= 1 && n <= 80 ? n : null;
  });

  const [furthestChapter, setFurthestChapter] = useState<number>(() => {
    const saved = localStorage.getItem('talas_furthest_chapter');
    const last = localStorage.getItem('talas_last_chapter');
    const a = saved ? parseInt(saved, 10) : 1;
    const b = last ? parseInt(last, 10) : 1;
    return Math.min(80, Math.max(1, Number.isNaN(a) ? 1 : a, Number.isNaN(b) ? 1 : b));
  });

  const [bookCompleted, setBookCompleted] = useState<boolean>(() => {
    return localStorage.getItem('talas_book_completed') === '1';
  });

  const [theme, setTheme] = useState<'xuan' | 'ink'>(() => {
    const saved = localStorage.getItem('talas_editorial_theme');
    return saved === 'ink' ? 'ink' : 'xuan';
  });

  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [soundPreset, setSoundPreset] = useState<SoundPreset>('wind-snow');
  const [soundVolume, setSoundVolume] = useState<number>(0.36);
  const [autoSoundFollow, setAutoSoundFollow] = useState<boolean>(true);

  const [quoteModal, setQuoteModal] = useState<{
    open: boolean;
    text?: string;
    chapterId?: number;
    chapterTitle?: string;
    volumeTitle?: string;
  }>({ open: false });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('talas_editorial_theme', theme);
  }, [theme]);

  // Apply three-act reading paper atmosphere automatically based on current chapter
  useEffect(() => {
    document.documentElement.setAttribute('data-act', chapterToAct(chapterId));
  }, [chapterId]);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/manifest.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: NovelManifest) => setManifest(data))
      .catch(() => setLoadError('书目加载失败，请刷新重试。'));
  }, []);

  useEffect(() => {
    const onPop = () => {
      setResumePosition(false);
      setSeamlessDrum(false);
      setChapterId(parseUrlChapter());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openChapter = useCallback(
    (id: number, shouldResume = false, isDrumBeat = false) => {
      const clamped = Math.min(80, Math.max(1, id));
      setResumePosition(shouldResume);
      setSeamlessDrum(isDrumBeat);
      setChapterId(clamped);
      setLastReadChapter(clamped);
      localStorage.setItem('talas_last_chapter', String(clamped));
      setFurthestChapter((prev) => {
        const next = Math.max(prev, clamped);
        localStorage.setItem('talas_furthest_chapter', String(next));
        return next;
      });
      const url = new URL(window.location.href);
      url.searchParams.set('ch', String(clamped));
      url.hash = '';
      window.history.pushState({ ch: clamped }, '', url.toString());
    },
    []
  );

  const handleCompleteBook = useCallback(() => {
    setBookCompleted(true);
    localStorage.setItem('talas_book_completed', '1');
  }, []);

  const handleResetProgress = useCallback(() => {
    setLastReadChapter(null);
    setFurthestChapter(1);
    setBookCompleted(false);
    localStorage.removeItem('talas_last_chapter');
    localStorage.removeItem('talas_furthest_chapter');
    localStorage.removeItem('talas_book_completed');
    for (let i = 1; i <= 80; i++) {
      localStorage.removeItem(`talas_para_${i}`);
    }
  }, []);

  const backCover = useCallback(() => {
    setChapterId(null);
    setResumePosition(false);
    setSeamlessDrum(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('ch');
    url.hash = '';
    window.history.pushState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      ambientAudio.setEnabled(next, soundPreset);
      return next;
    });
  }, [soundPreset]);

  const handleChangeSoundPreset = useCallback((p: SoundPreset) => {
    setSoundPreset(p);
    ambientAudio.setPreset(p);
  }, []);

  const handleChangeSoundVolume = useCallback((v: number) => {
    setSoundVolume(v);
    ambientAudio.setVolume(v);
  }, []);

  useEffect(() => {
    if (!manifest) return;
    if (chapterId) {
      const ch = manifest.chapters.find((c) => c.id === chapterId);
      if (ch) {
        document.title = `${ch.title} · 怛罗斯川`;
        return;
      }
    }
    document.title = '怛罗斯川 · 八卷八十章盛唐西域史诗';
  }, [manifest, chapterId]);

  // Compute progress-driven opening cinema act:
  // Completed book -> Act 2 (南窗旧纸), Vol 4-8 -> Act 1 (河中落日), First visit / Vol 1-3 -> Act 0 (雪岭朱旗)
  const initialCoverAct: CoverAct = bookCompleted
    ? 2
    : lastReadChapter && lastReadChapter >= 31
      ? 1
      : 0;

  if (loadError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-6 text-center text-[var(--ink)]">
        <p className="text-sm text-[var(--accent)]">{loadError}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 border border-[var(--hairline-strong)] px-4 py-2 text-xs tracking-widest"
        >
          重新载入
        </button>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#142024] font-brush text-2xl tracking-[0.28em] text-[#ffebc6]/80">
        怛罗斯川
      </div>
    );
  }

  return (
    <>
      <AnimatePresence mode="wait">
        {chapterId ? (
          <motion.div
            key="reader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: seamlessDrum ? 0.14 : 0.36 }}
          >
            <ReaderView
              manifest={manifest}
              chapterId={chapterId}
              resumePosition={resumePosition}
              seamlessDrum={seamlessDrum}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'xuan' ? 'ink' : 'xuan'))}
              soundOn={soundOn}
              soundPreset={soundPreset}
              soundVolume={soundVolume}
              autoSoundFollow={autoSoundFollow}
              onToggleSound={handleToggleSound}
              onChangeSoundPreset={handleChangeSoundPreset}
              onChangeSoundVolume={handleChangeSoundVolume}
              onToggleAutoSoundFollow={() => setAutoSoundFollow((v) => !v)}
              onSelectChapter={(id, isDrumBeat = false) => openChapter(id, false, isDrumBeat)}
              onCompleteBook={handleCompleteBook}
              onBackCover={backCover}
              onOpenQuoteCard={(text: string, ch: ChapterData) =>
                setQuoteModal({
                  open: true,
                  text,
                  chapterId: ch.id,
                  chapterTitle: ch.title,
                  volumeTitle: ch.volumeTitle,
                })
              }
            />
          </motion.div>
        ) : (
          <motion.div
            key="cover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36 }}
          >
            <CoverView
              manifest={manifest}
              initialAct={initialCoverAct}
              lastReadChapter={lastReadChapter}
              furthestChapter={furthestChapter}
              bookCompleted={bookCompleted}
              soundOn={soundOn}
              onToggleSound={handleToggleSound}
              onOpenChapter={(id, shouldResume = false) => openChapter(id, shouldResume, false)}
              onResetProgress={handleResetProgress}
              onOpenQuoteCard={(text, chId, chTitle, volTitle) =>
                setQuoteModal({
                  open: true,
                  text,
                  chapterId: chId,
                  chapterTitle: chTitle,
                  volumeTitle: volTitle,
                })
              }
            />
          </motion.div>
        )}
      </AnimatePresence>

      <QuoteCardModal
        isOpen={quoteModal.open}
        onClose={() => setQuoteModal((prev) => ({ ...prev, open: false }))}
        initialText={quoteModal.text}
        chapterId={quoteModal.chapterId}
        chapterTitle={quoteModal.chapterTitle}
        volumeTitle={quoteModal.volumeTitle}
      />
    </>
  );
};

export default App;
