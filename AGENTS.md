# AGENTS.md — Project Instructions for lessonforge-local

See `CLAUDE.md` for product laws.
See `CODEX.md` for execution rules.
See `README.md` for setup and usage.

## Project Summary

lessonforge-local is a local-first teacher tool that converts uploaded lesson-page images into:

- lesson plan `.docx`
- classroom presentation `.pptx`
- optional worksheet `.docx`

## Required Structure

- `/docs`
- `/templates/docx`
- `/templates/pptx`
- `/templates/worksheet`
- `/sample-inputs`

## Expected Pipeline

1. Upload and label lesson images.
2. Persist them locally in `data/jobs`.
3. Run OCR locally.
4. Parse the extracted text into a structured lesson schema.
5. Generate editable files from repo-owned templates.
6. Expose downloads and a previewable review state in the UI.

## Current Service Boundaries

- `src/lib/server/uploads`
- `src/lib/server/ocr`
- `src/lib/server/parser`
- `src/lib/server/templates`
- `src/lib/server/documents`
- `src/lib/server/jobs`

## Core Shared Types

- generation metadata
- uploaded asset metadata
- extracted page content
- structured lesson schema
- template payload values
- artifact metadata
- job record

## Validation Rules

Do not call the work complete unless:

- lint passes
- typecheck passes
- tests pass
- dev server starts
- smoke test covers the main generate flow

## Documentation Rules

Maintain:

- `README.md`
- `docs/architecture.md`
- `docs/local-setup.md`
- `docs/template-system.md`
- `docs/roadmap.md`

## Template Rules

- Templates live under `/templates`
- Starter templates must exist for lesson plan DOCX, worksheet DOCX, and PPTX
- Placeholder or payload mappings must stay documented and readable
- Replaceable template files should not require route-handler edits
