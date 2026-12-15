import type { Observable } from "rxjs";
import { describePolicy, compileRecipe } from "rxjs-topology-policy";
import type { AuthoredRim, ImportedRim, BindingEnvironment, RimNode } from "./model.js";
import { loadRim, isAuthoredRim } from "./validate.js";

export const policyCompilerSource = Object.freeze({
  repository: "hansschenker/rxjs-topology-policy",
  commit: "ee19e524babefb0451f79b04ab3c65cea3c84c42",
  version: "0.6.0",
  rxjsVersion: "7.8.2"
} as const);

type Rim = AuthoredRim<unknown> | ImportedRim;
type Recipe = ReturnType<typeof describePolicy>;
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
type Operand = Readonly<{ kind: "binding"; ref: string }> | Readonly<{ kind: "count"; value: number }>;
export type RealizationStage = Readonly<{
  nodeId: string;
  dependsOn: readonly string[];
  kind: "producer" | "operator";
  caseId: "production/mode=adapt" | "project/form=function" | "gate/direction=take/position=head";
  // The pinned compiler describes a symbolic local recipe. The RIM binding
  // name is retained separately so no callable or array enters a plan.
  recipe: DeepReadonly<Recipe>;
  operands: Readonly<Record<string, Operand>>;
}>;
export type RealizationPlan = Readonly<{
  name: string;
  profile: "linear-workflow";
  compiler: typeof policyCompilerSource;
  stages: readonly RealizationStage[];
  outputNode: string;
}>;

const freezeRecipe = (recipe: Recipe): DeepReadonly<Recipe> => {
  Object.freeze(recipe.choices);
  Object.freeze(recipe.topologies);
  Object.values(recipe.operands).forEach(Object.freeze);
  Object.freeze(recipe.operands);
  return Object.freeze(recipe);
};
const stageFor = ({ id: nodeId, dependsOn, intention: i }: RimNode): RealizationStage => {
  const common = { nodeId, dependsOn };
  // describePolicy examines operand names only; placeholders are never
  // executed. Real runtime bindings are supplied exclusively at compilation.
  switch (i.kind) {
    case "array-source": return Object.freeze({ ...common, kind: "producer",
      caseId: "production/mode=adapt", recipe: freezeRecipe(describePolicy("production", { mode: "adapt" }, { input: undefined })),
      operands: Object.freeze({ input: Object.freeze({ kind: "binding", ref: i.parameterization.input.ref } as const) }) });
    case "projection": return Object.freeze({ ...common, kind: "operator",
      caseId: "project/form=function", recipe: freezeRecipe(describePolicy("project", { form: "function" }, { project: undefined })),
      operands: Object.freeze({ project: Object.freeze({ kind: "binding", ref: i.parameterization.fn.ref } as const) }) });
    case "take-prefix": return Object.freeze({ ...common, kind: "operator",
      caseId: "gate/direction=take/position=head", recipe: freezeRecipe(describePolicy("gate", { direction: "take", position: "head" }, { count: undefined })),
      operands: Object.freeze({ count: Object.freeze({ kind: "count", value: i.parameterization.n } as const) }) });
  }
};

const prepare = (rim: Rim) => {
  if (rim?.origin !== "typed-workflow" && rim?.origin !== "imported")
    throw new TypeError("Realization requires an authored or loaded RIM package.");
  if (rim.origin === "typed-workflow" && !isAuthoredRim(rim))
    throw new TypeError("Typed realization requires constructRim output; use loadRim for imported data.");
  // Validate the portable model and resolve binding shapes again; a JavaScript
  // caller cannot introduce additional stages or invalid counts via a cast.
  const { model, bindings } = loadRim(rim.model, rim.bindings);
  const plan: RealizationPlan = Object.freeze({ name: model.name, profile: model.profile,
    compiler: policyCompilerSource, stages: Object.freeze(model.nodes.map(stageFor)), outputNode: model.outputNode });
  return { plan, bindings };
};
export const describeRealization = (rim: Rim): RealizationPlan => prepare(rim).plan;

const bindStage = (stage: RealizationStage, env: BindingEnvironment): ReadonlyMap<string, unknown> => {
  const values = new Map<string, unknown>();
  for (const [role, operand] of Object.entries(stage.operands)) {
    if (operand.kind === "count") { values.set(role, operand.value); continue; }
    const binding = env.find(x => x.ref === operand.ref);
    if (!binding || (role === "input" ? binding.kind !== "array" : binding.kind !== "projection"))
      throw new TypeError(`Realization binding mismatch at ${stage.nodeId}: ${operand.ref}`);
    values.set(role, binding.value);
  }
  return values;
};

// Authored overload transports the output witness established by the RIL
// grammar and constructRim. Imported JSON can only yield unknown-valued output.
// Both share one checked implementation; no dynamic recipe is cast to T.
export function realize<T>(rim: AuthoredRim<T>): Observable<T>;
export function realize(rim: ImportedRim): Observable<unknown>;
export function realize(rim: Rim): Observable<unknown>;
export function realize(rim: Rim): Observable<unknown> {
  const { plan, bindings } = prepare(rim);
  let result: Observable<unknown> | undefined;
  for (const stage of plan.stages) {
    const compiled = compileRecipe(stage.recipe, bindStage(stage, bindings));
    if (compiled.kind !== stage.kind || compiled.caseId !== stage.caseId)
      throw new TypeError(`Unexpected adapter for ${stage.nodeId}: ${compiled.caseId} (${compiled.kind})`);
    if (compiled.kind === "producer") {
      if (result !== undefined) throw new TypeError("Unexpected second producer.");
      result = compiled.source;
    } else if (compiled.kind === "operator") {
      if (result === undefined) throw new TypeError("Operator has no producer.");
      result = result.pipe(compiled.apply);
    } else throw new TypeError("Unsupported adapter kind.");
  }
  if (result === undefined) throw new TypeError("Missing producer.");
  return result;
}
