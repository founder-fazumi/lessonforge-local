# CLAUDE.md

## Product Laws

- `lessonforge-local` stays local-first for the MVP.
- No authentication, billing, sync, or external SaaS dependency is required for the main flow.
- Every generated artifact should be explainable from uploaded lesson evidence and metadata.
- Output files must stay editable and teacher-facing, not flattened exports.

## Core User Flow

1. Teacher uploads lesson images.
2. Teacher labels the source of each image.
3. OCR extracts text locally.
4. Parser structures the lesson into reusable teaching sections.
5. The app generates a lesson plan DOCX, presentation PPTX, and optional worksheet DOCX.
6. The teacher reviews and downloads the outputs.

## Engineering Rules

- App routes stay thin. Push work into `src/lib/server`.
- Keep persistence on the local filesystem under `data/jobs`.
- Preserve per-upload traceability into parsed lesson evidence.
- Use explicit schemas and typed payloads between OCR, parsing, and generation.
- Template definitions live in `templates/` and drive output structure.

## Output Rules

- Lesson plan must include lesson information, objectives, materials, warm-up, teaching steps, guided practice, independent practice, assessment, differentiation, homework, and teacher notes.
- Presentation must include a title slide, objectives, vocabulary or concepts, instruction or modelling, practice, lesson snapshots, and wrap-up.
- Worksheet is optional and should be printable and editable.

## Validation Bar

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- dev server boot
- end-to-end smoke test of the generate flow
