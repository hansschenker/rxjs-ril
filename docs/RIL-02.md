# RIL-02 — Typed Reactive Grammar

**Version 0.2.2 · Implementation complete within the initial linear profile; local verification passed.**  
Hans Schenker with OpenAI ChatGPT (GPT-6.2).

## Purpose

RIL-01 establishes the vocabulary. RIL-02 establishes legal composition.

A workflow starts with exactly one array source and is followed by zero or more compatible projections and prefix-retention intentions. The overall description has topology 0 → 1; each transformation has topology 1 → 1. The TypeScript compiler validates the chain without a separate parser or compiler.

```ts
import { source, value, lifetime, workflow } from '../src/index.js';
import type { WorkflowOutput } from '../src/index.js';

const double = (n: number) => n * 2;
const intention = workflow(
  'DoubleNumbers',
  source.array('numbers', [1, 2, 3, 4, 5, 6, 7]),
  value.project('double', double),
  lifetime.take(5)
);
type Result = WorkflowOutput<typeof intention>; // number
```

The composed workflow contains ordered intention records and separate named bindings. No array element is consumed, no projection is invoked, and no Observable is constructed or subscribed.

## Grammar and type relationship

```text
ArraySource<T₀> → Transformation<T₀,T₁> → … → Transformation<Tₙ₋₁,Tₙ>
                                                                  ↓
                                                              Workflow<Tₙ>
```

The type-level check carries the current value type across the finite tuple of stages. At each position, the entire current type must be compatible with the projection input; a prefix-retention node preserves it. The final type is inferred rather than supplied by the caller.

```ts
const result = workflow(
  'Format',
  source.array('numbers', [1, 2, 3]),
  value.project('format', (n: number) => String(n)),
  lifetime.take(2)
);
// WorkflowOutput<typeof result> = string
```

A later projection expecting a number is rejected. If an earlier stage returns a union, the next projection must accept every possible member of that union. A source or stage can itself be a union of compatible choices; all possible branches must be safe. This is intentionally conservative and does not attempt path-dependent refinements.

`Projection<never, unknown>` serves only as a common structural bound for storing heterogeneous projection nodes. No projection is invoked through that bound. The private type helpers check the actual current input against the stage before calculating its output. `NoInfer` prevents the compatibility check from widening the inferred source and stage tuple. There is no public any and no cast in the composition implementation.

`Workflow<T>` preserves its inferred output through an optional type-only witness; the witness is not stored in the returned object and does not imply that values have been produced. During implementation, a private unique-symbol witness caused TS4023 in declaration emission for an exported example. A named optional structural witness resolved it. This is compile-time metadata, not a serialized type token or proof of runtime value types.

## Boundaries and runtime data

The API accepts statically known finite tuples, including readonly tuple spreads. Arbitrary-length dynamic arrays and optional tuple positions are excluded because the compiler cannot establish the full ordered chain. Generic callbacks are handled according to TypeScript's inferred function signatures; arbitrary polymorphic or overloaded signatures may need explicit specialization. Standard TypeScript escape hatches can bypass static checking.

The model retains ordered intentions and binding occurrences, including repeated references, rather than resolving a binding table prematurely. Workflow and list wrappers are frozen; existing constructor records are reused. Actual arrays and functions retain their identity. Name and stage-order guards provide diagnostics for JavaScript callers using the constructors; they do not validate arbitrary imported JSON, forged nodes, conflicting binding names or runtime value types.

The first workflow is a typed intention draft, not a general RIM schema record. At RIL-03, assign node identities, express dependencies, reconcile the existing concurrency-specific schema, validate imported records and resolve binding references (including repeated references versus conflicts). Erased heterogeneous bindings require a reviewed typed realization bridge in RIL-04. Do not infer new types from arbitrary serialized data.

No scheduling, sharing, consumption, flattening, graph composition, code generation or native RxJS realization is introduced by this milestone.

## Verification evidence

Executed with the locally installed Node v22.16.0, npm 10.9.2 and TypeScript 5.8.3:

| Check | Result |
| --- | --- |
| Strict TypeScript check | Passed |
| New positive exact type assertions | 13 passed |
| New negative type assertions | 15 passed |
| Total positive exact type assertions (including RIL-01) | 17 passed |
| Total negative type assertions | 27 passed |
| TypeScript build and declaration emission | Passed |
| Node test runner | 11 passed, 0 failed (6 new tests) |
| Bounded structural sequences | 511 sequences, lengths 0–8 |
| Non-execution, order, binding identity and immutability | Passed |
| DoubleNumbers example | Printed the three ordered intention records |

The structural sequences enumerate every projection/prefix pattern for lengths 0 through 8 with fixed compatible operands. These are deterministic bounded checks, not fast-check property generation or proof of all workflows. The previous 1,001 count cases also passed. No dependencies were installed for this session; the existing pinned compiler was available. No RxJS runtime or general RIM verification was performed.

```sh
npm install
npm run check
npm run example
```

The existing GitHub Actions workflow runs the same strict check and runtime tests. Local results do not imply a remote CI result.

Git blob hashes of the exact locally tested source/configuration files:

| File | SHA |
| --- | --- |
| src/grammar.ts | `d876e2d22b57e6cb60a1fdf4c31f79112ba2ef97` |
| src/index.ts | `2c4d3b6266db9d831cadf967ad2b29c4f86e03ca` |
| tests/grammar.types.ts | `d280bb95733d7cc4c95cc9f1e8c27b40d435f03b` |
| tests/grammar.test.mjs | `8dd05f2b38ec54a6de0beab6a8a08038b35f46e6` |
| examples/double-numbers.ts | `8f7ad02b09e798512e3d73ee9d39c7f088f80765` |
| package.json | `1f3d95ad25fbaa68ec40ef40e2e1971a772ddb97` |
| tsconfig.json | `0623f955737a4d70e794caabb1d3e5b4a4121430` |
| src/constructors.ts | `0fb78b3dffbd255fbef603452c654c5105db1691` |
| src/vocabulary.ts | `496218acafb5b70168dc46b195b5827c9edbe2a7` |
| tests/types.ts | `26019b63b5acfb638cef4b078ff9cfdc40957770` |
| tests/constructors.test.mjs | `931c2ce06d9b314b102e17953b8bab6349069da1` |
| tsconfig.build.json | `7d34e5c80c96b71c6b1e86150c904c333349e63d` |

## Next milestone — RIL-03

Construct the versioned, inspectable Reactive Intention Model. Preserve the approved vocabulary and the three already verified constructors, extend the current RIM schema or provide an explicit adapter, and implement model/binding validation independently of RxJS realization.
