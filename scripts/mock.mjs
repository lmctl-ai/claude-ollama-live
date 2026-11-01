import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {EXPECTED} from './oracle.mjs';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lmmock-claude-'));try{
 for(const [mode,text] of [['positive',EXPECTED],['wrong-reply','WRONG_107']]){
  const config=path.join(dir,mode+'.json');fs.writeFileSync(config,JSON.stringify({text}));
  const audit=path.join(dir,mode+'-audit.jsonl');
  const r=spawnSync(process.env.LMMOCK_BIN,['exec','--script',path.resolve(process.env.LMMOCK_EXAMPLES,'llm-api.lms'),'--config',config,'--audit-log',audit,'--',process.execPath,'scripts/probe.mjs',mode],{stdio:'inherit',env:{...process.env,PROBE_LANE:'mock'}});
  if(r.status!==0)throw Error('mock '+mode+' failed');
  const records=fs.readFileSync(audit,'utf8').trim().split('\n').map(JSON.parse);const messages=records.filter(r=>r.method==='POST'&&typeof r.url==='string'&&new URL(r.url,'http://localhost').pathname==='/v1/messages'&&r.status===200);if(!messages.length)throw Error('no real Anthropic message request observed');console.log(JSON.stringify({mock_mode:mode,anthropic_message_requests:messages.length,status:200}));
 }
}finally{fs.rmSync(dir,{recursive:true,force:true});}
