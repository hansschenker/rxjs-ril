import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { TestScheduler } from 'rxjs/testing';
import { Observable } from 'rxjs';
import { source, value, lifetime, workflow, constructRim, realize } from '../dist/src/index.js';
import { predictLinearTrace } from '../verification/linear-reference.mjs';
import { buildObservedWorkflow } from '../verification/observe-linear.mjs';

const prefix = count => ({ kind: 'prefix', count });
const add = operand => ({ kind: 'add', operand });
const multiply = operand => ({ kind: 'multiply', operand });
const throwOn = operand => ({ kind: 'throw-on', operand });
const scenario = (inputs, stages, extra = {}) => ({ inputs, stages, ...extra });

const compareBoth = spec => {
  const expected = predictLinearTrace(spec);
  for (const mode of ['authored', 'imported']) {
    const candidate = buildObservedWorkflow(spec, mode);
    assert.deepEqual(candidate.observedEvents(), []);
    // Independently connect to the same description twice. Fresh counters
    // and callback/source access are required, not merely replayed values.
    for (let connection = 1; connection <= 2; connection++) {
      assert.deepEqual(candidate.connect().evidence, expected, mode + ' connection ' + connection);
    }
  }
};

test('independent reference: literal DoubleNumbers business acceptance and exact observable trace', () => {
  const spec = scenario([1, 2, 3, 4, 5, 6, 7], [multiply(2), prefix(5)]);
  const expected = {
    events: [
      ['read', 0], ['project', 0, 1], ['next', 2],
      ['read', 1], ['project', 0, 2], ['next', 4],
      ['read', 2], ['project', 0, 3], ['next', 6],
      ['read', 3], ['project', 0, 4], ['next', 8],
      ['read', 4], ['project', 0, 5], ['next', 10],
      ['complete']
    ], enteredSource: true, closed: true
  };
  assert.deepEqual(predictLinearTrace(spec), expected);
  assert.deepEqual(buildObservedWorkflow(spec).connect().evidence, expected);
  compareBoth(spec);
});

test('independent reference: zero, empty, short, exact, long and repeated prefix boundaries', () => {
  const inputs = [[], [1], [1, 2], [1, 2, 3]];
  const counts = [0, 1, 2, 3, 4, Number.MAX_SAFE_INTEGER];
  for (const xs of inputs) {
    compareBoth(scenario(xs, []));
    for (const n of counts) {
      compareBoth(scenario(xs, [prefix(n)]));
      for (const m of counts) compareBoth(scenario(xs, [prefix(n), add(1), prefix(m), multiply(3)]));
    }
  }
});

test('independent reference: error and cancellation precedence on the last admitted value', () => {
  const examples = [
    [scenario([1, 2, 3], [prefix(0), throwOn(1)], { sourceErrorAt: 0 }), [['complete']]],
    [scenario([1, 2, 3], [throwOn(1), prefix(0)]), [['complete']]],
    [scenario([1, 2, 3], [prefix(2), throwOn(2)]), [['read',0],['project',1,1],['next',1],['read',1],['project',1,2],['error','stage:1']]],
    [scenario([1, 2, 3], [prefix(2)], { cancelAfter: 2 }), [['read',0],['next',1],['read',1],['next',2],['cancel']]],
    [scenario([1, 2, 3], [multiply(2)], { sourceErrorAt: 1 }), [['read',0],['project',0,1],['next',2],['read',1],['error','source']]],
    [scenario([1, 2, 3], [prefix(1)], { sourceErrorAt: 1 }), [['read',0],['next',1],['complete']]],
    [scenario([1, 2, 3], [add(1), throwOn(3), multiply(2)]), [['read',0],['project',0,1],['project',1,2],['project',2,2],['next',4],['read',1],['project',0,2],['project',1,3],['error','stage:1']]]
  ];
  for (const [spec, expected] of examples) {
    assert.deepEqual(predictLinearTrace(spec).events, expected);
    compareBoth(spec);
  }
});

