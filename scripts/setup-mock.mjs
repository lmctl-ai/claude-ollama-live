import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {spawn} from 'node:child_process';
const dir=path.join(process.env.RUNNER_TEMP,'private-lmmock');fs.mkdirSync(dir,{recursive:true});
async function command(bin,args,env=process.env,capture=false){let out='';const code=await new Promise((resolve,reject)=>{const p=spawn(bin,args,{env,stdio:capture?['ignore','pipe','inherit']:'inherit'});if(capture){p.stdout.setEncoding('utf8');p.stdout.on('data',s=>out+=s);}p.once('error',reject);p.once('close',resolve);});if(code!==0)throw Error('mock setup command failed');return out;}
const tag=(await command('gh',['release','view','--repo','lmctl-ai/lmmock','--json','tagName','--jq','.tagName'],process.env,true)).trim();if(!/^v\d+\.\d+\.\d+$/.test(tag))throw Error('unexpected release tag');
await command('gh',['release','download',tag,'--repo','lmctl-ai/lmmock','--pattern','lmmock-linux-x64','--pattern','examples.tar.gz','--pattern','SHA256SUMS','--dir',dir]);
const sums=fs.readFileSync(path.join(dir,'SHA256SUMS'),'utf8').trim().split('\n').map(s=>s.trim().split(/\s+/));
for(const name of ['lmmock-linux-x64','examples.tar.gz']){const expected=sums.find(r=>r[1].replace(/^\*/,'')===name)?.[0];const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest('hex');if(actual!==expected)throw Error('release checksum mismatch');}
fs.chmodSync(path.join(dir,'lmmock-linux-x64'),0o700);await command('tar',['-xzf',path.join(dir,'examples.tar.gz'),'-C',dir]);
// The latest release currently ships a legacy fixture-export script. Keep its matching compiler private.
const prefix=path.join(process.env.RUNNER_TEMP,'private-fixture-compiler'),home=path.join(process.env.RUNNER_TEMP,'fixture-install-home');fs.mkdirSync(home,{recursive:true});
await command('npm',['install','--prefix',prefix,'--no-audit','--no-fund','@lmctl-ai/lmctl@0.2.448'],{...process.env,HOME:home,USERPROFILE:home});
fs.appendFileSync(process.env.GITHUB_ENV,'LMMOCK_BIN='+path.join(dir,'lmmock-linux-x64')+'\nLMMOCK_EXAMPLES='+path.join(dir,'examples')+'\nLMSCRIPT_BIN='+path.join(prefix,'node_modules/.bin/lmscript')+'\n');console.log(JSON.stringify({lmmock_release:tag,checksums_verified:true,fixture_compiler:'0.2.448'}));
