# lessonforge-local

lessonforge-local is a local-first web app for teachers. It turns uploaded lesson-page images into editable teaching materials:

- lesson plan `.docx`
- classroom presentation `.pptx`
- optional worksheet `.docx`

The app is designed as a practical local MVP: no login, no cloud database, and no required online OCR service in the default flow.

## Why this exists

Teachers often build lessons from a mix of student book pages, workbook exercises, teacher guide notes, and ad hoc lesson materials. lessonforge-local reduces that prep work by:

1. collecting lesson images in one place
2. extracting text locally with OCR
3. structuring the content into a usable lesson schema
4. generating editable planning documents and slides

## Current MVP

### Included

- multi-image upload
- per-image source labeling
- local OCR pipeline
- structured lesson parsing
- lesson plan DOCX generation
- presentation PPTX generation
- optional worksheet DOCX generation
- local filesystem persistence
- replaceable JSON-driven template system
- local smoke-test flow

### Not included

- authentication
- payments
- cloud sync
- multi-user support
- advanced admin tooling

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- `tesseract.js` with bundled English and Arabic trained data
- `docx`
- `pptxgenjs`
- `zod`
- `vitest`

## How it works

1. Upload lesson images from:
   - student book
   - workbook
   - teacher book
   - other lesson material
2. Add metadata:
   - subject
   - grade/year
   - unit
   - lesson title
   - duration
   - learning objectives
   - output language
   - worksheet on/off
   - presentation theme
3. The app saves a local job under `data/jobs/<jobId>/`.
4. OCR extracts text from each uploaded image.
5. The parser builds a structured lesson with sections like objectives, vocabulary, reading text, grammar focus, exercises, questions, homework, and extension.
6. Generators create editable output files from repo-owned templates.
7. The UI shows progress, previewable structured content, and download links.

## Project Structure

```text
docs/                         setup, architecture, templates, roadmap
sample-inputs/                smoke-test sample image
scripts/                      local smoke-test script
src/app/                      pages and API routes
src/components/               client UI
src/lib/config/               options and localization labels
src/lib/schemas/              zod schemas
src/lib/server/               upload, OCR, parsing, templates, jobs, generation
templates/docx/               lesson plan template definitions
templates/pptx/               presentation theme definitions
templates/worksheet/          worksheet template definitions
data/                         local job state, uploads, and generated outputs
```

## Local Setup

### Prerequisites

- Node.js 20.10+
- npm

### Install

```bash
npm install
```

### Run the app

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Optional environment variables

Copy `.env.example` to `.env.local`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

macOS/Linux:

```bash
cp .env.example .env.local
```

Available settings:

- `LESSONFORGE_DATA_DIR`
- `LESSONFORGE_MAX_UPLOAD_MB`

## Validation

Run the project checks:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Run the end-to-end smoke test against a running dev server:

```bash
npm run dev
npm run smoke
```

The smoke test uses `sample-inputs/demo-lesson.png` and verifies that all generated files can be downloaded.

## Generated Files

Each job writes to:

```text
data/jobs/<jobId>/
  job.json
  uploads/
  outputs/
```

Generated outputs are downloadable from the UI and remain editable.

## Template System

Templates live under `templates/` and are intentionally replaceable.

- lesson plan: `templates/docx/starter-lesson-plan.template.json`
- worksheet: `templates/worksheet/starter-worksheet.template.json`
- presentation themes: `templates/pptx/*.template.json`

The app builds a structured payload from parsed lesson data, then maps that payload into the selected template definition.

See:

- [docs/template-system.md](./docs/template-system.md)

## Local-First Notes

- OCR uses bundled local Tesseract data packages for English and Arabic.
- The app does not require an external OCR API for the default flow.
- Job state and artifacts are stored on disk rather than in a hosted database.

## Known Limitations

- Parsing is heuristic and can degrade with poor OCR input.
- The selected output language localizes headings and guidance, but does not fully translate arbitrary extracted source text.
- One uploaded image is currently treated as one source page.
- There is no drag-and-drop upload ordering yet.
- There is no image preprocessing pipeline yet for skew, rotation, or contrast cleanup.

## Documentation

- [Architecture](./docs/architecture.md)
- [Local Setup](./docs/local-setup.md)
- [Template System](./docs/template-system.md)
- [Roadmap](./docs/roadmap.md)

## Status

The repository currently contains a working local MVP with a validated end-to-end flow from upload to downloadable DOCX and PPTX outputs.
