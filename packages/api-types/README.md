# @rwa-toolkit/api-types

TypeScript types for the [Stellar RWA API](https://stellar-rwa-docs.vercel.app/docs/api/overview),
generated with [`openapi-typescript`](https://github.com/openapi-ts/openapi-typescript)
from the authoritative spec, [`docs/public/openapi-v1.yaml`](../../docs/public/openapi-v1.yaml).
Types only: no runtime code, no dependencies.

```sh
npm install --save-dev @rwa-toolkit/api-types
```

```ts
import type { components, paths } from "@rwa-toolkit/api-types";

export type ApiError = components["schemas"]["ErrorBody"];

type AssetsResponse =
  paths["/v1/assets"]["get"]["responses"][200]["content"]["application/json"];
```

The types pair with [`openapi-fetch`](https://openapi-ts.dev/openapi-fetch/) for a typed client:

```ts
import createClient from "openapi-fetch";
import type { paths } from "@rwa-toolkit/api-types";

const api = createClient<paths>({ baseUrl: "http://localhost:8080" });
const { data, error } = await api.GET("/v1/assets");
```

Large integers (`i128` amounts and valuations) are typed as `string`, matching the API.

## Versioning

The package version follows the API release (`api/Cargo.toml`). Each tagged release
publishes the types generated from that release's spec, so pin the version that
matches the API you run.

## Regenerating

`index.d.ts` is generated: do not edit it by hand. After changing the spec:

```sh
cd packages/api-types
npm install
npm run generate
```

CI (`.github/workflows/api-types.yml`) fails a pull request whose spec and
`index.d.ts` disagree, and publishes the package when a `v*` tag is pushed.
