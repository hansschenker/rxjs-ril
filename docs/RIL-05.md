# RIL-05 — Independent Verification

**15 December 2026 · RIL 0.2.5 · RIM v0.2.0 linear-workflow · RxJS 7.8.2**

Hans Schenker with OpenAI ChatGPT (GPT-6.2 Sol), co-author of the verification architecture, reference model and tests.

## Objective

RIL-04 produced a native Observable description from a verified structural model. RIL-05 supplies integrated evidence of behavioral conformance for that initial slice. Construction is not its own acceptance oracle. No production constructor, schema, realization adapter or RxJS runtime behavior changes in this milestone.

**Interpret the intention. Construct by semantics. Verify against independent expectations.**

```mermaid
flowchart TD
  I["Independent scenario / acceptance obligation"] --> P["Pure finite reference trace"]
  I --> R["Typed RIL expression"]
  R --> M["RIM + bindings (authored or imported)"]
  M --> C["Pinned policy compiler"]
  C --> N["Native RxJS Observable"]
  N --> E["Explicit connection and instrumented observation"]
  P --> V["Compare ordered evidence"]
  E --> V
  F["Pinned Formal Way external witnesses"] --> V
  V --> O["Pass or reproducible discrepancy"]
```

This is a **test-only verification layer**. It is not a production certification API, an arbitrary code evaluator or a proof that free-text interpretation was correct.

## 1. Three distinct evidence categories

| Gate | Evidence | What it does not prove |
| --- | --- | --- |
| Static type checking | Strict TypeScript, positive and negative fixtures | Business meaning or runtime behavior |
| Semantic-model validation | Canonical portable fixture, valid dependencies, bounded count and binding checks; negative import tests | Future callback outcomes |
| Behavioral acceptance | Independently specified complete traces vs actual native observations | All possible inputs, arbitrary programs, real-world correctness |

The first two gates remain integrated in `npm run check`. The behavior suite compares authored and JSON-round-tripped imported models with reversed binding order. Every generated scenario uses the same realized description twice per authoring path: four actual connections, new local lifetime state each time.

## 2. Independent specification and trace

A bounded numeric scenario describes source inputs, ordered semantic stages (add, multiply, throw-on-value or prefix), optional source failure at an array index and optional consumer cancellation after a delivered value. It does not contain RIM records, recipe IDs or RxJS operators. The reference separately specifies callback outcomes; the observed path constructs actual domain callbacks. The predictor never imports RIL, RxJS, the policy compiler or the observer harness. Conversely the observer never imports the predictor.

```js
const spec = {
  inputs: [1, 2, 3, 4, 5, 6, 7],
  stages: [
    { kind: 'multiply', operand: 2 },
    { kind: 'prefix', count: 5 }
  ]
};
const expected = predictLinearTrace(spec);
const actual = buildObservedWorkflow(spec, 'authored').connect().evidence;
assert.deepEqual(actual, expected);
```

The scenario is reviewed independently of the candidate. The functions above are test helpers in `verification/`, not exported from the RIL package.

### Business BDD acceptance (not inferred from implementation)

- Given values 1 through 7, when the workflow is explicitly connected, then it emits 2, 4, 6, 8 and 10, completes, and stops reading after the fifth input.
- Given an empty or shorter source, when connected, then it forwards only the available projected prefix and completes.
- Given a zero prefix anywhere in the chain, when connected, then it completes without entering upstream array traversal or invoking any projection.
- Given a source-read or projection failure before termination, then it propagates the original error, emits no completion and stops further reads or invocations.
- Given cancellation on delivery, then further processing stops without an artificial completion.
- Given two independent connections, then each starts with fresh state and reads the source independently.

### Observable evidence

The reference predicts ordered events: read(index), project(stage, input), next(value), complete, error(identity), and explicit consumer cancel. It also predicts the array-traversal marker and closed connection. For DoubleNumbers:

| Source index | Callback input | Next value |
| --- | --- | --- |
| 0 | 1 | 2 |
| 1 | 2 | 4 |
| 2 | 3 | 6 |
| 3 | 4 | 8 |
| 4 | 5 | 10 |
| — | — | complete; closed |

The final two source elements must not be accessed. The observer instruments a real array using a Proxy. A length read during connection is evidence of entering native array traversal, not a direct subscription/teardown hook. Length/shape inspection during realization is permitted, but array element reads and callback calls are not. Array-read and projection counts/order plus the closed downstream connection establish the observed early stop for this specific synchronous source. We do not pretend to measure external resources or a general source teardown callback.

Error identity is checked by object identity, not merely error text. Cancellation uses an RxJS Subscriber created before synchronous delivery so the consumer can close on the selected next.

## 3. Reference semantics and Formal Way reuse

Reference state is local per connection: remaining prefix quotas, count of emitted values, current value and terminal evidence. Each atomic source value is passed through stages in declared order. A prefix that reaches zero on a delivered value permits that value to propagate before termination; a downstream projection error wins over pending successful completion. When the consumer cancels on that last next, completion is not delivered. A zero prefix at initialization bypasses the source.

