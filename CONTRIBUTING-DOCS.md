# Contributing to the Docs — PR Guidelines

This file supplements [`CONTRIBUTING.md`](./CONTRIBUTING.md) with guidance
specific to writing the pull request itself, once your change is ready.

## Write your PR description as acceptance criteria

A docs PR is easy to review when the description lets a reviewer check the
change against a short list of pass/fail statements, instead of re-deriving
what "done" means from the diff. Write the description as **acceptance
criteria**: concrete, checkable statements about what the finished page or
edit must do, not a narration of the files you touched.

### Format

```md
## What changed
One or two sentences on the page/section and why it needed this change.

## Acceptance criteria
- [ ] <specific, checkable statement>
- [ ] <specific, checkable statement>
- [ ] <specific, checkable statement>

## How I verified this
- `npm run build` passes in `docs/`
- <manual check, e.g. "clicked every new link in the rendered page">
```

### What makes a criterion good

- **Checkable, not vague.** "Explains CORS errors" is vague. "Lists the
  actual `CorsLayer` config (`allow_origin(Any)`) so readers know CORS is
  already permissive and don't waste time configuring it" is checkable.
- **Scoped to observable behavior of the docs site**, not your process.
  Prefer "the new page appears under Guides in the sidebar and renders
  without a 404" over "I added the page and updated the nav file."
- **One criterion per independently-reviewable fact.** Split "accurate and
  well-formatted" into an accuracy criterion and a formatting criterion —
  a reviewer should be able to check each one off independently.
- **Tie accuracy criteria to source of truth.** If a criterion claims
  something about the API or contracts, name the file it was checked
  against (e.g. "matches the error shape in `api/src/models.rs`").

### Example

For a change adding a troubleshooting entry:

```md
## What changed
Adds a troubleshooting entry for browser CORS errors, since the API's CORS
policy wasn't documented anywhere and users were guessing.

## Acceptance criteria
- [ ] New page is reachable at `/docs/troubleshooting` and listed under Guides
      in `docs/components/nav.ts`
- [ ] Describes the API's actual CORS policy (`CorsLayer` in
      `api/src/routes/mod.rs`), not a generic CORS explanation
- [ ] Gives at least one concrete diagnostic step (e.g. a `curl` command)
      a reader can run themselves
- [ ] No invented endpoints, headers, or config options

## How I verified this
- Read `api/src/routes/mod.rs` to confirm the CORS policy described matches
  the code
- `npm run build` passes in `docs/`
```

### Why this matters

Acceptance-criteria PRs are faster to review: a maintainer can read the list
and check it against the diff line by line, instead of inferring intent.
They also make scope creep visible — if the diff does something no
criterion mentions, that's worth a question before merge.

This does not replace the checklist in `CONTRIBUTING.md` — it is about how
you *describe* the change you already made following that checklist.

## Testing components

New component tests go in `docs/__tests__/components/*.test.tsx` (lib tests
live alongside at `docs/__tests__/*.test.ts` or `docs/__tests__/lib/`). Run
them with:

```bash
cd docs
npm run test            # vitest run
npm run test:coverage   # vitest run --coverage
```

The real test environment is **Vitest**, configured in `vitest.config.ts`
(`environment: "jsdom"`, globals enabled, coverage via `v8`). Global setup
is `vitest.setup.ts`, which only adds the `@testing-library/jest-dom`
matchers (`toBeInTheDocument()`, etc.) — it does not mock anything else, so
each test file mocks its own Next.js dependencies as needed. The established
pattern, e.g. in `docs/__tests__/components/Sidebar.test.tsx`, is:

```ts
const { usePathnameMock } = vi.hoisted(() => ({ usePathnameMock: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: usePathnameMock,
  useRouter: () => ({ push: vi.fn() }),
}));
```

Follow an existing test in `docs/__tests__/components/` for the rest of the
convention (render via `@testing-library/react`, query by role/label, not by
test id).

**Note:** `docs/jest.config.js` and `docs/jest.setup.js` also exist in this
directory but are not wired into any `npm run` script — `package.json`'s
`test` script runs Vitest directly, not Jest. These appear to be leftover
from an earlier test-runner migration; don't follow them as the current
convention. Flagged here for visibility, not removed, since whether they're
safe to delete outright is a separate decision outside this doc fix.

## The API-version banner and offline builds

`docs/components/VersionBanner.tsx` shows a callout when the deployed API has
moved past the version these docs describe. The deployed version comes from
`NEXT_PUBLIC_CONTRACT_VERSION`, an env var you set yourself before building —
`npm run build`/`npm run dev` never fetch it automatically, and neither script
appears in a `prebuild`/`predev` hook.

To populate it, run `docs/scripts/fetch-api-version.mjs` against a live API
first, per its own header comment:

```bash
cd docs
NEXT_PUBLIC_CONTRACT_VERSION=$(API_BASE_URL=https://your-api-host node scripts/fetch-api-version.mjs) npm run build
```

**This already fails gracefully if the API is unreachable** — no code change
needed here, just documenting the existing behavior so it doesn't get
"fixed" into something that blocks a docs-only contributor. On any network
error, timeout (5s), bad JSON, or missing/non-string `release` field, the
script prints an empty string and exits `0`. Because `NEXT_PUBLIC_CONTRACT_VERSION`
is then unset, `docs/lib/version.ts`'s `CONTRACT_VERSION` falls back to
`DOCS_VERSION`, `isVersionStale()` compares a version against itself and
returns `false`, and `VersionBanner` renders nothing. In short: if you don't
have API access, just skip this step and run `npm run build`/`npm run dev`
directly — the banner is simply absent, the build is never blocked.

## Renaming or removing a page

If your PR moves or deletes a published doc page, add an entry to
[`docs/redirects.json`](./docs/redirects.json) pointing the old path at its
replacement (or at the nearest relevant page, if there is no 1:1 replacement).
`docs/next.config.mjs` reads that file and registers each entry as a Next.js
redirect at build time — no code change needed beyond the JSON entry. List
this under your PR's acceptance criteria, e.g.:

- [ ] Old URL `/docs/<old-path>` redirects to `/docs/<new-path>` via
      `docs/redirects.json`, instead of 404ing

## Planned tooling

Requirements for docs tooling that is planned or only partly built live under
[`.kiro/specs/`](./.kiro/specs/). Read them before changing the related scripts:

- [Build-time link checker](./.kiro/specs/build-time-link-checker/requirements.md) —
  fail the build on broken internal links. `docs/scripts/check-links.mjs` exists,
  but no `npm` script or CI step runs it yet.
- [MDX code block validator extension](./.kiro/specs/mdx-code-block-validator-extension/requirements.md) —
  extend syntax checks to `json` and shell fences. Already covered by
  `docs/scripts/check-mdx-code-samples.mjs`.
