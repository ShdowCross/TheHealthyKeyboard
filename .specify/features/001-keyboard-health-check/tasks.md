# Tasks: Keyboard Health Check

**Input**: Design documents from `.specify/features/001-keyboard-health-check/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml

**Tests**: Include focused tests for scoring, validation, backend API errors, and the main UI flow because they protect the prototype's core claims.

## Phase 1: Setup

**Purpose**: Initialize frontend and backend project structure.

- [ ] T001 Create `frontend/` Vite Vue TypeScript project files.
- [ ] T002 Create `backend/` Node Express TypeScript project files.
- [ ] T003 [P] Configure Tailwind CSS in `frontend/tailwind.config.ts`, `frontend/postcss.config.js`, and `frontend/src/style.css`.
- [ ] T004 [P] Configure Vite dev proxy from `/api` to `http://localhost:3000`; if proxy is not used, configure strict backend CORS for `http://localhost:5173`.
- [ ] T005 [P] Add `backend/.env.example` and `backend/.gitignore` so `backend/.env` is ignored.
- [ ] T006 [P] Add shared frontend analysis types in `frontend/src/types/analysis.ts`.
- [ ] T007 [P] Add backend analysis types in `backend/src/types.ts`.

---

## Phase 2: Foundational

**Purpose**: Core state, validation, mock data, and API plumbing required by all stories.

- [ ] T008 Implement frontend app state machine for `landing`, `preview`, `analyzing`, `results`, and `error` in `frontend/src/App.vue`.
- [ ] T009 Implement fixed category weights, health score formula, and health label mapping in `frontend/src/types/analysis.ts` or a colocated utility.
- [ ] T010 [P] Add a mock `AnalysisResponse` in `frontend/src/services/analysisApi.ts`.
- [ ] T011 [P] Implement backend prompt text from root `prompt.md` in `backend/src/prompt.ts`.
- [ ] T012 Implement `AnalysisResponse` JSON Schema and matching Zod schema in `backend/src/schema.ts`.
- [ ] T013 Implement backend response validation for normalized boxes, categories, severity, image quality, keyboard detection, and detections in `backend/src/analyze.ts`.
- [ ] T014 [P] Add unit tests for health score and label mapping.
- [ ] T015 [P] Add backend validation tests for malformed AI responses and out-of-range bounding boxes.

**Checkpoint**: Foundation ready; user stories can be implemented.

---

## Phase 3: User Story 1 - Preview A Keyboard Photo (Priority: P1)

**Goal**: User can upload/capture a keyboard image, preview it, and replace it.

**Independent Test**: Choose a supported image and verify preview state displays it with analyze and replace actions.

- [ ] T016 [US1] Implement `frontend/src/components/CaptureGuide.vue`.
- [ ] T017 [US1] Implement `frontend/src/components/ImageUploader.vue` with upload and capture file inputs.
- [ ] T018 [US1] Implement MIME validation for JPEG, PNG, and WebP in `frontend/src/App.vue`.
- [ ] T019 [US1] Implement object URL creation and cleanup for selected images in `frontend/src/App.vue`.
- [ ] T020 [US1] Implement `frontend/src/components/ImagePreview.vue` with alignment guide, analyze button, and replace button.
- [ ] T021 [US1] Add component tests for supported and unsupported file selection.

**Checkpoint**: Image preview flow works without backend.

---

## Phase 4: User Story 2 - Demonstrate Analysis With Mock Data (Priority: P1)

**Goal**: User can see a complete annotated report using mock analysis.

**Independent Test**: Upload an image, run mock analysis, and verify overlays, score, grade, summaries, counts, cleaning methods, and reset.

- [ ] T022 [US2] Implement `frontend/src/components/AnalysisLoader.vue`.
- [ ] T023 [US2] Implement `frontend/src/components/DetectionOverlay.vue` using percentage-positioned HTML boxes.
- [ ] T024 [US2] Implement `frontend/src/components/HealthScore.vue`.
- [ ] T025 [US2] Implement `frontend/src/components/DetectionSummary.vue` with category counts and cleaning methods.
- [ ] T026 [US2] Implement `frontend/src/components/ResultsPanel.vue`.
- [ ] T027 [US2] Wire mock analysis execution through `VITE_USE_MOCK_ANALYSIS=true` in `frontend/src/services/analysisApi.ts`.
- [ ] T028 [US2] Wire results rendering and scan-another reset in `frontend/src/App.vue`.
- [ ] T029 [US2] Add UI tests or Playwright smoke test for mock analysis happy path.

