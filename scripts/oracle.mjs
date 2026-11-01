export const EXPECTED='OLLAMA_CLAUDE_OK_107';
export const PROMPT='Reply with exactly OLLAMA_CLAUDE_OK_107. Do not call any tools.';
export function classify({exitCode,stdout,stderr}) {
 let value;try{value=JSON.parse(stdout);}catch{return {kind:'invalid-json',exit_code:exitCode};}
 const auth=/\b401\b|unauthorized|authentication|invalid.{0,15}(?:api|key|token)/i.test(String(value.result??'')+' '+stderr);
 if(exitCode!==0&&value.is_error===true&&auth)return {kind:'auth-rejected',exit_code:exitCode};
 if(exitCode!==0)return {kind:'client-failed',exit_code:exitCode};
 if(value.type!=='result'||value.subtype!=='success'||value.is_error!==false)return {kind:'invalid-result',exit_code:exitCode};
 if(typeof value.result!=='string'||value.result.trim()!==EXPECTED)return {kind:'wrong-reply',exit_code:exitCode};
 const usage={};for(const key of ['input_tokens','output_tokens','cache_read_input_tokens','cache_creation_input_tokens'])if(Number.isFinite(value.usage?.[key]))usage[key]=value.usage[key];
 return {kind:'success',exit_code:exitCode,result:EXPECTED,usage};
}
