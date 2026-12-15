import { describeRealization, realize } from "../src/index.js";
import { rim } from "./double-numbers.js";

const plan = describeRealization(rim);
console.log("Selected adapters:", plan.stages.map(stage => stage.caseId));
const numbers$ = realize(rim);
console.log("Observable description constructed — not connected.");
const observed: number[] = [];
const connection = numbers$.subscribe({
  next: value => observed.push(value),
  complete: () => console.log("Connected result:", observed)
});
console.log("Connection closed:", connection.closed);
