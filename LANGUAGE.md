# RIL 0.2 — Typed Reactive Construction Language

RIL is embedded in TypeScript. Ordinary expressions, domain-specific types and functional constructors describe the Reactive Computation Model. It has no independent concrete syntax.

## First composed expression (implemented API)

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

The array and projection are named runtime bindings. Construction yields an intention draft rather than an already-connected stream. The individual constructors are implemented in RIL-01 and workflow in RIL-02. RIL-03 constructs the validated, versioned model with `const rim = constructRim(intention);`. RIL-04 provides `describeRealization(rim)` and `realize(rim)`; both are lazy.

## Vocabulary and grammar

| Reactive concept | TypeScript mechanism |
| --- | --- |
| Topology and policy names | Literal types |
| Family and strategy alternatives | Discriminated unions |
| Structural order | Tuple types or staged generic constructors |
| Value and port types | Generics and constrained types |
| Parameterization | Typed operands and runtime validation |
| Reactive composition | Generic functions |
| RIM | Readonly, inspectable data |
| Realization | Typed adapter to existing RxJS constructions |

The implemented linear grammar permits exactly one array source followed by a statically known finite tuple of zero or more compatible transformations. Value projection may change the value type; prefix retention preserves it. For union inputs, each possible current value type must be assignable to the next projection's input. Optional tuples and arbitrary-length dynamic arrays of transformations are rejected by the static API. The output type is inferred via WorkflowOutput; no values are evaluated to infer it.

| Expression | Topology | Family / Strategy | Operand | Recipe |
| --- | --- | --- | --- | --- |
| source.array | 0 → 1 | Production / source.adapt | array binding | production/mode=adapt |
| value.project | 1 → 1 | VAL / VAL.Project | projection binding (fn) | project/form=function |
| lifetime.take | 1 → 1 | LIF / LIF.Take | n, prefix | gate/direction=take/position=head |

Production is an existing API-boundary role, not an additional pipeable family.

## Static and runtime validation

TypeScript supplies host syntax checks, symbol resolution, generics and inference. Encode legal discriminants and compatible composition in the API; use strict type checks and negative fixtures. Do not bypass compatibility with public any or unchecked type assertions. Imported data, numeric bounds and callback behavior need explicit validation or tests.

Count is a nonnegative safe integer; zero completes without connecting upstream. The older RSG positive-count rule needs reconciliation if integrated. Numeric multiplication uses JavaScript number semantics. Domain computation belongs to the supplied function.

## Model and bindings

Portable RIM v0.2 linear-workflow records store topology, strategy, parameters, dependencies, node identity and named binding references. Actual arrays and closures stay in the runtime environment. `constructRim(workflow)` returns an `AuthoredRim<T>` preserving the inferred output type for trusted TypeScript-authored workflows. `parseRim(unknown)` validates the portable shape and semantic references; `loadRim(unknown, unknown)` additionally resolves the environment and returns `ImportedRim`, not a concrete output type. Repeated binding occurrences with identical operand identity are deduplicated; conflicting names, missing references, invalid dependencies and unsupported recipes are rejected. Do not serialize executable functions or infer binding identity from function names. Authoring provenance is metadata, not proof of types or authenticity.

## Realization

Implemented result: Observable<number> for the typed reference numeric workflow. Native realization: from(numbers).pipe(map(double), take(5)). Imported models realize as Observable<unknown>. Construction and realization do not invoke the projection or start a subscription in this initial profile. No implicit scheduling or sharing.

RIL-01 through RIL-04 are implemented. Constructor-produced objects carry local identity and opaque compile-time witnesses; a cloned or forged typed envelope is rejected, and portable data must use the import boundary. Integrated independent verification and the playground remain future milestones. See [RIL-04](docs/RIL-04.md) and [ROADMAP.md](ROADMAP.md) for acceptance gates.
