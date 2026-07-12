# Research: Keyboard Health Check

## Decision: Use Vue 3 + Vite With Local State

**Rationale**: The application has a single linear flow: landing, preview, analyzing, results, and error. Vue Composition API and `<script setup>` provide enough structure without routing or global stores.

**Alternatives considered**:

- Pinia: rejected because no shared persistent state is required.
- Vue Router: rejected because the prototype is one flow and no deep links are required.
- Component library: rejected to keep UI lightweight and hackathon-friendly.

## Decision: Use HTML File Inputs For Upload And Capture

**Rationale**: Standard file inputs cover upload and mobile camera capture without browser media permissions or custom camera implementation.

**Alternatives considered**:

- `getUserMedia`: rejected because live camera, torch control, and capture UX are non-goals.
- Native mobile wrapper: rejected because native apps are out of scope.

## Decision: Render Overlays With HTML/CSS

**Rationale**: Normalized bounding boxes map directly to percentage-based absolute positioning over a responsive image container. This avoids canvas complexity and keeps labels accessible.

**Alternatives considered**:

- Canvas: rejected because static rectangular overlays do not need drawing APIs.
- SVG overlay: possible, but HTML is simpler for labels and responsive layout.

## Decision: Express Backend With Multer Memory Storage

**Rationale**: Express and Multer directly support the required multipart upload. Multer memory storage enforces the no-persistence requirement.

**Alternatives considered**:

- FastAPI/Python: rejected by stack constraints.
- NestJS: rejected as unnecessary structure for two endpoints.
- Direct browser-to-AI call: rejected because it would expose the AI API key.

## Decision: Validate AI JSON Before Returning

**Rationale**: Multimodal model output can be malformed or semantically invalid. Validation protects overlay rendering and score calculation from missing fields, invalid categories, and out-of-range boxes.

**Alternatives considered**:

- Trust provider JSON mode only: rejected because frontend requires coordinate and enum guarantees.
- Manual validation only: rejected because the rest of the backend is TypeScript and Zod gives reusable runtime checks.

## Decision: Use OpenAI Responses API

**Rationale**: The user wants to use ChatGPT/OpenAI AI. OpenAI's Responses API supports image inputs and JSON outputs, and keeps API credentials in the backend.

**Alternatives considered**:

- Calling OpenAI directly from Vue: rejected because it exposes the API key.
- Chat Completions API: workable for vision, but Responses API is the preferred implementation target for this project.
- ChatGPT web UI: rejected because the app needs API integration and structured JSON.

## Decision: Use Strict Structured Output

**Rationale**: The frontend needs stable fields for bounding boxes, severity, category, cleaning method, and summary. A strict JSON Schema response reduces field drift, while Zod validation still protects the backend boundary.

**Alternatives considered**:

- Plain JSON prompt with `JSON.parse`: rejected as fragile.
- Free-form prose plus parser: rejected because it creates avoidable parsing risk.

## Decision: 10 MB Upload Limit And 45 Second OpenAI Timeout

**Rationale**: Multer memory storage needs a hard limit to avoid memory exhaustion, and OpenAI calls need a bounded timeout so one request cannot hang indefinitely.

**Alternatives considered**:

- No size limit: rejected as a memory-risk footgun.
- Larger upload limit: deferred until the prototype proves it needs higher-resolution images.

## Decision: Use Real Backend Analysis Only

**Rationale**: The prototype should exercise the actual backend/OpenAI flow so results are not confused with canned sample data.

**Alternatives considered**:

- Frontend canned response: removed because it can be mistaken for real analysis.
- Backend-only fake provider: deferred unless explicitly needed for automated tests.

## Decision: Make OpenAI Model Configurable

**Rationale**: The provider is now OpenAI, but exact model availability can differ by account and over time. `OPENAI_MODEL` keeps implementation flexible while still using ChatGPT/OpenAI AI.

**Alternatives considered**:

- Provider-agnostic adapter: rejected for MVP because it adds abstraction before there is a second provider.
- Hardcoding one model in source code: rejected because model access and recommended defaults can change.
