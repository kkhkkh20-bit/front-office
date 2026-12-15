"""Aggregate regular-season Retrosheet terminal PA pitch strings, 2010–2017.

The information used here was obtained free of charge from and is copyrighted
by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".
Source archive https://registry.npmjs.org/askretro/-/askretro-0.1.5.tgz
python tools/measure-fouls-reference-1214.py path/to/askretro-0.1.5.tgz
Only the matching text data files are read. No package code is executed.
"""

import argparse
import hashlib
import json
import re
import tarfile
from collections import Counter
from pathlib import Path

SHA = "0b2fd5a335eacc81f5eab00f291222757e19d4ad3e5fb13d8601d0d475ca27a1"
FILE = re.compile(r"/(201[0-7])[A-Z0-9]{3}\.EV[AN]$")
# Events such as a steal, an error on a dropped foul, or a pitching change
# can repeat an unfinished count. The terminal row contains the full PA.
TERMINAL = re.compile(r"^(?:[1-9]|S(?!B)|D(?!I)|T|HR|E|FC|HP|K|W(?!P)|IW|C/)")
BUNT = re.compile(r"/(?:B[GPLF]|SH)")
POP = re.compile(r"^[1-9](?:[1-9]*)/(?:P|F|L)[1-9]+[A-Z]*F")
PITCH = re.compile("[^A-Z]")


def count(seq, count_text, play):
    if play.startswith(("IW", "C/")) or any(p in seq for p in "IV"):
        return "intent_or_interference"
    if BUNT.search(play) or any(p in seq for p in "LMO"):
        return "bunt"
    if not seq or set(seq).difference("BCFHPRQSTXY"):
        return "missing_or_unknown"
    # Q/R/Y are swings at a pitchout. A tipped strike (T) advances the
    # count, even with two strikes. Do not count it as an ordinary foul.
    balls = strikes = 0
    for i, p in enumerate(seq):
        if i == len(seq) - 1:
            if count_text != f"{balls}{strikes}":
                return "count_mismatch"
            expected = (
                "K"
                if play.startswith("K")
                else "B"
                if play.startswith("W")
                else "H"
                if play.startswith("HP")
                else "X"
            )
            if (
                expected == "K"
                and (strikes != 2 or p not in "CSQT")
                or expected == "B"
                and (balls != 3 or p not in "BP")
                or expected == "H"
                and p != "H"
                or expected == "X"
                and p not in "XY"
            ):
                return "terminal_mismatch"
        elif p in "BP":
            balls += 1
        elif p in "CSQT":
            strikes += 1
        elif p in "FR":
            strikes = min(2, strikes + 1)
        else:
            return "early_terminal"
        if balls > 3 or strikes > 2:
            return "early_terminal"
    return None


def collect(lines):
    raw = Counter()
    outcomes = Counter()
    games = set()
    for line in lines:
        if line.startswith(b"id,"):
            games.add(line.strip()[3:])
        if not line.startswith(b"play,"):
            continue
        _, _, _, _, at, pitches, play = line.decode("latin1").strip().split(",", 6)
        if not TERMINAL.match(play):
            continue
        raw["pa"] += 1
        seq = PITCH.sub("", pitches)
        reason = count(seq, at, play)
        if reason:
            raw[reason] += 1
            continue
        raw["accepted"] += 1
        # S7/D8/T9 etc. encode the initial fielder. Restrict all three
        # bases to explicit outfielders, omitting DGR and missing locations.
        if len(play) >= 2 and play[0] in "SDT" and play[1] in "789":
            bases = "SDT".index(play[0]) + 1
            position = ("LF", "CF", "RF")[int(play[1]) - 7]
            raw[f"{bases}B_{position}"] += 1
        outcomes.update(seq)
        raw["foulOut"] += int(bool(POP.match(play)))
        strikes = 0
        for p in seq:
            if p in "FRXY":
                raw[f"contact{strikes}"] += 1
                if p in "FR":
                    raw[f"foul{strikes}"] += 1
            if p in "CSQTFR":
                strikes = min(2, strikes + 1)
    raw["games"] = len(games)
    raw["n"] = outcomes.total()
    raw["swings"] = sum(outcomes[k] for k in "FRXYQST")
    raw["tips"] = outcomes["T"]
    raw["whiffs"] = sum(outcomes[k] for k in "QST")
    raw["fouls"] = outcomes["F"] + outcomes["R"]
    raw["inplay"] = outcomes["X"] + outcomes["Y"]
    assert raw["swings"] == raw["whiffs"] + raw["fouls"] + raw["inplay"]
    assert sum(raw[f"contact{i}"] for i in range(3)) == raw["fouls"] + raw["inplay"]
    assert sum(raw[f"foul{i}"] for i in range(3)) == raw["fouls"]
    return raw


def measure(path):
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != SHA:
            raise ValueError("Unexpected archive")
    years = {str(y): Counter() for y in range(2010, 2018)}
    seen = set()
    with tarfile.open(path, mode="r|gz") as archive:
        for info in archive:
            match = FILE.search(info.name)
            if not match:
                continue
            if not info.isfile() or info.name in seen or info.size > 2**21:
                raise ValueError("Invalid event file")
            seen.add(info.name)
            with archive.extractfile(info) as f:
                years[match[1]].update(collect(f))
    total = Counter()
    for data in years.values():
        assert 2400 < data["games"] < 2440 and data["accepted"] > 0.94 * data["pa"]
        total.update(data)
    assert len(seen) == 8 * 30
    # Keep the denominator tied to the original event files even if the
    # list of valid pitch strings changes in a later version.
    assert total["games"] == 19437 and total["pa"] == 1477282
    rejected = (
        "intent_or_interference",
        "bunt",
        "missing_or_unknown",
        "count_mismatch",
        "early_terminal",
        "terminal_mismatch",
    )
    assert total["pa"] == total["accepted"] + sum(total[k] for k in rejected)
    assert total["foulOut"] <= total["inplay"]
    return {"archive": SHA, "total": total, "years": years}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path)
    print(json.dumps(measure(parser.parse_args().path), sort_keys=True, indent=2))
