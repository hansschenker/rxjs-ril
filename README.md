# RxJS — Reactive Intention Language (RIL)

### A Typed Reactive Construction Language embedded in TypeScript

**Hans Schenker, with the help of OpenAI ChatGPT (GPT-6.2)** — 7 December 2026.

**RIL-06 · version 0.2.6 · RIM v0.2.0 linear-workflow profile · RxJS 7.8.2 target**

> Reuse the language. Define the reactive grammar. Construct the intention. Realize the computation. Verify the behavior.

## Mission

**RIM is our semantic objective; RIL is the typed construction infrastructure.** RIL expresses the Reactive Computation Model directly in TypeScript. We reuse TypeScript's language machinery and type-level computation to construct valid, inspectable Reactive Intention Models. We do not create a language for its own sake.

The Embedded DSL is our sole language direction. No separate textual grammar, tokenizer, parser or independent language compiler is planned.

## Construction path

```mermaid
flowchart TD
  A["RIL · TypeScript expressions"] --> B["TypeScript · type-check and emit"]
  B --> C["Evaluate functional constructors"]
  C --> D["RIM · intention model and bindings"]
  D --> E["Validate and realize · policy adapters"]
  E --> F["RxJS Observable description"]
  F --> G["Explicit connection"]
  G --> H["Independent behavioral verification"]
```

TypeScript handles host syntax and static constraints. The RIL constructors create intentions; constructRim builds and validates a portable RIM and resolves its runtime bindings. RIL-04 realizes accepted linear models through the pinned Topology and Policy compiler. RIL-05 compares independently specified behavior with observed native execution for the initial linear profile.

## RIL-01 — Implemented typed vocabulary

```ts
import { source, value, lifetime } from './src/index.js';

const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;
const production = source.array('numbers', numbers);
const projection = value.project('double', double);
const selection = lifetime.take(5);
```

Each constructor returns an immutable intention record and separate typed runtime bindings. Three individual constructors and their linear composition are implemented. All 10 topologies, 11 families, 55 strategies and 15 parameter categories are available as literal unions. A discriminated family/strategy union prevents illegal pairings. See [RIL-01](docs/RIL-01.md) for the scope and evidence.

```sh
npm install
npm run check
npm run example
```

## RIL-02 — Implemented typed reactive grammar

The following expression now constructs a typed workflow using the existing constructors. It does not execute the computation.

```ts
const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;

const intention = workflow(
  "DoubleNumbers",
  source.array("numbers", numbers),
  value.project("double", double),
  lifetime.take(5)
);
```

| Construct | Topology | Strategy | Candidate |
| --- | --- | --- | --- |
| Array source | 0 → 1 | source.adapt | from(numbers) |
| Projection | 1 → 1 | VAL.Project | map(double) |
| Prefix | 1 → 1 | LIF.Take | take(5) |

The inferred type is Workflow<number>. The ordered intention records and runtime bindings are separate. The operators above are realized by RIL-04 through the pinned compiler, without starting a subscription. The linear grammar accepts exactly one source and a statically known finite tuple of compatible transformations. See [RIL-02](docs/RIL-02.md) for type constraints, evidence and limits.

## RIL-03 — Implemented Reactive Intention Model

```ts
const rim = constructRim(intention);
// AuthoredRim<number>

const portable = JSON.stringify(rim.model, null, 2);

// Recover the portable model and resolve the external environment.
// A loaded model does not regain erased TypeScript value types.
const imported = loadRim(JSON.parse(portable), rim.bindings);
// ImportedRim
```

RIM v0.2.0 records a linear workflow with explicit node identities, dependencies, semantic intentions, symbolic binding declarations, provenance and an output node. Runtime arrays and functions remain separate. The model contains no RxJS operator names or executable closures.

