"""Summarize the box scores bundled in the archived kbodatatools 0.0.1 wheel.

Needs h5py + numpy. Read only the two listed data files. No package code is
installed or executed. Only aggregate counts leave the process.
Source: https://pypi.org/project/kbodatatools/0.0.1/ (LOPES-HUFS).
python -m pip download --no-deps --only-binary=:all: -d dist kbodatatools==0.0.1
python tools/measure-contact-reference-1214.py dist/kbodatatools-0.0.1-*.whl
"""

import argparse
import csv
import hashlib
import io
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

import h5py
import numpy as np

SHA = "44f380f3ae61cb8d4976390db5b1ca8c9ea66eb157525f21bb943c6414c5a085"
HIT = ("안", "2", "3", "홈")
FOUL = ("1파", "2파", "3파", "우파", "유파", "좌파", "투파", "포파")


def read(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected kbodatatools archive")
    with ZipFile(path) as z:
        raw = z.read("kbodatatools/data/KBO_factor_list.csv")
        try:
            table = raw.decode("utf-8-sig")
        except UnicodeDecodeError:
            table = raw.decode("cp949")
        codes = {
            int(t["code"]): t["factor_list"] for t in csv.DictReader(io.StringIO(table))
        }
        with h5py.File(
            io.BytesIO(z.read("kbodatatools/data/KBO_full_data.h5")), "r"
        ) as f:
            return codes, f["batter_data"][:], f["pitcher_data"][:]


def box_scores(codes, bats, pits):
    # Two appearances by one batter in an inning use concatenated four-digit codes.
    d = np.stack([bats["inning" + str(i)] for i in range(1, 13)]).T
    result = np.column_stack((d // 10000, d % 10000))
    if set(np.unique(result)) - set(codes):
        raise ValueError("Missing result label")
    games = defaultdict(lambda: defaultdict(list))
    pitching = defaultdict(Counter)
    for r in pits:
        key = (r["gameinfo"], r["team"])
        pitching[key].update(
            {
                k: int(r[k])
                for k in (
                    "numberofbat",
                    "pitching_num",
                    "AB",
                    "H",
                    "homerun",
                    "losepoints",
                )
            }
        )
    for r, v in zip(bats, result):
        games[r["gameinfo"]][r["team"]].append((r, [int(x) for x in v if x]))
    # Reject an entire game on inconsistent rows. A game with a missing
    # appearance must not contribute either a numerator or a denominator.
    for gid, teams in games.items():
        if len(teams) != 2:
            raise ValueError("Expected exactly two clubs")
        valid = True
        pitches = 0
        bat = []
        for tm, rows in teams.items():
            opp = next(t for t in teams if t != tm)
            p = pitching[(gid, opp)]
            pitches += p["pitching_num"]
            ab = h = pa = hr = runs = 0
            for r, xs in rows:
                total = sum(1000 <= x < 1400 for x in xs)
                valid &= total == r["H"]
                ab += int(r["AB"])
                h += total
                hr += sum(1300 <= x < 1400 for x in xs)
                pa += len(xs)
                runs += int(r["R"])
                bat.append((int(r["id"]), int(r["AB"]), int(r["R"]), xs))
            valid &= (pa, ab, h, hr, runs) == tuple(
                p[k] for k in ("numberofbat", "AB", "H", "homerun", "losepoints")
            )
        yield int(gid[:4]), bat if valid else [], pitches


def hitting_line(cnt):
    h = sum(cnt[k] for k in (10, 11, 12, 13))
    bb, hbp = cnt[30] + cnt[32], cnt[31]
    den = cnt["ab"] + bb + hbp + cnt[50]
    weighted = (
        0.69 * bb
        + 0.72 * hbp
        + 0.89 * cnt[10]
        + 1.27 * cnt[11]
        + 1.62 * cnt[12]
        + 2.10 * cnt[13]
    )
    return weighted / den, (h + bb + hbp) / den


def ranks(players):
    # Apply the game's wRC+ equation to the same competition format (144 games).
    league = Counter()
    for c in players.values():
        league.update(c)
    w, obp = hitting_line(league)
    factor = max(0.8, w / max(0.2, obp))
    runs = league["r"] / league["pa"]
    threshold = 446
    result = []
    for c in players.values():
        if c["pa"] >= threshold:
            x, _ = hitting_line(c)
            result.append(math.floor(0.5 + 100 * ((x - w) / factor + runs) / runs))
    result.sort(reverse=True)
    return {"n": len(result), "wrcPlus": [result[i] for i in (0, 4, 9, 19, 29, -3)]}


def measure(path):
    codes, bats, pits = read(path)
    by_year = defaultdict(Counter)
    players = defaultdict(lambda: defaultdict(Counter))
    for year, bat, pitches in box_scores(codes, bats, pits):
        stats = by_year[year]
        if not bat:
            stats["skipped"] += 1
            continue
        stats["games"] += 1
        stats["pitches"] += pitches
        for id_, ab, r, xs in bat:
            person = players[year][id_]
            person["ab"] += ab
            person["r"] += r
            person["pa"] += len(xs)
            person.update(x // 100 for x in xs)
            for x in xs:
                stats["pa"] += 1
                label = codes[x]
                if x // 100 in (20, 21):
                    stats["strikeouts"] += 1
                if x // 100 in (30, 32):
                    stats["walks"] += 1
                if x // 100 == 31:
                    stats["hbp"] += 1
                if 1000 <= x < 1400:
                    kind = HIT[x // 100 - 10]
                    stats["hit"] += 1
                    stats["all_" + kind] += 1
                    if label in ("좌중" + kind, "우중" + kind):
                        stats[label] += 1
                if 7400 <= x < 7500:
                    if label not in FOUL:
                        raise ValueError("Unknown foul category")
                    stats[label] += 1
                    stats["foulOut"] += 1
    full = Counter()
    for s in by_year.values():
        full.update(s)

    # Include all reconciled games in the 144-game era, like the overall
    # rate. Also report only complete seasons (2019 lacks one box score).
    def qualified_rates(complete):
        return sorted(
            100 * c[74] / c["pa"]
            for year, roster in players.items()
            if year >= 2015 and (not complete or by_year[year]["games"] == 720)
            for c in roster.values()
            if c["pa"] >= 446
        )

    rates = qualified_rates(False)
    complete = qualified_rates(True)
    if (len(complete), sum(x >= 4 for x in complete)) != (216, 6):
        raise ValueError("Complete seasons do not match the reference")
    return {
        "archive": SHA,
        "qualifiedFoulOuts": {
            "hitters": len(rates),
            "completeSeasons": {
                "hitters": len(complete),
                "atLeast4Pct": sum(x >= 4 for x in complete),
            },
            "atLeast4Pct": sum(x >= 4 for x in rates),
            "p10_p50_p90": [
                round(rates[math.ceil(q * len(rates)) - 1], 2) for q in (0.1, 0.5, 0.9)
            ],
        },
        "years": dict(sorted(by_year.items())),
        "totals": full,
        "qualified": {
            year: ranks(players[year])
            for year, s in by_year.items()
            if year >= 2015 and s["games"] == 720
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    report = measure(parser.parse_args().archive)
    totals = report["totals"]
    if (
        totals["games"],
        totals["skipped"],
        totals["pa"],
        totals["hit"],
        totals["foulOut"],
    ) != (6346, 2, 497556, 120403, 11140):
        raise ValueError("Source reconciliation failed")
    print(json.dumps(report, ensure_ascii=False, sort_keys=True, indent=2))
