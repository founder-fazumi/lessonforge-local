# Local Setup

## Prerequisites

- Node.js 20.10 or newer
- npm

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

Open `http://localhost:3000`.

## Optional Environment Variables

Create `.env.local` from `.env.example` if you want to override defaults.

```bash
LESSONFORGE_DATA_DIR=./data
LESSONFORGE_MAX_UPLOAD_MB=20
```

## Validation

```bash
npm run lint
npm run typecheck
npm run test
```

## Smoke Test

1. Start the dev server.
2. Run:

```bash
npm run smoke
```

The smoke script posts `sample-inputs/demo-lesson.png`, waits for completion, and verifies the generated download endpoints.
