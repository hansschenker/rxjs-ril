import { source, value, lifetime, workflow } from "../src/index.js";

const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = (n: number) => n * 2;

export const production = source.array("numbers", numbers);
export const projection = value.project("double", double);
export const selection = lifetime.take(5);

export const intention = workflow("DoubleNumbers", production, projection, selection);

// The portable part of the composed intention; actual arrays and functions stay in bindings.
const { kind, name, topology, intentions } = intention;
console.log(JSON.stringify({ kind, name, topology, intentions }, null, 2));
