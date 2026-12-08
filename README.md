# CodePulse AI

CodePulse AI is a working demo interface for repository-aware debugging, root-cause analysis, fix suggestions, regression tests, and verification.

## Open the interface

### No server required

Double-click `public/index.html`. The dashboard, finding drawer, fix preview, and verification interaction work in demo mode.

### With backend APIs

Run `start-server.bat`, keep the window open, then open `http://localhost:5173`.

The backend exposes:

- `GET /api/health`
- `GET /api/runs`
- `POST /api/analyze`
- `GET /api/runs/:id`
