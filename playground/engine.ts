import { constructRim, workflow } from '../dist/src/index.js';
import type { ArraySource, AuthoredRim, RealizationPlan } from '../dist/src/index.js';
import { buildObservedWorkflow } from '../verification/observe-linear.mjs';
import type { Mode, NumericTransformation } from '../verification/observe-linear.mjs';
import { predictLinearTrace } from '../verification/linear-reference.mjs';
import type { Stage, Scenario, Evidence, TraceEvent } from '../verification/linear-reference.mjs';

export type StageKind = Stage['kind'];
export type StageDraft = Readonly<{ id: number; kind: StageKind; parameter: string }>;
export type Draft = Readonly<{
  input: string; stages: readonly StageDraft[]; mode: Mode; sourceErrorAt: string; cancelAfter: string
}>;
export type Validation = { ok: true; scenario: Scenario } | { ok: false; issues: readonly string[] };
export const maxStages = 7;
export const makeDefault = (): Draft => ({
  input: '[1, 2, 3, 4, 5, 6, 7]', stages: [
    { id: 1, kind: 'multiply', parameter: '2' }, { id: 2, kind: 'prefix', parameter: '5' }
  ], mode: 'authored', sourceErrorAt: '', cancelAfter: ''
});
const integer = (raw: string, min: number, max: number): number | undefined => {
  if (!/^-?\d+$/.test(raw.trim())) return undefined;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : undefined;
};
export const limits = (kind: StageKind): readonly [number, number] =>
  kind === 'prefix' ? [0, Number.MAX_SAFE_INTEGER] : kind === 'multiply' ? [-3, 3] : [-10, 10];
export const validateDraft = (draft: Draft): Validation => {
  const issues: string[] = [];
  let inputs: number[] = [];
  try {
    const parsed: unknown = JSON.parse(draft.input);
    if (!Array.isArray(parsed) || parsed.length > 16 || parsed.some(x => typeof x !== 'number' || !Number.isInteger(x) || x < -10 || x > 10))
      issues.push('Source must be a JSON array of up to 16 integers from −10 to 10.');
    else inputs = parsed;
  } catch { issues.push('Source is not valid JSON. Use an array such as [1, 2, 3].'); }
  if (draft.stages.length > maxStages) issues.push('Use at most seven stages.');
  const stages: Stage[] = [];
  for (const [index, stage] of draft.stages.entries()) {
    const [min, max] = limits(stage.kind);
    const parameter = integer(stage.parameter, min, max);
    if (parameter === undefined) {
      issues.push('Stage ' + (index + 1) + ': enter an integer from ' + min + ' to ' + max + '.');
      continue;
    }
    stages.push(stage.kind === 'prefix' ? { kind: 'prefix', count: Math.max(0, parameter) } : { kind: stage.kind, operand: parameter });
  }
  const optional = (raw: string, min: number, max: number, label: string): number | null => {
    if (!raw.trim()) return null;
    const result = integer(raw, min, max);
    if (result === undefined) { issues.push(label + ': enter an integer from ' + min + ' to ' + max + ', or leave blank.'); return null; }
    return result;
  };
  const sourceErrorAt = optional(draft.sourceErrorAt, 0, 16, 'Source error index');
  const cancelAfter = optional(draft.cancelAfter, 1, 17, 'Cancel after next');
  return issues.length ? { ok: false, issues } : { ok: true, scenario: { inputs, stages, sourceErrorAt, cancelAfter } };
};

