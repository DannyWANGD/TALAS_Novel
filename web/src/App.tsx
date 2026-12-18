import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { NovelManifest, SoundPreset } from './types';
import { HomePage } from './components/HomePage';
import { ReaderPage } from './components/ReaderPage';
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

export const App: React.FC = () => {
  const [manifest, setManifest] = useState<NovelManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chapterId, setChapterId] = useState<number | null>(() => parseUrlChapter());
  const [resumePosition, setResumePosition] = useState<boolean>(false);

  const [lastReadChapter, setLastReadChapter] = useState<number | null>(() => {
    const saved = localStorage.getItem('talas_last_chapter');
    const n = saved ? parseInt(saved, 10) : NaN;
    return !Number.isNaN(n) && n >= 1 && n <= 80 ? n : null;
  });

  const [theme, setTheme] = useState<'xuan' | 'ink'>(() => {
    const saved = localStorage.getItem('talas_editorial_theme');
    return saved === 'ink' ? 'ink' : 'xuan';
  });

  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [soundPreset, setSoundPreset] = useState<SoundPreset>('wind-snow');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('talas_editorial_theme', theme);
  }, [theme]);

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
      setChapterId(parseUrlChapter());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openChapter = useCallback((id: number, shouldResume = false) => {
    const clamped = Math.min(80, Math.max(1, id));
    setResumePosition(shouldResume);
    setChapterId(clamped);
    setLastReadChapter(clamped);
    localStorage.setItem('talas_last_chapter', String(clamped));
    const url = new URL(window.location.href);
    url.searchParams.set('ch', String(clamped));
    url.hash = '';
    window.history.pushState({ ch: clamped }, '', url.toString());
  }, []);

  const backHome = useCallback(() => {
    setChapterId(null);
    setResumePosition(false);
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

  useEffect(() => {
    if (!manifest) return;
    if (chapterId) {
      const ch = manifest.chapters.find((c) => c.id === chapterId);
      if (ch) {
        document.title = `${ch.title} · 怛罗斯川`;
        return;
      }
    }
    document.title = '怛罗斯川 · 盛唐向西的最后三千里';
  }, [manifest, chapterId]);

  if (loadError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-6 text-center text-[var(--ink)]">
        <p className="text-sm text-[var(--accent)]">{loadError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 border border-[var(--border-strong)] px-4 py-2 text-xs tracking-widest"
        >
          重新载入
        </button>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] font-song text-sm tracking-[0.3em] text-[var(--ink-muted)]">
        怛罗斯川
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {chapterId ? (
        <motion.div
          key="reader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <ReaderPage
            manifest={manifest}
            chapterId={chapterId}
            resumePosition={resumePosition}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'xuan' ? 'ink' : 'xuan'))}
            soundOn={soundOn}
            onToggleSound={handleToggleSound}
            onChangeSoundPreset={handleChangeSoundPreset}
            onSelectChapter={(id) => openChapter(id, false)}
            onBackHome={backHome}
          />
        </motion.div>
      ) : (
        <motion.div
          key="home"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <HomePage
            manifest={manifest}
            lastReadChapter={lastReadChapter}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'xuan' ? 'ink' : 'xuan'))}
            soundOn={soundOn}
            onToggleSound={handleToggleSound}
            onOpenChapter={openChapter}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default App;
