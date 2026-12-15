import { makeDefault, maxStages, limits, validateDraft, prepare, equalEvidence, formatEvent, numberText } from './engine';
import type { Draft, StageDraft, StageKind, Prepared } from './engine';
import type { Evidence, TraceEvent } from '../verification/linear-reference.mjs';
import type { Mode } from '../verification/observe-linear.mjs';
import type { RealizationStage } from '../dist/src/index.js';

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing UI element ' + id);
  return element as T;
};
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag); if (text !== undefined) element.textContent = text;
  if (className) element.className = className; return element;
};
const sourceInput = byId<HTMLTextAreaElement>('source');
const modeInput = byId<HTMLSelectElement>('mode');
const sourceErrorInput = byId<HTMLInputElement>('source-error');
const cancelInput = byId<HTMLInputElement>('cancel-after');
const stageList = byId('stages');
const connectButton = byId<HTMLButtonElement>('connect');
const downloadButton = byId<HTMLButtonElement>('download');
const addButton = byId<HTMLButtonElement>('add-stage');
const presetInput = byId<HTMLSelectElement>('preset');
let draft = makeDefault();
let nextId = 3;
let prepared: Prepared | null = null;
let observed: Evidence | null = null;
let connections = 0;
const kindLabels: Record<StageKind, string> = { add: 'Add', multiply: 'Multiply', 'throw-on': 'Throw on value', prefix: 'Retain prefix' };
const kindDefaults: Record<StageKind, string> = { add: '1', multiply: '2', 'throw-on': '2', prefix: '5' };
const presets = (key: string): Draft => {
  const base = makeDefault();
  switch (key) {
    case 'zero': return { ...base, stages: [{ id: 1, kind: 'throw-on', parameter: '1' }, { id: 2, kind: 'prefix', parameter: '0' }] };
    case 'projectionError': return { ...base, stages: [{ id: 1, kind: 'prefix', parameter: '3' }, { id: 2, kind: 'throw-on', parameter: '3' }] };
    case 'sourceError': return { ...base, sourceErrorAt: '2' };
    case 'cancel': return { ...base, cancelAfter: '2' };
    case 'sourceOnly': return { ...base, stages: [] };
    default: return base;
  }
};
const syncFields = () => {
  sourceInput.value = draft.input; modeInput.value = draft.mode;
  sourceErrorInput.value = draft.sourceErrorAt; cancelInput.value = draft.cancelAfter;
};
const clearPreset = () => { presetInput.value = 'custom'; };
const change = (patch: Partial<Draft>, structure = false) => {
  draft = { ...draft, ...patch }; clearPreset(); if (structure) renderStages(); refresh();
};
const changeStage = (id: number, patch: Partial<StageDraft>, structure = false) =>
  change({ stages: draft.stages.map(stage => stage.id === id ? { ...stage, ...patch } : stage) }, structure);
