# RIL roadmap — TypeScript Embedded DSL

**Architecture decision accepted 7 December 2026 · Design revision 0.2 · RxJS 7.8.2**

**15 December 2026 checkpoint: RIL-01 through RIL-06 implemented. Initial slice local checks and Playground production build/DOM smoke passed; real-browser CI acceptance is tracked separately.**

RIL is a TypeScript Embedded Domain-Specific Language (eDSL). RIM is its inspectable semantic representation. Take TypeScript's existing language infrastructure as our foundation. Concentrate on the RxJS-related features: typed reactive vocabulary, legal composition, model construction, policy realization and behavior verification.

The standalone EBNF language and parser-first roadmap are superseded and removed from the active project. There is no alternate external-language track. We will not implement a standalone tokenizer, parser, textual AST or independent language compiler.

## Construction path

```mermaid
flowchart TD
    T["RIL · TypeScript Embedded DSL"] --> C["TypeScript compiler · static constraints"]
    C --> R["Evaluate functional constructors · RIM"]
    R --> V["Validate model and resolve bindings"]
    V --> P["Reuse Topology and Policy adapters"]
    P --> D["RxJS Observable description"]
    D --> E["Explicit connection · execution"]
    E --> X["Independent behavioral evidence"]
```

TypeScript type-checks and emits the source. Evaluating the JavaScript constructors creates intention records; realization creates an Observable description. Neither construction nor realization opens a subscription in this initial profile. Portable records contain symbolic binding references; actual values and closures belong in a separate runtime environment. TypeScript does not automatically prove behavior, numeric bounds or cancellation.

## 1. Implementation roadmap

| Milestone | Objective | Result | Status |
| --- | --- | --- | --- |
| RIL-00 | Choose architecture | TypeScript Embedded DSL | Established |
| RIL-01 | Define typed reactive vocabulary | Literal types, discriminated unions, typed node constructors | Implemented; local checks passed |
| RIL-02 | Define typed reactive grammar | Legal ordered composition and compatible ports | Implemented; local checks passed |
| RIL-03 | Construct RIM | Inspectable versioned model and runtime validation | Implemented; local checks passed |
| RIL-04 | Realize the description | Reuse existing policy adapters; RxJS 7.8.2 | Implemented; local checks passed |
| RIL-05 | Verify the vertical slice | Independent type, model, notification and lifetime tests | Implemented; local checks passed |
| RIL-06 | Make construction visible | Interactive RIL Playground and VitePress guide | Implemented; local build/DOM smoke passed; browser CI gate |

Each milestone has an acceptance gate. Testing starts with RIL-01; RIL-05 is integrated acceptance. Extend the language only after the initial slice is verified.

## 2. RIL-01 — Typed Reactive Vocabulary

Implemented in [src](src), with [local verification evidence and scope](docs/RIL-01.md). The first milestone does not implement workflow composition or realization.

Start with three constructions; reference the pinned Vocabulary and Topology and Policy Grammar rather than duplicate their catalogues.

| Construct | Topology | Family / Strategy | Parameterization |
| --- | --- | --- | --- |
| Array source | 0 → 1 | Production boundary / source.adapt | named array binding |
| Value projection | 1 → 1 | VAL / VAL.Project | fn: named projection |
| Prefix limit | 1 → 1 | LIF / LIF.Take | n: nonnegative safe integer; head |

Use literal discriminants, type aliases, readonly model data and generics for source outputs and transformation input/output types. Types are erased at runtime: preserve semantic tags and operand roles as data. Production is an API-boundary role, not an additional pipeable policy family. Keep business functions outside reactive mechanics.

**Deliverables:** proposed `src/vocabulary.ts`, `src/constructors.ts`, strict TypeScript configuration, positive/negative type fixtures, unit tests, three reference nodes. Review and pin dependency versions at implementation; Node 22 and TypeScript 5.8.3 from Formal Way are a starting baseline.

