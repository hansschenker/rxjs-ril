# The construction path

RIL is a typed, embedded domain-specific language. RxJS is a DSL for reactive computation. They serve different roles: RIL expresses a semantic intention, while RxJS realizes the validated description.

| Responsibility | Representation |
| --- | --- |
| Express | RIL TypeScript constructors |
| Quote / represent | Portable RIM plus external runtime bindings |
| Normalize / select | Validated topology, strategy, parameterization and symbolic policy plan |
| Translate | Pinned Topology and Policy compiler produces native RxJS descriptions |
| Connect | Explicit subscription |
| Verify | Independently predicted vs observed trace |

Wadler's four-step architectural recipe inspires the first four roles; explicit policy metadata, lifecycle ownership, portable binding separation and independent behavioral verification are our own architectural decisions.

## DoubleNumbers

```ts
const intention = workflow(
  'Playground',
  source.array('xs', [1, 2, 3, 4, 5, 6, 7]),
  value.project('p0', (x: number) => x * 2),
  lifetime.take(5)
);
const rim = constructRim(intention);
const plan = describeRealization(rim);
const result$ = realize(rim);
```

Nothing traverses the array or invokes the projection until connection. The UI uses the real constructors, RIM validator, plan descriptor and native realization, not interpreted displayed code. The authored path uses statically checked calls at each of seven supported chain lengths. The imported path serializes the model and reloads it with its original external bindings, and does not regain the erased static output type.

The three semantic adapter mappings are:

| Intention | Native operation |
| --- | --- |
| source.adapt | from |
| VAL.Project | map |
| LIF.Take (head) | take |

Use the RIM export to inspect the symbolic document. Runtime functions, input values and fault/cancellation controls are not bundled into it. The user must supply a binding environment when loading it elsewhere.

## Launch locally

```sh
npm install --ignore-scripts
npm run playground
```

Build the standalone app with `npm run build:artifact`. Build the guide and Playground together with `npm run build:site`. The generated site is rooted at `/rxjs-ril/` for repository Pages deployment; no hosting activation is implied.
