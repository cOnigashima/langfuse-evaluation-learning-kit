#!/usr/bin/env python3
"""07章: Judge の判定を人間参照点と突き合わせる（校正の本体）。

入力は run-judge.mjs のローカルレポート（reports/experiments/generated/*-ch07-*.json）。

人間側のカテゴリは、点数から機械的に導出する。規則は 04章スパイク
(spike-send-scores.mjs) が human 由来 Score を送ったときと同じものを使う:

    完全一致 → match / ±1 → partial_match / それ以外 → mismatch

つまり「人間の verdict」も決めごとである（参照点は正解ではなく決めたこと・04章）。
κ と Spearman は自作する（貼付コード例は使わない・journeys/ch07.md）。

使い方:
    python3 labs/grading-assistant/src/judge-agreement.py \
        reports/experiments/generated/<...>-ch07-judge-v001-r1.json [r2.json r3.json ...]
    複数レポートを渡すと、1本目を主として突合し、全レポート間の判定の揺れも表にする。
"""

import json
import sys
from collections import Counter
from itertools import combinations
from pathlib import Path

VERDICTS = ["match", "partial_match", "mismatch", "reference_issue"]


def human_verdict(candidate_score, human_score):
    """04章スパイクと同じ規則で、人間の点から categorical を導出する。"""
    diff = abs(int(candidate_score) - int(human_score))
    if diff == 0:
        return "match"
    if diff == 1:
        return "partial_match"
    return "mismatch"


def load(path):
    with open(path, encoding="utf-8") as f:
        report = json.load(f)
    rows = {}
    for entry in report.get("results", []):
        if "verdict" not in entry or entry.get("error"):
            continue
        rows[entry["case_id"]] = entry
    return report, rows


def cohen_kappa(pairs, labels):
    """自作 κ。pairs = [(a, b), ...]"""
    n = len(pairs)
    if n == 0:
        return None
    agree = sum(1 for a, b in pairs if a == b) / n
    pa = Counter(a for a, _ in pairs)
    pb = Counter(b for _, b in pairs)
    chance = sum((pa[l] / n) * (pb[l] / n) for l in labels)
    if chance == 1.0:
        return 1.0
    return (agree - chance) / (1 - chance)


def spearman_rho(xs, ys):
    """自作 Spearman ρ（同順位は平均順位）。"""
    n = len(xs)
    if n < 2:
        return None

    def ranks(values):
        order = sorted(range(n), key=lambda i: values[i])
        rank = [0.0] * n
        i = 0
        while i < n:
            j = i
            while j + 1 < n and values[order[j + 1]] == values[order[i]]:
                j += 1
            avg = (i + j) / 2 + 1
            for k in range(i, j + 1):
                rank[order[k]] = avg
            i = j + 1
        return rank

    rx, ry = ranks(xs), ranks(ys)
    mx, my = sum(rx) / n, sum(ry) / n
    cov = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    vx = sum((a - mx) ** 2 for a in rx) ** 0.5
    vy = sum((b - my) ** 2 for b in ry) ** 0.5
    if vx == 0 or vy == 0:
        return None
    return cov / (vx * vy)


