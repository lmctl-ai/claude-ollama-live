import test from 'node:test';import assert from 'node:assert/strict';
import {classify,EXPECTED} from '../scripts/oracle.mjs';
const good={exitCode:0,stdout:JSON.stringify({type:'result',subtype:'success',is_error:false,result:'OLLAMA_CLAUDE_OK_107',usage:{input_tokens:10,output_tokens:2}}),stderr:''};
test('positive oracle requires exit, final status and exact nonempty text',()=>{
 assert.equal(classify(good).kind,'success');
 for(const patch of [{exitCode:1},{stdout:'not JSON'},{stdout:JSON.stringify({is_error:false,result:''})},{stdout:JSON.stringify({type:'result',subtype:'success',is_error:true,result:EXPECTED})},{stdout:JSON.stringify({type:'result',subtype:'success',is_error:false,result:'WRONG_107'})}])assert.notEqual(classify({...good,...patch}).kind,'success');
});
test('401 failing control must be an authentication rejection, not a setup failure',()=>{
 assert.equal(classify({exitCode:1,stdout:JSON.stringify({type:'result',is_error:true,result:'API Error: 401 unauthorized'}),stderr:''}).kind,'auth-rejected');
 assert.notEqual(classify({exitCode:1,stdout:'',stderr:'command not found'}).kind,'auth-rejected');
});
