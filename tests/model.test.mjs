import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { source, value, lifetime, workflow, constructRim, parseRim, loadRim } from '../dist/src/index.js';

const fixture = JSON.parse(readFileSync(new URL('../examples/double-numbers.rim.json', import.meta.url), 'utf8'));
const numbers = [1, 2, 3, 4, 5, 6, 7];
const double = n => n * 2;
const make = () => constructRim(workflow('DoubleNumbers', source.array('numbers', numbers), value.project('double', double), lifetime.take(5)));
const copy = () => JSON.parse(JSON.stringify(fixture));

test('DoubleNumbers matches the checked-in portable reference fixture', () => {
  const r = make();
  assert.deepEqual(r.model, fixture);
  assert.deepEqual(r.model.nodes.map(n => [n.id, n.dependsOn]), [['n1', []], ['n2', ['n1']], ['n3', ['n2']]]);
  assert.equal(r.model.outputNode, 'n3');
  assert.equal(r.origin, 'typed-workflow');
  assert.equal(Object.hasOwn(r, '_outputType'), false);
  assert.equal(r.bindings[0].value, numbers);
  assert.equal(r.bindings[1].value, double);
  assert.deepEqual(r.model.bindings, [{ ref: 'numbers', kind: 'array' }, { ref: 'double', kind: 'projection' }]);
  assert.equal(JSON.stringify(r.model).includes('switchMap'), false);
  assert.equal(Object.isFrozen(numbers), false);
});

test('JSON round-trip and external load do not fabricate a typed workflow', () => {
  const r = make();
  const serialized = JSON.stringify(r.model);
  const parsed = parseRim(JSON.parse(serialized));
  const loaded = loadRim(JSON.parse(serialized), r.bindings);
  assert.deepEqual(parsed, r.model);
  assert.deepEqual(loaded.model, r.model);
  assert.equal(loaded.origin, 'imported');
  assert.equal(loaded.bindings[0].value, numbers);
  assert.equal(loaded.bindings[1].value, double);
  assert.notEqual(parsed, r.model);
  assert.equal(Object.hasOwn(loaded, '_outputType'), false);
});

test('metadata is rebuilt and frozen, without freezing caller-owned operands', () => {
  const r = make();
  const raw = copy();
  const parsed = parseRim(raw);
  const check = v => {
    if (typeof v === 'object' && v !== null) {
      assert.ok(Object.isFrozen(v));
      Object.values(v).forEach(check);
    }
  };
  check(parsed);
  assert.ok(Object.isFrozen(r));
  assert.ok(Object.isFrozen(r.bindings));
  assert.ok(r.bindings.every(Object.isFrozen));
  raw.nodes[1].intention.parameterization.fn.ref = 'changed';
  raw.name = 'different';
  assert.deepEqual(parsed, fixture);
  assert.equal(Object.isFrozen(numbers), false);
  assert.equal(Object.isFrozen(double), false);
});

test('source-only, zero-count and repeated transformations form valid models', () => {
  const a = source.array('numbers', numbers);
  const p = value.project('double', double);
  const r = constructRim(workflow('Only', a));
  assert.equal(r.model.outputNode, 'n1');
  assert.deepEqual(r.model.nodes[0].dependsOn, []);
  assert.equal(r.bindings.length, 1);
  const many = constructRim(workflow('Many', a, p, lifetime.take(0), p, p));
  assert.equal(many.model.nodes.length, 5);
  assert.equal(many.model.outputNode, 'n5');
  assert.equal(many.model.nodes[2].intention.parameterization.n, 0);
  assert.equal(many.model.bindings.length, 2);
  assert.equal(many.bindings.length, 2);
  assert.equal(many.bindings[1].value, double);
});

