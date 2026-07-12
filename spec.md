# Keyboard Health Check — Technical Stack and Build Constraints

## Project Context

Keyboard Health Check is a localhost-only hackathon prototype.

The application allows a user to upload or capture a photograph of a keyboard. A multimodal AI model analyzes the image and returns structured contamination detections. The frontend then displays the keyboard boundary, contamination overlays, health score, and cleaning recommendations.

The objective is to demonstrate the complete product experience. It is not intended to be production-ready.

---

# Core Architecture

Use a simple client-server architecture:

```text
Vue frontend
    ↓ multipart image upload
Node.js backend
    ↓ image and structured prompt
Multimodal AI API
    ↓ JSON analysis
Node.js backend
    ↓ validated response
Vue frontend
    ↓
Annotated keyboard report
```

The backend exists primarily to protect the AI API key and relay image-analysis requests.

---

# Frontend Stack

Use:

* Vue 3
* Vite
* TypeScript
* Vue Composition API
* `<script setup>`
* Tailwind CSS
* Native Fetch API
* Standard HTML file and camera inputs

Do not use:

* React
* Nuxt
* Pinia
* Vue Router unless genuinely required
* Component libraries
* Canvas libraries
* State persistence libraries

The application is small enough to use local component state inside `App.vue` and child components.

---

# Backend Stack

Use:

* Node.js
* Express
* TypeScript
* Multer for multipart image uploads
* dotenv for environment variables
* The official SDK of the selected multimodal AI provider

Optional:

* Zod for validating the AI response

Do not use:

* Python
* FastAPI
* NestJS
* A database
* Authentication
* Docker
* User sessions
* Cloud storage
* File persistence
* Background jobs

---

# Storage

There is no persistent storage.

Uploaded images must:

1. Be received in memory.
2. Be sent to the AI provider.
3. Be discarded after the request completes.

Do not save:

* Uploaded photographs
* Scan results
* User information
* Scan history
* Analytics
* Application state

Refreshing the browser resets the application.

---

# Local Development

Expected local services:

```text
Frontend:
http://localhost:5173

Backend:
http://localhost:3000
```

The frontend sends analysis requests to:

```text
POST http://localhost:3000/api/analyze
```

The backend API key must be stored in:

```text
backend/.env
```

Example:

```env
AI_API_KEY=replace_with_local_key
PORT=3000
```

The `.env` file must not be committed.

---

# Required Backend Endpoints

## GET /health

Returns a basic confirmation that the backend is running.

Example:

```json
{
  "status": "ok"
}
```

## POST /api/analyze

Accepts one image through `multipart/form-data`.

Expected field:

```text
image
```

Supported formats:

* JPEG
* PNG
* WebP

The endpoint must:

1. Confirm that an image was supplied.
2. Read the uploaded image into memory.
3. Send the image and Keyboard Health Check prompt to the AI model.
4. Request JSON-only output.
5. Parse the model response.
6. Return the analysis to the frontend.
7. Return a useful error if parsing or analysis fails.

No image should be written to disk.

---

# AI Responsibilities

The multimodal AI model is responsible for:

* Determining whether the image is usable
* Estimating whether flash was used
* Detecting the keyboard
* Returning the keyboard boundary
* Determining keyboard orientation
* Identifying visible contamination within the keyboard boundary
* Classifying each detection
* Returning normalized bounding boxes
* Returning confidence and severity
* Returning cleaning recommendations
* Returning a short summary

The AI must ignore:

* Objects outside the keyboard
* Keyboard branding
* Key legends
* Keyboard layout
* RGB lighting
* Ordinary wear and scratches

---

# Contamination Categories

Every detection must belong to exactly one category.

## loose_debris

Examples:

* Dust
* Crumbs
* Flakes
* Small particles

Weight:

```text
1
```

Default cleaning method:

```text
Compressed air or soft brush
```

## fibres

Examples:

* Hair
* Pet fur
* Lint
* Threads

Weight:

```text
2
```

Default cleaning method:

```text
Brush or tweezers
```

## surface_residue

Examples:

* Fingerprints
* Oil
* Grease
* Smudges

Weight:

```text
3
```

Default cleaning method:

```text
Microfiber cloth
```

## sticky_contamination

Examples:

* Dried drinks
* Sticky food residue
* Heavy grime
* Dried stains

Weight:

```text
4
```

Default cleaning method:

```text
Careful cleaning with a lightly dampened alcohol wipe
```

---

# AI Response Contract

The backend should return data matching this shape:

```ts
type ContaminationCategory =
  | 'loose_debris'
  | 'fibres'
  | 'surface_residue'
  | 'sticky_contamination'

interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

interface Detection {
  id: string
  category: ContaminationCategory
  confidence: number
  severity: 1 | 2 | 3 | 4
  cleaning_method: string
  description: string
  bounding_box: BoundingBox
}

interface AnalysisResponse {
  image_quality: {
    usable: boolean
    flash_detected: boolean
    notes: string
  }

  keyboard: {
    detected: boolean
    confidence: number
    orientation: 'landscape' | 'portrait'
    coverage_percent: number
    bounding_box: BoundingBox
  }

  summary: string[]
  detections: Detection[]
}
```

All bounding-box values must use normalized coordinates from `0.0` to `1.0`.

```text
x      = distance from the left edge
y      = distance from the top edge
width  = width of the box
height = height of the box
```