const small = fc.integer({ min: -10, max: 10 });
const count = fc.oneof(fc.integer({ min: 0, max: 20 }), fc.constantFrom(0, 1, Number.MAX_SAFE_INTEGER));
const stage = fc.oneof(
  count.map(prefix),
  small.map(add),
  fc.integer({ min: -3, max: 3 }).map(multiply),
  small.map(throwOn)
);
const arbitraryScenario = fc.record({
  inputs: fc.array(small, { maxLength: 16 }),
  stages: fc.array(stage, { maxLength: 7 }),
  sourceErrorAt: fc.option(fc.integer({ min: 0, max: 16 }), { nil: null }),
  cancelAfter: fc.option(fc.integer({ min: 1, max: 17 }), { nil: null })
});

test('fast-check: generated specifications vs authored and imported native traces (two connections each)', t => {
  const seed = Number(process.env.RIL_SEED ?? 20261215);
  const numRuns = Number(process.env.RIL_RUNS ?? 1000);
  const path = process.env.RIL_PATH;
  assert.ok(Number.isInteger(seed) && seed >= -2147483648 && seed <= 2147483647, 'RIL_SEED must be an int32');
  assert.ok(Number.isSafeInteger(numRuns) && numRuns > 0, 'RIL_RUNS must be positive');
  // fast-check reports seed, shrink path, and minimized scenario on failure.
  fc.assert(fc.property(arbitraryScenario, compareBoth), {
    seed, numRuns, ...(path === undefined ? {} : { path }), verbose: true
  });
  t.diagnostic('fast-check 3.23.2; seed=' + seed + '; requested runs=' + numRuns + '; path=' + (path ?? '<default>'));
});

test('virtual time: lazy description, two explicit connections, synchronous delivery and independent teardown', () => {
  const scheduler = new TestScheduler((actual, expected) => assert.deepEqual(actual, expected));
  const spec = scenario([1, 2, 3], [multiply(2), prefix(2)]);
  const expected = predictLinearTrace(spec);
  scheduler.run(() => {
    const observed = buildObservedWorkflow(spec, 'authored', () => scheduler.now());
    const snapshots = [];
    scheduler.schedule(() => assert.deepEqual(observed.observedEvents(), []), 9);
    for (const frame of [10, 25]) {
      scheduler.schedule(() => {
        const { evidence, frames } = observed.connect();
        snapshots.push({ evidence, frames });
      }, frame);
    }
    scheduler.flush();
    assert.deepEqual(snapshots, [10, 25].map(frame => ({
      evidence: expected, frames: expected.events.map(() => frame)
    })));
    assert.deepEqual(observed.observedEvents(), [...expected.events, ...expected.events]);
  });
});

test('virtual time: zero bound and consumer cancellation do not schedule delayed work or terminal events', () => {
  const scheduler = new TestScheduler((actual, expected) => assert.deepEqual(actual, expected));
  scheduler.run(() => {
    const scenarios = [
      scenario([1, 2], [throwOn(1), prefix(0)]),
      scenario([1, 2], [prefix(1)], { cancelAfter: 1 })
    ];
    const observedWorkflows = [];
    for (let i = 0; i < scenarios.length; i++) {
      const spec = scenarios[i];
      const observed = buildObservedWorkflow(spec, 'imported', () => scheduler.now());
      observedWorkflows.push(observed);
      scheduler.schedule(() => {
        const frame = scheduler.now();
        const prediction = predictLinearTrace(spec);
        const run = observed.connect();
        assert.deepEqual(run.evidence, prediction);
        assert.deepEqual(run.frames, prediction.events.map(() => frame));
      }, 10 + i * 10);
    }
    scheduler.flush();
    for (let i = 0; i < scenarios.length; i++) {
      assert.deepEqual(observedWorkflows[i].observedEvents(), predictLinearTrace(scenarios[i]).events);
    }
  });
});

test('value packages: projection forwards objects, undefined and Observables as values, never flattens', () => {
  let innerConnections = 0;
  const inner$ = new Observable(() => { innerConnections++; });
  const object = { label: 'package' };
  const rim = constructRim(workflow('Packages', source.array('xs', [1, 2, 3]),
    value.project('package', x => x === 1 ? object : x === 2 ? undefined : inner$),
    lifetime.take(3)));
  const result = [];
  const stream = realize(rim);
  const connection = stream.subscribe({ next: x => result.push(x), complete: () => result.push('complete') });
  assert.equal(result.length, 4);
  assert.equal(result[0], object);
  assert.equal(result[1], undefined);
  assert.equal(result[2], inner$);
  assert.equal(result[3], 'complete');
  assert.equal(innerConnections, 0);
  assert.equal(connection.closed, true);
});

