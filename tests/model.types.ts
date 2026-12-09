import { source, value, lifetime, workflow, constructRim, loadRim, parseRim } from "../src/index.js";
import type { AuthoredRim, ImportedRim, RimModel, RimOutput } from "../src/index.js";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
const numbers = source.array("numbers", [1, 2, 3]);
const format = value.project("format", (n: number) => String(n));
const a = constructRim(workflow("Numbers", numbers));
const b = constructRim(workflow("Format", numbers, format, lifetime.take(5)));
const c = constructRim(workflow("Length", numbers, format, value.project("length", (s: string) => s.length)));
const d = constructRim(workflow("Union", source.array("mixed", [1, "a"]), lifetime.take(0)));
const loaded = loadRim(b.model, b.bindings);
const model = parseRim(b.model);
export type NumberRim = Expect<Equal<RimOutput<typeof a>, number>>;
export type StringRim = Expect<Equal<RimOutput<typeof b>, string>>;
export type ChangedRim = Expect<Equal<RimOutput<typeof c>, number>>;
export type UnionRim = Expect<Equal<RimOutput<typeof d>, number | string>>;
export type Import = Expect<Equal<typeof loaded, ImportedRim>>;
export type Parsed = Expect<Equal<typeof model, RimModel>>;
// @ts-expect-error importing data does not recover trusted static value types
const wrong: AuthoredRim<string> = loaded;
// @ts-expect-error parseRim returns portable data, not a typed authored package
export type WrongType = RimOutput<typeof model>;
// @ts-expect-error cannot choose an arbitrary output type on import
loadRim<number>(b.model, b.bindings);
// @ts-expect-error incompatible inferred output
const wrongOutput: AuthoredRim<number> = b;
// @ts-expect-error immutable nodes
model.nodes.push(model.nodes[0]);
// @ts-expect-error one node is not a workflow
constructRim(numbers);
// @ts-expect-error portable JSON is not a workflow
constructRim(model);