test('unsupported models and invalid structural/dependency/parameter records are rejected', () => {
  const changes = [
    m => { m.schemaVersion = '0.1.0'; }, m => { m.profile = 'concurrency'; },
    m => { m.rxjsVersion = '8.0.0'; }, m => { m.topology = '1 → 1'; },
    m => { m.provenance.vocabularyCommit = 'other'; }, m => { m.name = ' '; },
    m => { m.provenance.authoring = ''; }, m => { m.extra = true; },
    m => { delete m.nodes; }, m => { m.nodes = []; },
    m => { m.nodes[0].dependsOn = ['n3']; }, m => { m.nodes[1].id = 'n1'; },
    m => { m.nodes[1].dependsOn = []; }, m => { m.nodes[1].dependsOn = ['missing']; },
    m => { m.nodes[1].dependsOn = ['n2']; }, m => { m.nodes[1].dependsOn = ['n3']; },
    m => { m.nodes[2].dependsOn = ['n1']; }, m => { m.nodes[2].dependsOn = ['n1', 'n2']; },
    m => { m.outputNode = 'n2'; }, m => { m.nodes.reverse(); },
    m => { m.nodes[1].intention = m.nodes[0].intention; }, m => { m.nodes[0].intention = m.nodes[1].intention; },
    m => { m.nodes[1].intention.kind = 'flatten'; }, m => { m.nodes[1].intention.strategy = 'CON.Latest'; },
    m => { m.nodes[1].intention.family = 'TIM'; }, m => { m.nodes[0].intention.boundaryPolicy = 'source.promise'; },
    m => { m.nodes[1].intention.cardinality = 'N → 1'; }, m => { m.nodes[2].intention.position = 'tail'; },
    m => { m.nodes[1].intention.parameterization.fn.kind = 'function'; }, m => { m.nodes[1].intention.parameterization.fn.ref = ''; },
    m => { m.nodes[1].intention.parameterization.fn.ref = 'numbers'; },
    m => { m.nodes[1].intention.implementation = 'map'; }, m => { m.nodes[2].intention.parameterization.n = -1; },
    m => { m.nodes[2].intention.parameterization.n = 1.5; }, m => { m.nodes[2].intention.parameterization.n = NaN; },
    m => { m.nodes[2].intention.parameterization.n = Infinity; }, m => { m.nodes[2].intention.parameterization.n = Number.MAX_SAFE_INTEGER + 1; },
    m => { m.nodes[2].intention.parameterization.n = '5'; }, m => { m.bindings.pop(); },
    m => { m.bindings.push(m.bindings[0]); }, m => { m.bindings[1].kind = 'array'; },
    m => { m.bindings.push({ ref: 'unused', kind: 'array' }); }, m => { m.nodes[1].intention.parameterization.fn.ref = 'missing'; }
  ];
  for (const change of changes) {
    const raw = copy();
    change(raw);
    assert.throws(() => parseRim(raw), TypeError, change.toString());
  }
  for (const raw of [null, [], {}, 'model', undefined]) assert.throws(() => parseRim(raw), TypeError);
});

test('external authoring and custom IDs are supported without invented BDD clauses', () => {
  const raw = copy();
  raw.provenance.authoring = 'external editor';
  raw.nodes[0].id = 'input';
  raw.nodes[1].dependsOn = ['input'];
  assert.deepEqual(parseRim(raw), raw);
  assert.equal(Object.hasOwn(parseRim(raw), 'business'), false);
});

test('environment resolution validates missing, extra, wrong-kind and wrong-shape bindings', () => {
  const r = make();
  const a = r.bindings[0], p = r.bindings[1];
  for (const env of [[], [a], [p], [a, p, { kind: 'array', ref: 'extra', value: [] }],
    [a, { ...p, kind: 'array' }], [a, { ...p, value: 5 }], [{ ...a, value: 'abc' }, p],
    [a, { ...p, ref: 'unresolved' }], [a, null], [a, { ...p, extra: true }], null]) {
    assert.throws(() => loadRim(r.model, env), TypeError);
  }
  const ordered = loadRim(r.model, [p, a, p, a]);
  assert.deepEqual(ordered.bindings, [a, p]);
});

test('repeated binding identity is allowed; conflicting binding kinds or values are rejected', () => {
  const a = source.array('numbers', numbers);
  const p = value.project('double', double);
  const same = value.project('double', double);
  const r = constructRim(workflow('Repeat', a, p, same));
  assert.equal(r.bindings.length, 2);
  assert.throws(() => constructRim(workflow('Conflict', a, p, value.project('double', n => n * 3))), /conflicting values/);
  assert.throws(() => constructRim(workflow('Conflict', a, value.project('numbers', double))), /Conflicting binding kind/);
  assert.throws(() => loadRim(r.model, [...r.bindings, { ...r.bindings[0], value: [...numbers] }]), /conflicting values/);
  assert.throws(() => loadRim(r.model, [...r.bindings, { ...r.bindings[1], value: n => n * 2 }]), /conflicting values/);
});

test('construction and import never invoke domain functions or read array elements', () => {
  const input = [1];
  Object.defineProperty(input, '0', { get() { throw Error('array element read'); } });
  const fn = () => { throw Error('projection invoked'); };
  const r = constructRim(workflow('Lazy', source.array('input', input), value.project('fn', fn), lifetime.take(0)));
  const loaded = loadRim(JSON.parse(JSON.stringify(r.model)), r.bindings);
  assert.equal(loaded.bindings[0].value, input);
  assert.equal(loaded.bindings[1].value, fn);
});

test('all projection/prefix patterns through length eight round-trip with exact dependencies', () => {
  const a = source.array('numbers', numbers);
  const p = value.project('double', double);
  const t = lifetime.take(1);
  for (let length = 0; length <= 8; length++) {
    for (let mask = 0; mask < 2 ** length; mask++) {
      const steps = Array.from({ length }, (_, i) => mask & (1 << i) ? p : t);
      const r = constructRim(workflow('Sequence', a, ...steps));
      assert.deepEqual(r.model.nodes.map(n => n.intention), [a.intention, ...steps.map(s => s.intention)]);
      assert.deepEqual(r.model.nodes.map(n => n.dependsOn), [[], ...steps.map((_, i) => [`n${i + 1}`])]);
      assert.equal(r.model.outputNode, `n${length + 1}`);
      assert.deepEqual(loadRim(JSON.parse(JSON.stringify(r.model)), r.bindings).model, r.model);
    }
  }
});
