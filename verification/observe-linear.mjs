// System under test: construct/realize through the actual RIL public API.
// This module knows nothing about the prediction algorithm.
import { Subscriber } from 'rxjs';
import { source, value, lifetime, workflow, constructRim, loadRim, describeRealization, realize } from '../dist/src/index.js';

// Tests keep the original runtime construction path. The browser supplies a
// bounded statically typed tuple composer to preserve the authored witness.
const constructDefault = (first, nodes) => constructRim(workflow('Verification', first, ...nodes));

export const buildObservedWorkflow = (scenario, mode = 'authored', clock = () => 0, compose = constructDefault) => {
  const { inputs, stages, sourceErrorAt = null, cancelAfter = null } = scenario;
  const events = [];
  const frames = [];
  const record = (...event) => { events.push(event); frames.push(clock()); };
  let lengthReads = 0;
  const errors = new Map([['source', new Error('source')]]);
  for (let i = 0; i < stages.length; i++) errors.set('stage:' + i, new Error('stage:' + i));

  // Native from(array) has no custom source-connection hook in this profile.
  // Probe length during connection (including empty arrays) and index reads.
  const array = new Proxy(inputs.slice(), {
    get(target, key, receiver) {
      if (key === 'length') lengthReads++;
      if (typeof key === 'string' && /^(0|[1-9][0-9]*)$/.test(key)) {
        const i = Number(key);
        record('read', i);
        if (i === sourceErrorAt) throw errors.get('source');
      }
      return Reflect.get(target, key, receiver);
    }
  });
  const nodes = stages.map((stage, i) => {
    if (stage.kind === 'prefix') return lifetime.take(stage.count);
    // Independent executable binding: do not call or import the reference.
    return value.project('p' + i, x => {
      record('project', i, x);
      if (stage.kind === 'throw-on') {
        if (x === stage.operand) throw errors.get('stage:' + i);
        return x;
      }
      if (stage.kind === 'multiply') return x * stage.operand;
      if (stage.kind === 'add') return x + stage.operand;
      throw new Error('Unsupported observed stage: ' + stage.kind);
    });
  });

  const authored = compose(source.array('xs', array), nodes);
  const rim = mode === 'imported'
    ? loadRim(JSON.parse(JSON.stringify(authored.model)), [...authored.bindings].reverse())
    : authored;
  const plan = describeRealization(rim);
  const stream = realize(rim);
  if (events.length !== 0) throw new Error('Construction/inspection/realization read elements or called projections.');

  const connect = () => {
    const start = events.length;
    const lengthBeforeConnect = lengthReads;
    let delivered = 0;
    const observedErrors = [];
    // An RxJS Subscriber gives us a cancellation handle before synchronous
    // delivery starts; a subscription assigned after subscribe() would be late.
    const subscriber = new Subscriber({
      next(x) {
        record('next', x);
        delivered++;
        if (delivered === cancelAfter) {
          record('cancel');
          subscriber.unsubscribe();
        }
      },
      error(error) {
        observedErrors.push(error);
        const identity = [...errors.entries()].find(([, expected]) => expected === error)?.[0];
        record('error', identity ?? 'unexpected-error');
      },
      complete() { record('complete'); }
    });
    const connection = stream.subscribe(subscriber);
    // Do not throw assertions inside RxJS notification handlers.
    if (!observedErrors.every(error => [...errors.values()].includes(error)))
      throw new Error('Observation failed to preserve expected error identity.', { cause: observedErrors[0] });
    return {
      evidence: { events: events.slice(start), enteredSource: lengthReads > lengthBeforeConnect, closed: connection.closed },
      frames: frames.slice(start)
    };
  };

  return { rim, plan, connect, observedEvents: () => events.slice() };
};
