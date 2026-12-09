"""Optional independent structural check (requires Python jsonschema)."""
import copy
import json
from pathlib import Path
from jsonschema import Draft202012Validator

root = Path(__file__).resolve().parents[1]
schema = json.loads((root / 'spec/linear-workflow.schema.json').read_text())
model = json.loads((root / 'examples/double-numbers.rim.json').read_text())
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
validator.validate(model)
mutations = [
    (['schemaVersion'], '0.1.0'),
    (['nodes', 0, 'intention', 'kind'], 'projection'),
    (['nodes', 1, 'intention', 'strategy'], 'CON.Latest'),
    (['nodes', 2, 'intention', 'parameterization', 'n'], -1),
    (['nodes', 2, 'intention', 'parameterization', 'n'], 9007199254740992),
    (['nodes', 1, 'dependsOn'], []),
    (['bindings', 0, 'kind'], 'function'),
]
for path, value in mutations:
    bad = copy.deepcopy(model)
    target = bad
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    assert not validator.is_valid(bad), path
# Structural validity alone cannot establish cross-record relationships.
dangling = copy.deepcopy(model)
dangling['nodes'][1]['dependsOn'] = ['missing']
assert validator.is_valid(dangling)
print('Draft 2020-12 schema valid; reference fixture accepted; 7 structural mutations rejected.')
print('Dangling dependency passes the structural schema; parseRim rejects it.')
