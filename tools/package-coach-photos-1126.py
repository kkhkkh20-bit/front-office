"""Package twelve reviewed static coach photographs; no inference or network calls."""
import base64
import hashlib
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BASE = "assets/v25/coach12/"
AGES = [34, 39, 43, 47, 50, 53, 56, 59, 61, 64, 66, 69]
GLASSES = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(image, size, quality):
    image = image.resize((size, size), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    image.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def main():
    folder = ROOT / BASE
    entries, originals, small = [], [], []
    for batch in range(3):
        source = folder / "source" / f"batch-{batch + 1:02}.png"
        raw = source.read_bytes()
        with Image.open(source) as original:
            original = original.convert("RGB")
            width, height = original.size
            if width != height or width % 2 or width < 1024:
                raise ValueError(f"Invalid four-person source sheet: {source.name}")
            side = width // 2
            originals.append({"path": f"source/{source.name}", "sha256": digest(raw),
                              "width": width, "height": height})
            for cell in range(4):
                n = batch * 4 + cell
                x, y = cell % 2 * side, cell // 2 * side
                photo = original.crop((x, y, x + side, y + side))
                detail = encode(photo, 384, 93)
                thumb = encode(photo, 128, 89)
                filename = f"{n:02}.webp"
                (folder / filename).write_bytes(detail)
                small.append("data:image/webp;base64," + base64.b64encode(thumb).decode("ascii"))
                entries.append({"path": filename, "identity": f"coach25-{n + 1:02}",
                                "slot": 60 + n, "age": AGES[n], "glasses": GLASSES[n],
                                "source": f"source/{source.name}", "crop": [x, y, side, side],
                                "bytes": len(detail), "sha256": digest(detail),
                                "smallSHA256": digest(thumb)})
    manifest = {"version": 1, "base": BASE, "offset": 60, "count": 12,
                "listSize": 128, "detailSize": 384, "originals": originals, "files": entries}
    (folder / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    data = {"v": 1, "base": BASE, "offset": 60,
            "ids": [{"c": e["slot"], "a": e["age"], "g": e["glasses"]} for e in entries],
            "h": [e["sha256"][:12] for e in entries], "small": small}
    text = ("/* Static coach photographs, packaged by tools/package-coach-photos-1126.py. "
            "Slots 0..59 remain untouched. */\nconst COACH25="
            + json.dumps(data, separators=(",", ":"))
            + ";\nif(FACE7.coach.ids.length===COACH25.offset)FACE7.coach.ids.push(...COACH25.ids);\n")
    (ROOT / "src/ui/assets/00p_coach25_data.js").write_text(text)
    print(json.dumps({"portraits": len(entries), "detailBytes": sum(e["bytes"] for e in entries),
                      "embeddedBytes": len(text.encode())}))


if __name__ == "__main__":
    main()
