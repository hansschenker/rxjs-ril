# RIL — Embedded DSL architecture

**Accepted direction, 7 December 2026.** The only construction language in scope is the TypeScript-hosted expression API. See [ROADMAP.md](ROADMAP.md).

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
| Verification | Scoped formal contracts and independent observations | rxjs-formal-way / rxjs-construction-engine |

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

Topology and Policy already has legal construction cases and an adapter compiler. Reuse through a reviewed typed bridge. Its dynamic API exposes unknown-valued results; adaptation must preserve RIL's type guarantees. RIM v0.1 covers the four concurrency cases; a versioned generalization or adapter is required.

Formal Way supplies scoped execution models and composition guidance, not a replacement runtime. Independent expectations and observed notifications, subscription lifetime, callback order and teardown provide behavioral evidence.

## Scope

The Embedded DSL is the sole direction. No separate textual syntax, tokenizer, parser, independent compiler, arbitrary user code evaluation or new RxJS runtime is planned. Business interpretation is independent of the deterministic construction path.

RIL-01 implements three local typed constructors and operand checks. RIL-02 implements statically checked linear composition, ordered intention records and separate bindings. Versioned RIM integration, import validation, binding resolution and RxJS realization remain to be implemented. The Construction Engine is the current objective; an autonomous RxJS Agent is a future objective.
