# lessonforge-local

lessonforge-local is a local-first teacher prep tool. It accepts multiple lesson-page images, runs OCR locally, structures the extracted material into a lesson schema, and generates:

- a lesson plan `.docx`
- a classroom presentation `.pptx`
- an optional worksheet `.docx`

The MVP is built for local laptop use with no login and no cloud dependency in the default flow.

## Stack

- Next.js 16 App Router
- TypeScript
- Tailwind CSS v4
- Local filesystem persistence under `data/`
- `tesseract.js` with bundled English and Arabic trained data packages
- `docx` for lesson plan and worksheet generation
- `pptxgenjs` for editable presentation generation
- `zod` for schema validation
- `vitest` plus a local smoke script for validation

## What It Does

1. Upload multiple lesson images.
2. Label each upload by source.
3. Add lesson metadata such as subject, grade, unit, objectives, output language, worksheet toggle, and slide theme.
4. Generate editable outputs and review the parsed lesson structure in the browser.
5. Download the generated files from the local job record.

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Optional environment variables:

```bash
cp .env.example .env.local
```

- `LESSONFORGE_DATA_DIR`
- `LESSONFORGE_MAX_UPLOAD_MB`

## Validation Commands

```bash
npm run lint
npm run typecheck
npm run test
npm run dev
npm run smoke
```

`npm run smoke` expects the dev server to already be running and uses `sample-inputs/demo-lesson.png`.

## Main Folders

```text
docs/                     architecture, setup, template system, roadmap
sample-inputs/            local sample lesson assets for smoke testing
src/app/                  Next.js routes and pages
src/components/           client UI
src/lib/server/           upload, OCR, parsing, generation, storage pipeline
templates/docx/           lesson plan template definition
templates/pptx/           presentation theme definitions
templates/worksheet/      worksheet template definition
data/                     generated local jobs and output files
```

## Notes

- OCR is local-first. English and Arabic trained data are bundled as npm packages and copied into `data/tessdata` on first use.
- The output language setting localizes headings and teacher guidance. It does not perform full machine translation of extracted source text.
- Image uploads currently support `jpeg`, `png`, `webp`, `bmp`, and `gif`.

## Documentation

- [Architecture](./docs/architecture.md)
- [Local Setup](./docs/local-setup.md)
- [Template System](./docs/template-system.md)
- [Roadmap](./docs/roadmap.md)