This follows the [Formal Way map contract](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/operators/map.md) (MAP-INIT, MAP-CALL, MAP-RETURN, MAP-THROW, MAP-COMPLETE, MAP-ERROR, MAP-CANCEL) and [take contract](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/operators/take.md) (TAKE-INIT-ZERO, TAKE-INIT-POSITIVE, TAKE-NEXT-PASS, TAKE-NEXT-LAST, TAKE-SOURCE-COMPLETE, TAKE-SOURCE-ERROR, TAKE-CANCEL).

Two exact generated trace witnesses are reused at the pinned Formal Way commit 9034dadb805bf0a6e45801e05f2d83cf7290eca3 (Git blob hashes verified):

| Upstream file | Snapshot | Git blob |
| --- | --- | --- |
| generated/map.trace.json | [map.trace.json](../verification/formal-way/map.trace.json) | deae00991218e514cee4241b117f90e5452b0a81 |
| generated/take.trace.json | [take.trace.json](../verification/formal-way/take.trace.json) | 2048e25f357a7cde215a240b8106567bb204b14d |

The test projects their callback and downstream actions in order and compares to the independent prediction and native RIL trace. It also checks the source-next witness count, connect marker and closed status. It does not equate the Formal Way timestamps with synchronous array execution, claim direct observation of its unsubscribe action, or re-run the full Formal Way kernel. Its non-reentrant scope excludes cancellation inside a notification; RIL separately tests this specific synchronous delivered-next cancellation without claiming that extension is proved by Formal Way. The snapshots remain external witnesses, not a second canonical operator specification.

## 4. Test design and reproducibility

Generated cases cover arrays of at most 16 integers in [-10,10], chains of 0–7 transformations, nonnegative counts (including zero, 1 and MAX_SAFE_INTEGER), small arithmetic, callback failures, read failures and downstream cancellation. The finite property compares all observations including no implicit reuse/sharing, rather than output values alone. Separate deterministic cases exercise source-only and 172 boundary scenarios, terminal precedence, literal business acceptance, type-changing/package values including object identity, undefined and an Observable that must never be subscribed to by the projection.

```sh
npm install --ignore-scripts
npm run check
npm run verify
RIL_SEED=20261216 RIL_RUNS=2000 npm run verify
# If the generated property fails, use its reported seed and shrink path:
RIL_SEED=20261215 RIL_PATH="reported-path" npm run verify
```

The replay placeholders must be replaced with actual numeric seed and path. fast-check 3.23.2 and its pure-rand 6.1.0 dependency are pinned. CI's existing `npm run check` executes the deterministic default property as part of the complete suite. The default run reports its seed and requested run count; on failure fast-check reports seed, path and minimized counterexample. The separate negative-control property intentionally constructs take(1) instead of the independent take(2) intention; it expects detection, shrinks to [0,0] and verifies replay. This is not a failure of the actual implementation.

Virtual time is used only to schedule the *connection* of real realized Observables at frames 10 and 25 and observe same-frame synchronous events. No scheduler injection or time-sensitive RIM strategy is claimed. Zero-bound/cancellation behavior is also exercised at distinct virtual frames; logs are rechecked after scheduler flush.

## 5. Observed evidence

Local Node 24.24.0, TypeScript 5.8.3, RxJS 7.8.2, byte-matched pinned Topology and Policy files from RIL-04, fast-check 3.23.2 and pure-rand 6.1.0 (local installed package copies). GitHub's RIL-04 verification already passed Node 22 CI fresh installation at its exact commit. RIL-05 CI is checked separately for its commit after publication; local checks do not by themselves establish a new clean install.

| Acceptance gate | Result |
| --- | --- |
| Strict TypeScript and declaration build | Pass |
| RIL-01–04 regression tests | 29/29 pass |
| RIL-05 independent verification tests | 10/10 pass |
| Default generated property, seed 20261215 | 1,000 scenarios × 4 connections = 4,000 native comparisons |
| Additional local seed 20261216 | 2,000 scenarios × 4 connections = 8,000 native comparisons |
| Total positive generated comparisons across two runs | 12,000; no observed discrepancy |
| Pinned external Formal Way witnesses | Both matched |
| Virtual-time connection isolation | Both tests pass |
| Deliberate mutation | Detected; seed 20261215, path 0:0:0:0, minimized [[0,0]], 3 shrinks; replay passed |

No source code or canonical RIM change. No exhaustive proof or general model checker. Source mutation/reentrancy, hostile or arbitrary callbacks, observer/finalizer exceptions, non-array sources, arbitrary value types, scheduler equivalence, hot/sharing behavior, higher-order operators, independent BDD extraction and Snake Game game-tick policies remain beyond these generated guarantees. Fixed tests for object/undefined/inner Observable and heterogeneous projections supplement the bounded numeric property, not extend it to arbitrary functions.

## 6. Next: RIL-06 — Interactive Playground

Expose the accepted construction path, including an independently defined supported prediction vs actual observed execution. Reuse the existing constructors and realization rather than invent an interpreter or run arbitrary user code. Keep validation, predicted trace and observed trace distinct; report unsupported conditions. Extend the reactive profile only after the interactive initial slice is established.

**Specification → independent prediction → native observation → evidence.**
