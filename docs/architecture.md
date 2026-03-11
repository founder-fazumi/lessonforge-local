# Architecture

## Overview

lessonforge-local is a single Next.js application with a filesystem-backed generation pipeline. It is optimized for one local user running the app on a laptop.

## Flow

1. `POST /api/jobs`
   - validates metadata
   - saves uploaded images to `data/jobs/<jobId>/uploads`
   - creates `job.json`
   - starts async processing
2. OCR
   - uses `tesseract.js`
   - copies bundled trained data into `data/tessdata`
   - extracts one page per uploaded image
3. Parsing
   - normalizes OCR text
   - detects likely lesson sections such as objectives, vocabulary, reading text, grammar focus, exercises, questions, homework, and extension
   - builds a structured lesson schema with source evidence
4. Generation
   - loads JSON template definitions from `templates/`
   - generates lesson plan and worksheet with `docx`
   - generates presentation with `pptxgenjs`
5. Review and download
   - UI polls `/api/jobs/[jobId]`
   - artifacts download from `/api/jobs/[jobId]/download/[artifact]`

## Main Code Areas

```text
src/app/api/jobs/                    route handlers
src/components/lessonforge-dashboard.tsx
src/lib/config/                     options and output labels
src/lib/schemas/                    zod schemas for jobs and templates
src/lib/server/jobs/                job lifecycle and persistence
src/lib/server/uploads/             local upload saving
src/lib/server/ocr/                 OCR worker setup
src/lib/server/parser/              lesson extraction heuristics
src/lib/server/templates/           template loading and payload mapping
src/lib/server/documents/           DOCX and PPTX generation
```

## Persistence

- Job state: `data/jobs/<jobId>/job.json`
- Uploaded source images: `data/jobs/<jobId>/uploads`
- Generated artifacts: `data/jobs/<jobId>/outputs`

## Why Filesystem Storage

- no extra local infrastructure
- transparent debugging
- easy artifact retention for a single user
- straightforward smoke testing

## Known Architectural Tradeoffs

- background processing is in-process rather than queue-backed
- parser is heuristic, not model-driven
- output language localizes headings and guidance, but does not fully translate arbitrary OCR text
