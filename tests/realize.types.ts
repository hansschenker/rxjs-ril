import type { Observable } from "rxjs";
import { source, value, lifetime, workflow, constructRim, loadRim, parseRim, realize, describeRealization } from "../src/index.js";
import type { AuthoredRim, Workflow } from "../src/index.js";

type Equal<A,B> = (<T>()=>T extends A?1:2) extends (<T>()=>T extends B?1:2)?true:false;
type Expect<T extends true> = T;
const numbers = source.array("numbers", [1,2,3]);
const format = value.project("format", (x: number) => String(x));
const authored = constructRim(workflow("Format", numbers, format, lifetime.take(2)));
const imported = loadRim(authored.model, authored.bindings);
const a = realize(authored);
const b = realize(imported);
const c = realize(constructRim(workflow("Mixed", source.array("mixed", [1,"a"]))));
const d = realize(constructRim(workflow("Change", numbers, format, value.project("length", (s: string)=>s.length))));
const e = realize(constructRim(workflow("TakeZero", numbers, lifetime.take(0), format)));
export type Authored = Expect<Equal<typeof a, Observable<string>>>;
export type Imported = Expect<Equal<typeof b, Observable<unknown>>>;
export type Mixed = Expect<Equal<typeof c, Observable<number | string>>>;
export type Changed = Expect<Equal<typeof d, Observable<number>>>;
export type Zero = Expect<Equal<typeof e, Observable<string>>>;
const plan = describeRealization(authored);
// @ts-expect-error portable model alone has no runtime bindings
realize(parseRim(authored.model));
// @ts-expect-error imported data cannot acquire a user-chosen static type
realize<string>(imported);
// @ts-expect-error unknown output is not a trusted string output
const unsafe: Observable<string> = b;
// @ts-expect-error typed workflow output differs
const wrong: Observable<number> = a;
// @ts-expect-error a plan is not a RIM package
realize(plan);
// @ts-expect-error structural object cannot mint a typed AuthoredRim witness
const forged: AuthoredRim<string> = { origin: "typed-workflow", model: authored.model, bindings: authored.bindings };
// @ts-expect-error a workflow cannot be forged from structural fields
const forgedWorkflow: Workflow<number> = { kind: "linear-workflow", name: "forged", topology: "0 → 1", intentions: [numbers.intention], bindings: numbers.bindings };

// @ts-expect-error plan recipes expose readonly metadata
plan.stages[0]!.recipe.family = "project";
