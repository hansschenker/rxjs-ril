import { source, value, lifetime } from "../src/index.js";
import type { TopologyName, FamilyId, StrategyOf, ParameterCategory, FamilyStrategy, ArraySource, Projection, Take, Intention } from "../src/index.js";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
const a = source.array("numbers", [1, 2, 3]);
const p = value.project("format", (n: number) => String(n));
const t = lifetime.take(5);
export type SourceType = Expect<Equal<typeof a, ArraySource<number>>>;
export type ProjectionType = Expect<Equal<typeof p, Projection<number, string>>>;
export type PrefixType = Expect<Equal<typeof t, Take>>;
export type Concurrency = Expect<Equal<StrategyOf<"CON">, "CON.Overlap" | "CON.Latest" | "CON.Queue" | "CON.Ignore">>;
export const valid: FamilyStrategy = { family: "VAL", strategy: "VAL.Project" };
export const records: readonly Intention[] = [a.intention, p.intention, t.intention];
// @ts-expect-error unknown topology
export const badTopology: TopologyName = "Loop";
// @ts-expect-error unknown family
export const badFamily: FamilyId = "CRE";
// @ts-expect-error unknown parameter category
export const badParameter: ParameterCategory = "duration";
// @ts-expect-error family and strategy must agree
export const badPair: FamilyStrategy = { family: "TIM", strategy: "CON.Latest" };
// @ts-expect-error array required
source.array("wrong", "abc");
// @ts-expect-error binding name required
source.array(42, [1]);
// @ts-expect-error function required
value.project("wrong", 2);
// @ts-expect-error count must be numeric
lifetime.take("5");
// @ts-expect-error incompatible input function type
export const wrongInput: Projection<string, string> = p;
// @ts-expect-error incompatible output type
export const wrongOutput: Projection<number, boolean> = p;
// @ts-expect-error readonly intention
p.intention.strategy = "VAL.Select";
// @ts-expect-error unsupported kind/strategy combination
export const wrongNode: Intention = { ...p.intention, strategy: "LIF.Take" };
