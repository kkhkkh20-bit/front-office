"""Check field coordinates and barrel classification against frozen Statcast rows.

Source archive https://pypi.org/project/statcast-bigquery/0.5.2/#files
The fixtures were downloaded with pybaseball from Baseball Savant. Read only
the named Parquet files, never install or run the archive. Requires pyarrow,
Node and the current dist/engine.js. Results are aggregate counts only.
python tools/measure-savant-reference-1214.py path/to/statcast_bigquery-0.5.2.tar.gz
"""

import argparse
import gzip
import hashlib
import io
import json
import math
import re
import subprocess
import tarfile
from collections import Counter
from pathlib import Path

import pyarrow.parquet as pq

SHA = "c704fa9e13e6d546b828af58690d32538789a16ba7c72b2881316e877c0c0288"
ROOT = "statcast_bigquery-0.5.2/tests/fixtures/"
ENGINE = Path(__file__).resolve().parents[1] / "dist" / "engine.js"
HITS = {"single", "double", "triple", "home_run"}
PITCH = [
    "game_pk",
    "game_type",
    "game_date",
    "at_bat_number",
    "pitch_number",
    "description",
    "events",
    "des",
    "plate_x",
    "plate_z",
    "sz_top",
    "sz_bot",
    "stand",
    "hit_location",
    "hc_x",
    "hc_y",
    "launch_speed",
    "launch_angle",
    "launch_speed_angle",
]
LEADERS = ["attempts", "avg_hit_speed", "ev95plus", "barrels", "brl_percent"]

# Give the engine only the two measurements. Compare the classifications
# in Python. The first two versions use the game's rounded km/h record.
TEST = """
const fs=require('node:fs');
const engine=fs.readFileSync(process.argv[1],'utf8');
const classify=new Function(engine+';return (v,a)=>{'+
  'const km=v*1.609344,ev=Math.round(km);'+
  'function result(limit){const h={};bxQ(h,"qb","qg",[ev,a,0],"R",bxCell(ev,a),limit);return [h.qb[4],h.qb[5]];}'+
  'return [result(152),result(BX_HARD_MIN),+bxBarrel(km,a)];}')();
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(([v,a])=>classify(v,a))));
"""


def read_table(archive, name, columns):
    member = archive.getmember(ROOT + name + ".parquet")
    if not member.isfile():
        raise ValueError(name)
    raw = archive.extractfile(member).read()
    table = pq.read_table(io.BytesIO(raw), columns=columns, use_threads=False)
    return table.to_pylist()


