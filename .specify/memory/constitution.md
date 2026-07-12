# Keyboard Health Check Constitution

## Core Principles

### I. Local-Only Prototype
The app is a localhost hackathon prototype. It must run as a simple Vue frontend and Node/Express backend without production deployment assumptions, authentication, user accounts, analytics, cloud storage, background jobs, or databases.

### II. No Persistent User Data
Uploaded keyboard images and analysis results are transient. Images are accepted in memory, sent to OpenAI for real analysis, and discarded after the request completes. The application must not save photos, scan results, user information, scan history, analytics, or browser-persistent state.

### III. OpenAI As Structured Vision Relay
The backend protects the OpenAI API key and relays image-analysis requests through the OpenAI Responses API. OpenAI returns structured JSON for image quality, keyboard detection, contamination detections, summary, and recommendations. The AI must not calculate or override the frontend health score.

### IV. Minimal Vue and Express
Use Vue 3, Vite, TypeScript, Composition API, `<script setup>`, Tailwind CSS, native file/camera inputs, Express, TypeScript, Multer memory storage, dotenv, the official OpenAI SDK, and Zod. Avoid frameworks and libraries outside the stated MVP stack unless they materially reduce risk.

### V. Real Analysis Only
The frontend must analyze images through the local backend and OpenAI path. Do not keep a canned sample analysis response in the product flow; local demos require the backend and configured OpenAI credentials.

### VI. Visual Proof Over Dashboards
The annotated result image is the main experience. The interface must clearly show that the system found the keyboard, inspected specific regions, classified visible contamination, and produced useful cleaning actions.

## Architecture Rules

```text
frontend/
├── src/
│   ├── components/
│   ├── services/
│   ├── types/
│   ├── App.vue
│   └── main.ts

backend/
├── src/
│   ├── index.ts
│   ├── analyze.ts
│   ├── prompt.ts
│   ├── schema.ts
│   └── types.ts
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

- Frontend runs at `http://localhost:5173`.
- Backend runs at `http://localhost:3000`.
- Frontend calls `POST http://localhost:3000/api/analyze` with multipart field `image`.
- Backend exposes `GET /health`.
- Backend `.env` contains `OPENAI_API_KEY`, optional `OPENAI_MODEL`, optional `MAX_IMAGE_BYTES`, optional `OPENAI_TIMEOUT_MS`, and optional `PORT`; `.env` is never committed.
- Multer must use memory storage only.
- Overlay rendering uses HTML positioned over the displayed image, not canvas.
- Local CORS must be limited to the Vite origin, `http://localhost:5173`, unless the Vite proxy is used.
- Direct OpenAI calls from the Vue frontend are prohibited.
- The backend must request strict structured JSON output using the root `AnalysisResponse` contract.

## Scoring Rules

Category weights are fixed:

```ts
const categoryWeights = {
  loose_debris: 1,
  fibres: 2,
  surface_residue: 3,
  sticky_contamination: 4,
}
```

The frontend health score is:

```ts
const contaminationPoints = detections.reduce(
  (total, detection) =>
    total + categoryWeights[detection.category] * detection.severity,
  0,
)

const healthScore = Math.max(0, 100 - contaminationPoints * 2)
```

Health labels:

- 90-100: Excellent
- 75-89: Good
- 50-74: Needs Cleaning
- 25-49: Poor
- 0-24: Critical

## Quality Standards

- TypeScript for frontend and backend.
- Zod validation for AI output before sending data to the frontend.
- Useful errors for missing image, unsupported image type, backend unavailable, AI failure, invalid AI JSON, keyboard not detected, and unusable image.
- Responsive mobile-friendly UI.
- No secrets in source files, logs, generated docs, or responses.
- OpenAI keys, authorization headers, raw provider headers, and `.env` values must never be logged.
- Uploads must have a fixed memory limit; default to 10 MB.
- OpenAI requests must have a timeout; default to 45 seconds.
- The local prototype should disclose that real analysis sends the selected image to OpenAI.

## Governance

This constitution supersedes lower-priority implementation decisions. If the prototype brief conflicts with an added library or feature idea, keep the simpler prototype scope unless explicitly amended.

**Version**: 1.0.0 | **Ratified**: 2026-07-12
