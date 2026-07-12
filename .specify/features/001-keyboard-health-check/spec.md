# Feature Specification: Keyboard Health Check

**Feature Branch**: `001-keyboard-health-check`  
**Created**: 2026-07-12  
**Status**: Draft  
**Input**: User description: "Build a localhost-only Keyboard Health Check prototype from `spec.md` and `prompt.md` using Spec Kit."

## User Scenarios & Testing

### User Story 1 - Preview A Keyboard Photo (Priority: P1)

A user can take or upload a keyboard photograph, see the selected image, and choose whether to analyze it or replace it.

**Why this priority**: The product has no value until the user can provide and confirm an image.

**Independent Test**: Select a supported JPEG, PNG, or WebP image and verify the app moves from landing to preview with the image visible and action buttons available.

**Acceptance Scenarios**:

1. **Given** the landing state, **When** the user chooses a supported image, **Then** the app displays the image in preview state.
2. **Given** the preview state, **When** the user selects replace image, **Then** the app returns to image selection without retaining prior analysis.
3. **Given** the landing state, **When** the user selects an unsupported file, **Then** the app shows a useful error and allows another selection.

---

### User Story 2 - Analyze With OpenAI Data (Priority: P1)

A user can analyze the previewed image through the local backend and see keyboard and contamination overlays, score, grade, summaries, counts, and cleaning methods.

**Why this priority**: The prototype must demonstrate the real image-analysis path rather than a canned result.

**Independent Test**: Run frontend and backend with `OPENAI_API_KEY`, upload an image, click analyze, and verify overlays and calculated health score render from the backend response.

**Acceptance Scenarios**:

1. **Given** a previewed image, **When** backend analysis completes, **Then** the app displays the results state with one keyboard boundary and one box per detection.
2. **Given** returned detections, **When** results render, **Then** the frontend calculates the health score using category weight multiplied by severity and maps it to the correct health label.
3. **Given** results are displayed, **When** the user selects scan another keyboard, **Then** the app resets to landing state.

---

### User Story 3 - Analyze Through Local Backend (Priority: P2)

A user can send the selected image to the local Express backend, which forwards it to OpenAI's Responses API and returns validated structured analysis.

**Why this priority**: The backend is required to protect the AI API key and prove the end-to-end product architecture.

**Independent Test**: Run frontend and backend locally with `OPENAI_API_KEY`, upload an image, click analyze, and verify `POST /api/analyze` returns an analysis matching the response contract.

**Acceptance Scenarios**:

1. **Given** the backend is running, **When** `GET /health` is requested, **Then** it returns `{ "status": "ok" }`.
2. **Given** a previewed supported image, **When** the user clicks analyze, **Then** the frontend sends multipart field `image` to `POST http://localhost:3000/api/analyze`.
3. **Given** the AI returns valid JSON, **When** the backend validates the response, **Then** it returns the structured analysis to the frontend, including unusable-image or keyboard-not-detected flags when applicable.
4. **Given** the AI returns invalid JSON or fails, **When** analysis fails, **Then** the frontend shows a useful error and allows the user to return to selection.

---

### User Story 4 - Handle Unusable Images (Priority: P3)

A user gets clear feedback when the image is unusable or a keyboard cannot be detected.

**Why this priority**: The prototype must feel reliable when image quality or subject matter is poor.

**Independent Test**: Use a backend response with `image_quality.usable: false` or `keyboard.detected: false` and verify the app shows the correct error state.

**Acceptance Scenarios**:

1. **Given** an AI response marks the image unusable, **When** the frontend receives it, **Then** it shows the image quality notes and a path back to image selection.
2. **Given** an AI response marks keyboard detection false, **When** the frontend receives it, **Then** it shows a keyboard-not-detected error and does not draw contamination overlays.

### Edge Cases

- No file is selected before analysis.
- File has an unsupported MIME type.
- The selected image exceeds the backend upload size limit.
- The backend is unavailable or returns non-JSON.
- The AI response omits required fields or has out-of-range coordinates.
- Bounding boxes must remain normalized with `x + width <= 1.0` and `y + height <= 1.0`.
- No contamination is detected; the app still renders a healthy result with an empty detection list.
- Duplicate analyze submissions while analysis is in progress.
- Image preview and overlays must remain aligned when the image scales on mobile and desktop.

