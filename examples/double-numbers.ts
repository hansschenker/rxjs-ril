import { source, value, lifetime, workflow, constructRim, type Workflow, type AuthoredRim } from "../src/index.js";

const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;

export const production = source.array("numbers", numbers);
export const projection = value.project("double", double);
export const selection = lifetime.take(5);
export const intention: Workflow<number> = workflow("DoubleNumbers", production, projection, selection);
export const rim: AuthoredRim<number> = constructRim(intention);

// Only the portable model is serialized. Actual values and closures remain in bindings.
console.log(JSON.stringify(rim.model, null, 2));