---

# Health Score

The AI must not generate the final health score.

The frontend calculates it from the returned detections.

Use the following category weights:

```ts
const categoryWeights = {
  loose_debris: 1,
  fibres: 2,
  surface_residue: 3,
  sticky_contamination: 4,
}
```

Initial MVP formula:

```ts
const contaminationPoints = detections.reduce(
  (total, detection) =>
    total +
    categoryWeights[detection.category] *
      detection.severity,
  0,
)

const healthScore = Math.max(
  0,
  100 - contaminationPoints * 2,
)
```

Use this formula consistently throughout the application.

Do not ask the AI model to override or reinterpret the calculated score.

Health labels:

```text
90–100: Excellent
75–89: Good
50–74: Needs Cleaning
25–49: Poor
0–24: Critical
```

---

# Frontend Screens and States

The application should support the following states:

```text
landing
preview
analyzing
results
error
```

## Landing

Display:

* Product name
* Short description
* Take Photo button
* Upload Photo button
* Basic capture guidance

Capture guidance:

```text
Use flash when possible.
Hold the camera approximately 30–40 cm above the keyboard.
Keep the entire keyboard visible.
```

## Preview

Display:

* Selected image
* Keyboard-shaped alignment guide or framing overlay
* Analyze button
* Replace image button

The guide is instructional only. It does not need live keyboard detection.

## Analyzing

Display:

* Loading indicator
* Short analysis message
* Disabled duplicate submission

## Results

Display:

* Uploaded image
* Detected keyboard bounding box
* Contamination bounding boxes
* Health score
* Health grade
* Detection summary
* Contamination category counts
* Recommended cleaning methods
* Scan Another Keyboard button

## Error

Display a useful message for:

* No image selected
* Unsupported file
* Backend unavailable
* AI response failure
* Keyboard not detected
* Image unusable

Allow the user to return to image selection.

---

# Image Input

Support both:

* Taking a new photograph on compatible mobile devices
* Uploading an existing photograph

Suggested inputs:

```html
<input
  type="file"
  accept="image/*"
  capture="environment"
/>
```

and:

```html
<input
  type="file"
  accept="image/jpeg,image/png,image/webp"
/>
```

A custom live camera implementation is not required.

Browser torch or flash control is not required.

---

# Overlay Rendering

Use normal HTML elements positioned over the displayed image.

Do not use Canvas unless absolutely necessary.

The image container should use:

```text
position: relative
```

Each bounding box should use:

```text
position: absolute
```

Convert normalized coordinates to percentages:

```ts
const style = {
  left: `${box.x * 100}%`,
  top: `${box.y * 100}%`,
  width: `${box.width * 100}%`,
  height: `${box.height * 100}%`,
}
```

The overlays must remain aligned when the image scales responsively.

Display:

* One clearly distinguished keyboard boundary
* One box per contamination detection
* Category label for each detection
* Optional confidence percentage

Use fixed frontend category styling rather than asking the AI to choose colors.

---

# Suggested Frontend Components

```text
src/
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
└── main.ts
```

Do not introduce abstractions that are unnecessary for the current feature set.

---

# Suggested Backend Structure

```text
backend/
├── src/
│   ├── index.ts
│   ├── analyze.ts
│   ├── prompt.ts
│   └── types.ts
├── .env
├── .gitignore
├── package.json
└── tsconfig.json
```

Keep the backend small and direct.

---

# UX and Visual Direction

The interface should feel:

* Clean
* Playful
* Technical
* Easy to understand
* Mobile-friendly
* Visually satisfying during the result reveal

The primary experience should make the user feel that the AI has:

1. Found the keyboard
2. Inspected specific regions
3. Classified visible contamination
4. Produced useful cleaning actions

The annotated result image is the main visual feature.

Prioritize it over secondary dashboards or decorative content.

---

# Scope Priorities

Implement in this order:

1. Upload an image
2. Preview the image
3. Send the image through the local backend
4. Draw normalized keyboard and contamination boxes
5. Display the calculated health score
6. Display recommendations and summary
7. Connect the real multimodal AI API
8. Add a frontend debug panel for validated AI output
9. Add error handling
10. Apply final visual polish

The app should use the backend/OpenAI analysis path only; do not keep a canned sample analysis response in the product flow.

---

# Explicit Non-Goals

Do not implement:

* Login
* Registration
* User profiles
* Databases
* Scan history
* Cloud storage
* Production deployment
* Native mobile applications
* Custom model training
* YOLO
* OpenCV processing
* Individual key segmentation
* Live keyboard detection
* Live automatic capture
* Perspective correction
* Notifications
* Achievements
* Multiple AI personalities
* Product recommendations
* Payment functionality
* Analytics

These may be considered after the prototype is complete.

---

# Completion Criteria

The prototype is complete when:

1. A user can upload or capture a keyboard image.
2. The image can be previewed before analysis.
3. The frontend sends it to the local Express backend.
4. The backend sends it to a multimodal AI model.
5. The backend returns structured keyboard analysis.
6. The frontend calculates the health score.
7. The keyboard boundary is drawn over the image.
8. Every contamination detection is drawn over the image.
9. The results show classifications and cleaning advice.
10. The user can reset the application and scan another image.
11. No uploaded image or result is persistently stored.
12. The entire application runs locally.
