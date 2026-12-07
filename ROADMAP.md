# RIL roadmap — small verified steps

RIL is a component of the Agent's M03 interpretation work and a bridge toward M04/M05 construction. These checkpoints do not replace the Agent roadmap or the unrelated M03 of Formal Way.

| Checkpoint | Goal | State |
| --- | --- | --- |
| RIL-00 | Save architecture, agreed Formal Way decisions, first EBNF and example | Design recorded |
| RIL-01 | Implement tokenizer/parser for the exact grammar; source locations and diagnostic errors | Planned |
| RIL-02 | Validate binding types, operands, ordered dependencies; normalize into an intention-core model | Planned |
| RIL-03 | Generate canonical RIL and verify AST/model round trips, preserving trace sidecar | Planned |
| RIL-04 | Reconcile RSG and RIM schemas, query existing constructive grammar and Knowledge Graph | Planned |
| RIL-05 | Generate one candidate RxJS description and independently verify the first reference cases | Planned |
| RIL-06 | Add next constructions incrementally with explicit policy choices and tests | Planned |

## Acceptance for the first parser milestone

- Parse the committed reference expression without relying on RxJS operator names.
- Accept legal whitespace, zero count, signed factors and repeated valid transformations.
- Reject missing source, malformed delimiters, unknown statements, keyword identifiers, malformed numeric tokens and trailing garbage.
- Report syntax errors with source locations.
- Keep syntax checks distinct from semantic constraints such as safe-integer bounds and binding resolution.
- Run without invoking any domain functions or opening any Observable connections.

The grammar and fixtures are the source of parser tests, not a claim that the parser already exists.

## Acceptance for integration

Maintain traceability to the original BDD, distinguish local from external topology, retain incomplete decisions, validate legal recipe references, and preserve the current versioned RIM contracts. Resolve the zero-count domain difference in RSG. Verify notifications and subscription lifetime separately, with explicit environment assumptions. Start with the simplest witness before introducing arbitrary graph composition, sharing, timing or higher-order cancellation.
