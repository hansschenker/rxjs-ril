import { source, value, lifetime } from "../src/index.js";

const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;

export const production = source.array("numbers", numbers);
export const projection = value.project("double", double);
export const selection = lifetime.take(5);

// Three independent intentions, not yet a composed workflow or an Observable.
console.log(JSON.stringify([production.intention, projection.intention, selection.intention], null, 2));
