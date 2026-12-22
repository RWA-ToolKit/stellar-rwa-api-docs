## Summary

<!-- What does this PR change, and why? Link any related issues. -->

Closes #

## Scope

- [ ] Changes are limited to `docs/` (contributor PRs must not touch `api/`)

## Docs checks

- [ ] `cd docs && npm run check:mdx-samples` passes (if I added/changed TS/JS examples)
- [ ] `cd docs && npm run build` passes
- [ ] New pages are added to `docs/components/nav.ts`
- [ ] `lastReviewed` is set/bumped on every `page.mdx` I verified or corrected
- [ ] `docs/lib/search-index.json` is regenerated and committed (if I added/renamed/removed a page)

## Process checks

- [ ] Added a user-facing entry under `## [Unreleased]` in [CHANGELOG.md](../CHANGELOG.md) (skip if this PR is internal only)
- [ ] If I changed a contract method, I updated `docs/lib/contracts.ts` and its `.mdx` page together, and `npm test` passes (see [CONTRACT_VALIDATION.md](../docs/CONTRACT_VALIDATION.md))
- [ ] If I added or refreshed a worked contract example, I ran it against the current Testnet deployment and noted that in the example (see [CONTRACT_VALIDATION.md](../docs/CONTRACT_VALIDATION.md))
- [ ] If I changed a JSON response example under `docs/app`, I ran `node scripts/verify-doc-examples.mjs` from the repo root with `API_BASE_URL` set (see [DOC_EXAMPLES_VERIFICATION.md](../docs/DOC_EXAMPLES_VERIFICATION.md))

See [CONTRIBUTING.md](../CONTRIBUTING.md) for the full contributor checks.

## Style guide compliance (docs/ changes only)

If this PR changes anything under `docs/`, confirm it follows
[docs/STYLE_GUIDE.md](../docs/STYLE_GUIDE.md):

- [ ] Voice and tone match the style guide (concise, technical, honest about limitations)
- [ ] Formatting rules are followed (headings, code fences, components like `CalloutBox` / `ApiEndpoint`)
- [ ] Code examples are real and correct — no placeholders, TODOs, or invented endpoints/fields
- [ ] Terminology and capitalization match the style guide
- [ ] Headings (H2/H3) use sentence case, not Title Case (see the Headings section of the style guide)

## Screenshots

<!-- For content/UI changes, include a before/after screenshot. -->
