# First reference expression — DoubleNumbers

## RIL-02 — Actual composed workflow

Run `npm run example` to print the ordered workflow from [double-numbers.ts](double-numbers.ts). The portable records can be serialized independently of their runtime bindings.

## Composed Embedded RIL (implemented API)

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

The individual constructors and `workflow` are implemented. The explicit names identify bindings. Construction yields an ordered typed intention draft; future realization will yield an Observable description. Subscription is separate. See [RIL-02](../docs/RIL-02.md) for verification.

## Derived intention core (proposed)

```text
source       0 → 1 | source.adapt | binding=numbers
projection   1 → 1 | VAL.Project  | fn=double
prefix       1 → 1 | LIF.Take     | n=5, head
```

Dependencies: source → projection → prefix. Overall description topology: 0 → 1. The existing concurrency-specific RIM schema must be generalized or adapted at RIL-03.

## Candidate native realization

```ts
import { from, map, take } from 'rxjs';

const numbers$ = from(numbers).pipe(
  map(double),
  take(5)
);
```

This hand-written reference has not been generated or executed by RIL. No additional scheduler, sharing or consumer is introduced.

## Independent acceptance obligations

| Case | Supplied values | Expected next values | Lifecycle |
| --- | --- | --- | --- |
| Longer array | [1,2,3,4,5,6,7] | [2,4,6,8,10] | Complete at fifth; no later results |
| Short array | [3,4] | [6,8] | Complete on exhaustion |
| Empty array | [] | [] | Complete without next |
| Signed values | [-2,0,3] | [-4,0,6] | Complete on exhaustion |
| No connection | [1,2,3] | No notifications | No source iteration or projection |
| Independent connections | [1,2,3,4,5,6] | [2,4,6,8,10] per unchanged input | Independent subscriptions |

Use an instrumented source or array-access observation to establish early release. Matching output arrays alone does not prove cancellation. Exercise errors, cancellation, projection failures and take(0) in the verification stage. All obligations are **not run** at this checkpoint.

## Zero-count reference

```ts
const emptyPrefix = workflow(
  "EmptyPrefix",
  source.array("numbers", numbers),
  lifetime.take(0)
);
```

On connection the realized description must complete without subscribing upstream, consistent with Formal Way.
