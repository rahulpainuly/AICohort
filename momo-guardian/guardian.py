"""Local dog motion analysis and persistent complaint tickets."""

import json
import re
import sqlite3
import subprocess
import webbrowser
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from statistics import median
from urllib.parse import urlsplit

from web import sample_paths

ROOT = Path(__file__).resolve().parent
DATABASE = ROOT / "data/tickets.sqlite3"
SAMPLE = "docs/sample_videos/dog_walking_indoor.mp4"
FILES = {"/": ("index.html", "text/html; charset=utf-8"),
         "/assets/momo.jpg": ("assets/momo.jpg", "image/jpeg"),
         **{"/" + url: (name, "video/mp4") for url, name in sample_paths().items()},
         "/docs/sample_videos/SOURCE.md": ("docs/sample_videos/SOURCE.md", "text/plain")}
# Only explicit human corrections override a detector result for the identical clip.
REVIEWS = {digest: (row["behavior"], row["complaint"], row["evidence"])
           for digest, row in json.loads((ROOT / "docs/sample_videos/result.json")
                                         .read_text(encoding="utf-8")).items()
           if row.get("reviewed") is True}
STATES = ("Open", "Resolved", "Incorrect")


def connect():
    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row
    db.execute("""CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY, digest TEXT UNIQUE, created TEXT DEFAULT CURRENT_TIMESTAMP,
        behavior TEXT, complaint TEXT, evidence TEXT, status TEXT DEFAULT 'Open')""")
    return db


def interpret(frames):
    if any(len(frame) > 1 for frame in frames):
        return None
    dogs = [frame[0] for frame in frames if frame]
    if len(dogs) < 5:
        return None
    dx, dy = [median(d[k] for d in dogs[-2:]) - median(d[k] for d in dogs[:2])
              for k in ("x", "y")]
    # A dog may move and return, or leave the frame before the last sample.
    if max(abs(dx), abs(dy)) < 0.18:
        if not frames[0] or not frames[1]:
            return None
        baseline = {axis: median(d[axis] for d in dogs[:2]) for axis in ("x", "y")}
        for start in range(2, len(frames) - 2):
            window = frames[start:start + 3]
            if not all(window):
                continue
            for axis in ("x", "y"):
                shifts = [f[0][axis] - baseline[axis] for f in window]
                if min(shifts) >= 0.18 or max(shifts) <= -0.18:
                    dx, dy = (median(shifts), 0) if axis == "x" else (0, median(shifts))
                    break
            else:
                continue
            break
        else:
            return None
    if abs(dx) >= abs(dy):
        direction = "left" if dx < 0 else "right"
    else:
        direction = "up" if dy > 0 else "down"
    return (f"Moving {direction} in frame",
            "Dear Parents, I’m on the move. Could you come check on me?",
            f"Dog detected in {len(dogs)}/{len(frames)} frames. "
            f"Position shifted {max(abs(dx), abs(dy)):.0%} of the frame {direction}. "
            "Camera movement can affect this estimate.")


def analyze(payload):
    digest, frames = payload.get("digest"), payload.get("frames")
    if not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest):
        raise ValueError
    if not isinstance(frames, list) or len(frames) != 9 or not all(
            isinstance(f, str) and 0 < len(f) <= 600000 for f in frames):
        raise ValueError
    with closing(connect()) as db:
        existing = db.execute("SELECT * FROM tickets WHERE digest=?", (digest,)).fetchone()
        if existing:
            return {"ticket": dict(existing), "duplicate": True}
        result = subprocess.run([str(ROOT / ".build/detect")], input=json.dumps(frames),
                                capture_output=True, text=True, timeout=45, check=True)
        report = interpret(json.loads(result.stdout))
        if not report:
            return {"ticket": None}
        report = REVIEWS.get(digest, report)
        with db:
            db.execute("""INSERT OR IGNORE INTO tickets(digest,behavior,complaint,evidence)
                          VALUES (?,?,?,?)""", (digest, *report))
        row = db.execute("SELECT * FROM tickets WHERE digest=?", (digest,)).fetchone()
        return {"ticket": dict(row), "duplicate": False}


def update(payload):
    if payload.get("status") not in STATES or type(payload.get("id")) is not int:
        raise ValueError
    with closing(connect()) as db, db:
        if not db.execute("UPDATE tickets SET status=? WHERE id=?",
                          (payload["status"], payload["id"])).rowcount:
            raise ValueError
    return {"ok": True}


class Handler(BaseHTTPRequestHandler):
    def send_data(self, value, mime="application/json", status=200, headers=None):
        body = value if isinstance(value, bytes) else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        for key, val in (headers or {}).items():
            self.send_header(key, val)
        self.end_headers()
        self.wfile.write(body)

    def valid_host(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"

    def do_GET(self):
        if not self.valid_host():
            return self.send_error(403)
        path = urlsplit(self.path).path
        if path == "/tickets":
            with closing(connect()) as db:
                rows = db.execute("SELECT * FROM tickets ORDER BY id DESC")
                return self.send_data([dict(row) for row in rows])
        if path not in FILES:
            return self.send_error(404)
        name, mime = FILES[path]
        data = (ROOT / name).read_bytes()
        if mime == "video/mp4":
            size = len(data)
            interval = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
            if interval:
                start = int(interval[1])
                end = min(int(interval[2] or size - 1), size - 1)
                if start > end:
                    return self.send_error(416)
                return self.send_data(data[start:end+1], mime, 206, {
                    "Accept-Ranges": "bytes", "Content-Range": f"bytes {start}-{end}/{size}"})
        self.send_data(data, mime)

    def do_POST(self):
        if (not self.valid_host() or self.headers.get("Origin") != "http://" + self.headers["Host"]
                or self.headers.get_content_type() != "application/json"):
            return self.send_error(403)
        if self.path not in ("/analyze", "/status"):
            return self.send_error(404)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 5500000:
                raise ValueError
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError
            self.send_data(analyze(payload) if self.path == "/analyze" else update(payload))
        except ValueError:
            self.send_error(400)
        except (OSError, subprocess.SubprocessError, sqlite3.Error):
            self.send_error(500)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print("MoMo Guardian is running at", url, flush=True)
        webbrowser.open(url)
        server.serve_forever()
