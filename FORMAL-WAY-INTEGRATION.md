# Adopting the RxJS Formal Way

**Decision accepted by Hans Schenker, 7 December 2026.** This document preserves our agreed architecture analysis, not an implementation of the integration.

## What to adopt — and what to leave alone

| Concept | Decision | Why |
| --- | --- | --- |
| Canonical semantic model | Adopt | Keep specifications and generated views aligned. |
| State Transition + Action Policy | Adopt | Separate next state from ordered notification and resource actions. |
| Business functions separated from reactive mechanics | Adopt | Symbolic function bindings; the stream machinery does not need domain logic. |
| Explicit connection ownership | Adopt | Distinguish description, independent execution, shared execution, and cancellation. |
| Independent runtime evidence | Adopt | A generated implementation must not define its own acceptance criterion. |
| Compositional pipeline semantics | Reuse at verification stage | Lift existing operator models and preserve both notification and cancellation paths. |
| LTL temporal contracts | Introduce when needed | Express global freshness, safety, progress and termination requirements. |
| TLA+ generation | Defer | Not a prerequisite for the first useful Embedded DSL slice. |
| Full dependent-type formalization | Defer | Typed representations and explicit semantic validation are sufficient to start. |

Do not expose automata theory as a prerequisite for writing the first RIL expressions. Formal machinery stays behind the user-facing language. The existing Formal Way remains an authoritative scoped reference, not code to duplicate in RIL.

## Existing foundations reviewed

The [Formal Way README](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/README.md) records completion of its 113-export pipeable catalogue on 20 November 2026, 1,845 named tests, 27,168 Session 23 comparison executions and 1,300 committed projections (1,297 ordinary and three specialized). These are reported results at that checkpoint, not freshly rerun results. The 113-export rxjs/operators inventory differs from the Vocabulary's union of 114 pipeable names. Reconcile coverage before claiming correspondence.

### Construction versus behavior

```text
Construction: typed RIL constructors → RIM → legal recipe → candidate RxJS expression
Semantics:    configured operator → M = (S, S₀, Z, A, T, G)
Verification: intended obligations + scoped model + actual RxJS observations
```

The six-component model has state space, initial state, input alphabet, action alphabet, transition function and action function:

```text
T : S × Z → S
G : S × Z → A*
```

These are the same pre-event-state projections of a combined reaction. Arbitrary payloads and retained state make the reference models extended symbolic transducers, not necessarily finite automata.

### Example: lifetime.take(5)

The embedded RIL expression denotes a prefix bound, not a request to return an array or to wait for successful source completion. The candidate take(5) has successful value-shape T* → T[0..5].

The [take model](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/operators/take.md) specifies forwarding, successful completion at the limit, early source completion, error propagation and cancellation without synthetic completion. Zero count completes without connecting upstream. Its scope is nonnegative safe-integer counts and atomic non-reentrant observations.

The [map model](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/operators/map.md) separates invocation from callback outcomes. A successful projection forwards one value, including an Observable as a value; a thrown callback errors and releases the source. Map introduces no scheduling or sharing. The model excludes arbitrary reentrancy and throwing observers/finalizers.

## Compositional pipeline semantics

Reuse the approach in [M03 — Compositional Pipeline Semantics](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/docs/M03-COMPOSITIONAL-PIPELINES.md).

```text
S_pipeline = S₁ × S₂ × ... × Sₙ

notifications: source → operator → operator → observer
connection/cancellation: source ← operator ← operator ← observer
```

The existing kernel lifts local models with liftOperator, interprets forward notifications and reverse lifecycle actions with stepPipeline, and uses synchronous closure to reach stable product states. explorePipeline can enumerate bounded reachable states and return counterexamples to invariants. Timer, callback and inner-source actions remain explicit environment effects.

A witness pipeline is source → take(2) → take(1) → observer. The first next passes forward, and downstream take(1) completion propagates cancellation back to release the source.

This kernel is a bounded non-reentrant profile, not an arbitrary RxJS runtime verifier. It does not automatically solve finite abstraction, arbitrary callback/timer/inner effects, exact reentrant semantics or scheduler equivalence. A construction that lies outside the modeled scope must be reported as unsupported or inconclusive, not certified.

Read the [formal method](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/docs/FORMAL-METHOD.md), [composition and ownership](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/docs/COMPOSITION-AND-OWNERSHIP.md), and [LTL temporal contracts](https://github.com/hansschenker/rxjs-formal-way/blob/9034dadb805bf0a6e45801e05f2d83cf7290eca3/docs/LTL-TEMPORAL-CONTRACTS.md).

## Verification architecture

1. Derive independent business acceptance obligations from the original requirement; BDD is optional. Do not derive them solely from the realization.
2. Check TypeScript static constraints and validate runtime RIM records and bindings.
3. Resolve compatible construction rules and implementation candidates.
4. Bind the selected configuration to a versioned Formal Way model if covered.
5. Compare model predictions and independent native RxJS notifications, callback outcomes and resource lifetimes.
6. Preserve evidence, assumptions and counterexamples; report gaps explicitly.

RIL validation, local model conformance, bounded composition exploration, and independent business acceptance are separate evidence categories. None alone proves universal behavior.

## Research boundary

The first Embedded DSL profile contains source adaptation, value projection and prefix retention. The three typed constructors and linear typed composition grammar are implemented at RIL-01/02; RIL-03 implements the versioned linear RIM and its semantic/binding validation, with the canonical structural contract in rxjs-rim. RIL-04 implements native realization; RIL-05 implements a scoped test-only independent trace reference, native observations, and reuse of two exact generated Formal Way traces. See [RIL-05](docs/RIL-05.md) for scope, rule coverage and evidence. Direct M03 kernel execution and general graph/temporal verification remain future work. The original 7 December design decision did not modify other repositories.
