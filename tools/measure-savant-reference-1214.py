"""Check field coordinates and barrel classification against frozen Statcast rows.

Source archive https://pypi.org/project/statcast-bigquery/0.5.2/#files
The fixtures were downloaded with pybaseball from Baseball Savant. Read only
the named Parquet files, never install or run the archive. Requires pyarrow,
Node and the current dist/engine.js. Results are aggregate counts only.
python tools/measure-savant-reference-1214.py path/to/statcast_bigquery-0.5.2.tar.gz
"""

import argparse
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    p, b, t = reference(parser.parse_args().archive)
    data = {
        "archive": SHA,
        "engine": hashlib.sha256(ENGINE.read_bytes()).hexdigest(),
        "positions": locations(p),
        "course": courses(p),
        "quality": compare(p),
        "batters": season(b),
        "pitchers": season(t),
    }
    print(json.dumps(data, sort_keys=True, indent=2))


if __name__ == "__main__":
    main()
