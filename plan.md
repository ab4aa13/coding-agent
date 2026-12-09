# AI-Agent Coding Studio

## Product goal

AI-Agent Coding Studio is a coding-only workspace for generating, explaining, debugging, reviewing, and testing software. The interface hides model IDs and provider model menus. The server selects the available route automatically and keeps all credentials private.

## Architecture

The React frontend provides the authenticated workspace shell, coding chat, project/file navigation, editor, and execution approval flow. The Express/tRPC backend owns coding-scope validation, provider routing, project persistence, and safe execution boundaries. Drizzle/MySQL stores user projects and chat messages; provider keys and platform credentials remain server-side.

The default route uses the Manus built-in OpenAI-compatible LLM service without a browser-visible model selector. Optional free/free-tier adapters are added behind the same server-side router only after their current official API terms and limits are verified. A provider failure may move to the next configured route, but authentication failures do not loop indefinitely.

## Project structure

- `client/src/pages/Home.tsx`: coding studio shell and responsive workspace.
- `client/src/components/`: reusable editor, file tree, chat, and approval UI.
- `client/src/index.css`: visual tokens, responsive layout, RTL rules, and focus states.
- `server/routers.ts`: authenticated application procedures.
- `server/coding/`: coding-only policy, provider routing, prompt construction, and safe errors.
- `server/projects/`: project/file persistence and path validation.
- `drizzle/schema.ts`: users, projects, files, and conversation data.
- `public/manus-routes.json`: route manifest for the Webdev gateway.

## Design direction

Three directions were considered: Swiss terminal minimalism (0.07), warm editorial IDE (0.05), and dark glass developer cockpit (0.08). The selected direction is **warm editorial IDE**.

### Design movement

A quiet code notebook: warm paper-like surfaces, thin ink borders, and a single electric blue action color. It should feel like a focused developer desk rather than a generic SaaS dashboard.

### Core principles

1. Keep the active code and conversation in view with minimal chrome.
2. Make destructive or executable actions explicit and easy to understand.
3. Use readable typography and clear states instead of decorative gradients.
4. Make the mobile layout useful, not a shrunk desktop panel.

### Color philosophy

Light mode uses parchment white, ink navy, and electric blue for action. Dark mode uses charcoal ink, soft slate panels, and the same blue as a stable interaction anchor. Warning is amber and execution success is green; neither is used as decoration.

### Layout paradigm

A left project rail, a main coding canvas, and a narrow conversation utility panel on desktop. On mobile, the rail becomes a drawer and the editor/chat switch between focused views.

### Signature elements

- A small `</>` wordmark mark in the header.
- Thin notebook-rule separators between files and messages.
- A compact “Automatic coding route” status pill without model names.

### Interaction and animation

Use 150–200ms fades and panel transitions only for view changes. Keep editor and message content stable during loading. Buttons must show disabled, pending, success, and error states without layout shifts. Run actions require an approval dialog with the exact project and command.

### Typography

Use `IBM Plex Sans` or the nearest local system fallback for UI text and `IBM Plex Mono` or a local monospace fallback for code. Use one display scale: 12px metadata, 14px body, 16px section labels, 20px page title. Do not mix more than two families.

### Brand essence and voice

AI-Agent Coding Studio is a private coding desk for developers who want fast, safe project help without model-selection noise. Personality: focused, honest, practical.

Headlines should be direct: “Build in the open. Keep the route automatic.” CTAs should be concrete: “Ask for a code change” and “Run with approval.”

### Wordmark and brand color

The wordmark combines a monospace `</>` mark with “AI-Agent” in a compact sans wordmark. The signature color is electric blue `#2563EB`, used only for primary actions, focus rings, and active navigation.

## Acceptance boundaries

The assistant must refuse non-coding requests before provider calls. No model IDs or model dropdowns may appear in the frontend. No secret can be shipped to the browser or logged. Project file access must be scoped and path-safe. Execution must require explicit approval. Arabic and Kurdish Sorani must render with RTL alignment. The app must expose an unauthenticated `/api/health` endpoint and the route manifest must contain the real application routes.
