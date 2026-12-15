import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Observable, Subscriber } from 'rxjs';
import { source, value, lifetime, workflow, constructRim, loadRim, realize, describeRealization, policyCompilerSource } from '../dist/src/index.js';
const rimFor = (xs, ...steps) => constructRim(workflow('Reference',source.array('xs',xs),...steps));
const trace = stream => {
  const events=[];
  const connection=stream.subscribe({next:x=>events.push(['next',x]), error:e=>events.push(['error',e]), complete:()=>events.push(['complete'])});
  return { events, closed:connection.closed };
};
const expected = xs => ({ events:[...xs.map(x=>['next',x]),['complete']], closed:true });

test('DoubleNumbers: inspect exact recipes, binding refs, dependencies and native output',()=>{
  const rim=rimFor([1,2,3,4,5,6,7], value.project('double', n=>n*2),lifetime.take(5));
  const plan=describeRealization(rim);
  assert.equal(plan.compiler,policyCompilerSource);
  assert.deepEqual(plan.stages.map(x=>[x.nodeId,x.dependsOn,x.caseId,x.kind]),[
    ['n1',[],'production/mode=adapt','producer'], ['n2',['n1'],'project/form=function','operator'], ['n3',['n2'],'gate/direction=take/position=head','operator']]);
  assert.deepEqual(plan.stages.map(x=>x.operands),[{input:{kind:'binding',ref:'xs'}},{project:{kind:'binding',ref:'double'}},{count:{kind:'count',value:5}}]);
  assert.deepEqual(JSON.parse(JSON.stringify(plan)),plan);
  assert.ok(Object.isFrozen(plan.stages)); assert.ok(Object.isFrozen(plan.stages[0].recipe.operands.input));
  const result=realize(rim);assert.ok(result instanceof Observable);assert.deepEqual(trace(result),expected([2,4,6,8,10]));
});
test('realization is lazy and take zero never reads source elements or calls projection',()=>{
  let reads=0,calls=0;
  let lengthReads=0;
  const raw=[1,2];Object.defineProperty(raw,'0',{get(){reads++;return 1}});
  const xs=new Proxy(raw,{get(target,prop,receiver){if(prop==='length')lengthReads++;return Reflect.get(target,prop,receiver)}});
  const rim=rimFor(xs,value.project('probe',n=>{calls++;return n*2}),lifetime.take(0));
  describeRealization(rim);const result=realize(rim);assert.equal(reads,0);assert.equal(calls,0);
  const lengthBeforeConnect=lengthReads;
  assert.deepEqual(trace(result),expected([]));assert.equal(reads,0);assert.equal(calls,0);
  assert.equal(lengthReads,lengthBeforeConnect,'take(0) must not enter the upstream array traversal');
});
test('prefix releases synchronous array traversal immediately; independent subscriptions',()=>{
  let reads=0,calls=0;const xs=[1,2,3];for(let i=0;i<xs.length;i++)Object.defineProperty(xs,String(i),{get(){reads++;return i+1}});
  const result=realize(rimFor(xs,value.project('count',x=>{calls++;return x*10}),lifetime.take(2)));
  assert.deepEqual(trace(result),expected([10,20]));assert.equal(reads,2);assert.equal(calls,2);
  assert.deepEqual(trace(result),expected([10,20]));assert.equal(reads,4);assert.equal(calls,4);
});
test('source-only, empty, short input, repeated and type-changing projections, stage order',()=>{
  assert.deepEqual(trace(realize(rimFor([1,'a']))),expected([1,'a']));
  assert.deepEqual(trace(realize(rimFor([],lifetime.take(5)))),expected([]));
  assert.deepEqual(trace(realize(rimFor([1],lifetime.take(5)))),expected([1]));
  let calls=0;const p=value.project('format',n=>{calls++;return `N${n}`});
  const r=realize(rimFor([1,2,3],lifetime.take(2),p,value.project('len',s=>s.length),lifetime.take(1)));
  assert.deepEqual(trace(r),expected([2]));assert.equal(calls,1);
  const double=value.project('double',n=>n*2);assert.deepEqual(trace(realize(rimFor([1,2],double,double))),expected([4,8]));
});
test('native synchronous cancellation produces no synthetic completion, error ends traversal',()=>{
  let calls=0; const result=realize(rimFor([1,2,3],value.project('count',x=>{calls++;return x})));
  const events=[];const sub=new Subscriber({next:v=>{events.push(v);sub.unsubscribe()},complete:()=>events.push('complete')});
  result.subscribe(sub);assert.deepEqual(events,[1]);assert.equal(calls,1);
  const boom=new Error('boom');const errorResult=realize(rimFor([1,2,3],value.project('fail',x=>{if(x===2)throw boom;return x})));assert.deepEqual(trace(errorResult),{events:[['next',1],['error',boom]],closed:true});
});
test('import remains dynamically typed; validates model and resolves actual symbolic names',()=>{
  const original=rimFor([1,2],value.project('__proto__',x=>String(x)),lifetime.take(1));
  const imported=loadRim(JSON.parse(JSON.stringify(original.model)),[...original.bindings].reverse());
  assert.deepEqual(trace(realize(imported)),expected(['1']));
  assert.deepEqual(describeRealization(imported),describeRealization(original));
  const malformed=JSON.parse(JSON.stringify(original.model));malformed.nodes[2].intention.parameterization.n=-1;
  assert.throws(()=>realize({...imported,model:malformed}),/nonnegative safe integer/);
  assert.throws(()=>realize({...imported,bindings:[]}),/missing binding/);
  assert.throws(()=>realize(original.model),/authored or loaded RIM/);
  assert.throws(()=>realize({...original}),/constructRim output/);
  assert.throws(()=>realize({...imported,origin:'typed-workflow'}),/constructRim output/);
});
test('typed authoring rejects structurally cloned nodes and workflow envelopes',()=>{
  const node=source.array('xs',[1]);const w=workflow('Authored',node);
  assert.throws(()=>workflow('Forged',{...node}),/constructor-produced nodes/);
  assert.throws(()=>constructRim({...w}),/constructor-produced workflow/);
});
test('caller-owned array is observed on connection; no implicit sharing or snapshot',()=>{
  const xs=[1];const stream=realize(rimFor(xs));xs.push(2);
  assert.deepEqual(trace(stream),expected([1,2]));xs.push(3);assert.deepEqual(trace(stream),expected([1,2,3]));
});