**Acceptance:** construct the three typed nodes. Reject wrong operand types and illegal discriminant combinations statically. Validate dynamic counts: nonnegative safe integers including zero; reject negative, fractional, NaN, infinite and unsafe values at runtime. No calls to domain functions or subscriptions during construction. Run strict `tsc --noEmit`, negative `@ts-expect-error` fixtures and constructor tests. No full composition, RIM migration or realization yet.

## 3. RIL-02 — Typed Reactive Grammar

Implemented in [src/grammar.ts](src/grammar.ts), using a finite variadic tuple and conditional type checks. See [RIL-02 evidence](docs/RIL-02.md). Arbitrary-length dynamic arrays of stages and optional tuple positions are deliberately excluded from the statically checked API. Runtime guards check names and order of constructor-produced nodes, not arbitrary imported records or callback behavior. The portable ordered intention list is a draft, not a versioned RIM model. Named binding resolution, collisions and full import validation remain RIL-03.

One source followed by zero or more type-compatible transformations. Express order and compatibility through constrained generic functions and discriminated unions.

```text
Workflow<T> = Source<T₀>, Transformation<T₀,T₁>, …, Transformation<Tₙ₋₁,T>
```

This is a schematic type relation, not standalone source syntax. Prefix retention preserves its input value type. Prefer the simplest sound composition API; test heterogeneous inference before choosing variadic tuples. A staged generic builder is a possible implementation. Do not use public any or unchecked assertions to conceal incompatible ports.

**Deliverables:** proposed `src/grammar.ts`, workflow constructor, type compatibility fixtures.

**Acceptance:** accept a source-only workflow, DoubleNumbers and repeated transformations. Reject missing source, additional source in the middle and incompatible projection types. Verify that a type-changing projection followed by a compatible projection and prefix limit preserves the final type. Report any narrower implemented profile explicitly. No implicit sharing, scheduling or consumption.

## 4. RIL-03 — RIM Construction

Construct inspectable data, not opaque operator functions. Retain node IDs, topology, family, strategy or boundary policy, parameters and ordered dependencies. Separate the portable intention core from runtime bindings. Named function references identify closures without serializing executable code or relying on inferred function names. Preserve available provenance; TypeScript-authored intentions do not require fabricated BDD clauses.