const stageButton = (label: string, title: string, disabled: boolean, action: () => void) => {
  const button = node('button', label, 'icon-button'); button.type = 'button'; button.title = title; button.setAttribute('aria-label', title);
  button.disabled = disabled; button.addEventListener('click', action); return button;
};
const reorder = (index: number, delta: number) => {
  const stages = [...draft.stages]; const from = stages[index], to = stages[index + delta];
  if (!from || !to) return;
  stages[index] = to; stages[index + delta] = from; change({ stages }, true);
};
const renderStages = () => {
  stageList.replaceChildren();
  byId('stage-count').textContent = draft.stages.length + ' / ' + maxStages;
  addButton.disabled = draft.stages.length >= maxStages;
  if (!draft.stages.length) stageList.append(node('p', 'No transformations — source only.', 'empty'));
  for (const [index, stage] of draft.stages.entries()) {
    const row = node('div', undefined, 'stage');
    const head = node('div', undefined, 'stage-top'); head.append(node('span', 'Stage ' + (index + 1), 'stage-id'));
    const actions = node('div', undefined, 'stage-actions');
    actions.append(stageButton('↑', 'Move stage ' + (index + 1) + ' up', index === 0, () => reorder(index, -1)),
      stageButton('↓', 'Move stage ' + (index + 1) + ' down', index === draft.stages.length - 1, () => reorder(index, 1)),
      stageButton('×', 'Remove stage ' + (index + 1), false, () => change({ stages: draft.stages.filter(x => x.id !== stage.id) }, true)));
    head.append(actions); row.append(head);
    const typeGroup = node('div'), typeLabel = node('label', 'Strategy');
    const type = node('select'); type.id = 'stage-kind-' + stage.id; typeLabel.htmlFor = type.id; type.setAttribute('aria-label', 'Stage ' + (index + 1) + ' strategy');
    for (const [kind, name] of Object.entries(kindLabels)) { const option = node('option', name); option.value = kind; type.append(option); }
    type.value = stage.kind;
    type.addEventListener('change', () => {
      const kind = type.value as StageKind;
      changeStage(stage.id, { kind, parameter: kindDefaults[kind] }, true);
      byId<HTMLSelectElement>('stage-kind-' + stage.id).focus();
    });
    typeGroup.append(typeLabel, type); row.append(typeGroup);
    const paramGroup = node('div'), paramLabel = node('label', stage.kind === 'prefix' ? 'Count' : 'Operand');
    const param = node('input'); param.id = 'stage-param-' + stage.id; paramLabel.htmlFor = param.id; param.type = 'text'; param.inputMode = 'numeric'; param.value = stage.parameter;
    const [min, max] = limits(stage.kind); param.title = 'Integer ' + min + ' to ' + max; param.setAttribute('aria-label', 'Stage ' + (index + 1) + ' ' + paramLabel.textContent);
    param.addEventListener('input', () => changeStage(stage.id, { parameter: param.value }));
    paramGroup.append(paramLabel, param); row.append(paramGroup); stageList.append(row);
  }
};
const setCode = (ril: string, rim: string, plan: string, rxjs: string) => {
  byId('ril-code').textContent = ril; byId('rim-code').textContent = rim;
  byId('plan-code').textContent = plan; byId('rxjs-code').textContent = rxjs;
};
const stageVisual = (stage: RealizationStage): HTMLElement => {
  const isSource = stage.caseId === 'production/mode=adapt', isProject = stage.caseId === 'project/form=function';
  const op = isSource ? 'from' : isProject ? 'map' : 'take';
  const tile = node('div', undefined, 'node ' + (isSource ? '' : isProject ? 'project' : 'prefix'));
  tile.append(node('small', stage.nodeId + ' · ' + (isSource ? 'Production' : isProject ? 'Projection' : 'Lifetime')), node('strong', op));
  const operand = Object.values(stage.operands)[0];
  tile.append(node('div', operand?.kind === 'binding' ? operand.ref : operand?.kind === 'count' ? String(operand.value) : '', 'node-param'));
  return tile;
};
const renderPipeline = () => {
  const pipeline = byId('pipeline'); pipeline.replaceChildren();
  if (!prepared) { pipeline.append(node('span', 'Resolve validation issues to construct the workflow.', 'empty')); return; }
  prepared.candidate.plan.stages.forEach((stage, i) => {
    if (i) pipeline.append(node('span', '→', 'arrow')); pipeline.append(stageVisual(stage));
  });
  pipeline.append(node('span', '→', 'arrow'));
  const sink = node('div', undefined, 'node'); sink.append(node('small', 'Output'), node('strong', prepared.candidate.rim.origin === 'imported' ? 'unknown*' : 'number*')); pipeline.append(sink);
};
const sameEvent = (a: TraceEvent | undefined, b: TraceEvent | undefined) =>
  !!a && !!b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
