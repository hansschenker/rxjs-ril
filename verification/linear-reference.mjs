// Independent, finite trace reference for the initial linear RIL profile.
// No imports from RxJS, RIL, RIM validation, or the policy compiler.
// The scenario is the specification, not a description extracted from a candidate.
// Domain projection outcomes are independently specified here; actual callbacks
// are separately constructed by the observation harness.
export const predictLinearTrace = ({ inputs, stages, sourceErrorAt = null, cancelAfter = null }) => {
  const events = [];
  const result = enteredSource => ({ events, enteredSource, closed: true });
  const quotas = stages.map(stage => stage.kind === 'prefix' ? stage.count : null);
  // A downstream zero bound closes during connection, before upstream traversal.
  if (quotas.includes(0)) {
    events.push(['complete']);
    return result(false);
  }

  let emitted = 0;
  for (let inputIndex = 0; inputIndex < inputs.length; inputIndex++) {
    events.push(['read', inputIndex]);
    if (inputIndex === sourceErrorAt) {
      events.push(['error', 'source']);
      return result(true);
    }

    let current = inputs[inputIndex];
    let quotaReached = false;
    for (let stageIndex = 0; stageIndex < stages.length; stageIndex++) {
      const stage = stages[stageIndex];
      if (stage.kind === 'prefix') {
        quotas[stageIndex]--;
        if (quotas[stageIndex] === 0) quotaReached = true;
        // The last admitted value must reach downstream before completion.
        continue;
      }

      events.push(['project', stageIndex, current]);
      switch (stage.kind) {
        case 'add': current = stage.operand + current; break;
        case 'multiply': current = stage.operand * current; break;
        case 'throw-on':
          if (current === stage.operand) {
            events.push(['error', 'stage:' + stageIndex]);
            return result(true);
          }
          break;
        default: throw new Error('Unsupported reference stage: ' + stage.kind);
      }
    }

    events.push(['next', current]);
    emitted++;
    // In this explicitly tested delivery-cancellation extension, the consumer
    // closes on the final next before any subsequent completion can reach it.
    if (emitted === cancelAfter) {
      events.push(['cancel']);
      return result(true);
    }
    if (quotaReached) {
      events.push(['complete']);
      return result(true);
    }
  }

  events.push(['complete']);
  return result(true);
};
