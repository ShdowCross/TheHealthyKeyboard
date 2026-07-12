# Implementation Plan: Keyboard Health Check

**Branch**: `001-keyboard-health-check` | **Date**: 2026-07-12 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `.specify/features/001-keyboard-health-check/spec.md`

## Summary

Build a localhost-only Vue 3 + Express TypeScript prototype that lets a user upload or capture a keyboard photo, preview it, analyze it through mock data or a local backend calling OpenAI's Responses API, and view normalized keyboard/contamination overlays with a frontend-calculated health score and cleaning recommendations.

## Technical Context

**Language/Version**: TypeScript on Vue 3/Vite frontend and Node.js backend  
**Primary Dependencies**: Vue 3, Vite, Tailwind CSS, Express, CORS middleware or Vite proxy, Multer, dotenv, OpenAI Node SDK, Zod  
**Storage**: None; uploads and results are memory-only  
**Testing**: Vitest for scoring/validation/service units, Supertest for backend route tests, Playwright or manual quickstart for primary flow  
**Target Platform**: Local browser plus local Node.js server  
**Project Type**: Web application with separate frontend and backend  
**Performance Goals**: Preview immediately after file selection; one active analysis request at a time; responsive overlays during resize  
**Constraints**: No direct OpenAI calls from frontend, no database, auth, cloud storage, file persistence, Docker, Python, canvas libraries, component libraries, Pinia, Nuxt, or Vue Router unless explicitly justified  
**Scale/Scope**: Hackathon MVP with one screen flow and two backend endpoints

## Constitution Check

- Local-only prototype: PASS
- No persistent user data: PASS
- OpenAI as structured vision relay: PASS
- Minimal Vue and Express: PASS
- Demonstrable before real AI: PASS
- Visual proof over dashboards: PASS

No complexity violations.

## Project Structure

### Documentation

```text
.specify/features/001-keyboard-health-check/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── openapi.yaml
└── tasks.md
```

### Source Code

```text
frontend/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
└── src/
    ├── components/
    │   ├── ImageUploader.vue
    │   ├── ImagePreview.vue
    │   ├── CaptureGuide.vue
    │   ├── AnalysisLoader.vue
    │   ├── DetectionOverlay.vue
    │   ├── HealthScore.vue
    │   ├── DetectionSummary.vue
    │   └── ResultsPanel.vue
    ├── services/
    │   └── analysisApi.ts
    ├── types/
    │   └── analysis.ts
    ├── App.vue
    ├── main.ts
    └── style.css

backend/
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
└── src/
    ├── index.ts
    ├── analyze.ts
    ├── prompt.ts
    ├── schema.ts
    └── types.ts
```

**Structure Decision**: Use a two-project web app layout with explicit `frontend/` and `backend/` directories so Vite and Express can run independently on ports 5173 and 3000.

## Phase 0: Research

See [research.md](./research.md).

## Phase 1: Design

See [data-model.md](./data-model.md), [contracts/openapi.yaml](./contracts/openapi.yaml), and [quickstart.md](./quickstart.md).

## Implementation Notes

- Use `URL.createObjectURL` for local preview and revoke old object URLs when replacing/resetting images.
- Implement `categoryWeights`, score calculation, and health labels in a small typed frontend utility or component-local helper.
- Keep mock analysis in frontend service code behind `VITE_USE_MOCK_ANALYSIS=true`, while preserving a real backend path.
- Prefer a Vite dev proxy from `/api` to `http://localhost:3000`; if not using the proxy, enable strict CORS for `http://localhost:5173`.
- Configure Multer memory storage with MIME filtering and a default 10 MB file size limit.
- Store the full AI prompt in `backend/src/prompt.ts`, based on root `prompt.md`.
- Store the strict JSON schema and Zod schema for `AnalysisResponse` in `backend/src/schema.ts`.
- Backend should call `client.responses.create()` with image input, strict JSON schema output, and a default 45 second timeout.
- Backend should normalize OpenAI responses into the app contract and return structured errors for invalid or failed analysis.
- Backend logs must redact OpenAI errors and never print API keys, authorization headers, `.env` values, raw image buffers, or full provider headers.
