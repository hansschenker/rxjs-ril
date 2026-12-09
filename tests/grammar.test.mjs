import { test } from 'node:test';
import assert from 'node:assert/strict';
import { source, value, lifetime, workflow } from '../dist/src/index.js';

test('source-only workflow preserves the single source', () => {
  const input = source.array('numbers', [1, 2, 3]);
  const model = workflow('SourceOnly', input);
  assert.equal(model.kind, 'linear-workflow');
  assert.equal(model.name, 'SourceOnly');
  assert.equal(model.topology, '0 → 1');
  assert.deepEqual(model.intentions, [input.intention]);
  assert.deepEqual(model.bindings, [...input.bindings]);
});

test('DoubleNumbers composes intentions and bindings in the declared order', () => {
  const numbers = [1, 2, 3, 4, 5, 6, 7];
  const double = n => n * 2;
  const a = source.array('numbers', numbers);
  const p = value.project('double', double);
  const t = lifetime.take(5);
  const model = workflow('DoubleNumbers', a, p, t);
  assert.deepEqual(model.intentions, [a.intention, p.intention, t.intention]);
  assert.equal(model.bindings.length, 2);
  assert.equal(model.bindings[0], a.bindings[0]);
  assert.equal(model.bindings[1], p.bindings[0]);
  assert.equal(model.bindings[0].value, numbers);
  assert.equal(model.bindings[1].value, double);
  assert.deepEqual(JSON.parse(JSON.stringify(model.intentions)), model.intentions);
  assert.ok(Object.isFrozen(model));
  assert.ok(Object.isFrozen(model.intentions));
  assert.ok(Object.isFrozen(model.bindings));
  assert.equal(Object.isFrozen(numbers), false);
});

test('type-changing projections and repeated transformations retain their exact order', () => {
  const a = source.array('numbers', [1, 2]);
  const p = value.project('format', n => String(n));
  const q = value.project('length', s => s.length);
  const t = lifetime.take(2);
  const model = workflow('Changing', a, p, t, q, t, p);
  assert.deepEqual(model.intentions.map(i => i.kind), ['array-source', 'projection', 'take-prefix', 'projection', 'take-prefix', 'projection']);
  assert.deepEqual(model.bindings.map(b => b.ref), ['numbers', 'format', 'length', 'format']);
  assert.equal(model.bindings[1], model.bindings[3]);
});

test('composition does not read input elements, invoke projections or connect anything', () => {
  const values = [1];
  Object.defineProperty(values, '0', { get() { throw new Error('element read'); } });
  const fn = () => { throw new Error('projection called'); };
  const model = workflow('NoExecution', source.array('values', values), lifetime.take(0), value.project('fn', fn));
  assert.equal(model.intentions[1].parameterization.n, 0);
  assert.equal(model.bindings[0].value, values);
  assert.equal(model.bindings[1].value, fn);
});

test('runtime guards reject invalid name or node order for JavaScript callers', () => {
  const a = source.array('numbers', [1]);
  const p = value.project('double', n => n * 2);
  const t = lifetime.take(1);
  for (const name of ['', ' padded', 12, null]) assert.throws(() => workflow(name, a), TypeError);
  assert.throws(() => workflow('Missing'), /array source first/);
  assert.throws(() => workflow('Wrong', p), /array source first/);
  assert.throws(() => workflow('Wrong', null), /array source first/);
  assert.throws(() => workflow('Wrong', a, a), /Only projections/);
  assert.throws(() => workflow('Wrong', a, t, a), /Only projections/);
  assert.throws(() => workflow('Wrong', a, null), /Only projections/);
});

test('bounded structural sequences preserve cardinality, order and binding multiplicity', () => {
  const a = source.array('numbers', [1]);
  const p = value.project('identity', n => n);
  const t = lifetime.take(1);
  for (let length = 0; length <= 8; length++) {
    for (let mask = 0; mask < 2 ** length; mask++) {
      const steps = Array.from({ length }, (_, i) => mask & (1 << i) ? p : t);
      const model = workflow('Sequence', a, ...steps);
      assert.equal(model.topology, '0 → 1');
      assert.deepEqual(model.intentions, [a.intention, ...steps.map(s => s.intention)]);
      assert.deepEqual(model.bindings, [...a.bindings, ...steps.flatMap(s => s.bindings)]);
    }
  }
});