Implemented as the [RIM v0.2.0 linear-workflow profile](https://github.com/hansschenker/rxjs-rim/blob/70bef22a2fbfa2f6aba8565669f21e73be13f461/LINEAR-WORKFLOW.md). The v0.1 concurrency-specific schema, four reference cases, derivations and evidence are preserved. The profiles coexist; no universal schema migration is claimed. The versioned profile supports the initial source/projection/prefix slice.

**Delivered:** `src/model.ts`, `src/validate.ts`, `constructRim`, `parseRim`, `loadRim`, binding resolution, pinned JSON Schema, portable example, type/runtime fixtures and [RIL-03 verification evidence](docs/RIL-03.md).

**Acceptance:** DoubleNumbers yields three linked intentions and external description topology 0 → 1. Portable model round-trips through JSON without losing references. Reject invalid imported data, duplicate IDs, missing bindings, incompatible dependencies and unsupported recipes before realization. Validate binding declarations and required shapes; do not claim to prove arbitrary callback behavior.

## 5. RIL-04 — RxJS Realization

Implemented in [src/realize.ts](src/realize.ts); see [RIL-04 evidence](docs/RIL-04.md). Reuse the existing [Topology and Policy implementation](https://github.com/hansschenker/rxjs-topology-policy/blob/ee19e524babefb0451f79b04ab3c65cea3c84c42/IMPLEMENTATION.md). Its describePolicy / compileRecipe API handles symbolic recipes and bindings.

| RIM intention | Pinned grammar case | Native candidate |
| --- | --- | --- |
| source.adapt | production/mode=adapt | from |
| VAL.Project | project/form=function | map |
| LIF.Take, head | gate/direction=take/position=head | take |

The dynamic compiler exposes unknown-valued results. The implemented typed bridge checks recipe kind and case identity and maintains the relationship between declared ports, bindings and selected adapter. Do not silently cast arbitrary dynamic recipes to trusted typed outputs. Prefer the smallest reuse boundary; if reuse is blocked, document the reason and review a narrow native-operator fallback rather than duplicate the policy compiler.

**Delivered:** `src/realize.ts`, inspectable symbolic plan, checked adapter bridge, local identity guards, static and runtime integration tests against RxJS 7.8.2.

**Acceptance:** realize the reference intention as Observable<number>. Preserve selected order, source semantics, take(0), synchronous delivery and independent execution. Do not invoke the projection or subscribe during realization. General TypeScript source-code emission is unnecessary.

## 6. RIL-05 — Independent Verification

Implemented; see [RIL-05 architecture and evidence](docs/RIL-05.md). Applied the adopted [Formal Way decisions](FORMAL-WAY-INTEGRATION.md). Derive expectations independently of the adapter. Verify static types, model data and actual RxJS observations separately. Use fast-check for arrays, counts and bounded chains; use TestScheduler or instrumented sources for lifetime checks. Record seeds, counterexamples and scope.

**Acceptance:** DoubleNumbers emits [2,4,6,8,10] and completes for [1,2,3,4,5,6,7]. Empty and short inputs complete correctly. Verify take(0) without source subscription, early upstream release, downstream cancellation without synthetic completion, projection failure and independent subscriptions. Observe callback and subscription counts, not only output arrays. Run strict type checks and runtime/property tests together in CI. Reuse scoped Formal Way models when supported; report gaps, not universal verification.

**Delivered:** independent finite reference and observation harness, deterministic acceptance, pinned Formal Way witnesses, seeded fast-check traces and negative-control replay, virtual-time connection checks. Local results: 39 runtime tests plus strict types; 12,000 generated native connections over two seeds. No new production model or adapter.

## 7. RIL-06 — RIL Playground

Implemented a framework-free Vite/TypeScript Playground and VitePress study guide around a structured expression builder using the supported constructors. See [RIL-06](docs/RIL-06.md). Show TypeScript expressions, RIM records, candidate RxJS expression, diagnostics, export and actual results after explicit Connect. Provide Disconnect where meaningful. Do not evaluate arbitrary user-supplied code.

**Acceptance:** select valid constructions, change parameters, inspect validation, export the model and connect to the native description. Distinguish predicted from observed behavior. Verify production build and UI interactions before claiming a working playground. **Delivered:** bounded typed tuple dispatch, authored/imported paths, exact RIM export and independent predicted/observed ordered evidence, assembled static guide/app and offline HTML, seven Chromium browser checks integrated in CI.

## 8. Shared reference expression

The constructors, workflow composition, constructRim and realize are implemented:

```ts
const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;

const intention = workflow(
  "DoubleNumbers",
  source.array("numbers", numbers),
  value.project("double", double),
  lifetime.take(5)
);

const rim = constructRim(intention);
const numbers$ = realize(rim);
```

The binding-name arguments make portable RIM inspectable. Native realization: from(numbers).pipe(map(double), take(5)). Connection is separate.

## 9. Scope discipline

No standalone language compiler, tokenizer or parser. No LLM interpretation, BDD translation, comprehensive Knowledge Graph reasoning, optimization or arbitrary graph composition in the initial slice. Business BDD remains useful for independent expectations, not as a mandatory construction step. No new RxJS runtime, implicit sharing or scheduler.

After RIL-06 acceptance, extend the vocabulary, grammar, model, adapters and tests together, one reactive construction at a time.

**Reuse the language. Define the reactive grammar. Construct the intention. Realize the computation. Verify the behavior.**
