# RIL — Architectural role

## The critical transition

The hardest problem in the Agent is recognizing reactive meaning in business language, not remembering which operator has which name. Business BDD may contain multiple intentions, unknown policies, and implicit assumptions. EBNF can constrain the representation of interpreted meaning; it cannot infer that meaning from prose by itself.

| Layer | Responsibility | Project |
| --- | --- | --- |
| Business BDD | Human requirements and expected behavior | rxjs-bdd |
| Semantic interpretation | Normalize facts, trace them to clauses, identify missing decisions | rxjs-semantic-grammar |
| RIL | Concrete syntax for formal reactive intentions | rxjs-ril |
| RIM | Structured semantic representation, dependencies and trace | rxjs-rim |
| Knowledge Graph | Candidate realization evidence | rxjs-semantic-topology |
| Construction grammar and algebra | Legal typed recipe combinations and conditional composition laws | rxjs-topology-policy |
| Execution | Connect the resulting description | RxJS 7.8.2 |
| Formal semantics | Scoped local behavior and composition model | rxjs-formal-way |
| Verification | Independent acceptance obligations and runtime evidence | rxjs-agent / rxjs-formal-way |

## One semantic model, many projections

Adopt the guiding principle of RxJS Formal Way: one semantic model, many projections; independent runtime evidence.

RIL is the textual representation of the *expressible portion* of the intention model. RIM also records original clause references, unresolved decisions, constraints and test obligations. Such metadata is not currently expressible in the proposed RIL syntax. Preserve it separately rather than discard it.

```text
RIL text  ← generate / parse →  RIL AST
                                  ↓ semantic analysis
                      RIM intention core + trace metadata
                                  ↓ constrained candidate derivation
                      Typed construction + RxJS description
                                  ↓ connection
                      Actual execution observations
```

The parser answers whether the text is legal. The semantic validator resolves bindings and types, checks constraints, and distinguishes composition shape from execution topology. A candidate constructor must separately check compatibility with the existing Topology and Policy Grammar and Knowledge Graph.

### Two complementary paths

A business author may supply BDD and review the Agent's proposed RIL. A technical author may write RIL directly. Both paths use the same formal validator. When originating in business BDD, the Agent must retain evidence of which clauses justify the normalized intentions. The existing RSG fact normalizer can contribute to this mapping. We have not yet implemented a BDD-to-RIL translator.

Do not request a topology or operator name from a user when the intention already determines it. Where the intention is incomplete (for example, sharing without retention or connection choices), return a partial model and ask for the missing business decision.

## Local versus global topology

One workflow can contain several reactive intentions. The first example combines a 0 → 1 source boundary and two 1 → 1 transformations. Its external description has no Observable input ports and one output Observable. Values in the array do not count as Observable ports.

Distribution's 1 → N denotes shared execution among consumers, not necessarily multiple returned Observable descriptions. Higher-order streams, auxiliary control inputs and ownership require separate semantic rules. The first grammar is intentionally linear.

## Construction versus execution

RIM captures intended structure and behavior. The Formal Way specifies the behavior of configured realizations, scoped by version, types, scheduling, connection ownership and environment assumptions. A syntactically valid, well-typed expression does not prove the desired behavior.

Business acceptance obligations must also come from the original requirement, independently of the generated implementation. Otherwise the implementation would be used to define its own correctness.

## Scope boundary

The present checkpoint contains an EBNF proposal, one worked reference, and the integration plan. It is not a complete parser, compiler, language server or universal verification system. RIM v0.1 is limited to concurrency examples; the projection in this repository is an intention-core proposal, not a claim of schema conformance.
