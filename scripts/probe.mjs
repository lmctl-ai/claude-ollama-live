import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';
import {classify,PROMPT} from './oracle.mjs';
const mode=process.argv[2]??'positive',lane=process.env.PROBE_LANE??'mock',model=process.env.PROBE_MODEL??'glm-5.3-flash';
const base=process.env.PROBE_BASE_URL??process.env.LMMOCK_URL;
const token=mode==='invalid-auth'?'synthetic-invalid-key-for-control':lane==='live'?process.env.OLLAMA_API_KEY:'synthetic-mock-key';
function fail(code){throw Object.assign(new Error(code),{safeCode:code});}
async function run(){
 if(!['positive','wrong-reply','invalid-auth'].includes(mode))fail('invalid_probe_mode');
 if(!base||!process.env.CLAUDE_BIN)fail('probe_configuration_missing');
 if(lane==='live'&&base!=='https://ollama.com')fail('unexpected_live_origin');
 if(lane==='mock'&&!/^https?:\/\/(?:127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(base))fail('unexpected_mock_origin');
 if(!token)fail('OLLAMA_API_KEY_unavailable_in_this_repository');
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'claude-ollama-probe-'));fs.mkdirSync(path.join(scratch,'work'));fs.mkdirSync(path.join(scratch,'home'));
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>! /^(?:CLAUDE|ANTHROPIC|OLLAMA|LMCTL|LMBEE|CODEX|GEMINI|OPENAI|DEEPSEEK|QWEN)/.test(k)&&! /TOKEN|SECRET|PASSWORD|API_KEY/.test(k)));
 Object.assign(env,{HOME:path.join(scratch,'home'),USERPROFILE:path.join(scratch,'home'),CLAUDE_CONFIG_DIR:path.join(scratch,'config'),XDG_CONFIG_HOME:path.join(scratch,'xdg'),ANTHROPIC_BASE_URL:base,ANTHROPIC_AUTH_TOKEN:token,ANTHROPIC_API_KEY:'',ANTHROPIC_MODEL:model,ANTHROPIC_DEFAULT_OPUS_MODEL:model,ANTHROPIC_DEFAULT_SONNET_MODEL:model,ANTHROPIC_DEFAULT_HAIKU_MODEL:model,ANTHROPIC_DEFAULT_FABLE_MODEL:model,DISABLE_PROMPT_CACHING:'1',DISABLE_TELEMETRY:'1',DISABLE_ERROR_REPORTING:'1',DISABLE_AUTOUPDATER:'1',CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC:'1',CLAUDE_CODE_DISABLE_TERMINAL_TITLE:'1',CLAUDE_CODE_DISABLE_THINKING:'1',CI:'true'});
 const args=['--bare','--setting-sources','','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--no-session-persistence','--tools','','--model',model,'--system-prompt','You are an API connectivity test. Return only the requested literal, without tools or additional text.','-p',PROMPT,'--output-format','json'];
 let child;const stop=()=>child?.kill('SIGTERM');process.once('SIGINT',stop);process.once('SIGTERM',stop);
 try{
  const observed=await new Promise((resolve,reject)=>{child=spawn(process.env.CLAUDE_BIN,args,{cwd:path.join(scratch,'work'),env,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');child.stdout.on('data',s=>stdout+=s);child.stderr.on('data',s=>stderr+=s);child.once('error',()=>reject(Object.assign(new Error('claude_spawn_failed'),{safeCode:'claude_spawn_failed'})));child.once('close',code=>resolve({exitCode:code,stdout,stderr}));});
  const summary=classify(observed);console.log(JSON.stringify({lane,model,mode,claude_version:'2.1.316',...summary}));
  if(mode==='invalid-auth'){if(summary.kind!=='auth-rejected')fail('authentication_control_not_rejected');}
  else if(mode==='wrong-reply'){if(summary.kind!=='wrong-reply'||summary.exit_code!==0)fail('wrong_reply_control_not_semantic');}
  else if(summary.kind!=='success')fail('positive_oracle_rejected');
 }finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);fs.rmSync(scratch,{recursive:true,force:true});}
}
run().catch(error=>{console.error('PROBE_FAILED '+(error.safeCode??'internal_probe_error'));process.exitCode=1;});
