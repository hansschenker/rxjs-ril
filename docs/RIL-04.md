# RIL-04 — RxJS Realization

**15 December 2026 · RIL 0.2.4 · RIM v0.2.0 linear-workflow · RxJS 7.8.2**

Hans Schenker with OpenAI ChatGPT (GPT-6.2 Sol), co-author of the realization bridge and tests.

## Objective

Realization constructs an executable Observable *description* from a validated RIM and resolved runtime bindings. It is not interpretation, execution, independent verification or general code generation. The first scope is exactly the established linear profile: one array source, zero or more compatible projections and prefix retention stages. No canonical RIM schema or v0.1 concurrency profile is changed.

```mermaid
flowchart TD
  A["Typed RIL expression"] --> B["constructRim: verified structural model + bindings"]
  Q["Portable JSON + external bindings"] --> L["loadRim: imported model"]
  B --> P["describeRealization: inspectable symbolic plan"]
  L --> P
  P --> C["Pinned describePolicy + compileRecipe"]
  C --> K["Check exact adapter case, kind and operand roles"]
  K --> O["Lazy native Observable"]
  O --> S["Explicit subscribe"]
```

## Contract and actual reference

```ts
const intention = workflow("DoubleNumbers",
  source.array("numbers", [1, 2, 3, 4, 5, 6, 7]),
  value.project("double", (n: number) => n * 2),
  lifetime.take(5)
);
const rim = constructRim(intention);
const plan = describeRealization(rim); // inspect only; never connects
const numbers$ = realize(rim);        // Observable<number>
const connection = numbers$.subscribe(console.log);
```

| Node | RIM strategy | Pinned policy case | Native operation |
| --- | --- | --- | --- |
| n1 | source.adapt | production/mode=adapt | from(numbers) |
| n2 | VAL.Project | project/form=function | map(double) |
| n3 | LIF.Take, head | gate/direction=take/position=head | take(5) |

The plan records compiler revision, node IDs and dependencies, discriminated adapter kind, case ID, validated symbolic recipe and original RIM binding reference or literal count. It is serializable; no function or caller-owned array is placed in the plan. Local recipe references (`input`, `project`, `count`) are resolved against actual RIM references using a Map; no executable code is generated. Realization revalidates the model and operand shapes and verifies the compiled result's case identity and kind before composing it. Only the externally supplied native compiler selects RxJS functionality. The plan is not yet the general CSE Pipeline Plan grammar, optimizer or graph realization.

## The type witness is evidence, not a cast of untrusted data

- `realize(AuthoredRim<T>) → Observable<T>` preserves the TypeScript-authored output type established by checked composition.
- `realize(ImportedRim) → Observable<unknown>` preserves the absence of erased static value-type evidence.
- `parseRim` yields model data alone; realization requires the resolved binding environment as well.

RIL-03 used optional structural type witnesses. Those could be fabricated by a structural record and a generic annotation. RIL-04 tightens the authoring boundary: opaque required compile-time brands on `Workflow<T>` and `AuthoredRim<T>`, together with module-local WeakSet identity for constructor nodes, authored workflows and authored RIMs. The brands are erased; the existing portable JSON fixture and model schema remain unchanged. The localized minting assertions are based on the checked constructor chain, not on casting a dynamic recipe to a declared output type. The implementation composes only unknown-valued compiler results; its typed public overload preserves the trusted authored witness after kind/case checks. Cloned/forged typed envelopes fail closed; external data must use `loadRim`.

This is not cryptographic authorship or runtime value-type proof. JavaScript callers and explicit TypeScript assertions can bypass static typing; hostile/mutated domain functions, arrays, re-entrant effects and arbitrary value contracts are outside the static guarantee. Imported projections are shape-checked, not proven compatible with every possible future value.

## Execution semantics

- No subscription, array element read or projection call during RIM construction, plan description or realization. The native array adapter can inspect input shape/length as part of description construction; array contents remain caller-owned and are read on connection.
- Source is synchronous on connection with no scheduler override. `take(0)` completes without traversal or projection; `take(n)` stops traversal immediately after its nth value. Observer cancellation is distinct from completion; error propagates according to native RxJS behavior.
- Independent subscriptions execute separately. No hidden share, replay, caching, recovery, scheduler or sink is inserted. Changes to caller-owned input before or between connections are visible to native `from`.
- The Snake demonstrator informed the separation of model, plan and realization, but coordinated input, stateful admission, ticks, sharing and higher-order policies require a deliberately extended canonical profile. They are not claimed here.

## Verification evidence

Run `npm install --ignore-scripts`, `npm run check`, `npm run example:realize`. The existing CI workflow runs `npm run check` (including the realization suite) and the portable reference example on Node 22. Local environment used Node 24.24.0, TypeScript 5.8.3, native RxJS 7.8.2 and the byte-matched runtime/declaration subset of the pinned Topology and Policy revision. Direct GitHub clone in the local environment was blocked by TLS trust; the exact pinned files were retrieved via the authorized GitHub connector and placed under the dependency name locally. The committed package uses the pinned Git URL, not a local path. At the local checkpoint a fresh Git-dependency install and CI were not verified. Subsequently [GitHub Actions passed for the exact RIL-04 commit](https://github.com/hansschenker/rxjs-ril/actions/runs/49464687264), including the workflow’s fresh install and check steps; local checks remain separately reported.

| Gate | Observed result |
| --- | --- |
| Strict TypeScript, positive and expected-error fixtures | Pass; authored number/string/union, imported unknown; reject forged witness and inappropriate model/plan arguments |
| Existing RIL-01–03 runtime regression suite | 21 tests pass, including previous bounded structural sequence checks |
| RIL-04 runtime integration | 8 tests pass: exact plans, reference trace, lazy/zero, early release, independent execution, heterogeneous/repeated projections, source errors/cancellation, fail-closed import/authoring, caller-owned array semantics |
| Native reference execution | [2,4,6,8,10], complete, closed connection |
| Existing portable fixture | Unchanged; matches RIL-03 canonical reference |
| Independent structural schema check | Draft 2020-12 schema and reference accepted; seven structural mutations rejected; dangling dependency rejected by semantic validator |

Pinned dependency runtime/declaration blobs (Git SHA-1; all materialized bytes matched the repository tree):

| File | Blob |
| --- | --- |
| grammar.json | 19ecc7fc34aa63c48bb43151945bece315f37dfb |
| grammar-types.ts | 512ca1d964683cc1d292a0867c0d8e22b9949569 |
| package.json | 7e10c68d3f5b41773189a26ca89adb955d9d8482 |
| src/index.mjs | 72245664ce1cc41fb63c65a8e416831f90fe8994 |
| src/index.d.mts | f9f3525ab5cb9af88da571e27c542fd953b281b4 |
| src/compiler.mjs | 85710f2ddc62b47c99b88a5dbbdb5eb3d6fa715a |
| grammar-validator.mjs | ba1555eaef6c75ae7ac60a8507584d526575af41 |

## Next: RIL-05

Integration tests are necessary, not a universal correctness proof. RIL-05 derives independent expectations using generated arrays, counts, and bounded chains; records seeds and counterexamples; distinguishes next, error, complete and unsubscribe; verifies observable access and teardown, and runs these as integrated acceptance. RIL-06 then makes the checked path visible through an interactive Playground. Extend the model only after establishing this verified initial slice.

**Describe first. Connect explicitly. Verify independently.**
