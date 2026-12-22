# Contributing

Thanks for your interest in the Stellar RWA docs! Community contributions are
welcome — **in the `docs/` directory only**.

## Scope: contributors work in `docs/` only

This repository contains two projects:

- **`docs/`** — the Next.js + MDX documentation site. **This is open to
  contributions.**
- **`api/`** — the Rust indexing service. **This is maintainer-only.**

> ⚠️ **PRs that modify anything under `api/` will be closed.**
>
> The API is maintained by the core team because it is tied to deployment
> infrastructure and the on-chain indexer. If you spot an API bug or want a new
> endpoint, please **open an issue** describing it rather than sending a PR.

Everything else — fixing typos, clarifying a guide, improving a code example,
adding a new documentation page — is fair game in `docs/`.

## Repository layout

A quick map of where things live, for contributors new to this repo:

| Path | What's there |
|---|---|
| `api/src/routes/` | Rust/Axum route handlers (maintainer-only, see scope above) |
| `docs/app/docs/` | The actual MDX documentation pages, one folder per section (e.g. `getting-started/`, `api/`, `contracts/`) |
| `docs/components/` | Shared React components used across pages (`ApiEndpoint`, `CalloutBox`, `Sidebar`, `VersionBanner`, etc.) and `nav.ts`/`nav-data.json` for the sidebar structure |
| `docs/lib/` | Non-component TypeScript helpers (versioning, search index, etc.) |
| `docs/__tests__/` | Vitest component and lib tests (see "Testing components" in [`CONTRIBUTING-DOCS.md`](./CONTRIBUTING-DOCS.md)) |
| `docs/scripts/` | Build-time and CI scripts (MDX sample checking, heading hierarchy, link checking, API version fetching, search index generation) |
| `scripts/` (repo root) | Cross-project scripts, e.g. `verify-doc-examples.mjs` |

## What makes a good docs contribution

- **Accuracy first.** Code examples must be real and correct against the deployed
  contracts and the current API. Don't invent endpoints, fields, or functions.
- **No placeholders.** No "TODO", no "coming soon", no lorem ipsum.
- **Match the voice.** Concise, technical, and honest about limitations.
- **Use the components.** `CalloutBox`, `ApiEndpoint`, and fenced code blocks keep
  pages consistent. See existing pages for patterns.
- **Update navigation.** If you add a page, add it to `docs/components/nav.ts`.
- **Keep `lastReviewed` current.** Every `page.mdx` exports a `lastReviewed`
  date (`"YYYY-MM-DD"`, UTC) in its `metadata` object, set to the date the
  page's content was last checked against the deployed contracts and API —
  not the date of an unrelated wording fix. Bump it whenever you verify or
  correct the page's examples. New pages must set it from the start. A CI
  script (`docs/scripts/check-last-reviewed.mjs`) fails the build once a
  page's `lastReviewed` is older than the staleness threshold, so stale pages
  surface automatically.

## Local setup

This monorepo contains two independent projects with separate toolchains:

### Docs (Next.js + MDX) — Open to contributions

```bash
cd docs
npm ci
npm run dev      # http://localhost:3000
npm run lint     # ESLint — catches style and import issues
npm run build    # Next.js production build — must pass before you open a PR
```

#### Local CI checks

Before pushing, run the two checks that CI will run on your PR:

**1. MDX sample checker**

```bash
cd docs
npm run check:mdx-samples
```

This extracts every fenced `ts`, `tsx`, `js`, `jsx`, `python`, `go`, `json`, and
`sh`/`bash` code block from `.mdx` files under `docs/app/` and verifies that each
one parses. It checks **syntax only** — it does not run the samples, resolve
imports, or type-check them. Blocks fenced as `rust` or other languages are
skipped. Run this any time you add or change an example.

**2. Production build**

```bash
cd docs
npm run build
```

A passing build confirms that all MDX pages compile, internal links resolve, and
Next.js can generate the static site. This is the same command CI runs; a PR
cannot be merged if it fails.

Both commands are referenced from `docs/CONTRIBUTING-DOCS.md`, which also covers
adding pages and updating navigation.

