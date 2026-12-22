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

### Choosing a variant

Pick the variant by what happens to the reader if they ignore the content, not by
how cautionary the topic sounds. Readers scan for `warning` and `danger`, so
reserve them for content that needs attention.

| Variant | Use when | Ignoring it means | Example |
| --- | --- | --- | --- |
| `note` (default) | Background or context that does not change what the reader should do | Nothing breaks; the reader may just miss context | "The `/v1` prefix is required on every route" |
| `tip` | Optional advice that improves results, saves time, or avoids avoidable cost | The request still works, but is slower, noisier, or less efficient | Polling every 10–15 seconds; verifying a result on Testnet |
| `warning` | Following the default path can cause a failure, a blocked request, a stalled service, or a wrong result without an obvious error | The integration breaks or silently misbehaves until the reader acts | A contract `VERSION` outside the indexer's supported range; a Testnet-only deployment |
| `danger` (renders as "Important") | Irreversible or security-critical harm: loss of funds or data, exposed secrets, or an unsafe production setup | Serious, hard-to-undo harm | Exposing an API key in client-side code |
| `compliance` | Legal, regulatory, or eligibility-relevant content, whether or not the reader acts on it | Regulatory or legal exposure; the reader must understand the rule | How the allowlist gates an offering |

Rules:

1. **Tip vs. warning is about consequences, not topic.** Rate-limit backoff is a
   `tip` when ignoring it only means slower polling, but a `warning` when ignoring
   it means requests are rejected or the client is blocked. If the page says
   "back off after a `429`" and the reader's failure is an error response, use
   `warning`.
2. **Use `warning` for version and compatibility mismatches.** A change that makes
   a deployed component stop working with another (contract version vs. indexer,
   API version vs. client) is a `warning`, not a `tip`.
3. **Use `danger` sparingly.** Reserve it for harm that cannot be undone. Most
   cautions belong in `warning`.
4. **Use `compliance` for compliance-relevant content, not for all caution.** A
   technical caution with no legal or regulatory angle is a `note`, `tip`, or
   `warning`.
5. **Do not stack variants on one point.** Give each statement one callout. If a
   topic has both a tip and a warning, split them into two callouts.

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
