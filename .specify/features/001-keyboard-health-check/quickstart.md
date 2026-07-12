# Quickstart: Keyboard Health Check

## Prerequisites

- Node.js installed locally.
- An OpenAI API key with access to a vision-capable model for real backend analysis.
- A JPEG, PNG, or WebP keyboard photo for testing.

## Expected Local URLs

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`

## Environment

Create `backend/.env` locally:

```env
OPENAI_API_KEY=replace_with_local_key
OPENAI_MODEL=gpt-4.1-mini
MAX_IMAGE_BYTES=10485760
OPENAI_TIMEOUT_MS=45000
PORT=3000
```

Commit `backend/.env.example`, not `backend/.env`.

## Install

```bash
cd frontend
npm install
cd ../backend
npm install
```

## Run

Start backend:

```bash
cd backend
npm run dev
```

Start frontend:

```bash
cd frontend
npm run dev
```

## Validate Backend

```bash
curl http://localhost:3000/health
```

Expected:

```json
{ "status": "ok" }
```

## Validate User Flow

1. Open `http://localhost:5173`.
2. Upload or capture a keyboard image.
3. Confirm the preview displays the selected image.
4. Confirm the backend is running with `OPENAI_API_KEY` configured.
5. Confirm results show image overlays, health score, health grade, summary, category counts, and cleaning methods.
6. Analyze through the backend/OpenAI path.
7. Confirm the frontend posts multipart field `image` to `POST http://localhost:3000/api/analyze`.
8. Select scan another keyboard and confirm the app resets.

## No-Persistence Check

- Confirm `backend/uploads` or similar folders are never created.
- Confirm refreshing the browser clears the selected image and result.
- Confirm no `.env` file is committed.

## OpenAI Privacy Check

- Confirm the frontend never imports or calls the OpenAI SDK.
- Confirm real analysis sends the selected image to the local backend, and the backend sends it to OpenAI.
- Confirm logs do not include API keys, authorization headers, raw image buffers, or `.env` values.
