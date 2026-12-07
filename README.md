# RxJS — Reactive Intention Language (RIL)

### A Typed Reactive Construction Language embedded in TypeScript

**Hans Schenker, with the help of OpenAI ChatGPT (GPT-6.2)** — 7 December 2026.

**Design revision 0.2 · RxJS 7.8.2 · TypeScript Embedded DSL**

> Reuse the language. Define the reactive grammar. Construct the intention. Realize the computation. Verify the behavior.

## Mission

RIL expresses the Reactive Computation Model directly in TypeScript. We reuse the TypeScript compiler and its language infrastructure rather than inventing a standalone programming language. Our contribution is the typed reactive vocabulary, legal composition and inspectable Reactive Intention Model (RIM).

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

TypeScript handles host syntax and static constraints. Our constructors create intention records when evaluated; our realization functions validate the model and reuse RxJS constructions. Dynamic data, operand ranges and actual behavior still need runtime checks or tests.

## First vertical slice

Proposed API (not implemented):

```ts
const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;

const intention = workflow(
  "DoubleNumbers",
  source.array("numbers", numbers),
  value.project("double", double),
  lifetime.take(5)
);

const numbers$ = realize(intention);
```

| Construct | Topology | Strategy | Candidate |
| --- | --- | --- | --- |
| Array source | 0 → 1 | source.adapt | from(numbers) |
| Projection | 1 → 1 | VAL.Project | map(double) |
| Prefix | 1 → 1 | LIF.Take | take(5) |

RIM records the reactive meaning. Portable records keep symbolic references; the binding environment supplies actual values and functions. The description has independent execution by default; no implicit sharing, scheduling or connection.

## Roadmap

| Milestone | Result | State |
| --- | --- | --- |
| RIL-00 | Embedded DSL architecture | Established |
| **RIL-01** | Typed Reactive Vocabulary | **Next session** |
| RIL-02 | Typed Reactive Grammar | Planned |
| RIL-03 | RIM Construction | Planned |
| RIL-04 | RxJS Realization | Planned |
| RIL-05 | Independent Verification | Planned |
| RIL-06 | RIL Playground | Planned |

See [ROADMAP.md](ROADMAP.md) for deliverables and acceptance gates.

## Reuse established research

Reuse canonical vocabulary, RIM, the Topology and Policy adapter compiler and Formal Way's scoped semantics. RIM v0.1 is concurrency-specific and the dynamic policy compiler exposes unknown-valued results. These boundaries are addressed in the roadmap, not already solved.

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
- **OpenAI ChatGPT (GPT-6.2)** — AI-assisted architecture, typed language proposal, Formal Way integration, constraints, roadmap and verification design.

Project-level attribution does not imply a ChatGPT GitHub account.

## Status

This checkpoint records the Embedded DSL decision and revised roadmap. No implementation, dependency installation, RIM migration or runtime tests have been performed. The next implementation session is RIL-01, using functional, class-free TypeScript.

**Vocabulary names. Grammar constructs. Semantics explains. Algebra composes. Verification validates.**
