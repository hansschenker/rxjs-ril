# First reference expression — DoubleNumbers

## Business BDD

```gherkin
Scenario: DoubleNumbers
  Given an array of numbers named numbers but no Observable
  When a consumer connects to the requested numeric sequence
  Then produce the array elements in their original order
  And emit twice the value of every accepted element
  And emit at most the first five results
  And complete at the fifth result or earlier on source exhaustion
```

Source adaptation, projection and lifetime are distinct intentions. The example is a curated normalization, not output from an implemented automatic translator.

## RIL

See [double-numbers.ril](double-numbers.ril).

## Derived intention core (proposed)

```text
source       0 → 1 | source.adapt | binding=numbers
projection   1 → 1 | VAL.Project  | fn=multiply(2)
prefix       1 → 1 | LIF.Take     | n=5, head
```

Dependencies: source → projection → prefix. Overall description topology: 0 → 1. The model must preserve original BDD evidence separately; the current RIM v0.1 schema cannot express this general record.

## Candidate realization

```ts
import { from, map, take } from 'rxjs';

const numbers$ = from(numbers).pipe(
  map(n => n * 2),
  take(5)
);
```

This is illustrative hand-written code. RIL has not generated or executed it. The array binding is supplied by the application. No new scheduler, sharing or consumer is introduced.

## Independent acceptance obligations

| Case | Supplied values | Expected next values | Lifecycle |
| --- | --- | --- | --- |
| Longer array | [1,2,3,4,5,6,7] | [2,4,6,8,10] | Complete at fifth; no later results |
| Short array | [3,4] | [6,8] | Complete on exhaustion |
| Empty array | [] | [] | Complete without next |
| Signed values | [-2,0,3] | [-4,0,6] | Complete on exhaustion |
| No connection | [1,2,3] | No observed notifications | No source execution until subscribed |
| Independent connections | [1,2,3,4,5,6] | [2,4,6,8,10] per unchanged input | Independent subscriptions; no implicit sharing |

A separately instrumented upstream stream or array-access observation should establish early release after the prefix; matching output arrays alone do not prove cancellation. Exercise source errors, projection failures and early downstream cancellation using an appropriate instrumented source/model in the verification stage. The chosen numeric projection and ordinary array do not expose all those behaviors by themselves.

All obligations are **not run** at this checkpoint. These tests are design evidence, not runtime results.

## Alternative expressions to review

```text
workflow EmptyPrefix {
    source array numbers;
    retain first 0;
}
```

This should complete upon connection without subscribing upstream, consistent with Formal Way's take(0) model. The grammar permits it; the positive-count-only RSG rule must be reconciled before the integration claims coverage.
