"""Build a local, offline copy of the BarkBack interface."""

import hashlib
import json
from urllib.parse import quote
from pathlib import Path

from app import MIN_CONFIDENCE, STOP_WORDS, load_examples


def sample_paths():
    root = Path(__file__).resolve().parent
    return {quote(path.relative_to(root).as_posix()): path.relative_to(root).as_posix()
            for path in sorted((root / "docs/sample_videos").iterdir())
            if path.suffix.lower() == ".mp4" and not path.is_symlink()
            and path.is_file() and not path.name.startswith(".")}


def build() -> None:
    root = Path(__file__).resolve().parent
    template = (root / "web" / "template.html").read_text(encoding="utf-8")
    records = json.dumps(load_examples(), indent=2).replace("<", r"\u003c")
    page = template.replace("/*THRESHOLD*/", str(MIN_CONFIDENCE))
    page = page.replace("/*STOP_WORDS*/", json.dumps(sorted(STOP_WORDS)))
    sample = (root / "docs/sample_videos/result.json").read_text(encoding="utf-8")
    results = json.loads(sample)
    clips = {}
    for url, name in sample_paths().items():
        digest = hashlib.sha256((root / name).read_bytes()).hexdigest()
        clips[url] = {"name": Path(name).stem.replace("_", " ").capitalize(),
                      "digest": digest, "preview": results.get(digest)}
    page = page.replace("/*CLIPS*/", json.dumps(clips).replace("<", r"\u003c"))
    output = root / "index.html"
    output.write_text(page.replace("/*DATA*/", records), encoding="utf-8")
    print(output.as_uri())


if __name__ == "__main__":
    build()
