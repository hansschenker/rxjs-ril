import type { ArraySource, Projection, Take, AuthoredRim, ImportedRim, RealizationPlan } from '../dist/src/index.js';
import type { Scenario, Evidence, TraceEvent } from './linear-reference.mjs';
export type Mode = 'authored' | 'imported';
export type NumericTransformation = Projection<number, number> | Take;
export type Composer = (source: ArraySource<number>, stages: readonly NumericTransformation[]) => AuthoredRim<number>;
export function buildObservedWorkflow(scenario: Scenario, mode?: Mode, clock?: () => number, compose?: Composer): {
  rim: AuthoredRim<number> | ImportedRim;
  plan: RealizationPlan;
  connect: () => { evidence: Evidence; frames: readonly number[] };
  observedEvents: () => readonly TraceEvent[];
};
