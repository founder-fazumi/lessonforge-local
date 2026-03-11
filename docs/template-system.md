# Template System

## Template Philosophy

The MVP uses JSON template definitions stored under `templates/`. This avoids brittle binary placeholder editing while keeping output structure replaceable.

## Template Files

```text
templates/docx/starter-lesson-plan.template.json
templates/worksheet/starter-worksheet.template.json
templates/pptx/chalkboard.template.json
templates/pptx/atlas.template.json
templates/pptx/sunrise.template.json
```

## Payload Model

Generation code builds a template payload from parsed lesson data. Common payload keys include:

- `lessonTitle`
- `lessonSubheading`
- `summary`
- `subject`
- `gradeOrYear`
- `unit`
- `duration`
- `language`
- `objectives`
- `materials`
- `warmUp`
- `teachingSteps`
- `guidedPractice`
- `independentPractice`
- `assessment`
- `differentiation`
- `homework`
- `teacherNotes`
- `vocabulary`
- `instructionSummary`
- `practiceTasks`
- `wrapUpPrompts`
- `readingText`
- `grammarFocus`
- `questions`
- `extension`
- `sourceTrace`
- `selectedImages`
- `vocabularyTasks`
- `comprehensionQuestions`
- `grammarTasks`
- `extensionTasks`

## DOCX Template Shape

DOCX templates define:

- `titlePayloadKey`
- `summaryPayloadKey`
- `infoFields`
- `sections`

Each section points at a payload key and chooses one renderer:

- `paragraph`
- `bullets`
- `numbered`

## PPTX Template Shape

Presentation templates define:

- theme colors and fonts
- slide order
- slide renderer type
- payload keys for each slide

Slide types:

- `hero`
- `bullets`
- `paragraph`
- `image-grid`

## Replacing a Template

1. Keep the file in the same template folder.
2. Preserve the schema shape used by the loader.
3. Point sections or slides at existing payload keys, or add a new payload key in `src/lib/server/templates/build-template-payload.ts`.
4. If you introduce a new heading key, add it to `src/lib/config/localization.ts`.