## Requirements

### Functional Requirements

- **FR-001**: System MUST provide landing, preview, analyzing, results, and error states.
- **FR-002**: System MUST support selecting an existing JPEG, PNG, or WebP image.
- **FR-003**: System MUST support camera capture input on compatible mobile devices using standard HTML file input.
- **FR-004**: System MUST show capture guidance: use flash when possible, hold camera approximately 30-40 cm above the keyboard, and keep the entire keyboard visible.
- **FR-005**: System MUST preview the selected image before analysis.
- **FR-006**: System MUST provide analyze and replace image actions in preview state.
- **FR-007**: System MUST disable duplicate submissions while analyzing.
- **FR-008**: System MUST use the backend/OpenAI analysis path only and MUST NOT keep a canned sample analysis path in the product flow.
- **FR-009**: System MUST call `POST http://localhost:3000/api/analyze` with multipart field `image` for real analysis.
- **FR-010**: Backend MUST expose `GET /health` returning `{ "status": "ok" }`.
- **FR-011**: Backend MUST receive uploaded images in memory and never write them to disk.
- **FR-012**: Backend MUST send the image and Keyboard Health Check prompt to OpenAI using the official OpenAI SDK and Responses API.
- **FR-013**: Backend MUST request strict structured JSON output using the root `AnalysisResponse` schema and validate the parsed response with Zod before returning it.
- **FR-014**: System MUST use the response contract defined in `data-model.md` and `contracts/openapi.yaml`.
- **FR-015**: Frontend MUST calculate health score locally from detections using fixed category weights and severity.
- **FR-016**: Frontend MUST never ask the AI to calculate or override the health score.
- **FR-017**: Results MUST display uploaded image, keyboard bounding box, contamination boxes, health score, health grade, summary, category counts, cleaning methods, and scan another keyboard action.
- **FR-018**: Overlays MUST use positioned HTML elements over a responsive image container.
- **FR-019**: System MUST show useful errors for no image, unsupported file, backend unavailable, AI response failure, keyboard not detected, image unusable, and payload too large.
- **FR-020**: Refreshing the browser MUST reset application state.
- **FR-021**: System MUST NOT persist uploaded photos, results, user information, scan history, analytics, or application state.
- **FR-022**: System MUST never call OpenAI directly from the Vue frontend.
- **FR-023**: Backend MUST enforce a 10 MB default image upload limit.
- **FR-024**: Backend MUST enforce a 45 second default OpenAI request timeout.
- **FR-025**: Backend MUST avoid logging API keys, authorization headers, `.env` values, raw image buffers, or full provider headers.
- **FR-026**: Frontend or docs MUST make clear that real analysis sends the selected image to OpenAI.

### Key Entities

- **AnalysisResponse**: Structured result returned by backend with image quality, keyboard detection, summary, and detections.
- **KeyboardDetection**: Detected keyboard status, confidence, orientation, coverage percent, and normalized bounding box.
- **Detection**: One visible contaminated region with id, category, confidence, severity, cleaning method, description, and normalized bounding box.
- **BoundingBox**: Normalized `x`, `y`, `width`, and `height` coordinates relative to original image.
- **HealthScore**: Frontend-derived score and label calculated from detections, not persisted.

## Success Criteria

### Measurable Outcomes

- **SC-001**: A user can upload or capture an image and reach preview state in under 10 seconds on a local dev machine.
- **SC-002**: Backend analysis can render a complete results screen when `OPENAI_API_KEY` is configured.
- **SC-003**: Backend accepts a valid image upload and returns a contract-compliant JSON response when AI analysis succeeds.
- **SC-004**: The displayed health score exactly matches the specified formula for every returned detection set.
- **SC-005**: Overlay boxes stay aligned with the displayed image across mobile and desktop viewport widths.
- **SC-006**: No uploaded image or analysis result remains stored after request completion or page refresh.

## Assumptions

- The selected AI provider is OpenAI via the official SDK and Responses API.
- `OPENAI_MODEL` should be configurable so the prototype can use whichever vision-capable OpenAI model is available to the developer account.
- Local development uses separate frontend and backend processes.
- Zod may be used to validate AI responses.
- Tests are lightweight and focused on scoring, validation, API error handling, and the primary UI flow.
- `.env.example` is committed, but `backend/.env` is ignored.
