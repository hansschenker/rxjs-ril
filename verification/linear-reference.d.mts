// Browser declarations for the bounded numeric scenario subset of the
// existing RIL-05 test reference. The JS fixture also handles string witnesses.
export type Stage =
  | Readonly<{ kind: 'prefix'; count: number }>
  | Readonly<{ kind: 'add' | 'multiply' | 'throw-on'; operand: number }>;
export type Scenario = Readonly<{
  inputs: readonly number[];
  stages: readonly Stage[];
  sourceErrorAt: number | null;
  cancelAfter: number | null;
}>;
export type TraceEvent =
  | readonly ['read', number]
  | readonly ['project', number, number]
  | readonly ['next', number]
  | readonly ['error', string]
  | readonly ['complete']
  | readonly ['cancel'];
export type Evidence = Readonly<{
  events: readonly TraceEvent[];
  enteredSource: boolean;
  closed: boolean;
}>;
export function predictLinearTrace(scenario: Scenario): Evidence;