def reference(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected statcast-bigquery archive")
    with tarfile.open(path, "r:gz") as archive:
        pitches = read_table(archive, "statcast_sample_2024-04-01", PITCH)
        hitters = read_table(archive, "savant_batter_2024", LEADERS)
        pitchers = read_table(archive, "savant_pitcher_2024", LEADERS)
    return pitches, hitters, pitchers


def locations(pitches):
    result = Counter()
    keys = set()
    for p in pitches:
        key = (p["game_pk"], p["at_bat_number"], p["pitch_number"])
        if (
            key in keys
            or p["game_type"] != "R"
            or str(p["game_date"])[:10] != "2024-04-01"
        ):
            raise ValueError("Duplicate or unexpected pitch")
        keys.add(key)
        desc = p["description"]
        plate = p["plate_x"] is not None and p["plate_z"] is not None
        field = p["hc_x"] is not None and p["hc_y"] is not None
        if (p["hc_x"] is None) != (p["hc_y"] is None):
            raise ValueError("Incomplete field coordinate pair")
        if desc == "foul":
            result["foul"] += 1
            result["foulWithPlate"] += plate
            result["foulWithField"] += field
            if p["events"] is not None:
                if p["events"] != "catcher_interf":
                    raise ValueError("Unexpected terminal foul")
                result["interference"] += 1
        elif desc == "hit_into_play":
            result["inplay"] += 1
            result["inplayWithField"] += field
            if p["events"] in HITS:
                result["hits"] += 1
                result["hitsWithField"] += field
            if re.search(r"\bfoul\b", p["des"], re.IGNORECASE):
                if p["events"] != "field_out":
                    raise ValueError("Check foul play description")
                result["caught"] += 1
                result["caughtWithField"] += field
    return {"pitches": len(keys), "games": len({k[0] for k in keys}), **result}


def courses(pitches):
    # Split the plate into thirds by its 17-inch width and the individual
    # hitter's strike-zone height. Keep chases in the nearest outer third.
    # Use the listed outfielder for direction, avoiding any assumptions
    # about the origin or scaling of the source's diagram coordinates.
    groups = {s: {} for s in ("R", "L")}
    for p in pitches:
        if (
            p["description"] != "hit_into_play"
            or p["events"] in {"home_run", "sac_bunt"}
            or re.search(r"foul|bunt", p["des"], re.IGNORECASE)
            or p["launch_angle"] is None
        ):
            continue
        right = p["stand"] == "R"
        row = groups[p["stand"]]
        x = p["plate_x"] * (-12 if right else 12)
        y = (p["plate_z"] - p["sz_bot"]) / (p["sz_top"] - p["sz_bot"])
        horizontal = "in" if x > 17 / 6 else "out" if x < -17 / 6 else "middle"
        vertical = "high" if y > 2 / 3 else "low" if y < 1 / 3 else "mid"
        for k in [horizontal, vertical]:
            r = row.setdefault(k, Counter())
            r["n"] += 1
            r["la"] += p["launch_angle"]
            r["gb"] += p["launch_angle"] < 10
            pos = p["hit_location"]
            if pos in (7, 8, 9):
                r["of"] += 1
                r["pull"] += pos == (7 if right else 9)
                r["oppo"] += pos == (9 if right else 7)
    return groups


def compare(pitches):
    rows = [
        (p["launch_speed"], p["launch_angle"], p["launch_speed_angle"])
        for p in pitches
        if p["description"] == "hit_into_play" and p["launch_speed_angle"] is not None
    ]
    measurements = [[v, a] for v, a, _ in rows]
    if any(not (math.isfinite(v) and math.isfinite(a)) for v, a in measurements):
        raise ValueError("Missing launch speed or angle")
    result = subprocess.run(
        ["node", "-e", TEST, str(ENGINE)],
        input=json.dumps(measurements),
        check=True,
        capture_output=True,
        text=True,
    )
    classifications = json.loads(result.stdout)
    refs = {
        "barrel": [c == 6 for _, _, c in rows],
        "hard": [v >= 95 for v, _, _ in rows],
    }
    counts = {}
    for i, label in enumerate(("hard", "barrel")):
        ref = refs[label]
        models = {
            "old": [old[i] for old, _, _ in classifications],
            "current": [new[i] for _, new, _ in classifications],
        }
        if label == "barrel":
            models["unrounded"] = [raw for _, _, raw in classifications]
        counts[label] = {"positive": sum(ref)}
        for version, values in models.items():
            if len(values) != len(ref) or set(values).difference((0, 1)):
                raise ValueError("Missing engine decisions")
            fp = sum(y and not x for x, y in zip(ref, values))
            fn = sum(x and not y for x, y in zip(ref, values))
            counts[label][version] = {"falsePositive": fp, "falseNegative": fn}
    return {"classified": len(rows), **counts}


def season(rows):
    # The two lists have different 50-BBE cutoffs. Never pool them.
    if min(p["attempts"] for p in rows) < 50:
        raise ValueError("Unexpected player below 50 BBE")
    if any(
        abs(p["brl_percent"] - p["barrels"] / p["attempts"] * 100) > 0.051 for p in rows
    ):
        raise ValueError("Barrel percentage inconsistent with counts")
    n = sum(p["attempts"] for p in rows)
    return {
        "players": len(rows),
        "bbe": n,
        "hard": sum(p["ev95plus"] for p in rows),
        "barrels": sum(p["barrels"] for p in rows),
        "avgMphApprox": round(
            sum(p["avg_hit_speed"] * p["attempts"] for p in rows) / n, 3
        ),
    }


def saved_hitters(paths, foul_rates):
    """Yield native first-team batter totals, one player per saved season."""
    seen = set()
    for path in paths:
        m = re.fullmatch(r"seed-(\d+)-(\d+)\.json\.gz", path.name)
        if not m or m.groups() in seen:
            raise ValueError("Invalid or duplicate checkpoint " + path.name)
        seen.add(m.groups())
        year = int(m[2])
        with gzip.open(path, "rt", encoding="utf-8") as f:
            save = json.load(f)
        if save["bxLg"][str(year)]["1군"].get("hardMin") != 153:
            raise ValueError("Expected a 95 mph season in " + path.name)
        for group in ("players", "arch"):
            for idx, person in (save.get(group) or {}).items():
                if not person or (group == "arch" and idx in save["players"]):
                    continue
                if person.get("fdPool"):
                    continue
                side = person.get("tw") if person.get("isP") else person
                if not side or side.get("isP"):
                    continue
                if group == "players":
                    rows = side.get("hist") or []
                else:
                    rows = [dict(h, lvl="1군") for h in side.get("rows") or []]
                    rows.extend(side.get("preStats") or [])
                stints = [
                    h
                    for h in rows
                    if h.get("lvl") == "1군"
                    and h.get("y") == year
                    and not h.get("y2")
                    and not h.get("pre")
                    and h.get("src") != "import"
                ]
                pa = sum(h.get("pa", 0) for h in stints)
                if pa >= 446:
                    caught = save["batPY"][str(year)][idx]["foulOuts"]
                    foul_rates.append(100 * caught / pa)
                lines = [h["qb"] for h in stints if h.get("qb")]
                if lines:
                    yield tuple(sum(q[i] for q in lines) for i in (0, 1, 4, 5))


def contact_profile(records):
    """Same 50 BBE minimum, weighted means and unweighted nearest ranks."""
    rows = [r for r in records if r[0] >= 50]
    if not rows:
        raise ValueError("No hitter with at least 50 tracked batted balls")
    result = {"hitters": len(rows), "bbe": sum(r[0] for r in rows)}
    for i, name in enumerate(("evKmh", "hardPct", "barrelPct"), start=1):
        scale = 1 if i == 1 else 100
        rates = sorted(scale * r[i] / r[0] for r in rows)
        total = sum(r[i] for r in rows)
        result[name] = {
            "sum": round(total, 3),
            "weighted": round(scale * total / result["bbe"], 3),
            "p10_p50_p90": [
                round(rates[math.ceil(q * len(rows)) - 1], 2) for q in (0.1, 0.5, 0.9)
            ],
        }
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument(
        "--saves", type=Path, nargs="+", help="seed-*-YEAR.json.gz checkpoints"
    )
    args = parser.parse_args()
    p, b, t = reference(args.archive)
    data = {
        "archive": SHA,
        "engine": hashlib.sha256(ENGINE.read_bytes()).hexdigest(),
        "positions": locations(p),
        "course": courses(p),
        "quality": compare(p),
        "batters": season(b),
        "pitchers": season(t),
    }
    if args.saves:
        rates = []
        game = list(saved_hitters(args.saves, rates))
        rates.sort()
        data["qualifiedFoulOuts"] = {
            "hitters": len(rates),
            "atLeast4Pct": sum(x >= 4 for x in rates),
            "p10_p50_p90": [
                round(rates[math.ceil(q * len(rates)) - 1], 2) for q in (0.1, 0.5, 0.9)
            ]
            if rates
            else [],
        }
        data["cohort50"] = {
            "gameAll": list(map(sum, zip(*game))),
            "game": contact_profile(game),
            "savant": contact_profile(
                (
                    r["attempts"],
                    r["avg_hit_speed"] * 1.609344 * r["attempts"],
                    r["ev95plus"],
                    r["barrels"],
                )
                for r in b
            ),
        }
    print(json.dumps(data, sort_keys=True, indent=2))


if __name__ == "__main__":
    main()
