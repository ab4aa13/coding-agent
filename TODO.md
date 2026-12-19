# Delivery outcomes

## Coding-only assistant

- [x] The assistant accepts coding, debugging, code review, architecture, tests, project generation, and developer-tooling requests.
- [x] The assistant refuses non-coding requests before making an AI provider call and explains that the app is limited to software development.
- [x] System prompts and UI copy consistently describe the product as a coding assistant.

## Automatic provider routing

- [x] The UI has no model dropdown and does not display model IDs.
- [x] The UI shows only an “Automatic coding route” status.
- [x] The backend chooses a configured route automatically and can move to a fallback after transient provider failures.
- [x] Provider credentials are server-side or protected by the desktop configuration and never appear in client code or logs.
- [x] Free/free-tier providers are added only with current official documentation checks and clear quota/rate-limit error handling.

## Full-stack coding workspace

- [x] Authenticated users can open the workspace, create projects, browse files, edit files, and save changes.
- [x] Project file access is isolated per user and rejects path traversal.
- [x] Generated code can be reviewed before it is written to a project.
- [x] Code execution requires explicit approval and supports stop/error states.
- [x] Chat and project state persist in the managed database.
- [x] `/api/health` returns an unauthenticated success response.

## Usable multilingual UI

- [x] Desktop and mobile layouts remain usable at narrow and wide widths.
- [x] English, Kurdish Sorani, and Arabic UI text is supported where the feature is exposed.
- [x] Kurdish Sorani and Arabic use RTL alignment without reversing code or console content.
- [x] Focus states, loading states, empty states, and quota errors are visible and accessible.

## Release readiness

- [x] The route manifest lists every user-facing route and excludes API/system routes.
- [x] The production build and type checks pass.
- [x] The coding proxy route, chat attachments, and workspace control fixes are included in the next canonical checkpoint.
- [x] A checkpoint is saved to the project’s canonical repository.
- [ ] Public publishing happens only after the user confirms the exact visibility and deployment action.

## External setup boundaries

- Google/Gmail and Apple ID sign-in routes are implemented, but each provider remains disabled until its protected OAuth credentials are supplied and its callback is tested.
- The Run button preserves explicit approval and reports the current execution connection state. A real isolated code-execution worker still requires a separate runtime choice; the current managed database is not used as an execution sandbox.
