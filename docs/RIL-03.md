# RIL-03 — Reactive Intention Model

**9 December 2026 · RIL 0.2.3 · RIM 0.2.0 linear-workflow profile · RxJS 7.8.2 target.**  
Hans Schenker with OpenAI ChatGPT (GPT-6.2).

## Objective and design decision

RIL is the typed construction infrastructure. RIM is the semantic objective of the Reactive Construction Engine. Reuse TypeScript's type-level computation to construct the intention, then preserve its meaning as a portable representation independent of a selected RxJS operator.

The earlier v0.1 schema describes four BDD-derived concurrency cases and requires clause traces. Rather than inventing BDD clauses or destructively migrating it, RIL-03 introduces a versioned, restricted linear-workflow profile. Its canonical structural schema and reference fixture live in [rxjs-rim at 70bef22](https://github.com/hansschenker/rxjs-rim/tree/70bef22a2fbfa2f6aba8565669f21e73be13f461). All 18 existing non-README files in that repository were verified byte-for-byte unchanged; the legacy verifier was not rerun in this checkpoint. The profiles coexist.

## Construct and inspect

```ts
import {
  source, value, lifetime, workflow,
  constructRim, parseRim, loadRim
} from '../src/index.js';
import type { RimOutput } from '../src/index.js';

const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;

const intention = workflow(
  'DoubleNumbers',
  source.array('numbers', numbers),
  value.project('double', double),
  lifetime.take(5)
);
const rim = constructRim(intention);
type Result = RimOutput<typeof rim>; // number

const portable = JSON.stringify(rim.model);
const model = parseRim(JSON.parse(portable));
const imported = loadRim(model, rim.bindings);
```

The two parts are distinct:

- **Portable model:** version, profile, target RxJS version, name, topology, provenance, uniquely identified ordered intention nodes, exact symbolic binding declarations and output node.
- **Runtime environment:** resolved named arrays and functions, retaining identity. The wrappers are frozen, but caller-owned values and closures are not copied, frozen, serialized or invoked.

The reference example is a checked-in regression snapshot from the constructor, not an independently derived proof of behavior. The tests additionally assert the intended dependency, output, binding and node relationships.

## Node semantics

| Node | Depends on | Topology | Intention | Specialization |
| --- | --- | --- | --- | --- |
| n1 | none | 0 → 1 | Production / source.adapt | input binding numbers |
| n2 | n1 | 1 → 1 | VAL / VAL.Project | fn binding double |
| n3 | n2 | 1 → 1 | LIF / LIF.Take | position head; n=5 |

The output node is n3. The overall description topology is 0 → 1. No operator name belongs in this model.

## Public construction and import boundaries

| API | Input | Result |
| --- | --- | --- |
| constructRim | Workflow<T> | AuthoredRim<T> |
| parseRim | unknown JSON-shaped data | RimModel |
| loadRim | unknown model and runtime environment | ImportedRim |
| RimOutput | AuthoredRim type | inferred output type |

The authored package retains the type witness from the statically checked workflow; no runtime type token is created. An imported document cannot claim a concrete output type merely by providing an authoring label or type argument. TypeScript types and structural witnesses are not authentication or a runtime safety boundary: the typed path assumes trusted RIL-produced inputs and no bypass via assertions, forged objects or any. A future typed realization bridge must preserve those assumptions explicitly; do not arbitrarily assert an output type for imported recipes.

## Three validation levels

1. Draft 2020-12 JSON Schema validates the portable structure, supported discriminants, source-first arrangement, exact fields and safe integer bound.
2. The TypeScript semantic parser rebuilds frozen metadata and checks identity and cross-record relationships: one source first, unique IDs, one immediate predecessor per transformation, final output, distinct declarations, matching reference kinds and no unused/missing declarations.
3. Binding resolution validates exact array/function roles and shapes, rejects missing/extraneous bindings and conflicting values under a single name. Repeated uses of the same function/object identity are permitted and deduplicated.

A schema cannot check arbitrary cross-record references by itself. A dangling dependency is accepted by the structural schema but rejected by the semantic parser. The runtime validator assumes JSON-shaped model records and ordinary runtime binding records; it is not a sandbox for malicious JavaScript objects/proxies/getters. Checking a function's shape does not prove its parameter/return types, callability in every situation or its behavior.

## Local verification

Node 22.16.0 / npm 10.9.2 / TypeScript 5.8.3, using the existing installed compiler. No new npm installation or package dependency was required.

| Check | Result |
| --- | --- |
| Strict TypeScript checking and declaration build | Passed |
| Positive exact type assertions, cumulative | 23 (6 new) |
| Negative type assertions, cumulative | 34 (7 new) |
| Node runtime test groups, cumulative | 21 passed, 0 failed (10 new) |
| RIM structural sequences | 511 projection/prefix patterns through length eight |
| JSON round-trip and non-execution tripwires | Passed |
| Missing/conflicting bindings, invalid dependencies, unsupported model data | Rejected |
| Generated example equals committed reference bytes | Passed |
| Independent Draft 2020-12 schema check | Schema and fixture accepted; 7 invalid structural mutations rejected |

The prior RIL-01 count checks and RIL-02 structural sequence checks also ran. The schema check uses the locally available Python jsonschema package; it is optional and separate from the npm suite, not part of the current GitHub Actions job. These are bounded tests and construction evidence, not verification of RxJS notifications, cancellation, sharing, timing, or arbitrary callback behavior. No RxJS execution was introduced. CI results must be evaluated separately from local results.

Reproduce:

```sh
npm install
npm run check
npm run example
# Optional if Python jsonschema is installed:
python scripts/verify-schema.py
```

## Tested file manifest

The staged Git tree was checked against the exact Git blob hashes of the locally tested files. The schema and portable fixture also match the canonical RIM repository.

| Path | Git blob SHA |
| --- | --- |
| src/constructors.ts | `0fb78b3dffbd255fbef603452c654c5105db1691` |
| src/grammar.ts | `d876e2d22b57e6cb60a1fdf4c31f79112ba2ef97` |
| src/index.ts | `288ef9e742518afcebc8a5c4ce987fdd94110df0` |
| src/model.ts | `cef8ad314f447601108a5c25146d84be42b8515f` |
| src/validate.ts | `d2a4951e1b59922eef42591eb0d3b0c7615c0255` |
| src/vocabulary.ts | `496218acafb5b70168dc46b195b5827c9edbe2a7` |
| tests/constructors.test.mjs | `931c2ce06d9b314b102e17953b8bab6349069da1` |
| tests/grammar.test.mjs | `8dd05f2b38ec54a6de0beab6a8a08038b35f46e6` |
| tests/grammar.types.ts | `d280bb95733d7cc4c95cc9f1e8c27b40d435f03b` |
| tests/model.test.mjs | `aebef778c5ae59eef083dfd9eecd84e5672697e1` |
| tests/model.types.ts | `a4fc81c20d4e0adfadfe5e6d95f01a584c1e5f61` |
| tests/types.ts | `26019b63b5acfb638cef4b078ff9cfdc40957770` |
| examples/double-numbers.rim.json | `545ff256d81b05af93c3b3e60dad70f12f5e4e07` |
| examples/double-numbers.ts | `6c7214e035693228e50f0cdedbe6e68bc5a9bf94` |
| spec/linear-workflow.schema.json | `b93dd511f552cede92edae8f0f0d258e6d33c44d` |
| scripts/verify-schema.py | `bec7cd374545df35501888cb97d17e4b3e00b969` |
| package.json | `92742c1832cf116af241d0e8aead3770ee8460e2` |
| tsconfig.build.json | `7d34e5c80c96b71c6b1e86150c904c333349e63d` |
| tsconfig.json | `0623f955737a4d70e794caabb1d3e5b4a4121430` |

## Next session — RIL-04, RIL-05 and RIL-06

1. RIL-04: realize the validated model with the existing Topology and Policy adapters where sound reuse is possible; review the erased runtime-binding boundary. Preserve inferred output types for trusted authored workflows; imported outputs remain unknown without separate evidence. Establish explicit connection; no execution during realization.
2. RIL-05: independently verify notifications, errors, cancellation, upstream release, zero count, source exhaustion and independent connections against native RxJS 7.8.2 and scoped Formal Way expectations.
3. RIL-06: build the Vite/VitePress playground; display RIL, RIM, realized expression, diagnostics and observed behavior separately. Keep Connect/Disconnect explicit and avoid arbitrary code evaluation.

Complete each acceptance gate before moving to the next. Do not expand the catalogue before the first vertical slice is verified.
