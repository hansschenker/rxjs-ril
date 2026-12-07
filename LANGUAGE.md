# RIL 0.1 — Proposed syntax and semantic contract

## Language design

RIL is a small declarative DSL. It expresses reactive constructions rather than operator names. EBNF defines its concrete syntax; it is not the language itself.

```text
workflow DoubleNumbers {
    source array numbers;
    project each multiply 2;
    retain first 5;
}
```

The [EBNF](spec/ril.ebnf) defines one named workflow, exactly one array source, zero or more projections or prefix selections, and mandatory statement delimiters. The workflow yields an Observable description; a terminal consumer is intentionally absent from this first slice.

### Lexical conventions

- Keywords are case-sensitive and reserved. Identifiers are ASCII letters or underscore followed by letters, digits or underscores, and must not be RIL keywords.
- Whitespace (space, tab, CR, LF) is ignored between tokens but is not part of identifiers or numeric literals. Adjacent word tokens must be lexically distinguishable (e.g. `sourcearray` is an identifier, not two keywords). No comments are defined in this version.
- Numeric literals are decimal integers, with an optional leading minus for multiplication factors. No decimal fraction, exponent, plus sign or leading-zero spelling is accepted. The only zero spelling is `0` (not `-0`).
- Counts are nonnegative integers; multiplication factors are signed integers. Both must fit the JavaScript safe-integer range. Zero count is allowed because take(0) has a well-defined initial completion behavior. The current RSG reference rule uses positive counts, so zero requires explicit reconciliation before integration.
- The complete input must be consumed. Unknown syntax or additional statements are errors, not ignored extensions.

These are proposed restrictions for the first language profile, not limitations of RxJS itself.

## Semantic validation beyond EBNF

| Construct | Validation |
| --- | --- |
| workflow | Unique name within the compilation environment |
| source array | Binding exists; its declared type is a numeric array; values are provided externally |
| project each multiply | Input is a numeric Observable; factor is a safe integer |
| retain first | Input is an Observable; count is a nonnegative safe integer |
| sequence | Predecessor output types are assignable to successor input types |
| result | No implicit connection, sharing or additional scheduler |

TypeScript types do not validate arbitrary external data at runtime. A binding environment must either guarantee its declarations or explicitly validate external values. Numeric semantics are ordinary JavaScript number multiplication, not exact integer arithmetic; overflow, NaN and other numeric edge behavior require separately specified constraints if relevant. RIL does not execute arbitrary embedded JavaScript.

A source adaptation uses the canonical boundary policy `source.adapt`; Production is not silently added as a twelfth pipeable policy family.

## Proposed model projection

| Statement | Intention core | Existing legal grammar case |
| --- | --- | --- |
| source array numbers; | Production; 0 → 1; source.adapt; binding numbers | production/mode=adapt |
| project each multiply 2; | Transformation; 1 → 1; VAL.Project; fn multiply(2) | project/form=function |
| retain first 5; | Transformation; 1 → 1; LIF.Take; n=5, prefix | gate/direction=take/position=head |

Grammar-case identifiers reference existing constructive knowledge. Operators are not terminals of the RIL language.

## Round-trip targets

For a valid supported AST A and its canonical generator:

```text
parse(print(A)) ≡ A
```

For the supported, representable RIM intention core C:

```text
analyze(parse(generate(C)), bindings) ≡ C
```

Equivalence means equality of normalized structure, not whitespace or original prose. Source spans, BDD provenance, runtime obligations and unresolved choices must be retained in a sidecar or extended syntax; they cannot round-trip through this minimal language alone. Generating a RIL expression from an unresolved model is not valid unless the missing decisions are explicitly represented or resolved.

## Evolution

Add only demonstrated constructions, with precise syntax, model mapping, legal recipe evidence, constraints, and independent behavioral obligations. Combination, distribution, consumption, dynamic expansion, flattening and timing will receive their own carefully scoped grammar extensions. No implementation of these extensions is claimed.
