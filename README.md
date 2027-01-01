# ContextPilot

Keep scene decisions consistent across AI conversations. A local Windows desktop app with time-scoped phrase checks, a project notebook and optional Ollama chat.

[Türkçe kullanım kılavuzu](README.tr.md) · [MIT license](LICENSE) · Version 0.1.0

![The camera regression in scene 35](docs/desktop.png)

## Try it

Run ContextPilot.exe on Windows 10/11 x64 with Microsoft Edge WebView2. Development builds are unsigned. To build from source, follow the steps below.

1. Open the fictional Son Tren demo. Scene 35 repeats a camera mistake from scene 3.
2. Log the warning. Replace the final sentence with “Kamera Deniz’i yavaşça takip eder.” The warning clears but the logged text is still available.
3. Compare scenes 24 and 25. The required wardrobe changes from a black coat to a white shirt.
4. Switch to English at the bottom left. Sample text and user content stay in their original language.
5. Create a project with 1–500 steps. Add required or avoided phrases, separated by a vertical bar. Pin approved decisions in Memory.

## Local chat and limits

Install [Ollama](https://ollama.com/download/windows) and run `ollama pull qwen3:1.7b` for optional chat. Requests go to 127.0.0.1:11434. No cloud API key is required. Editing and handoffs work without a model.

Every six replies the local chat is archived. Prompts use the first 3,000 characters of the current scene brief and up to five recent messages of 700 characters each, including up to two from the previous session. Long inputs can be truncated. For other chat tools, review and copy the handoff or save Markdown. External chat windows are never monitored or opened automatically.

Rules use case-normalized substring matching. Negation and paraphrases can cause false alarms or misses. The app checks text, not video frames. Review suggestions before applying them.

The unencrypted database is at `%LOCALAPPDATA%\ContextPilot\workspace.sqlite3`. Use one window at a time. Backups contain all projects and messages in plaintext. Restore appends copies. Keep private files out of issue reports.

## Develop and test

Use Python 3.12 x64, PowerShell and Node.js 22+ for tests.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt pyinstaller==6.22.3
python app.py
python -m unittest discover -s tests
node --test tests/engine.test.js
python app.py --smoke-test
.\build.ps1
```

The smoke test uses a temporary database and hidden desktop window. The build creates dist/ContextPilot.exe. GitHub Actions runs the unit tests and creates a Windows artifact without publishing a release.

## Contribute

Describe a reproducible issue with a fictional project. For rule changes, extend tests/engine.test.js. For storage or local model changes, extend tests/test_bridge.py. Check both languages and the offline editor. Third-party components retain their own licenses.