**Checkpoint**: Full prototype is demoable without AI API.

---

## Phase 5: User Story 3 - Analyze Through Local Backend (Priority: P2)

**Goal**: Frontend sends selected image to Express backend; backend relays to AI provider and returns validated analysis.

**Independent Test**: Run both services with `OPENAI_API_KEY`, upload an image, analyze, and verify response-driven results.

- [ ] T030 [US3] Implement Express app and `GET /health` in `backend/src/index.ts`.
- [ ] T031 [US3] Validate `OPENAI_API_KEY`, optional `OPENAI_MODEL`, `MAX_IMAGE_BYTES`, `OPENAI_TIMEOUT_MS`, and `PORT` configuration at backend startup.
- [ ] T032 [US3] Configure Multer memory storage, MIME filter, and 10 MB default file size limit in `backend/src/analyze.ts`.
- [ ] T033 [US3] Implement `POST /api/analyze` missing-file, unsupported-file, and payload-too-large errors in `backend/src/analyze.ts`.
- [ ] T034 [US3] Integrate OpenAI Node SDK in `backend/src/analyze.ts`.
- [ ] T035 [US3] Call `client.responses.create()` with `input_text`, `input_image`, `backend/src/prompt.ts`, configured `OPENAI_MODEL`, strict JSON schema output, and 45 second default timeout.
- [ ] T036 [US3] Normalize OpenAI output into the root `AnalysisResponse` contract, including `description` for each detection.
- [ ] T037 [US3] Return useful structured errors for OpenAI failure, timeout, and invalid AI JSON.
- [ ] T038 [US3] Return valid analysis responses with flags for unusable images and keyboard-not-detected cases.
- [ ] T039 [US3] Implement real backend call path in `frontend/src/services/analysisApi.ts`.
- [ ] T040 [US3] Add Supertest coverage for `/health`, missing image, unsupported file, payload too large, provider failure, timeout, and invalid JSON paths.

**Checkpoint**: End-to-end local AI analysis works.

---

## Phase 6: User Story 4 - Handle Unusable Images (Priority: P3)

**Goal**: User sees clear error feedback for unusable images and missing keyboard detections.

**Independent Test**: Use mock or backend responses with unusable image and keyboard-not-detected states.

- [ ] T041 [US4] Map `image_quality.usable: false` to error state in `frontend/src/App.vue`.
- [ ] T042 [US4] Map `keyboard.detected: false` to error state in `frontend/src/App.vue`.
- [ ] T043 [US4] Display image quality notes in the error UI.
- [ ] T044 [US4] Add tests for unusable image and keyboard-not-detected handling.

**Checkpoint**: Failure states are clear and recoverable.

---

## Phase 7: Polish & Cross-Cutting

- [ ] T045 [P] Refine responsive visual design in `frontend/src/App.vue` and component styles.
- [ ] T046 [P] Verify overlay alignment on mobile and desktop viewport widths.
- [ ] T047 [P] Add user-visible copy or docs note that real analysis sends the selected image to OpenAI.
- [ ] T048 [P] Add dependency audit step for frontend and backend npm packages.
- [ ] T049 [P] Run frontend and backend test suites.
- [ ] T050 Validate quickstart instructions from a clean install.
- [ ] T051 Confirm no uploaded images, results, `.env` files, API keys, raw buffers, or provider headers are persisted or logged.

---

## Dependencies & Execution Order

- Setup tasks T001-T007 come first.
- Foundational tasks T008-T015 block all user stories.
- US1 and US2 are both P1; implement US1 first because US2 needs a selected image.
- US3 depends on the frontend result contract from US2 and backend validation from Phase 2.
- US4 can be implemented after US2 mock paths exist.
- Polish follows all desired user stories.

## MVP First

1. Complete Phase 1.
2. Complete Phase 2.
3. Complete US1.
4. Complete US2.
5. Stop and demo the full mocked product experience.
6. Add backend and real AI integration.
