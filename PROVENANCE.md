# Versioned foundations

The initial design builds on the following repositories and snapshots, rather than reimplementing them. RxJS target version: 7.8.2.

| Project | Pinned revision | Role |
| --- | --- | --- |
| [rxjs-bdd](https://github.com/hansschenker/rxjs-bdd/tree/2ff68e4b9c9c7266fd5e8a55cdb1f4939f43b42a) | 2ff68e4 | Optional business requirements and independent expectations |
| [rxjs-vocabulary](https://github.com/hansschenker/rxjs-vocabulary/tree/b3bf982dd375bf14e684d2f0c6307a3de7bcb695) | b3bf982 | Canonical four vocabularies |
| [rxjs-semantic-grammar](https://github.com/hansschenker/rxjs-semantic-grammar/tree/2b1787721373cf61a11d38eb7b23d2d4b38f0f2a) | 2b17877 | Semantic fact inference |
| [rxjs-rim](https://github.com/hansschenker/rxjs-rim/tree/c510892e113dabd3c521b573a69e9e39d7e45dd8) | c510892 | Intention model, reference cases and Explorer |
| [rxjs-semantic-topology](https://github.com/hansschenker/rxjs-semantic-topology/tree/39930c3eaf4335890c5404d6af717c7f13671049) | 39930c3 | Connected knowledge and candidate rules |
| [rxjs-topology-policy](https://github.com/hansschenker/rxjs-topology-policy/tree/ee19e524babefb0451f79b04ab3c65cea3c84c42) | ee19e52 | Typed recipe grammar and composition algebra |
| [rxjs-formal-way](https://github.com/hansschenker/rxjs-formal-way/tree/9034dadb805bf0a6e45801e05f2d83cf7290eca3) | 9034dad | Formal behavior, ownership and verification |
| [rxjs-construction-engine (formerly rxjs-agent)](https://github.com/hansschenker/rxjs-construction-engine/tree/06e27df49e2c6c7dbfb887f2956c516eb2151e2b) | 06e27df | Integrated research roadmap |

The branch-head revisions were retrieved on 7 December 2026. Formal Way's documented acceptance counts refer to its earlier recorded checkpoints, not fresh execution in RIL. These references are architectural provenance unless explicitly adopted as a pinned dependency. RIL-04 installs the pinned Topology and Policy package listed above.

## RIL-01 registry reuse

The literal identifiers in `src/vocabulary.ts` match all four arrays of the Construction Engine's [M01 canonical registry](https://github.com/hansschenker/rxjs-construction-engine/blob/1ef6b9ac78d4d1a1d969c4dfec9662870b248674/packages/semantic-vocabulary/src/canonical.ts). The registry itself identifies the pinned canonical Vocabulary revision above. A read-only comparison during authoring verified all identifiers in their original order. The local runtime tests check counts, uniqueness and family memberships. This is a pinned snapshot, not a second authoritative vocabulary. The extra source.adapt boundary policy is not a new canonical family.

## RIL-03 model contract

The canonical [RIM v0.2.0 linear-workflow profile](https://github.com/hansschenker/rxjs-rim/tree/70bef22a2fbfa2f6aba8565669f21e73be13f461) was established on 9 December 2026. RIL's `spec/linear-workflow.schema.json` and `examples/double-numbers.rim.json` are exact byte-for-byte snapshots of its schema and reference example. Their Git blob IDs are recorded in [RIL-03 evidence](docs/RIL-03.md). The older c510892 concurrency reference remains independently versioned and unchanged. The RIL semantic validator supplements the structural schema; it does not claim to validate arbitrary runtime value types.

## RIL-04 realization contract

The pinned [Topology and Policy compiler](https://github.com/hansschenker/rxjs-topology-policy/tree/ee19e524babefb0451f79b04ab3c65cea3c84c42) v0.6.0 and RxJS 7.8.2 are the only realization dependencies. `package.json` pins the repository commit and native RxJS version. Local checks used the exact runtime and declaration files materialized at the pinned revision; see [RIL-04](docs/RIL-04.md) for blob evidence and the Git-install verification limitation. No second compiler or new vocabulary was created.

## RIL-05 behavioral verification

The independent reference uses the named map/take rules at the pinned Formal Way revision and reuses two byte-matched generated trace snapshots ([blob evidence](docs/RIL-05.md)). They are external regression witnesses. The finite reference and separate observation harness belong to RIL's test suite, not to the canonical Formal Way runtime. This milestone adds only test dependencies: fast-check 3.23.2 with pure-rand 6.1.0 pinned for reproducibility.

## RIL-06 Playground

The Playground reuses the pinned native adapter and RIL-05 predictor/observer without changing the canonical RIM. The new browser tooling is Vite 6.4.6, VitePress 1.6.4 and playwright-core 1.62.1, with a browser-compatible observation bridge and bounded typed tuple composition. The offline HTML is generated from the production app bundle; see [RIL-06](docs/RIL-06.md).