const renderEvidence = (prefix: 'expected' | 'observed', evidence: Evidence | null) => {
  const values = byId(prefix + '-values'), metrics = byId(prefix + '-metrics');
  values.replaceChildren(); metrics.replaceChildren();
  if (!evidence) { values.append(node('span', prefix === 'observed' ? 'Not connected' : 'No valid prediction', 'empty')); return; }
  const nexts = evidence.events.filter(event => event[0] === 'next');
  for (const e of nexts) if (e[0] === 'next') values.append(node('span', numberText(e[1]), 'value-chip'));
  if (!nexts.length) values.append(node('span', 'No next values', 'empty'));
  const terminal = evidence.events.at(-1)?.[0];
  const pairs = [
    ['Lifecycle', terminal === 'cancel' ? 'Cancelled' : terminal === 'error' ? 'Error' : terminal === 'complete' ? 'Completed' : 'No terminal'],
    ['Connection', evidence.closed ? 'Closed' : 'Open'],
    ['Source reads', String(evidence.events.filter(e => e[0] === 'read').length)],
    ['Projection calls', String(evidence.events.filter(e => e[0] === 'project').length)],
    ['Array traversal', evidence.enteredSource ? 'Entered' : 'Not entered']
  ];
  for (const [label, val] of pairs) { const metric = node('div', undefined, 'metric'); metric.append(node('span', label), node('strong', val)); metrics.append(metric); }
};
const renderVerification = () => {
  const expected = prepared?.expected ?? null;
  const verdict = byId('verdict'); verdict.replaceChildren(node('span', undefined, 'status-dot'));
  const match = !!expected && !!observed && equalEvidence(expected, observed);
  verdict.className = 'verdict' + (observed ? match ? ' pass' : ' fail' : '');
  verdict.append(node('strong', observed ? match ? 'Verified — behavior matches the specification' : 'Mismatch — inspect the evidence' : expected ? 'Awaiting connection' : 'Invalid intention'));
  renderEvidence('expected', expected); renderEvidence('observed', observed);
  const body = byId('trace-body'); body.replaceChildren();
  const count = Math.max(expected?.events.length ?? 0, observed?.events.length ?? 0);
  byId('trace-count').textContent = count ? count + ' events' : '';
  if (!count) { const row = node('tr'), cell = node('td', 'No valid trace.'); cell.colSpan = 4; row.append(cell); body.append(row); }
  for (let i = 0; i < count; i++) {
    const e = expected?.events[i], a = observed?.events[i], same = sameEvent(e, a);
    const row = node('tr'); row.append(node('td', String(i + 1)), node('td', e ? formatEvent(e) : '—', 'event'), node('td', a ? formatEvent(a) : '—', 'event'), node('td', observed ? same ? '✓' : '✕' : '—', observed ? same ? 'match' : 'mismatch' : '')); body.append(row);
  }
};
const diagnostic = (issues: readonly string[]) => {
  const target = byId('diagnostic'); target.replaceChildren(); target.className = 'diagnostic' + (issues.length ? ' invalid' : '');
  target.append(node('strong', issues.length ? 'Intention is not valid' : 'Valid intention · ready to connect'));
  if (issues.length) { const ul = node('ul'); for (const issue of issues) ul.append(node('li', issue)); target.append(ul); }
};
const refresh = () => {
  prepared = null; observed = null; connections = 0;
  const validation = validateDraft(draft);
  let issues: readonly string[] = validation.ok ? [] : validation.issues;
  if (validation.ok) {
    try { prepared = prepare(validation.scenario, draft.mode); }
    catch (err) { issues = [err instanceof Error ? err.message : String(err)]; }
  }
  diagnostic(issues); connectButton.disabled = !prepared; downloadButton.disabled = !prepared;
  byId('connection-status').textContent = 'Not connected · no execution';
  if (prepared) {
    setCode(prepared.ril, JSON.stringify(prepared.candidate.rim.model, null, 2), JSON.stringify(prepared.candidate.plan, null, 2), prepared.rxjs);
    byId('representation-note').textContent = (draft.mode === 'imported' ? 'Imported RIM: Observable<unknown> (no static output witness).' : 'Authored RIM: Observable<number> (statically checked tuple).') +
      ' Displayed code is descriptive, never evaluated. Fault/cancel controls are observation probes.';
  } else { setCode('// No valid intention', '// No valid RIM', '// No valid plan', '// No candidate'); byId('representation-note').textContent = 'Resolve diagnostics before connecting or exporting.'; }
  renderPipeline(); renderVerification();
};
sourceInput.addEventListener('input', () => change({ input: sourceInput.value }));
modeInput.addEventListener('change', () => change({ mode: modeInput.value as Mode }));
sourceErrorInput.addEventListener('input', () => change({ sourceErrorAt: sourceErrorInput.value }));
cancelInput.addEventListener('input', () => change({ cancelAfter: cancelInput.value }));
presetInput.addEventListener('change', () => {
  if (presetInput.value === 'custom') return;
  draft = presets(presetInput.value); nextId = 3; syncFields();
  if (draft.sourceErrorAt || draft.cancelAfter) byId<HTMLDetailsElement>('test-controls').open = true;
  renderStages(); refresh();
});
addButton.addEventListener('click', () => {
  if (draft.stages.length >= maxStages) return;
  const id = nextId++; change({ stages: [...draft.stages, { id, kind: 'prefix', parameter: '5' }] }, true);
  byId<HTMLSelectElement>('stage-kind-' + id).focus();
});
connectButton.addEventListener('click', () => {
  if (!prepared) return;
  try {
    observed = prepared.candidate.connect().evidence; connections++;
    byId('connection-status').textContent = 'Connection ' + connections + ' · ' + (observed.closed ? 'closed' : 'open') + ' · explicit subscription';
    renderVerification();
  } catch (error) {
    observed = null; renderVerification(); const verdict = byId('verdict'); verdict.className = 'verdict fail';
    verdict.textContent = 'Observation failed: ' + (error instanceof Error ? error.message : String(error));
  }
});
downloadButton.addEventListener('click', () => {
  if (!prepared) return;
  const blob = new Blob([JSON.stringify(prepared.candidate.rim.model, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = node('a'); link.href = url; link.download = 'playground.rim.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
const tabs = ['ril', 'rim', 'plan', 'rxjs'];
const selectTab = (id: string, focus = false) => {
  for (const tab of tabs) { const control = byId<HTMLButtonElement>('tab-' + tab); const active = id === tab;
    control.setAttribute('aria-selected', String(active)); control.tabIndex = active ? 0 : -1; byId('pane-' + tab).hidden = !active; if (active && focus) control.focus();
  }
};
tabs.forEach((tab, index) => {
  const control = byId('tab-' + tab); control.addEventListener('click', () => selectTab(tab));
  control.addEventListener('keydown', event => {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
    if (next >= 0) { event.preventDefault(); selectTab(tabs[next]!, true); }
  });
});
if (location.protocol === 'file:') byId('guide-link').hidden = true;
syncFields(); renderStages(); refresh();