#### Search index

`docs/lib/search-index.json` is a **generated artifact** — do not edit it by
hand. It is produced by `docs/scripts/build-search-index.mjs`, which scans every
`.mdx` file under `docs/app/docs/` and writes the index used by the site search.

The index is rebuilt automatically:

- `npm run build` runs it first via the `prebuild` script, and
- `npm run dev` regenerates it as part of the dev workflow.

If you **add, rename, or remove a page**, run the generator explicitly so the
committed index stays current:

```bash
cd docs
npm run build:search   # regenerate docs/lib/search-index.json only
# or
npm run build          # full build, which also regenerates the index
```

Commit the updated `docs/lib/search-index.json` alongside your page changes.
=======

### API (Rust) — Maintainer-only

The API uses standard Rust tooling. While PRs modifying `api/` will not be accepted,
you can set up the environment locally to understand the codebase or verify builds:

```bash
cd api
cargo build           # Compile the API
cargo test            # Run unit tests
cargo fmt --check     # Check code formatting (Rust style)
cargo clippy          # Lint for common mistakes and idioms
cargo fmt             # Auto-format code (apply changes)
```

Our CI runs these checks on every push (see `.github/workflows/`), so understanding
these commands helps you see what the automated checks look for.

**Formatting settings.** `api/rustfmt.toml` configures the rules `cargo fmt` enforces:

- `edition = "2021"` — rustfmt parses and formats the code as Rust 2021.
- `max_width = 100` — lines are wrapped at 100 columns. This matches rustfmt's
  default, but it is set explicitly so it does not depend on the rustfmt version.

No import-grouping or other custom rules are configured. If your editor's rustfmt
output differs from `cargo fmt --check` in CI, check that it reads this file (run
`cargo fmt` from inside `api/`) and that your rustfmt is up to date.

## Submitting a PR

1. Fork and branch from `main`.
2. Make your changes **inside `docs/`**.
3. Run `npm run build` in `docs/` and make sure it passes.
4. Open a PR with a clear description and, for content changes, a screenshot.

## Reporting API issues

Found a problem with the API? Open an issue with:

- the endpoint and request,
- the response you got and the response you expected,
- the API version (from `GET /`).

We'll pick it up from there.

## Commit messages and the changelog

`CHANGELOG.md` is **generated** from commit history by
[git-cliff](https://git-cliff.org/), configured in `cliff.toml`. The release
maintainer runs it when cutting a version (see [RELEASING.md](./RELEASING.md)).
Your commit messages are therefore the changelog source, so write them as
[Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>)<optional !>: <short summary>

<optional body>
```

For example: `docs(getting-started): clarify API key setup`.

Use one of these types, which determines the section your commit appears under:

| Type | Changelog section |
|---|---|
| `feat` | Features |
| `fix` | Bug Fixes |
| `perf` | Performance |
| `refactor` | Refactoring |
| `docs` | Documentation |
| `test` | Testing |
| `build` | Build System |
| `ci` | Continuous Integration |
| `chore` | Chores |
| `style` | Styling |
| `revert` | Reverts |

Since contributions are limited to `docs/`, `docs:` will be the type you use
most often. A commit whose message is not in Conventional Commits form is not
dropped; git-cliff files it under "Other", but it will read poorly in the
release notes, so please follow the convention.

Breaking changes must be flagged with a `!` after the type or scope
(e.g. `feat!: ...`) or with a `BREAKING CHANGE:` footer in the commit body.

**Do not hand-edit `CHANGELOG.md` to describe your change.** Hand edits are not
part of the generated output, and they can be overwritten or drift from the
release notes when the maintainer regenerates the changelog. Put the
information in your commit message and PR description instead.

## Releasing (maintainers only)

The api crate is versioned from `api/Cargo.toml`, and the `/` endpoint surfaces
that same version to consumers. The release process is documented in
[RELEASING.md](./RELEASING.md): a maintainer runs a small `git-cliff` step,
bumps the version, and tags. PRs that touch the api crate are still
maintainer-only per the scope rule above — a release PR is no exception.
