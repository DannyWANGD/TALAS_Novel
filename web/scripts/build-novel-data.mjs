import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_ROOT, '..');
const DRAFTS_ROOT = path.join(REPO_ROOT, '小说正文', '草稿');
const OUT_ROOT = path.join(WEB_ROOT, 'public', 'data');
const OUT_CHAPTERS = path.join(OUT_ROOT, 'chapters');

const VOLUME_META = {
  1: {
    subtitle: '天宝八载冬 · 龟兹安西',
    yearSpan: '749 冬',
    location: '龟兹 · 安西大都护府',
    atmosphere: 'snow',
    sound: 'wind-snow',
    accent: '#5ec3cf',
    secondary: '#d7b46a',
    seal: '雪落安西',
    epigraph: '有些纸角晚到一步，日后就没人认它早到过。',
    summary: '天宝八载大雪封山，一封双层封泥的拔汗那急书传入龟兹。译官苏连疑词拒顺，夜死西厩大火；军府书记杜衡揣着焦纸半字与冷灰残泥，踏入盛唐边疆最深的裂隙。',
  },
  2: {
    subtitle: '天宝九载春 · 石国赭时',
    yearSpan: '750 春',
    location: '石国（赭时）· 河中东道',
    atmosphere: 'lapis',
    sound: 'desert-sand',
    accent: '#3999a8',
    secondary: '#c44230',
    seal: '石国无门',
    epigraph: '这降门倒静得连条狗都不敢叫一声。',
    summary: '高仙芝铁骑压城，石国东门悄然出降，降约中却少了“不徙王族”五字。西北水闸血染春渠，六辆包铁重车载走瑟瑟与生金；少年王子阿悉兰携缺角旧印西遁，河中风云骤变。',
  },
  3: {
    subtitle: '天宝九载秋至十载春 · 木鹿与撒马尔罕',
    yearSpan: '750 秋 – 751 春',
    location: '木鹿 · 撒马尔罕 · 铁市',
    atmosphere: 'desert',
    sound: 'desert-sand',
    accent: '#d7b46a',
    secondary: '#b84632',
    seal: '黑衣新朝',
    epigraph: '新朝不听哭诉，新朝只看税册、草价与河道。',
    summary: '阿拔斯黑旗立于木鹿，齐亚德与总稽核官萨利赫以税册与铁腕重塑河中；娜氏商行暗中流转青册双账，葛逻禄铁市盐路生怨，安西高牙大帐终决意先发制人。',
  },
  4: {
    subtitle: '天宝十载春夏 · 勃达岭至怛罗斯川',
    yearSpan: '751 春夏',
    location: '勃达岭 · 碎叶 · 楚河 · 怛罗斯',
    atmosphere: 'steppe',
    sound: 'desert-sand',
    accent: '#c9934c',
    secondary: '#4d8f9c',
    seal: '千里入局',
    epigraph: '老臣力竭难独压，唯以旧铜过所半印为凭——勿轻前驱。',
    summary: '三万安西与诸蕃大军翻越天山冰坂、西越干枯旧驿。二十岁赤河信使帖木儿历劫五十余日携血牒撞上西哨弩箭，判官裴玄符独坐灯下将警告锁入黑漆铜锁木箱。',
  },
  5: {
    subtitle: '天宝十载七月 · 怛罗斯五日血战',
    yearSpan: '751 七月',
    location: '怛罗斯川 · 东西两岸',
    atmosphere: 'fire',
    sound: 'battle-night',
    accent: '#c44230',
    secondary: '#d7b46a',
    seal: '五日怛罗斯',
    epigraph: '鼓槌悬在半空尚未砸落。背旗，只差那一声鼓。',
    summary: '劲弩初捷、深壕折锐、截堰断水、干沟死使、夜脊移旗。五昼夜烈日与窒息厮杀里，信用一点点碎尽，第五日浓雾散尽前，北坡葛逻禄骑兵悄然割断了绊马索。',
  },
  6: {
    subtitle: '天宝十载七月至八月 · 东峡与赭时',
    yearSpan: '751 七月 – 八月',
    location: '怛罗斯东峡 · 赭时 · 药杀水',
    atmosphere: 'ash',
    sound: 'wind-snow',
    accent: '#9ca8b8',
    secondary: '#c44230',
    seal: '败者西行',
    epigraph: '记在靴底的不是败仗，是这些活过的人不该无名。',
    summary: '惊鼓背旗、大阵崩裂，段秀实夜峡横马责李嗣业，郑九护簿气绝于红柳坡。杜衡亲手将十四页沾血军簿缝入靴底，在俘营估价与齐亚德黑帐审笔间死守真相。',
  },
  7: {
    subtitle: '天宝十载秋至宝应初 · 撒马尔罕与西海',
    yearSpan: '751 秋 – 762 初',
    location: '撒马尔罕 · 木鹿 · 波斯湾尸罗夫港',
    atmosphere: 'ocean',
    sound: 'sea-rain',
    accent: '#4db6c5',
    secondary: '#ebd299',
    seal: '西海经行',
    epigraph: '真相本身已经足够难看，何须再替胜利者伪造半个假字。',
    summary: '十年西行流亡：康河白水纸坊、木鹿秋市草牌、三易密书揭底、乌尔朔割带留镞、娜氏家族血账崩塌。杜衡当堂折笔拒写假文，西海月下接过青册抄本，末页赫然写着“裴玄符”。',
  },
  8: {
    subtitle: '宝应元年至大历九年 · 广州、潼关与长安',
    yearSpan: '762 – 774',
    location: '广州 · 潼关 · 长安 · 珠江口',
    atmosphere: 'rain',
    sound: 'sea-rain',
    accent: '#d7b46a',
    secondary: '#5ec3cf',
    seal: '长安不闻',
    epigraph: '一阵微咸的海风穿过南窗，空白麻纸翻开了新的一页。',
    summary: '安史劫后归唐，世人已无余力听十年前旧败。重逢段秀实、追忆李嗣业与高仙芝潼关冤死、延政坊启锁黑漆箱重获苏连旧笔；杜衡终隐居广州，以《西行录》与《失名者附录》迎向海风新页。',
  },
};

