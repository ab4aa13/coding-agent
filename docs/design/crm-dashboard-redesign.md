# CRM dashboard redesign

## Redesign record

**Mode:** Redesign · Overhaul. Preserve the coding product, authenticated project/file/chat flows, routes, database contracts, accessibility wins, and honest execution status. Replace the warm editorial IDE surface with a darker CRM-style operational workspace.

**Preserve:** Coding-only scope, automatic provider route label, hidden model IDs, project/file ownership, file editor as LTR, Sorani/Arabic RTL shell, approval dialog, loading/error/empty/quota states, and Manus session compatibility.

**Improve:** Information hierarchy, cross-section visual consistency, dashboard scanning, navigation grouping, responsive behavior, active states, and the relationship between project metrics and coding work.

**Remove:** Paper-like surfaces, flat isolated panels, redundant chrome, and any visual treatment that conflicts with the supplied forest-green CRM reference.

**Protected contracts:** `/`, `/api/*`, OAuth callback/session cookie behavior, tRPC procedure names and payloads, database ownership checks, route manifest, and platform health route.

## Design read

- **Artifact:** authenticated coding workspace with a CRM-style operational dashboard shell.
- **Audience:** developers and small teams who need to scan projects, files, conversations, and run status quickly.
- **Visual language:** dark forest glass CRM: deep green-black canvas, translucent emerald panels, bright mint action accents, compact data density, and soft lift on hover.
- **Mode:** redesign-overhaul for visuals, preserve for product behavior and technical contracts.
- **Constraints:** supplied video is the visual anchor; desktop and mobile; Sorani and Arabic RTL; editor and code output remain LTR; no fabricated business data.

## Five dials

- **Visual variance:** 5/10. The sidebar, glass cards, charts, and dashboard header change the composition, while coding workflows stay recognizable.
- **Motion intensity:** 3/10. Use short 160–220ms fades, hover lift, active glow, and state transitions only.
- **Information density:** 8/10. Use grouped KPI cards, project activity, file navigation, conversation status, and execution status for fast scanning.
- **Asset dependence:** 2/10. The interface structure carries the product; the supplied video is a reference, not a browser asset.
- **Brand fidelity:** 7/10. Preserve AI-Agent identity and coding-first language while adopting the requested CRM visual language.

## Design decisions

- **Canvas:** `#061512` to `#0a211b` forest-black gradient with a quiet radial emerald glow behind the main workspace.
- **Panels:** translucent `rgba(15, 48, 39, 0.72)` with `rgba(159, 255, 209, 0.12)` borders and `backdrop-filter: blur(18px)` where supported.
- **Accent:** mint emerald `#49e3a2` for primary actions, active navigation, positive states, and chart strokes. Amber `#f2c46d` is reserved for approval and pending states. Red is reserved for errors.
- **Type:** Plus Jakarta Sans for UI hierarchy and IBM Plex Mono for code, paths, and technical metadata. Use compact labels, strong numeric hierarchy, and readable 14–16px body copy.
- **Spacing:** 4px base rhythm; 12/16/20/24/32px component spacing. Desktop content max width is fluid; mobile uses 16px gutters.
- **Radius:** 14px for controls and cards, 20px for primary dashboard surfaces, 999px for pills.
- **Elevation:** no hard black shadows; use soft green-black shadow plus a 1px glass border. Hover moves cards up 2px and increases border opacity.
- **Layout:** 232px desktop sidebar, full-width top bar with search/date/new action, then a responsive main workspace. On narrow screens the sidebar becomes the existing tab/drawer behavior.
- **Dashboard modules:** summary cards for projects/files/conversations/run status; project activity and coding route health; files/editor; conversation panel; approval/run panel. Values must come from real state or use explicit empty labels.
- **RTL:** sidebar and labels mirror for Sorani/Arabic; editor, paths, prompts, code blocks, and console/status payloads remain LTR.
- **Auth entry:** keep Manus OAuth as the working platform-compatible route and add clearly labeled `Continue with Google` and `Continue with Apple` choices. The Google/Apple buttons must be disabled or hidden with an explanatory setup state until provider credentials are configured. Production support requires protected Google OAuth client credentials and Apple Service ID/team/key credentials; no credentials go into the client bundle.

## Highest-risk change

Changing the visual shell could accidentally hide coding actions or invert editor direction. Keep the editor, chat composer, approval dialog, and project/file procedures intact while changing only their presentation and surrounding navigation.

## Rollback

The redesign is isolated to the frontend styles/components and optional auth provider adapter. Revert the redesign commit to restore the current warm editor shell without changing the database migration or coding provider route.