- [Canonical RIM v0.2 schema](https://github.com/hansschenker/rxjs-rim/blob/70bef22a2fbfa2f6aba8565669f21e73be13f461/spec/linear-workflow.schema.json)
- [DoubleNumbers portable model](examples/double-numbers.rim.json)
- [RIL-03 implementation and verification evidence](docs/RIL-03.md)

The previous RIM v0.1 concurrency reference profile remains unchanged. The profiles coexist; v0.2 is not yet a general graph or higher-order workflow model.

## RIL-04 — Implemented RxJS realization

```ts
const plan = describeRealization(rim);
// Inspect the case IDs, node dependencies, recipe and symbolic bindings.
const numbers$ = realize(rim); // Observable<number>, not connected
numbers$.subscribe(console.log); // 2, 4, 6, 8, 10; then complete

const imported$ = realize(imported); // Observable<unknown>
```

Three verified mappings reuse `describePolicy` and `compileRecipe` from the pinned Topology and Policy package (RxJS 7.8.2). The plan contains no runtime values or functions. The adapter kind and case identity are checked before composition. Constructor-produced workflow and RIM identities preserve the authored type witness; a portable document is loaded explicitly and never regains a static output type. See [RIL-04](docs/RIL-04.md) for the integration contract, evidence and installation limitation.

Run `npm run example:realize` to inspect and connect the reference workflow.

## RIL-05 — Implemented independent verification

The test-only reference model predicts complete ordered traces independently of the RIM and adapter compiler. The actual observer connects the native Observable and captures array reads, projections, next/error/complete, cancellation and closed status. Authored and imported paths are both exercised twice per generated scenario. Two exact Formal Way trace snapshots cross-check the local semantics.

- `npm run check` — strict types and all 39 runtime tests, including the seeded property.
- `npm run verify` — ten integrated independent verification tests.
- `RIL_SEED=20261216 RIL_RUNS=2000 npm run verify` — alternate reproducible local run.

See [RIL-05 architecture, acceptance criteria and evidence](docs/RIL-05.md). The initial local runs compared 12,000 generated native connections across two seeds. A deliberate wrong-quota candidate was detected, minimized and replayed. This is bounded evidence, not a general behavioral proof.

## RIL-06 — Interactive Playground

A framework-free Vite/TypeScript playground and a VitePress study guide make the initial verified profile interactive. Configure a bounded numeric workflow, inspect the actual RIL/RIM/realization plan and native RxJS candidate, export portable JSON, explicitly connect and compare the independent RIL-05 prediction against real observations.

```sh
npm run playground        # development app
npm run build:site        # assembled static guide + app
npm run build:artifact    # offline dist/ril-playground.html
npm run test:playground   # production build + Chromium browser acceptance
```

See [RIL-06 architecture, scope and acceptance evidence](docs/RIL-06.md) and [guide](guide/index.md). For the real browser suite, provide a Chrome/Chromium executable or install playwright-core's Chromium. The project has not enabled Pages hosting as part of this milestone.

## Roadmap

| Milestone | Result | State |
| --- | --- | --- |
| RIL-00 | Embedded DSL architecture | Established |
| RIL-01 | Typed Reactive Vocabulary | Implemented; local checks passed |
| RIL-02 | Typed Reactive Grammar | Implemented; local checks passed |
| RIL-03 | RIM Construction | Implemented; local checks passed |
| RIL-04 | RxJS Realization | Implemented; local checks passed |
| RIL-05 | Independent Verification | Implemented; local checks passed |
| RIL-06 | RIL Playground | Implemented; local build and DOM smoke passed; browser CI gate |

See [ROADMAP.md](ROADMAP.md) for deliverables and acceptance gates.

## Reuse established research

Reuse canonical vocabulary, RIM, the Topology and Policy adapter compiler and Formal Way's scoped semantics. RIL-03 implements a separate linear RIM v0.2 profile. RIL-04 provides the narrow checked bridge from authored RIM to the dynamic policy compiler; imported output remains unknown.

Business BDD is useful for independently reviewed expectations, but is not a required construction step.

## Decisions adopted from RxJS Formal Way

| Concept | Decision |
| --- | --- |
| Canonical semantic model | Adopt |
| State Transition and Action Policy | Adopt |
| Business functions separated from reactive mechanics | Adopt |
| Explicit connection ownership | Adopt |
| Independent runtime evidence | Adopt |
| Compositional pipeline semantics | Reuse at verification stage |
| LTL temporal contracts | Introduce when needed |
| TLA+ generation | Defer |
| Full dependent-type formalization | Defer |

See [FORMAL-WAY-INTEGRATION.md](FORMAL-WAY-INTEGRATION.md).

## Project map

| Document | Responsibility |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Embedded DSL, RIM and realization boundaries |
| [LANGUAGE.md](LANGUAGE.md) | Typed grammar, binding and validation design |
| [ROADMAP.md](ROADMAP.md) | Incremental implementation and acceptance gates |
| [examples/README.md](examples/README.md) | First reference and independent obligations |
| [FORMAL-WAY-INTEGRATION.md](FORMAL-WAY-INTEGRATION.md) | Accepted verification decisions |
| [PROVENANCE.md](PROVENANCE.md) | Pinned foundations |

## Contributors

- **Hans Schenker** — original Agent vision, RxJS First Principles, business scenarios, language direction and research decisions.
- **OpenAI ChatGPT (GPT-6.2)** — AI-assisted architecture, typed language implementation, checked realization bridge, Formal Way integration, constraints, roadmap independent verification implementation and interactive Playground.

Project-level attribution does not imply a ChatGPT GitHub account.

## Status

RIL-01 through RIL-06 implement the initial construction path: typed vocabulary, typed linear grammar, validated portable RIM with resolved bindings, native RxJS realization and independent behavioral acceptance. RIL is a component of the [RxJS Construction Engine](https://github.com/hansschenker/rxjs-construction-engine), not an autonomous Agent. The interactive Playground makes that path inspectable; review the [RIL-06 evidence](docs/RIL-06.md) and the browser CI result. Future work expands the supported semantic profile in verified slices.

**Vocabulary names. Grammar constructs. Semantics explains. Algebra composes. Verification validates.**