function countCjk(text) {
  const matches = text.match(/[\u4e00-\u9fff]/g);
  return matches ? matches.length : 0;
}

function parseChapterTitle(headingLine, fileName) {
  const clean = headingLine.replace(/^#+\s*/, '').trim();
  // Match "# 第01章《安西雪令》" or "# 第七十一章 广州归雨"
  const m1 = clean.match(/《([^》]+)》/);
  if (m1) return m1[1].trim();
  const m2 = clean.match(/第[零一二三四五六七八九十百\d]+章\s+(.+)$/);
  if (m2) return m2[1].trim();
  const m3 = fileName.match(/第\d+章_(.+)\.md$/);
  return m3 ? m3[1].trim() : clean;
}

function parseBlocks(rawContent) {
  const lines = rawContent.replace(/\r\n/g, '\n').split('\n');
  let titleLine = '';
  const bodyLines = [];
  let seenTitle = false;

  for (const line of lines) {
    if (!seenTitle && line.trim().startsWith('#')) {
      titleLine = line.trim();
      seenTitle = true;
      continue;
    }
    bodyLines.push(line);
  }

  const blocks = [];
  for (const rawLine of bodyLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^(\*\*\*+|---+)$/.test(trimmed)) {
      blocks.push({ type: 'divider' });
      continue;
    }
    // Check if paragraph is wrapped in *...* (quote/manuscript excerpt)
    let isExcerpt = false;
    let text = trimmed;
    if (/^\*[^*].*[^*]\*$/.test(text)) {
      isExcerpt = true;
      text = text.slice(1, -1).trim();
    }
    // Strip any accidental markdown bold/italic leftovers cleanly
    text = text.replace(/\*\*([^*\n]+?)\*\*/g, '$1');
    text = text.replace(/\*([^*\n]+?)\*/g, '$1');

    blocks.push({
      type: isExcerpt ? 'excerpt' : 'paragraph',
      text,
    });
  }

  return { titleLine, blocks };
}

