# API dependency maintenance

The API processes ledger times, KYC expiry data, and outbound Soroban RPC
responses. Dependency patch releases for those paths are therefore reviewed on
the same cadence as application changes.

## Cadence and automation

Dependabot checks `/api` Cargo dependencies weekly through
[`../.github/dependabot.yml`](../.github/dependabot.yml). Security-sensitive
updates—especially `reqwest`, `rustls`, and their transitive TLS
dependencies—should be reviewed promptly. The API CI job also includes a
locked build, so changes to `Cargo.toml` and `Cargo.lock` stay in sync.

For a deliberate dependency refresh, run `cargo update` from `api/`, review
the lockfile diff, then run the repository's normal Rust test and lint checks.
Do not accept a lockfile-only refresh without checking feature changes.

## 2026-12 audit

The manifest's lower bounds were refreshed to the versions resolved in the
locked dependency graph:

| Crate | Minimum reviewed version | Review notes |
| --- | --- | --- |
| `chrono` | `0.4.45` | Production code uses `DateTime::from_timestamp` and `Utc::now`; no deprecated `NaiveDateTime::from_timestamp` call sites were found. |
| `rand` | `0.9.5` | The backoff jitter uses `rand::rng().random_range`, and request IDs use `rand::random`; both are current 0.9 APIs. |
| `reqwest` | `0.12.28` | The Rustls-only feature set remains `json`, `rustls-tls`, with default features disabled. |
| `insta` | `1.48.0` | No tracked `.snap` files are present, so no snapshots require regeneration for this refresh. |

The version requirements intentionally remain compatible within their existing
minor/major lines. `Cargo.lock` records the precise reviewed resolution used by
CI and deployments.
