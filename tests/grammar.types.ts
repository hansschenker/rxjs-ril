import { source, value, lifetime, workflow } from "../src/index.js";
import type { Workflow, WorkflowOutput, Transformation } from "../src/index.js";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
const numbers = source.array("numbers", [1, 2, 3]);
const double = value.project("double", (n: number) => n * 2);
const format = value.project("format", (n: number) => String(n));
const length = value.project("length", (s: string) => s.length);
const take = lifetime.take(5);
const identity = value.project("acceptUnknown", (x: unknown) => String(x));
const mixed = source.array("mixed", [1, "a"]);
const maybe = value.project("maybe", (x: number): number | string => x > 0 ? x : String(x));
const a = workflow("SourceOnly", numbers);
const b = workflow("DoubleNumbers", numbers, double, take);
const c = workflow("Changing", numbers, format, take, length, take);
const d = workflow("Text", numbers, format, take);
const e = workflow("Repeated", numbers, take, double, double, take);
const f = workflow("WideInput", numbers, identity);
const g = workflow("Union", mixed, identity, take);
const h = workflow("UnionOutput", numbers, maybe, take);
const i = workflow("TupleSpread", numbers, ...([double, format, take] as const));
const j = workflow("Zero", numbers, lifetime.take(0), format);
export type SourceOnly = Expect<Equal<typeof a, Workflow<number>>>;
export type Double = Expect<Equal<WorkflowOutput<typeof b>, number>>;
export type Changing = Expect<Equal<WorkflowOutput<typeof c>, number>>;
export type Text = Expect<Equal<WorkflowOutput<typeof d>, string>>;
export type Repeated = Expect<Equal<WorkflowOutput<typeof e>, number>>;
export type WideInput = Expect<Equal<WorkflowOutput<typeof f>, string>>;
export type Union = Expect<Equal<WorkflowOutput<typeof g>, string>>;
export type UnionOutput = Expect<Equal<WorkflowOutput<typeof h>, string | number>>;
export type TupleSpread = Expect<Equal<WorkflowOutput<typeof i>, string>>;
export type Zero = Expect<Equal<WorkflowOutput<typeof j>, string>>;

// @ts-expect-error source is mandatory
workflow("Missing");
// @ts-expect-error transformation cannot be first
workflow("First", double);
// @ts-expect-error no second source
workflow("Second", numbers, numbers);
// @ts-expect-error no source after a transformation
workflow("LateSource", numbers, take, numbers);
// @ts-expect-error string projection cannot consume numbers
workflow("WrongFirst", numbers, length);
// @ts-expect-error prefix preserves string, not number
workflow("WrongLater", numbers, format, take, double);
// @ts-expect-error cannot project only one member of source union
workflow("UnionInput", mixed, double);
// @ts-expect-error cannot project only one member of prior output union
workflow("UnionOutputWrong", numbers, maybe, double);
const dynamic: readonly Transformation[] = [double];
// @ts-expect-error dynamic array has no statically proven port chain
workflow("Dynamic", numbers, ...dynamic);
const ambiguous = Math.random() > 0.5 ? double : length;
// @ts-expect-error one possible branch expects strings
workflow("Ambiguous", numbers, ambiguous);
// @ts-expect-error output type must not be reassigned
const wrong: Workflow<boolean> = d;
// @ts-expect-error readonly sequence
b.intentions.push(double.intention);
const branch = Math.random() > 0.5 ? format : take;
const branchOk = workflow("Branch", numbers, branch, identity);
export type BranchOutput = Expect<Equal<WorkflowOutput<typeof branchOk>, string>>;
const branchOnly = workflow("BranchOnly", numbers, branch);
export type BranchOnly = Expect<Equal<WorkflowOutput<typeof branchOnly>, number | string>>;
// @ts-expect-error a possible branch emits strings
workflow("WrongBranchTail", numbers, branch, double);
const alternativeSource = Math.random() > 0.5 ? numbers : source.array("strings", ["a"]);
const unionSource = workflow("UnionSource", alternativeSource, identity);
export type UnionSource = Expect<Equal<WorkflowOutput<typeof unionSource>, string>>;
// @ts-expect-error a possible source emits strings
workflow("WrongUnionSource", alternativeSource, double);
const optionalSteps: readonly [typeof double?] = [];
// @ts-expect-error optional tuples lack a single verified sequence shape
workflow("Optional", numbers, ...optionalSteps);
