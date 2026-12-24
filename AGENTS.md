# AGENTS.md

Smart Quizzes UI is a React 19 + TypeScript + Vite SPA for a quiz platform backed by a Spring Boot service at `http://localhost:8080`. All user-facing text is in Russian. Keep new UI strings in Russian as well.

## Commands

- `npm run dev` starts Vite on port 5173 and proxies `/api/*` to `http://localhost:8080/*` (prefix stripped). The backend must be running.
- `npm run build` runs `tsc -b && vite build`.
- `npm run lint` runs ESLint.
- `npx orval` regenerates the API client from `src/api/api-docs.yaml` (no npm script exists for it).

## Manual testing

- Local API dev server direct URL is `http://localhost:8080`, or via Vite dev proxy: `http://localhost:5173/api`.
- If you need to manually test some features end-to-end with local dev server, you can use test AI teacher account (role `TEACHER`) with login `ai.teacher.test` and password `123456`. Feel free to register new student accounts on local dev server either via API or UI if you need to.

## API layer

- `src/api/api-docs.yaml` (OpenAPI 3.1, exported from Spring Boot) is the single source of truth. For API changes, edit this file first, then run `npx orval`. Never hand-write request types or calls.
- Import hooks from `src/api/generated` and types from `src/api/generated/model`. These are Orval output, so do not edit them by hand.
  - The generated files carry one manual patch, the `withQueryKey` helper (commit 3e86d8a) that makes an explicit `queryKey` win over the generated one. Regeneration overwrites it, so re-apply it after `npx orval`.
- `src/api/axios.ts` holds the only axios instance (`baseURL: '/api'`). It attaches a `Bearer` token from the localStorage key `quiz_token`, and its `customInstance` is the Orval mutator. Do not create other instances or call fetch directly.
- IDs are UUID strings.

## Architecture

- Routing is a single `createBrowserRouter` in `src/App.tsx`, with all routes as children of `MainLayout`. Each route has one page component in `src/pages/`.
- Server state goes through TanStack Query via the generated hooks only. After mutations, invalidate using the generated `getXQueryKey()` helpers.
- Forms use react-hook-form (`useForm`, `useFieldArray`, `Controller` for MUI fields).
- Auth is handled by `AuthProvider`, which auto-creates an anonymous session on first load. Components read session state through `useAuth()` in `src/auth/AuthContext.tsx`.
- Domain components live under `src/components/<area>/` (`layout`, `questions`, `stats`). Shared quiz components sit at the `src/components/` root. Pure helpers go in `src/utils/`.
- Questions are polymorphic, discriminated by `dtype` (`'text' | 'single-choice' | 'multi-choice'`). Use the generated `*Variant` union types and narrow with `dtype ===` checks.
- Quiz status progresses `DRAFT -> ACTIVE -> FINISHED` (`QuizResponseStatus`). Gate actions by status, as existing pages do.
- API durations are ISO-8601 strings. Use the helpers in `src/utils/duration.ts`.

## Code style

- TypeScript strict mode with `verbatimModuleSyntax` (type-only imports must use `import type`), `erasableSyntaxOnly` (no enums or namespaces, use string literal unions), and `noUnusedLocals`/`noUnusedParameters` (the build fails on unused variables).
- ESLint flat config combines js recommended, typescript-eslint recommended, react-hooks, and react-refresh. Export components from their own module.
- Hand-written code uses 4-space indentation, single quotes, named exports, and relative imports (no path aliases). `QuizStatus`'s default export is legacy.
- Do not leave comments in code unless absolutely necessary. Prefer self-explanatory names and structure over explanatory or section comments, including in `.env` files.
- Styling is MUI only, via the `sx` prop. No CSS files or styled-components. `@toolpad/core` is an unused dependency, so do not build on top of it.
