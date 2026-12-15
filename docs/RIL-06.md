# RIL-06 — Interactive Playground

**15 December 2026 · RIL 0.2.6 · RIM v0.2.0 linear-workflow · RxJS 7.8.2**

Hans Schenker with OpenAI ChatGPT (GPT-6.2 Sol), co-author of the Playground architecture, functional TypeScript implementation, interface, guide and verification.

## Objective

Make the verified initial construction slice inspectable and interactive, without introducing a second compiler, evaluating arbitrary code, or extending RIM prematurely. The Playground is a framework-free TypeScript/DOM application built with Vite. A separate VitePress study guide explains the architecture and evidence.

```mermaid
flowchart TD
  U["Structured intention builder"] --> V["Validate bounded scenario"]
  V --> C["Actual typed RIL constructors"]
  C --> R["Authored RIM or portable JSON round trip"]
  R --> P["Inspect plan / pinned policy adapters"]
  P --> X["Lazy native RxJS description"]
  V --> E["Independent RIL-05 prediction"]
  X --> S["Explicit Connect"]
  S --> O["Native observed evidence"]
  E --> G["Compare complete traces"]
  O --> G
```

## 1. Interactive workflow

1. Select DoubleNumbers, zero prefix, projection failure, source failure, cancellation or source-only preset.
2. Edit JSON input values; add, choose, parameterize, reorder or remove transformations.
3. Inspect the actual typed expression, portable RIM, symbolic realization plan and equivalent RxJS candidate. Export the exact current portable RIM as JSON before or after connection.
4. Choose authored or JSON-imported representation. The latter uses reversed external bindings to demonstrate resolution by reference and retains unknown output type.
5. Connect explicitly. Compare predicted versus observed next values, completion/error/cancellation, closed connection, array traversal, ordered source access and projection calls.
6. Connect again to the same description to observe independent execution; editing reconstructs the description and clears old observations.

The default reference emits 2, 4, 6, 8 and 10, completes at the fifth value, and leaves the remaining two array elements unread. Inspect the 16-event trace. Zero prefix, errors and cancellation can all be verified as successful conformance when the expected behavior matches.

## 2. Architectural choices

### Bounded structured builder; no code execution from text

The editor accepts JSON arrays of at most 16 integers from -10 to 10, up to seven transformations, small integer add/multiply/throw-on-value projections, safe nonnegative integer prefix limits, source error index and cancel-after-next controls. These limits follow the numeric scenario test profile in RIL-05. Invalid entries fail closed: no plan, no export and no connection. The source/stage operands and generated expression are displayed as text. No eval, Function constructor, dynamic user code or API key is involved.

Dynamic editing creates an array of transformation nodes, whereas RIL-02 statically checks known finite tuples. The Playground dispatches zero through seven actual tuple lengths through checked TypeScript calls to workflow and constructRim. All supported transformations preserve the numeric type. This is a deliberate bounded bridge; no dynamic cast to AuthoredRim<number> or relaxation of the grammar. The JSON round trip uses loadRim and does not invent an authored witness.

The realization plan is the actual plan returned by describeRealization. The source and projection bindings remain outside portable JSON. The displayed RxJS candidate projects the selected realization cases; it is descriptive code, not the code being evaluated. Execution uses the compiled native description. Fault probes and cancellation are observation controls outside the RIM model; the code views omit the probe instrumentation and explicitly identify this boundary.

### Independent behavioral evidence

Reuse the RIL-05 finite reference and observation harness. The harness was made browser-compatible by removing its Node-only assertions and accepting an optional checked composer; the previous test default remains unchanged. The browser exposes the actual prepared RIM/plan and compares evidence using ordered events and Object.is (including signed zero). It does not call the reference to construct runtime callbacks.

There is no hidden connection, sharing or scheduling. The current source is synchronous and each connection closes before the event handler returns. A persistent Disconnect control would be misleading in this profile. Optional cancel-after-next performs actual synchronous unsubscription with the previously established Subscriber mechanism; it does not emit synthetic completion. Array-access/closed evidence remains a specific traversal proxy rather than general source resource teardown proof.

### Packaging

- `playground/`: native DOM, functional TypeScript, separate HTML/CSS; Vite 6.4.6.
- `guide/`: VitePress 1.6.4 guide, configured for repository Pages base /rxjs-ril/. The guide opens the actual standalone app with a full-document navigation.
- `dist/site/`: assembled guide and app, with .nojekyll and app notices. Ready for static hosting; this milestone does not change repository Pages settings or publish a site.
- `dist/ril-playground.html`: offline HTML built from the same production JS/CSS; bundled dependency notices; no CDN or external runtime request. Open locally in a current browser.
- `tests/playground.browser.mjs`: seven real-browser tests, using playwright-core 1.62.1 and Chromium.
- CI builds the static site and offline HTML, runs browser acceptance and uploads built artifacts. Core runtime suite remains separate from browser tests.

```sh
npm install --ignore-scripts
npm run check
npm run playground
npm run build:site
npm run build:artifact
# Use an available Chromium/Chrome, or install via playwright-core.
CHROME_PATH=/path/to/chrome npm run test:playground
```

The standalone file is a generated delivery artifact, not a second editable program. VitePress uses the normal guide runtime; the Playground itself is framework-free.

## 3. Acceptance gate

| Acceptance obligation | Evidence |
| --- | --- |
| Regression and type safety | Existing strict types/declarations and 39 core tests; separate strict Playground typecheck |
| Production build | Vite JS/CSS, VitePress guide, assembled static output, offline HTML |
| Guide navigation | Browser test checks full-document link to actual app |
| Initial explicit connection | Browser test checks no observed events before Connect and identical repeat execution |
| Configurable chain, valid and invalid inputs | Browser tests edit count, reject invalid/unsafe count, invalid JSON, empty input, add/reorder/remove, seven-stage limit |
| Runtime faults/lifetime | Browser tests zero prefix, source and projection errors, consumer cancellation; both representation paths |
| Export | Browser test reads downloaded JSON and compares current RIM; no actual bindings/probes serialized |
| Trace fidelity | Browser tests exact event count, matching rows and signed-zero values |
| Portable output / responsive | Browser test opens offline file at 390px width, checks no HTTP requests or horizontal overflow, connects and verifies |

Local Node 24.24.0, TypeScript 5.8.3, RxJS 7.8.2 and pinned local policy materialization from RIL-04: **39/39 core tests passed**; Playground strict typecheck, Vite 6.4.6 production build, VitePress 1.6.4 guide, assembly and offline export passed. A local DOM-emulation smoke (linkedom with native select setter shim solely in the smoke harness) exercised actual bundled default connection, edit invalidation, zero traversal, invalid count and cancellation successfully. This is not Chromium or a rendered visual check: the local Chromium wrapper points to an unavailable executable. The seven real-browser acceptance tests are configured in GitHub Actions; report their status for the actual published commit rather than inferring browser success from the local build.

## 4. Scope and further work

Completing the initial RIL path does not complete the general Construction Engine. RIL-06 supports only the bounded numeric linear profile already verified. No arbitrary user callbacks, external binding import UI, free-text interpretation, time-sensitive operators, game tick/state coordination, higher-order workflows or sharing policies have been added. The Snake example illustrates a richer future profile. Extend vocabulary, grammar, RIM, realization and independent evidence together rather than expanding the UI first.

**Intuition → Specification → Construction → Verification.**