function main() {
  if (!fs.existsSync(DRAFTS_ROOT)) {
    throw new Error(`Drafts directory not found: ${DRAFTS_ROOT}`);
  }

  fs.mkdirSync(OUT_CHAPTERS, { recursive: true });

  const volDirs = fs
    .readdirSync(DRAFTS_ROOT)
    .filter((d) => /^卷\d+_/.test(d) && fs.statSync(path.join(DRAFTS_ROOT, d)).isDirectory())
    .sort();

  const volumes = [];
  const allChapters = [];
  let grandTotalCjk = 0;

  for (const volDir of volDirs) {
    const vm = volDir.match(/^卷(\d+)_(.+)$/);
    if (!vm) continue;
    const volNum = parseInt(vm[1], 10);
    const volTitle = vm[2];
    const meta = VOLUME_META[volNum];

    const chapterFiles = fs
      .readdirSync(path.join(DRAFTS_ROOT, volDir))
      .filter((f) => f.endsWith('.md'))
      .sort();

    let volCjk = 0;
    const volChapterIds = [];

    for (const file of chapterFiles) {
      const fullPath = path.join(DRAFTS_ROOT, volDir, file);
      const raw = fs.readFileSync(fullPath, 'utf-8');
      const cm = file.match(/第(\d+)章/);
      const chNum = cm ? parseInt(cm[1], 10) : allChapters.length + 1;
      const { titleLine, blocks } = parseBlocks(raw);
      const title = parseChapterTitle(titleLine, file);
      const plainText = blocks
        .filter((b) => b.text)
        .map((b) => b.text)
        .join('\n');
      const cjkCount = countCjk(plainText);
      const readMinutes = Math.max(8, Math.round(cjkCount / 420));

      // Extract a clean atmospheric teaser from first 2 paragraphs
      const firstPara = blocks.find((b) => b.type === 'paragraph' && b.text.length >= 24)?.text || '';
      const teaser = firstPara.length > 76 ? firstPara.slice(0, 76).replace(/[，、：；]$/, '') + '……' : firstPara;

      volCjk += cjkCount;
      grandTotalCjk += cjkCount;
      volChapterIds.push(chNum);

      const chapterSummary = {
        id: chNum,
        paddedId: String(chNum).padStart(3, '0'),
        volumeId: volNum,
        volumeTitle: volTitle,
        title,
        cjkCount,
        readMinutes,
        teaser,
      };
      allChapters.push(chapterSummary);

      const volumeArt = `art/volumes/vol${volNum}.jpg`;
      const chapterPayload = {
        ...chapterSummary,
        atmosphere: meta.atmosphere,
        sound: meta.sound,
        yearSpan: meta.yearSpan,
        location: meta.location,
        volumeArt,
        blocks,
      };
      fs.writeFileSync(
        path.join(OUT_CHAPTERS, `${chapterSummary.paddedId}.json`),
        JSON.stringify(chapterPayload),
        'utf-8'
      );
    }

    volumes.push({
      id: volNum,
      title: volTitle,
      chapterStart: volChapterIds[0],
      chapterEnd: volChapterIds[volChapterIds.length - 1],
      chapterCount: volChapterIds.length,
      cjkCount: volCjk,
      art: `art/volumes/vol${volNum}.jpg`,
      ...meta,
    });
  }

  const manifest = {
    bookTitle: '怛罗斯川',
    subtitle: '盛唐向西的最后三千里',
    motto: '天宝八载至大历九年 · 八卷八十章盛唐西域长篇历史小说',
    totalVolumes: volumes.length,
    totalChapters: allChapters.length,
    totalCjk: grandTotalCjk,
    generatedAt: new Date().toISOString(),
    volumes,
    chapters: allChapters,
  };

  fs.writeFileSync(path.join(OUT_ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(
    `[build-novel-data] Generated ${volumes.length} volumes, ${allChapters.length} chapters, ${grandTotalCjk.toLocaleString()} net CJK.`
  );
}

main();
