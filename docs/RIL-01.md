# RIL-01 — Typed Reactive Vocabulary

**Status: implementation complete for the scoped RIL-01 acceptance gate; local verification passed.**  
Hans Schenker with OpenAI ChatGPT (GPT-6.2).

## Purpose

Make the four canonical vocabularies available to TypeScript and construct three individual reactive intentions without creating or connecting Observables.

| Vocabulary | Count |
| --- | ---: |
| Topology | 10 |
| Family | 11 |
| Strategy | 55 |
| Parameterization | 15 |

The identifiers are a pinned projection of the canonical Vocabulary v1.0. The exact order and content of all four identifier arrays were compared with the Construction Engine's existing canonical registry at revision 1ef6b9ac78d4d1a1d969c4dfec9662870b248674. See [provenance](../PROVENANCE.md). Only three constructions are implemented; the registry does not imply support for all strategies.

## Public API

```ts
import { source, value, lifetime } from '../src/index.js';

const production = source.array('numbers', [1, 2, 3, 4, 5, 6, 7]);
const projection = value.project('double', (n: number) => n * 2);
const selection = lifetime.take(5);
```

Each constructor returns a frozen record with `intention` and `bindings`. The portable intention contains the structural and semantic tags and a symbolic binding reference where applicable. The separate bindings retain the actual array and function without copying, reading array elements, executing the function or freezing the caller's data. This is an intention-node model, not the general RIM schema planned for RIL-03. Named references must be nonempty and trimmed; uniqueness within a workflow and binding resolution are deferred to composition/model milestones.

```json
{
  "kind": "projection",
  "topology": "Transformation",
  "cardinality": "1 → 1",
  "family": "VAL",
  "strategy": "VAL.Project",
  "parameterization": { "fn": { "kind": "binding", "ref": "double" } }
}
```

Runtime validation checks operand shapes, not arbitrary external value types or callback behavior. Count is a nonnegative safe integer; negative zero is normalized to zero. The source is an API-boundary construction rather than a twelfth Family. A projection currently uses a single value argument; prefix retention is type-preserving and will obtain its value type from RIL-02 composition.

The mapped family/strategy union enumerates legal pairs using TypeScript itself. The first design put a union of strategies inside each Family member; strict checking showed that extracting an individual strategy from that representation produced never. The corrected representation enumerates each pair separately. Type inference is retained in runtime binding types; no new parser or independent compiler is required.

## Verification evidence

Executed locally using Node v22.16.0, npm 10.9.2 and the installed TypeScript 5.8.3, without installing packages.

| Check | Observed result |
| --- | --- |
| Strict tsc --noEmit | Passed |
| Negative @ts-expect-error assertions | 12 passed |
| Positive exact type assertions | 4 passed |
| TypeScript build and declarations | Passed |
| Node test runner | 5 tests passed, 0 failed |
| Integer count range | All 1,001 values from 0 to 1,000 passed |
| Invalid counts, binding names and operand shapes | Rejected |
| Intention JSON round-trip and frozen metadata | Passed |
| Array-element read / projection-invocation tripwires | Passed |
| Example execution | Printed three independent intention records |

The 1,001 integer cases are bounded deterministic checks, not exhaustive proof or fast-check-generated cases. No RxJS runtime test, subscription, scheduling, sharing or composition test has been executed. The constructors do not import RxJS. Node's built-in test runner was chosen to keep the first milestone dependency-light. The local environment had a pinned compiler already available but no network registry access; no lockfile or npm installation is claimed. Vitest and fast-check remain candidates for later integration. CI is configured to install the pinned compiler and execute the same checks; a remote CI result must be assessed separately.

Reproduce with:

```sh
npm install
npm run check
npm run example
```

The nine locally tested source, fixture and configuration files are expected to match the following Git blob IDs; these are local-content hashes, not a commit SHA or a substitute for test execution.

| File | Git blob SHA |
| --- | --- |
| src/constructors.ts | `0fb78b3dffbd255fbef603452c654c5105db1691` |
| src/index.ts | `b07d4bf4d96ba000c79f795e7706343fc02b3fef` |
| src/vocabulary.ts | `496218acafb5b70168dc46b195b5827c9edbe2a7` |
| tests/constructors.test.mjs | `931c2ce06d9b314b102e17953b8bab6349069da1` |
| tests/types.ts | `26019b63b5acfb638cef4b078ff9cfdc40957770` |
| examples/double-numbers.ts | `fb9b48e55a4caa698e8c38edfa19cd0122ffdea9` |
| package.json | `2193d7da93e6f651f761cf48e3b392ce61bd988b` |
| tsconfig.build.json | `7d34e5c80c96b71c6b1e86150c904c333349e63d` |
| tsconfig.json | `672d65f1bac197595357401681abf64e3e56f468` |

## Next: RIL-02

Construct a typed workflow beginning with exactly one source and followed by compatible transformations. Preserve type-changing projections and the type-preserving prefix operator. Establish a sound class-free composition API before attempting general RIM integration or RxJS realization. No further vocabulary expansion is required.