test('sensitivity: independent trace rejects actual wrong-count candidate and observation mutations', () => {
  const spec = scenario([1, 2, 3], [multiply(2), prefix(2)]);
  const correct = predictLinearTrace(spec);
  const wrong = buildObservedWorkflow(scenario(spec.inputs, [multiply(2), prefix(1)])).connect().evidence;
  assert.throws(() => assert.deepEqual(wrong, correct), { code: 'ERR_ASSERTION' });
  // Equal output values alone would miss extra source traversal or projection.
  const extra = { ...correct, events: [...correct.events.slice(0, -1), ['read',2], ['project',0,3], ['complete']] };
  assert.throws(() => assert.deepEqual(extra, correct), { code: 'ERR_ASSERTION' });
  const cancel = predictLinearTrace(scenario([1,2], [], { cancelAfter: 1 }));
  assert.throws(() => assert.deepEqual({ ...cancel, events: [...cancel.events, ['complete']] }, cancel), { code: 'ERR_ASSERTION' });
  assert.throws(() => assert.deepEqual({ ...correct, closed: false }, correct), { code: 'ERR_ASSERTION' });
});


test('reuse pinned Formal Way generated map and take traces as external witnesses', () => {
  const witnesses = [
    ['map', scenario([2, 3], [multiply(10)])],
    ['take', scenario(['a', 'b', 'c'], [prefix(2)])]
  ];
  for (const [name, spec] of witnesses) {
    const formal = JSON.parse(readFileSync(new URL('../verification/formal-way/' + name + '.trace.json', import.meta.url), 'utf8'));
    const actions = formal.steps.flatMap(step => step.actions);
    const expected = actions.flatMap(action => {
      if (action.type === 'invoke-callback') return [['project', 0, action.value]];
      if (action.type === 'notify' && action.notification.kind === 'N') return [['next', action.notification.value]];
      if (action.type === 'notify' && action.notification.kind === 'C') return [['complete']];
      return [];
    });
    const projected = trace => trace.events.filter(event => event[0] !== 'read');
    const prediction = predictLinearTrace(spec);
    assert.deepEqual(projected(prediction), expected);
    const native = buildObservedWorkflow(spec).connect().evidence;
    assert.deepEqual(native, prediction);
    assert.deepEqual(projected(native), expected);
    assert.equal(native.events.filter(x => x[0] === 'read').length,
      formal.steps.filter(x => x.event.type === 'source.next').length);
    assert.equal(native.enteredSource, actions.some(x => x.type === 'subscribe'));
    assert.equal(native.closed, formal.state.phase === 'Closed');
    assert.ok(actions.some(x => x.type === 'unsubscribe'));
  }
});

test('fast-check: deliberate wrong-quota mutation yields a reproducible minimized counterexample', t => {
  const wrongQuota = fc.property(fc.array(small, { minLength: 2, maxLength: 8 }), xs => {
    const expected = predictLinearTrace(scenario(xs, [prefix(2)]));
    const actual = buildObservedWorkflow(scenario(xs, [prefix(1)])).connect().evidence;
    assert.deepEqual(actual, expected);
  });
  const failure = fc.check(wrongQuota, { seed: 20261215, numRuns: 100 });
  assert.equal(failure.failed, true, 'mutation must be detected');
  assert.deepEqual(failure.counterexample, [[0, 0]]);
  const replay = fc.check(wrongQuota, { seed: failure.seed, path: failure.counterexamplePath, numRuns: 100 });
  assert.equal(replay.failed, true);
  assert.deepEqual(replay.counterexample, failure.counterexample);
  t.diagnostic(JSON.stringify({ intentionalMutation: 'take(2) → take(1)', seed: failure.seed, path: failure.counterexamplePath, counterexample: failure.counterexample, shrinks: failure.numShrinks }));
});
