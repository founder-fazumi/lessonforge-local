# CODEX.md

## Working Agreement

- Keep the repository runnable after each meaningful checkpoint.
- Favor practical local software over speculative architecture.
- Prefer one clear pipeline over scattered logic across handlers.

## Active Conventions

- UI pages and routes: `src/app`
- Client components: `src/components`
- Shared schemas and config: `src/lib/schemas`, `src/lib/config`
- Server pipeline: `src/lib/server`
- Templates: `templates`
- Generated local state: `data/jobs`
- Smoke and helper scripts: `scripts`

## Implementation Preferences

- Strict TypeScript everywhere.
- Thin API routes that delegate to job services.
- Filesystem-backed jobs instead of databases or queues.
- JSON template definitions instead of brittle binary placeholder editing.
- Clear failure states surfaced in the UI.

## Delivery Bar

- Multi-image upload works.
- OCR runs locally with bundled model data.
- Structured lesson data is produced and reviewable.
- Lesson plan DOCX, presentation PPTX, and optional worksheet DOCX are downloadable.
- Template replacement is documented.
