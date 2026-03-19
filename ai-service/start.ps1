# BoloRozgaar Voice AI Backend — start script
# Run this from the ai-service/ folder:  .\start.ps1

Write-Host "Starting BoloRozgaar Voice AI backend on http://localhost:8000 ..." -ForegroundColor Cyan

& ".\.venv\Scripts\python.exe" -m uvicorn main:app --reload --port 8000
