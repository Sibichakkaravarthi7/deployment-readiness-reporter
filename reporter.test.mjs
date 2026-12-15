import test from 'node:test';
import assert from 'node:assert/strict';
import { report } from './reporter.mjs';
test('reports missing prerequisites without exposing environment values',async()=>{
 const result=await report({checks:[{name:'token',type:'env',key:'TOKEN'},{name:'missing',type:'env',key:'MISSING'}]},{env:{TOKEN:'private-value'}});
 assert.equal(result.ready,false);assert.equal(result.results[0].passed,true);
 assert.ok(!JSON.stringify(result).includes('private-value'));
});
test('HTTP status, transport failure and invalid configuration',async()=>{
 const check={name:'api',type:'http',url:'https://example.com/health'};
 assert.equal((await report({checks:[check]},{fetcher:async()=>new Response('',{status:200})})).ready,true);
 assert.equal((await report({checks:[check]},{fetcher:async()=>new Response('',{status:503})})).ready,false);
 assert.equal((await report({checks:[check]},{fetcher:async()=>{throw Error('timeout')}})).ready,false);
 await assert.rejects(()=>report({checks:[]}));
});
