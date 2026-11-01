import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
const root=process.env.RUNNER_TEMP;if(!root)throw Error('RUNNER_TEMP required');
const prefix=path.join(root,'private-claude'),home=path.join(root,'claude-install-home');fs.mkdirSync(home,{recursive:true});
const env={...process.env,HOME:home,USERPROFILE:home,CLAUDE_CONFIG_DIR:path.join(home,'config'),DISABLE_AUTOUPDATER:'1',DISABLE_TELEMETRY:'1',DISABLE_ERROR_REPORTING:'1',CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC:'1'};
const status=await new Promise((resolve,reject)=>{const p=spawn('npm',['install','--prefix',prefix,'--no-audit','--no-fund','@anthropic-ai/claude-code@2.1.316'],{env,stdio:'inherit'});p.once('error',reject);p.once('close',resolve);});if(status!==0)throw Error('private npm install failed');
const binary=path.join(prefix,'node_modules/.bin/claude');let text='';const version=await new Promise((resolve,reject)=>{const p=spawn(binary,['--version'],{env,stdio:['ignore','pipe','ignore']});p.stdout.setEncoding('utf8');p.stdout.on('data',s=>text+=s);p.once('error',reject);p.once('close',resolve);});if(version!==0||!/^2\.1\.316(?:\s|$)/.test(text))throw Error('Claude version mismatch');
console.log('Pinned Claude Code 2.1.316 verified in private prefix');fs.appendFileSync(process.env.GITHUB_ENV,'CLAUDE_BIN='+binary+'\n');
