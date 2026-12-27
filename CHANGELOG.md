# Changelog

All notable changes to this repository are documented here. The format is based
on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Changelog entry format

Contributors should add entries under an `## [Unreleased]` section at the top of
this file, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/):

- Group changes under one of these headings, in this order: `### Added`,
  `### Changed`, `### Deprecated`, `### Removed`, `### Fixed`, `### Security`.
- Write one bullet per notable change, in the imperative or past tense, and
  link each bullet to its originating PR number (e.g.
  `([#743](https://github.com/example/repo/pull/743))`). Starting with the next
  release, every bullet must include this PR link so integrators can trace a
  changelog entry back to the exact code change.
- Only document user-facing or operationally relevant changes; skip internal
  refactors and chores.
- Use ISO dates (`YYYY-MM-DD`) for released versions and keep the newest
  version at the top.

Example:

```markdown
## [Unreleased]

### Added

- Changelog entry guidance for contributors
  ([#743](https://github.com/example/repo/pull/743)).

### Fixed

- Corrected the `/assets` filter documentation.
```

## [Unreleased]

### Added

- `GET /v1/events` endpoint for querying indexed on-chain events
  (`api/src/routes/events.rs`); documented in the API reference.
- `GET /holders/:address/position` endpoint returning a holder's position
  details (`api/src/routes/holder_position.rs`); documented in the API
  reference.
- `GET /assets/:id/distributions/:did` endpoint for retrieving a single
  distribution by ID; documented in the API reference.

### Changed

- Bumped `stellar-strkey` from `0.0.13` to `0.0.18`, the address (G… and C…)
  decoding crate used for validation (#935).
- Folded the historical `BATCH_90_API_ENHANCEMENTS.md` scratch notes into this
  changelog and removed the root-level file; its content is preserved below
  under "Historical notes" (#745).

### Fixed

- Restored `thiserror` to `2` and `arc-swap` to `1.9.5` in `api/Cargo.toml`
  and `api/Cargo.lock`. Both had already been upgraded by dependabot (#843,
  #858) but were silently reverted back to `thiserror = "1"` / `arc-swap`
  `1.9.2` — along with several other unrelated dependency bumps (axum,
  stellar-xdr, rand, criterion) — when PR #853 merged from a stale base
  branch. This change only restores the two versions covered by #994 and
  #993; the other deps reverted by the same merge are out of scope here and
  still need the same treatment (#994, #993).
- Restored `tailwindcss`, `autoprefixer` and `postcss` to `docs/package.json`
  devDependencies, bumped to their latest known-compatible 3.x/10.x/8.x
  ranges ahead of the planned Tailwind v4 migration. All three were silently
  dropped from `package.json` by an unrelated stale-base-branch merge (PR
  #793) along with `@mdx-js/loader`, `@next/mdx` and several test
  dependencies, even though `docs/tailwind.config.ts` and
  `docs/postcss.config.mjs` still reference them. `@next/mdx` is still
  missing and is required by `docs/next.config.mjs` — that is a separate,
  currently-broken build and is out of scope for #991 (#991).

## Historical notes

### Batch 90 API enhancements (archived)

The former root-level `BATCH_90_API_ENHANCEMENTS.md` was a working/scratch doc
from the Batch 90 API work. It is historical — the enhancements it described
have shipped and are reflected in the `[0.1.0]` release notes below. The file
was removed from the repo root and its content preserved here for reference.

- Indexing REST API for tokenized RWA activity on Stellar (Rust/Axum).
- Soroban RPC indexer polling every 10 seconds, decoding `ScVal` returns to JSON
  and rebuilding an in-memory snapshot (no database).
- Endpoints: `GET /stats`, `/assets` (with `?asset_type` and `?active` filters),
  `/assets/:id`, `/assets/:id/holders`, `/assets/:id/compliance`,
  `/assets/:id/dividends`, `/health`.
- Non-PII compliance summaries (counts and jurisdiction breakdown only).
- Graceful shutdown, request tracing, CORS, and friendly error handling — no
  panics on transient RPC failures.

## [0.1.0] — 2026-07-09

Initial release: the indexing REST API and the documentation site.

### API

- Rust/Axum service indexing tokenized RWA activity on Stellar.
- Soroban RPC indexer polling every 10 seconds, decoding `ScVal` returns to JSON
  and rebuilding an in-memory snapshot (no database).
- Endpoints: `GET /stats`, `/assets` (with `?asset_type` and `?active` filters),
  `/assets/:id`, `/assets/:id/holders`, `/assets/:id/compliance`,
  `/assets/:id/dividends`, `/health`.
- Non-PII compliance summaries (counts and jurisdiction breakdown only).
- Graceful shutdown, request tracing, CORS, and friendly error handling — no
  panics on transient RPC failures.
- Unit tests for `ScVal`→JSON decoding and formatting helpers.
- Multi-stage Dockerfile.

### Docs

- Next.js 14 + MDX documentation site.
- Getting Started; full contract references (asset-token, compliance, registry,
  dividend); API references (overview, assets, holders, compliance, dividends);
  and a thorough Compliance Guide, Web App Guide, and Integration Guide.
- Sidebar navigation, prev/next, callouts, API endpoint banners, robots and
  sitemap, and OpenGraph metadata.

### CI

- GitHub Actions for the API (fmt, clippy, test, release build) and the docs
  (Next.js build), each path-filtered to its own project.
