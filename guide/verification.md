# Independent verification

Construction and verification are two different paths. The reference model predicts an ordered trace from the scenario specification. The observation harness uses real RIL/RIM construction and actual RxJS notifications. The predictor imports neither RIL nor RxJS.

## What to inspect

| Evidence | Meaning |
| --- | --- |
| read | Access to an instrumented array element |
| project | Invocation of a domain function |
| next | Actual delivered value |
| complete | Successful terminal notification |
| error | Original error identity |
| unsubscribe | Explicit consumer cancellation |
| Closed | Downstream connection state |

A zero prefix completes without entering native array traversal. A short source completes after its available values. A failure on the final admitted value can replace completion with error; cancelling on delivery suppresses later completion. The probe measures array traversal and the closed connection, not external or general resource teardown.

Use Connection & fault controls to simulate a source-read error, select JSON-imported RIM, or cancel after a selected number of next notifications. The source is synchronous, so there is no interval during which a live Disconnect button would be useful. Cancel-after-next performs actual synchronous unsubscription.

## Acceptance

The RIL-05 default suite includes 1,000 generated scenarios and four native connections per scenario. Both authored and imported paths are connected twice. Two pinned Formal Way generated traces are reused. The RIL-06 browser tests exercise controls, production bundles, RIM JSON export and independent evidence on a real Chromium engine.

The Playground limits inputs to up to 16 integers in [-10,10], up to seven stages, multiply factors [-3,3], add/failure operands [-10,10], and nonnegative safe-integer prefix counts. This is the bounded numeric scenario profile used by the reference. The displayed source-code views are never evaluated. Negative and unsafe values in count fields fail validation.

No higher-order workflows, time operators, sharing, arbitrary callbacks, free-text interpretation, general proof or Snake Game tick coordination is implemented by this profile. RIL-06 makes the established slice inspectable instead of broadening it prematurely.
