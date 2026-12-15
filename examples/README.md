# First reference expression — DoubleNumbers

## RIL-03 — Actual portable RIM

Run `npm run example` to print the validated versioned model from [double-numbers.ts](double-numbers.ts). The output matches [double-numbers.rim.json](double-numbers.rim.json). The portable model can be serialized independently of its runtime bindings.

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

The individual constructors and `workflow` are implemented. The explicit names identify bindings. `const rim = constructRim(intention);` creates the validated RIM v0.2 model and resolved runtime environment. `realize(rim)` now yields a lazy Observable description. Subscription is separate. See [RIL-03](../docs/RIL-03.md) for verification.

## Derived intention core (implemented)

```text
source       0 → 1 | source.adapt | binding=numbers
projection   1 → 1 | VAL.Project  | fn=double
prefix       1 → 1 | LIF.Take     | n=5, head
```

Dependencies: n1 (source) → n2 (projection) → n3 (prefix). Overall description topology: 0 → 1. The RIM v0.2 linear-workflow profile represents these dependencies explicitly, while the existing v0.1 concurrency profile remains unchanged.

## Native realization

```ts
import { from, map, take } from 'rxjs';

const numbers$ = from(numbers).pipe(
  map(double),
  take(5)
);
```

RIL-04 realizes these native operations through the pinned policy compiler. Run `npm run example:realize` to inspect and connect the actual reference. No additional scheduler, sharing or consumer is introduced.

## Independent acceptance obligations

| Case | Supplied values | Expected next values | Lifecycle |
| --- | --- | --- | --- |
| Longer array | [1,2,3,4,5,6,7] | [2,4,6,8,10] | Complete at fifth; no later results |
| Short array | [3,4] | [6,8] | Complete on exhaustion |
| Empty array | [] | [] | Complete without next |
| Signed values | [-2,0,3] | [-4,0,6] | Complete on exhaustion |
| No connection | [1,2,3] | No notifications | No source iteration or projection |
| Independent connections | [1,2,3,4,5,6] | [2,4,6,8,10] per unchanged input | Independent subscriptions |

Use an instrumented source or array-access observation to establish early release. Matching output arrays alone does not prove cancellation. Exercise errors, cancellation, projection failures and take(0) in the verification stage. RIL-04 integration tests exercised the reference, empty/short inputs, independent connections, zero count, early release, errors and cancellation. RIL-05 extends this to integrated independent verification, including signed values, ordered resource/notification evidence, and broader generated traces. See [RIL-05](../docs/RIL-05.md).

## Zero-count reference

```ts
const emptyPrefix = workflow(
  "EmptyPrefix",
  source.array("numbers", numbers),
  lifetime.take(0)
);
```

On connection the realized description must complete without subscribing upstream, consistent with Formal Way.