def main(paths):
    reports = [load(p) for p in paths]
    main_report, main_rows = reports[0]
    judge_id = main_report.get("judge_prompt", {}).get("id", "?")
    model = main_report.get("judge_llm", {}).get("model", "?")
    print(f"# 突合: {Path(paths[0]).name}")
    print(f"judge={judge_id} model={model} 対象 {len(main_rows)} 件\n")

    # --- matched cases（参照点が使える行だけが分母） ---
    matched = []
    unmatched = []
    for case_id, entry in sorted(main_rows.items()):
        ref = entry.get("reference", {})
        if ref.get("usable") and ref.get("human_score") is not None:
            matched.append(entry)
        else:
            unmatched.append(entry)

    print(f"## matched cases: {len(matched)} 件（参照点なし {len(unmatched)} 件は分母外）\n")
    print("| case | type | 候補 | 人間 | 人間verdict | Judge verdict | 一致 | judge diff | reason 冒頭 |")
    print("| --- | --- | ---: | ---: | --- | --- | :-: | ---: | --- |")
    pairs = []
    diffs_actual = []
    diffs_judge = []
    for entry in matched:
        hv = human_verdict(entry["candidate_score"], entry["reference"]["human_score"])
        jv = entry["verdict"]["grading_agreement"]
        pairs.append((hv, jv))
        # Judge の score_difference は符号なしで返る（v001 実測）。実点差も絶対値で比べる。
        diffs_actual.append(abs(int(entry["candidate_score"]) - int(entry["reference"]["human_score"])))
        diffs_judge.append(abs(float(entry["verdict"].get("score_difference", 0))))
        reason = str(entry["verdict"].get("reason", "")).replace("\n", " ")[:48]
        mark = "✓" if hv == jv else "✗"
        print(
            f"| {entry['case_id']} | {entry['case_type']} | {entry['candidate_score']} "
            f"| {entry['reference']['human_score']} | {hv} | {jv} | {mark} "
            f"| {entry['verdict'].get('score_difference')} | {reason} |"
        )

    # --- 混同行列（行=人間 / 列=Judge） ---
    print("\n## 混同行列（行=人間の導出verdict / 列=Judge）\n")
    counts = Counter(pairs)
    used = [l for l in VERDICTS if any(l in p for p in pairs)]
    header = "| 人間\\Judge | " + " | ".join(used) + " |"
    print(header)
    print("| --- |" + " --- |" * len(used))
    for hl in used:
        row = [str(counts.get((hl, jl), 0)) for jl in used]
        print(f"| {hl} | " + " | ".join(row) + " |")

    agree = sum(1 for a, b in pairs if a == b)
    kappa = cohen_kappa(pairs, VERDICTS)
    rho = spearman_rho(diffs_actual, diffs_judge)
    print(f"\n- 全体一致率: {agree}/{len(pairs)} = {agree/len(pairs):.3f}" if pairs else "")
    print(f"- Cohen's κ（自作）: {kappa:.3f}" if kappa is not None else "- κ: n/a")
    print(
        f"- Spearman ρ（自作・|実点差| vs |Judge申告の点差|）: {rho:.3f}"
        if rho is not None
        else "- ρ: n/a（分散なし）"
    )

    # --- 参照点なしの行（この章の入口の問いの実物） ---
    if unmatched:
        print("\n## 参照点なしの行（Judge は reference なしで判定）\n")
        print("| case | type | 候補 | Judge verdict | critical | reason 冒頭 |")
        print("| --- | --- | ---: | --- | :-: | --- |")
        for entry in unmatched:
            v = entry["verdict"]
            reason = str(v.get("reason", "")).replace("\n", " ")[:60]
            print(
                f"| {entry['case_id']} | {entry['case_type']} | {entry['candidate_score']} "
                f"| {v['grading_agreement']} | {v.get('critical_error')} | {reason} |"
            )

    # --- critical_error フラグ ---
    crit = [e for e in main_rows.values() if e["verdict"].get("critical_error") is True]
    print(f"\n## critical_error=true: {len(crit)} 件 " + str([e["case_id"] for e in crit]))

    # --- レイテンシ・トークン（仮説5の材料） ---
    lat = [e.get("latency_ms", 0) for e in main_rows.values()]
    toks = [e.get("usage", {}).get("total", 0) for e in main_rows.values()]
    if lat:
        print(
            f"\n## コスト: 平均 {sum(lat)/len(lat)/1000:.1f} 秒/件 "
            f"(min {min(lat)/1000:.1f} / max {max(lat)/1000:.1f}) "
            f"/ 平均 {sum(toks)/len(toks):.0f} tokens/件"
        )

    # --- 複数レポート間の揺れ ---
    if len(reports) > 1:
        print("\n# 判定の揺れ（レポート間比較）\n")
        names = [Path(p).name.split("-ch07-")[-1].replace(".json", "") for p in paths]
        print("| case | " + " | ".join(names) + " | 揺れ |")
        print("| --- |" + " --- |" * (len(names) + 1))
        all_cases = sorted({c for _, rows in reports for c in rows})
        moved = 0
        for case_id in all_cases:
            verdicts = []
            for _, rows in reports:
                e = rows.get(case_id)
                verdicts.append(e["verdict"]["grading_agreement"] if e else "-")
            wobble = len({v for v in verdicts if v != "-"}) > 1
            moved += 1 if wobble else 0
            print(f"| {case_id} | " + " | ".join(verdicts) + f" | {'←動いた' if wobble else ''} |")
        print(f"\n動いたのは {moved} / {len(all_cases)} 件")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1:])
