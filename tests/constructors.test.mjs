import { test } from 'node:test';
import assert from 'node:assert/strict';
import { source, value, lifetime, topologies, families, strategies, parameterCategories, isStrategyOf } from '../dist/src/index.js';

test('canonical vocabulary counts, uniqueness and family relationships', () => {
  for (const [xs, n] of [[topologies, 10], [families, 11], [strategies, 55], [parameterCategories, 15]]) {
    assert.equal(xs.length, n);
    assert.equal(new Set(xs).size, n);
    assert.ok(Object.isFrozen(xs));
  }
  const expected = [7, 4, 7, 5, 3, 2, 5, 2, 6, 7, 7];
  for (const [i, family] of families.entries()) {
    assert.equal(strategies.filter(s => isStrategyOf(family, s)).length, expected[i]);
  }
  assert.equal(isStrategyOf('VAL', 'LIF.Take'), false);
  assert.equal(isStrategyOf('CON', 'CON.Unknown'), false);
});

test('three independently inspectable, portable intention records', () => {
  const numbers = [1, 2, 3];
  const double = n => n * 2;
  const a = source.array('numbers', numbers);
  const p = value.project('double', double);
  const t = lifetime.take(5);
  assert.deepEqual(a.intention, { kind:'array-source', topology:'Production', cardinality:'0 → 1', boundaryPolicy:'source.adapt', parameterization:{ input:{ kind:'binding', ref:'numbers' } } });
  assert.deepEqual(p.intention, { kind:'projection', topology:'Transformation', cardinality:'1 → 1', family:'VAL', strategy:'VAL.Project', parameterization:{ fn:{ kind:'binding', ref:'double' } } });
  assert.deepEqual(t.intention, { kind:'take-prefix', topology:'Transformation', cardinality:'1 → 1', family:'LIF', strategy:'LIF.Take', position:'head', parameterization:{ n:5 } });
  assert.equal(a.bindings[0].value, numbers);
  assert.equal(p.bindings[0].value, double);
  assert.deepEqual(t.bindings, []);
  for (const node of [a, p, t]) {
    assert.deepEqual(JSON.parse(JSON.stringify(node.intention)), node.intention);
    for (const data of [node, node.intention, node.intention.parameterization, node.bindings, ...node.bindings]) assert.ok(Object.isFrozen(data));
  }
  assert.ok(Object.isFrozen(a.intention.parameterization.input));
  assert.ok(Object.isFrozen(p.intention.parameterization.fn));
  assert.equal(Object.isFrozen(numbers), false);
});

test('construction neither reads array elements nor invokes business functions', () => {
  const values = [1];
  Object.defineProperty(values, '0', { get() { throw new Error('element read'); } });
  const fn = () => { throw new Error('projection called'); };
  assert.equal(source.array('values', values).bindings[0].value, values);
  assert.equal(value.project('fn', fn).bindings[0].value, fn);
});

test('prefix count boundaries and bounded integer property', () => {
  for (const n of [0, -0, 1, 5, Number.MAX_SAFE_INTEGER]) assert.equal(lifetime.take(n).intention.parameterization.n, n === 0 ? 0 : n);
  for (let n = 0; n <= 1000; n++) assert.equal(lifetime.take(n).intention.parameterization.n, n);
  for (const n of [-1, -0.5, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1, '5', null, undefined]) assert.throws(() => lifetime.take(n), RangeError);
});

test('invalid runtime operands are rejected', () => {
  for (const ref of ['', ' ', ' padded', 'padded ', 42, null]) {
    assert.throws(() => source.array(ref, []), TypeError);
    assert.throws(() => value.project(ref, x => x), TypeError);
  }
  for (const values of [null, {}, 'abc', new Set(), 42]) assert.throws(() => source.array('a', values), TypeError);
  for (const fn of [null, {}, 'abc', 42]) assert.throws(() => value.project('fn', fn), TypeError);
});
