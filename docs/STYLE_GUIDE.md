# Documentation Style Guide

This guide describes how we write and structure documentation across the repo.

## General principles

- Write for a reader who is integrating with the API for the first time.
- Prefer concrete, runnable examples over abstract descriptions.
- Keep terminology consistent with the API reference (e.g. `jurisdiction`, `contract`, `status`).
- Use fenced code blocks with an explicit language tag.
- Use sentence case for headings: capitalize only the first word plus proper nouns and acronyms (e.g. `## Rate limits`, `## HTTP caching with ETags`, `## Request IDs`). Do not use Title Case.
- Do not prefix top-level `#` headings with an emoji or icon. Every current `page.mdx` uses a plain text H1; keep it that way so pages read consistently as more are added.

## Callouts vs. blockquotes

Use `<CalloutBox>` (`docs/components/CalloutBox.tsx`), not a plain `>` Markdown
blockquote, for any note, tip, warning, or compliance-relevant emphasis:

```mdx
<CalloutBox variant="warning" title="Expiry is enforced on read, not on a timer">
  Explain the warning here.
</CalloutBox>
```

`variant` is one of `note` (default), `tip`, `warning`, `danger`, or `compliance`;
`title` is optional. A plain `>` blockquote is reserved for genuinely quoting an
external source (e.g. another document or a person), not for emphasizing your
own prose — that always belongs in a `<CalloutBox>` instead.

## FAQ vs Troubleshooting

The FAQ and the Troubleshooting page have different jobs, and each topic has one owner.

- **FAQ** (`/docs/faq`) answers conceptual "why" and "what is" questions. Each entry is a question-style heading (e.g. `## Why does the API hold no keys?`) with a short answer and a link to the full explanation.
- **Troubleshooting** (`/docs/troubleshooting`) answers symptom-based "how do I fix" questions. Each entry is headed by the symptom as the reader sees it (an error message, status code, or header), followed by causes and fixes.

Rules:

1. **Pick one owner per topic.** Put the full content on the owning page. The other page gets a short answer and a link to it, not a copy.
2. **Classify by the reader's question.** "Why does X work this way?" belongs in the FAQ. "X happened, what do I do?" belongs in Troubleshooting.
3. **Cross-link where both pages legitimately touch a topic.** Link from the FAQ entry to the troubleshooting section, and from the troubleshooting section back to the FAQ entry for background.
4. **Do not duplicate steps, commands, or field lists** across the two pages. Link to the single copy instead.

## Worked examples

When a rule is non-obvious, include a worked example that walks through a single
concrete case end to end: the input, the decision, and the resulting behavior.

### Example: blocking a jurisdiction

Suppose a merchant operates in a jurisdiction that is not permitted for a given
product. The compliance guide should show the full flow rather than only stating
the rule.

**1. The request**

A client submits a contract creation request with the sample jurisdiction code
`XX` (a placeholder for a blocked jurisdiction):

```http
POST /v1/contracts
Content-Type: application/json

{
  "jurisdiction": "XX",
  "product": "payments",
  "amount": 1000,
  "currency": "USD"
}
```

**2. The decision**

The compliance layer evaluates the jurisdiction against the product's allowlist.
Because `XX` is not on the allowlist for `payments`, the request is blocked
before any contract is created.

**3. The response**

The API rejects the request with a `403 Forbidden` and a structured error body:

```json
{
  "error": {
    "code": "jurisdiction_blocked",
    "message": "Jurisdiction 'XX' is not permitted for product 'payments'.",
    "jurisdiction": "XX",
    "product": "payments"
  }
}
```

**4. The contract behavior**

No contract record is persisted. Any client-side state that assumed a contract
was created must be rolled back. Retrying with the same jurisdiction code will
produce the same `403` response until the jurisdiction is enabled for the
product.

This worked example should be mirrored in the compliance guide so readers can
see the request, the block decision, and the resulting API/contract behavior in
one place.
