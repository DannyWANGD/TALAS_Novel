export interface CuratedQuote {
  text: string;
  chapterId: number;
  chapterTitle: string;
  volumeTitle: string;
}

export const CURATED_QUOTES: CuratedQuote[] = [
  {
    text: '背旗之日，非第五日始也。',
    chapterId: 80,
    chapterTitle: '怛罗斯川',
    volumeTitle: '长安不闻',
  },
  {
    text: '有些纸角晚到一步，日后就没人认它早到过。',
    chapterId: 2,
    chapterTitle: '苏连译文',
    volumeTitle: '雪落安西',
  },
  {
    text: '石国降门太静了。当年策马入城、稳坐胡床受印时只道那是畏威，如今刀风压颈才知，那是信用碎了的声音。',
    chapterId: 77,
    chapterTitle: '寒关陨将',
    volumeTitle: '长安不闻',
  },
  {
    text: '武人刀口下欠过的账，不能拿毛笔赖掉！',
    chapterId: 74,
    chapterTitle: '陌刀无言',
    volumeTitle: '长安不闻',
  },
  {
    text: '真相本身已经足够难看，何须再替胜利者伪造半个假字。',
    chapterId: 68,
    chapterTitle: '临刃拒笔',
    volumeTitle: '西海经行',
  },
  {
    text: '将军守刀，杜衡守笔。',
    chapterId: 78,
    chapterTitle: '密书溯迹',
    volumeTitle: '长安不闻',
  },
];