// Runtime editing yields an array, not a statically proven variadic tuple.
// Dispatch the seven supported lengths through actual typed RIL calls. This
// preserves the real authored witness rather than asserting a dynamic tuple.
const compose = (first: ArraySource<number>, steps: readonly NumericTransformation[]): AuthoredRim<number> => {
  const [a, b, c, d, e, f, g, overflow] = steps;
  if (overflow) throw new RangeError('At most seven stages.');
  if (!a) return constructRim(workflow('Playground', first));
  if (!b) return constructRim(workflow('Playground', first, a));
  if (!c) return constructRim(workflow('Playground', first, a, b));
  if (!d) return constructRim(workflow('Playground', first, a, b, c));
  if (!e) return constructRim(workflow('Playground', first, a, b, c, d));
  if (!f) return constructRim(workflow('Playground', first, a, b, c, d, e));
  if (!g) return constructRim(workflow('Playground', first, a, b, c, d, e, f));
  return constructRim(workflow('Playground', first, a, b, c, d, e, f, g));
};
export const numberText = (num: number): string => Object.is(num, -0) ? '-0' : String(num);
const callbackText = (stage: Exclude<Stage, { kind: 'prefix' }>, index: number): string => {
  const operand = numberText(stage.operand);
  if (stage.kind === 'throw-on') return '(x: number) => {\n  if (x === ' + operand + ') throw new Error("stage:' + index + '");\n  return x;\n}';
  return '(x: number) => x ' + (stage.kind === 'add' ? '+' : '*') + ' (' + operand + ')';
};
export const expressionFor = (scenario: Scenario): string => {
  const lines = scenario.stages.map((stage, i) => stage.kind === 'prefix'
    ? '  lifetime.take(' + stage.count + ')'
    : '  value.project("p' + i + '", ' + callbackText(stage, i).replaceAll('\n', '\n  ') + ')');
  return 'const intention = workflow(\n  "Playground",\n  source.array("xs", [' +
    scenario.inputs.map(numberText).join(', ') + '])' + (lines.length ? ',\n' + lines.join(',\n') : '') +
    '\n);\nconst rim = constructRim(intention);';
};
export const rxjsFor = (plan: RealizationPlan, scenario: Scenario): string => {
  const callbacks = scenario.stages.flatMap((stage, index) => stage.kind === 'prefix' ? [] : ['const p' + index + ' = ' + callbackText(stage, index) + ';']);
  const parts = plan.stages.slice(1).map(stage => {
    if (stage.caseId === 'project/form=function' && stage.operands.project?.kind === 'binding') return '  map(' + stage.operands.project.ref + ')';
    if (stage.caseId === 'gate/direction=take/position=head' && stage.operands.count?.kind === 'count') return '  take(' + stage.operands.count.value + ')';
    throw new Error('Unsupported inspected case: ' + stage.caseId);
  });
  return 'const xs = [' + scenario.inputs.map(numberText).join(', ') + '];\n' + (callbacks.length ? callbacks.join('\n') + '\n' : '') +
    'const result$ = from(xs)' + (parts.length ? '.pipe(\n' + parts.join(',\n') + '\n)' : '') + ';\n// Connect explicitly: result$.subscribe(...)';
};
export const prepare = (scenario: Scenario, mode: Mode) => {
  const candidate = buildObservedWorkflow(scenario, mode, () => 0, compose);
  const expected = predictLinearTrace(scenario);
  const ril = expressionFor(scenario) + (mode === 'imported' ? '\nconst imported = loadRim(\n  JSON.parse(JSON.stringify(rim.model)),\n  [...rim.bindings].reverse()\n);' : '');
  return { candidate, expected, ril, rxjs: rxjsFor(candidate.plan, scenario) };
};
export type Prepared = ReturnType<typeof prepare>;
export const equalEvidence = (a: Evidence, b: Evidence): boolean =>
  a.closed === b.closed && a.enteredSource === b.enteredSource && a.events.length === b.events.length &&
  a.events.every((event, i) => {
    const other = b.events[i];
    return !!other && event.length === other.length && event.every((item, j) => Object.is(item, other[j]));
  });
export const formatEvent = (event: TraceEvent): string => {
  switch (event[0]) {
    case 'read': return 'read [' + event[1] + ']';
    case 'project': return 'stage ' + (event[1] + 1) + ' → project(' + numberText(event[2]) + ')';
    case 'next': return 'next(' + numberText(event[1]) + ')';
    case 'error': return 'error(' + event[1] + ')';
    case 'complete': return 'complete()';
    case 'cancel': return 'unsubscribe()';
  }
};
