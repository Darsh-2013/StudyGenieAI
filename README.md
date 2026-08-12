# StudyGenie AI 3.0 — Phase 1

Phase 1 focuses on backend cleanup and AI-service centralization.

## Setup

1. Run `npm install`
2. Copy `.env.example` to `.env`
3. Put your Gemini API key in `.env`
4. Set `GEMINI_MODEL` to a model available to your API project
5. Run `npm start`

## Health check

Open `/health` after the server starts.

## Security

`.env`, `node_modules`, and local Cloudflared files are excluded from the project archive.
