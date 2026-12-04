"""合并并校验乌龙茶调研分片，生成最终 md / json。

用法：python _merge.py
只读取 _parts/ 下的分片，写出 docs/research/ 下两个最终文件，不修改任何分片。
"""
import json
from collections import Counter, defaultdict
from pathlib import Path

BASE = Path(r"G:\jiemi\WorkSpace_idea\ZiDrinkWhat\docs\research")
PARTS = BASE / "_parts"

JSON_ORDER = ["root-oolong.json", "sec-02-wuyi.json", "sec-03-anxi.json",
              "sec-04-dancong.json", "sec-05-taiwan.json"]
MD_ORDER = ["_header.md", "sec-01-standards.md", "sec-02-wuyi.md",
            "sec-03-anxi.md", "sec-04-dancong.md", "sec-05-taiwan.md", "_footer.md"]

REQUIRED_KEYS = ["id", "name", "aliases", "category", "subcategory", "level", "parent_id",
                 "path", "region", "mountain", "aroma_type", "roast_level", "flavor_tags",
                 "aroma_tags", "brew", "notes", "name_basis", "fact_flags", "sources"]

FAMILY_ORDER = ["武夷岩茶", "安溪乌龙", "凤凰单丛", "台湾乌龙"]


def load_entries():
    entries, problems = [], []
    for fn in JSON_ORDER:
        fp = PARTS / fn
        if not fp.exists():
            problems.append(f"[缺失分片] {fn}")
            continue
        try:
            data = json.loads(fp.read_text(encoding="utf-8-sig"))
        except json.JSONDecodeError as e:
            problems.append(f"[JSON 解析失败] {fn}: {e}")
            continue
        if not isinstance(data, list):
            problems.append(f"[结构错误] {fn} 顶层不是数组")
            continue
        for i, e in enumerate(data):
            if not isinstance(e, dict):
                problems.append(f"[结构错误] {fn}[{i}] 不是对象")
                continue
            e["_src"] = fn
            entries.append(e)
    return entries, problems


def check(entries):
    problems = []
    ids = Counter(e.get("id") for e in entries)
    for i, c in ids.items():
        if c > 1:
            problems.append(f"[id 重复] {i} 出现 {c} 次")
    by_id = {e.get("id"): e for e in entries}
    for e in entries:
        tag = f"{e.get('_src')}::{e.get('id')}"
        for k in REQUIRED_KEYS:
            if k not in e:
                problems.append(f"[缺字段] {tag} 缺 {k}")
        if e.get("category") != "乌龙茶":
            problems.append(f"[category 异常] {tag} = {e.get('category')!r}")
        pid = e.get("parent_id")
        if pid is not None and pid not in by_id:
            problems.append(f"[孤儿节点] {tag} parent_id={pid} 不存在")
        if pid is None and e.get("level") != 0:
            problems.append(f"[层级异常] {tag} level={e.get('level')} 但无 parent_id")
        if pid is not None and pid in by_id:
            if by_id[pid].get("level", -9) != e.get("level", -99) - 1:
                problems.append(f"[层级跳跃] {tag} level={e.get('level')} 父 {pid} level={by_id[pid].get('level')}")
        src = e.get("sources") or []
        if not src:
            problems.append(f"[无来源] {tag}")
        for s in src:
            u = (s or {}).get("url", "")
            if not str(u).startswith("http"):
                problems.append(f"[来源 URL 异常] {tag} -> {u!r}")
        if e.get("level") in (1, 2, 3) and not (e.get("path") or []):
            problems.append(f"[path 缺失] {tag}")
    return problems


def sort_key(e):
    fam = e.get("subcategory") or ""
    fi = FAMILY_ORDER.index(fam) if fam in FAMILY_ORDER else len(FAMILY_ORDER)
    return (e.get("level", 9), fi, str(e.get("id")))


def write_json(entries):
    out = []
    for e in sorted(entries, key=sort_key):
        e = {k: v for k, v in e.items() if k != "_src"}
        out.append({k: e.get(k) for k in REQUIRED_KEYS})
    fp = BASE / "oolong-data.draft.json"
    fp.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return fp, len(out)


def write_md():
    chunks = []
    for fn in MD_ORDER:
        fp = PARTS / fn
        if not fp.exists():
            chunks.append(f"\n<!-- 缺分片：{fn} -->\n")
            continue
        text = fp.read_text(encoding="utf-8-sig").strip()
        if fn == "_header.md":
            chunks.append(text + "\n")
        else:
            chunks.append("\n" + text + "\n")
    fp = BASE / "oolong-taxonomy.md"
    fp.write_text("\n".join(chunks).strip() + "\n", encoding="utf-8")
    return fp


def main():
    entries, problems = load_entries()
    problems += check(entries)
    jp, n = write_json(entries)
    mp = write_md()

    lv = Counter(e.get("level") for e in entries)
    fam = Counter(e.get("subcategory") for e in entries)
    srcs = sum(len(e.get("sources") or []) for e in entries)
    print(f"JSON -> {jp}  ({n} 条)")
    print(f"MD   -> {mp}  ({mp.stat().st_size} bytes)")
    print("level 分布:", dict(sorted(lv.items(), key=lambda x: (x[0] is None, x[0]))))
    print("产区分布:", dict(fam))
    print("来源引用总数:", srcs)
    print(f"问题 {len(problems)} 条:")
    for p in problems:
        print("  -", p)


if __name__ == "__main__":
    main()
