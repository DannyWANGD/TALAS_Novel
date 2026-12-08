#!/usr/bin/env python3
"""
《怛罗斯川》自动化正文质检脚本 (novel_lint.py)
用法:
  python 工程文件/novel_lint.py                      # 扫描全书全部草稿
  python 工程文件/novel_lint.py 小说正文/草稿/卷01_雪落安西/卷01_第001章_安西雪令.md  # 扫描单章
"""

import glob
import os
import re
import sys

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# P0: 零容忍硬规则
ZERO_TOLERANCE_RULES = [
    ("章节号自指", re.compile(r"第[一二三四五六七八九十百0-9]+章")),
    ("卷次自指", re.compile(r"前[两三几]卷|第[一二三四五六七八]卷|本卷|(?<![合盖掩地坡墙袖衣泥水马])上卷(?![宗轴来起去了])")),
    ("元叙事词", re.compile(r"章末豪言|这章题|自己的新题|给后文留|旧契入府|旧捷压城")),
    ("错字(捷取)", re.compile(r"捷取")),
    ("官称穿越(段判官/兵马判官/监军簿)", re.compile(r"段判官|兵马判官|监军簿")),
    ("高帅称谓漂移(高大使/高使君)", re.compile(r"高大使|高使君")),
    ("器物穿越(算盘/粮票/盐引/问号/齿轮/县衙/茶砖)", re.compile(r"算盘|粮票|盐引|问号|齿轮|县衙|茶砖")),
    ("地名不统一(怛逻斯)", re.compile(r"怛逻斯")),
    ("葛逻禄错名(阿史那失里)", re.compile(r"阿史那失里")),
    ("史实错误(王死在东路)", re.compile(r"王死在东路")),
    ("称呼错字(帐童)", re.compile(r"帐童")),
    ("现代管理词(可执行/抵押成本)", re.compile(r"可执行|抵押成本")),
]

# P1: AI 惯癖密度阈值 (超过则警告)
DENSITY_RULES = [
    ("明喻(像…)", re.compile(r"像[一这那某有]|仿佛|如同"), 10),
    ("否定递进(不是…而是)", re.compile(r"不是[^，。！？；\n]{1,25}[，、]?而是"), 4),
    ("顿挫套话(没有立刻/并未立刻)", re.compile(r"没有立刻|并未立刻|没有马上|并不急着|不急于"), 3),
    ("旁白点评台词(这句话/这X字)", re.compile(r"这句话[^，。！？\n]{0,12}[很太不却]|这[两三四一]个?字[^，。！？\n]{0,12}[很太不却]"), 2),
    ("公文词簇(待核/旁录/正报/副页/问书)", re.compile(r"待核|旁录|正报|副页|问书"), 20),
]


def split_body(text: str):
    m = re.search(r"(?m)^#+\s*连续性记录", text)
    if m:
        return text[: m.start()].strip(), True
    return text.strip(), False


def check_file(path: str):
    with open(path, "r", encoding="utf-8") as f:
        raw = f.read()

    body, has_cont = split_body(raw)
    lines = body.splitlines()
    cjk_count = len(re.findall(r"[\u4e00-\u9fff]", body))

    p0_hits = []
    # Skip line 1 (chapter title)
    for idx, line in enumerate(lines, 1):
        if idx == 1 and line.startswith("#"):
            continue
        for name, pat in ZERO_TOLERANCE_RULES:
            for m in pat.finditer(line):
                # Allow non-meta "第一卷/第二卷/第三卷" when clearly physical scrolls/ledgers (e.g. 红线纸/旧贡表/旗)
                if name == "卷次自指":
                    ctx = line[max(0, m.start() - 8) : min(len(line), m.end() + 10)]
                    if any(k in ctx for k in ["旧贡表", "红线", "白线", "黑线", "旗库", "解开第一卷"]):
                        continue
                snippet = line[max(0, m.start() - 12) : min(len(line), m.end() + 14)]
                p0_hits.append((name, idx, snippet))

    p1_warns = []
    for name, pat, limit in DENSITY_RULES:
        cnt = len(pat.findall(body))
        if cnt > limit:
            p1_warns.append((name, cnt, limit))

    # Check word count target (6000-9000 CJK, warn if <5500 or >9800)
    if cjk_count < 5500:
        p1_warns.append(("偏短(<5500汉字)", cjk_count, 5500))
    elif cjk_count > 9800:
        p1_warns.append(("偏长/疑注水(>9800汉字)", cjk_count, 9800))

    # Check consecutive near-duplicate sentences (patch collision heuristic)
    non_empty = [(i + 1, l.strip()) for i, l in enumerate(lines) if l.strip() and not l.startswith("#")]
    dup_hits = []
    for i in range(len(non_empty) - 1):
        lno1, s1 = non_empty[i]
        lno2, s2 = non_empty[i + 1]
        if len(s1) >= 8 and len(s2) >= 8 and s1[:6] == s2[:6]:
            dup_hits.append((lno1, lno2, s1[:24], s2[:24]))

    return {
        "file": os.path.relpath(path, REPO_ROOT),
        "cjk": cjk_count,
        "has_cont": has_cont,
        "p0": p0_hits,
        "p1": p1_warns,
        "dups": dup_hits,
    }


def main():
    if len(sys.argv) > 1:
        targets = sys.argv[1:]
    else:
        targets = sorted(glob.glob(os.path.join(REPO_ROOT, "小说正文", "草稿", "*", "*.md")))

    total_p0 = 0
    total_cont = 0
    for t in targets:
        res = check_file(t)
        total_p0 += len(res["p0"])
        if res["has_cont"]:
            total_cont += 1
        status = "PASS" if (not res["p0"] and not res["has_cont"] and not res["dups"]) else "FAIL"
        print(f"[{status}] {res['file']} | {res['cjk']}汉字 | P0={len(res['p0'])} | 附注未剥={res['has_cont']} | P1超标={len(res['p1'])}")
        for name, lno, snip in res["p0"]:
            print(f"   [P0] L{lno} {name}: ...{snip}...")
        for lno1, lno2, s1, s2 in res["dups"]:
            print(f"   [DUP] L{lno1}/L{lno2}: {s1} || {s2}")
        for name, cnt, limit in res["p1"]:
            print(f"   [P1] {name}: {cnt} (上限 {limit})")

    print(f"\n总计扫描 {len(targets)} 章 | P0 硬伤总数: {total_p0} | 含未剥离连续性记录: {total_cont} 章")
    sys.exit(1 if total_p0 > 0 else 0)


if __name__ == "__main__":
    main()
