$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
python -m PyInstaller --noconfirm --clean --onefile --windowed --name ContextPilot --icon ui/pilot.ico --add-data "ui;ui" app.py
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
