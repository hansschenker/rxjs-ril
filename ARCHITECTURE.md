# RIL — Embedded DSL architecture

**Accepted direction, 7 December 2026.** The only construction language in scope is the TypeScript-hosted expression API. See [ROADMAP.md](ROADMAP.md).

## RIM-centric architecture

RIM is the semantic objective. RIL is the TypeScript-hosted construction infrastructure. The same portable RIM may eventually be constructed through other authoring paths; no automatic BDD translation or autonomous Agent is implemented here.

Two complementary design principles connect our First Principles vocabulary to the construction language:

- **Reactive Constructor Derivation:** Family → namespace; Strategy → constructor; Parameterization → arguments; Topology → structural contract.
- **Reactive Semantic Encoding:** translate canonical Topology, Family, Strategy and Parameterization into TypeScript literal, generic, discriminated and constrained types. Encode legal composition using type-level computation.

The catalogue contains 11 families and 55 strategies, but only the three initial individual constructors and linear composition are implemented. Future strategies may require distinct specialized constructors. Reuse established computational mechanisms; create the missing semantic mechanisms.

## Responsibilities

| Layer | Responsibility | Foundation |
| --- | --- | --- |
| Business intention | Optional requirements and independent expectations | rxjs-bdd / future agent |
| Semantic interpretation | Normalize and clarify meaning when needed | rxjs-semantic-grammar |
| Embedded RIL | Typed reactive expression constructors | rxjs-ril |
| TypeScript compiler | Host syntax, symbols, inference, static checks, JavaScript emission | TypeScript |
| RIM | Inspectable intentions, dependencies, constraints and provenance | rxjs-rim |
| Realization | Validate models, resolve operands, map recipes to native constructions | rxjs-topology-policy |
| Knowledge | Canonical vocabulary and candidate evidence | rxjs-vocabulary / rxjs-semantic-topology |
| Execution | Connect the Observable description | RxJS 7.8.2 |
| Verification | Scoped formal contracts and independent observations | rxjs-formal-way / RIL test verification / rxjs-construction-engine |

## Construction is not execution

```mermaid
flowchart TD
    A["TypeScript-authored RIL expressions"] --> B["TypeScript type-check and emit"]
    B --> C["Evaluate functional constructors"]
    C --> D["RIM intention core + binding environment"]
    D --> E["Runtime validation / typed realization"]
    E --> F["Observable description"]
    F --> G["Explicit subscription"]
    G --> H["Values and lifecycle over time"]
```

TypeScript validates the host language and encoded static constraints. It does not automatically validate external JSON, numeric ranges, callback purity, timing or cancellation. Types are erased. Preserve semantic tags and binding references as data. The compiler does not itself construct RIM or translate reactive policies into RxJS; our JavaScript constructors and realization functions do that.

A portable RIM describes intentions. Actual arrays, functions and Observables belong in a separate binding environment. Readonly records are an API discipline, not a guarantee of deep immutability of bound objects. Realization maps validated intentions to native descriptions without connecting them.

## Focus on reactive computation

Reuse the TypeScript parser, AST, diagnostics, inference and tooling. Define literal vocabulary, discriminated variants, generic port relationships and functional constructors. No classes or enums are required. Explicit validators cover constraints beyond the static type system.

The first workflow combines a 0 → 1 source and two 1 → 1 transformations. External description topology is 0 → 1; array elements do not count as input ports. Later distribution's 1 → N refers to shared execution, not necessarily multiple returned Observable descriptions.

## Reuse existing semantics

Topology and Policy already has legal construction cases and an adapter compiler. RIL-04 reuses its pinned dynamic API through a checked bridge. Adapter kind and case IDs are validated; the authored type is inherited only from the checked RIL chain, while imported output remains unknown. Describe the plan without executable values and compile only against the validated binding environment. RIM v0.1 covers the four concurrency cases; RIL-03 implements a separate RIM v0.2 linear-workflow profile. General graph and higher-order integration are not yet implemented.

Formal Way supplies scoped execution models and composition guidance, not a replacement runtime. RIL-05 implements a test-only independently specified finite reference trace, an observation harness and integrated property/virtual-time checks. Pinned Formal Way generated witnesses cross-check reference and native execution. Independent expectations and ordered observed notifications, callback order and array-access/closed evidence establish bounded behavioral conformance; the full Formal Way kernel is not integrated. See [RIL-05](docs/RIL-05.md).

## Scope

The Embedded DSL is the sole direction. No separate textual syntax, tokenizer, parser, independent compiler, arbitrary user code evaluation or new RxJS runtime is planned. Business interpretation is independent of the deterministic construction path.

RIL-01 implements three local typed constructors and operand checks. RIL-02 implements statically checked linear composition, ordered intention records and separate bindings. RIL-03 implements versioned portable RIM construction, import validation and binding resolution for the linear profile. RIL-04 implements lazy native RxJS realization for the linear profile. RIL-05 independently verifies the initial slice; RIL-06 makes it inspectable through a bounded structured editor and explicit connection. Its seven-length tuple dispatch preserves the typed witness and reuses the existing predictor and observer; see [RIL-06](docs/RIL-06.md). The Construction Engine is the current objective; an autonomous RxJS Agent is a future objective.
