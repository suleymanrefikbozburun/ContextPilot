"""ContextPilot desktop bridge. Only local files and a fixed Ollama endpoint."""
from contextlib import closing
import json
import os
import sqlite3
import sys
import tempfile
import time
import threading
import urllib.request
from pathlib import Path

MODEL = "qwen3:1.7b"
UI = Path(__file__).resolve().parent / "ui"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def ollama(endpoint, body=None):
    client = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    request = urllib.request.Request(
        "http://127.0.0.1:11434/api/" + endpoint,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"},
    )
    with client.open(request, timeout=150 if body else 3) as response:
        return json.load(response)


class Bridge:
    def __init__(self, directory):
        directory.mkdir(parents=True, exist_ok=True)
        self._path = directory / "workspace.sqlite3"
        self._lock = threading.Lock()
        with closing(sqlite3.connect(self._path)) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, rev INTEGER, data TEXT)")
            db.execute("INSERT OR IGNORE INTO workspace VALUES(1,0,'null')")

    def load(self):
        with closing(sqlite3.connect(self._path)) as db, db:
            rev, data = db.execute("SELECT rev,data FROM workspace WHERE id=1").fetchone()
        return {"rev": rev, "data": json.loads(data)}

    def save(self, rev, data):
        if not isinstance(data, dict) or not data.get("projects"):
            raise ValueError("Invalid workspace")
        with closing(sqlite3.connect(self._path)) as db, db:
            cursor = db.execute("UPDATE workspace SET data=?,rev=rev+1 WHERE id=1 AND rev=?",
                                (json.dumps(data, ensure_ascii=False), rev))
            return cursor.rowcount == 1

    def status(self):
        try:
            return any(m["name"] == MODEL for m in ollama("tags")["models"])
        except (OSError, ValueError, KeyError):
            return False

    def chat(self, messages):
        if not self._lock.acquire(False):
            return None
        try:
            result = ollama("chat", {
                "model": MODEL, "messages": messages, "stream": False, "think": False,
                "keep_alive": "2m",
                "options": {"num_ctx": 4096, "num_predict": 400, "num_thread": 6, "temperature": 0.25},
            })
            return result["message"]["content"].strip()
        except (OSError, ValueError, KeyError):
            return None
        finally:
            self._lock.release()

    def export(self, content, backup):
        import webview
        name = "ContextPilot.json" if backup else "ContextPilot.md"
        choice = webview.windows[0].create_file_dialog(webview.FileDialog.SAVE, save_filename=name)
        if not choice:
            return False
        dest = Path(choice if isinstance(choice, str) else choice[0])
        if dest.suffix.lower() != Path(name).suffix:
            raise ValueError("Wrong extension")
        dest.write_text(content, encoding="utf-8")
        return True

    def restore(self):
        import webview
        choice = webview.windows[0].create_file_dialog(webview.FileDialog.OPEN, file_types=("JSON (*.json)",))
        if choice:
            path = Path(choice[0])
            if path.stat().st_size > 50_000_000:
                raise ValueError("Backup too large")
            return json.loads(path.read_text(encoding="utf-8-sig"))


def main():
    import webview
    home = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "ContextPilot"
    smoke = "--smoke-test" in sys.argv
    sandbox = tempfile.TemporaryDirectory() if smoke else None
    bridge = Bridge(Path(sandbox.name) if smoke else home)
    html = (UI / "index.html").read_text(encoding="utf-8")
    for name in ("style.css", "engine.js", "app.js", "rail.svg"):
        html = html.replace("%%" + name + "%%", (UI / name).read_text(encoding="utf-8"))
    window = webview.create_window("ContextPilot", html=html, js_api=bridge, width=1280, height=850,
                          min_size=(850, 620), background_color="#F6F7F5", text_select=True, hidden=smoke)
    if not smoke:
        webview.start(gui="edgechromium")
        return

    passed = threading.Event()

    def check():
        try:
            for _ in range(80):
                if bridge.load()["rev"] and window.evaluate_js(
                    "document.querySelectorAll('#alerts .warn').length === 1"
                ):
                    passed.set()
                    break
                time.sleep(0.15)
        finally:
            window.destroy()

    webview.start(check, gui="edgechromium")
    if not passed.is_set():
        raise SystemExit(1)


if __name__ == "__main__":
    main()
