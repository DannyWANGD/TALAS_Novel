export type AtmosphereType =
  | 'snow'
  | 'lapis'
  | 'desert'
  | 'steppe'
  | 'fire'
  | 'ash'
  | 'ocean'
  | 'rain';

export type SoundPreset = 'wind-snow' | 'desert-sand' | 'battle-night' | 'sea-rain';

export type ReadingTheme = 'ink' | 'xuan' | 'minimal';

export interface VolumeMeta {
  id: number;
  title: string;
  chapterStart: number;
  chapterEnd: number;
  chapterCount: number;
  cjkCount: number;
  subtitle: string;
  yearSpan: string;
  location: string;
  atmosphere: AtmosphereType;
  sound: SoundPreset;
  accent: string;
  secondary: string;
  seal: string;
  art: string;
  epigraph: string;
  summary: string;
}

export interface ChapterMeta {
  id: number;
  paddedId: string;
  volumeId: number;
  volumeTitle: string;
  title: string;
  cjkCount: number;
  readMinutes: number;
  teaser: string;
}

export interface ContentBlock {
  type: 'paragraph' | 'excerpt' | 'divider';
  text?: string;
}

export interface ChapterData extends ChapterMeta {
  atmosphere: AtmosphereType;
  sound: SoundPreset;
  yearSpan: string;
  location: string;
  volumeArt: string;
  blocks: ContentBlock[];
}

export interface NovelManifest {
  bookTitle: string;
  subtitle: string;
  motto: string;
  totalVolumes: number;
  totalChapters: number;
  totalCjk: number;
  generatedAt: string;
  volumes: VolumeMeta[];
  chapters: ChapterMeta[];
}
