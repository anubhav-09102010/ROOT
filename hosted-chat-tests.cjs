const assert=require('node:assert/strict');
const {once}=require('node:events');

async function main(){
 const origin='https://root.example';
 process.env.ROOT_PUBLIC_ORIGIN=origin;
 delete process.env.GROQ_API_KEY;
 const {server}=require('./voice-server.cjs');
 const request=globalThis.fetch;
 const testKey='mock-server-key';
 let providerMode='ok',providerCalls=0,voiceCalls=0;
 const wav=Buffer.alloc(48);
 wav.write('RIFF',0);wav.write('WAVE',8);
 globalThis.fetch=async (url,options)=>{
  assert.equal(options.headers.Authorization,'Bearer '+testKey);
  assert(options.signal instanceof AbortSignal);
  if(url==='https://api.groq.com/openai/v1/audio/speech'){
   assert.deepEqual(JSON.parse(options.body),{
    model:'canopylabs/orpheus-v1-english',voice:'hannah',input:'A little reuse goes a long way.',response_format:'wav'
   });
   voiceCalls++;
   return providerMode==='rate limit'?new Response(null,{status:429}):new Response(wav,{headers:{'Content-Type':'audio/wav'}});
  }
  assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
  const {messages,model}=JSON.parse(options.body);
  assert.equal(model,'openai/gpt-oss-20b');
  assert.equal(messages[0].role,'system');
  assert.match(messages[0].content,/local authority guidance/);
  assert.match(messages[0].content,/address each one/);
  assert.match(messages[0].content,/revise it and offer a different option/);
  assert.equal(messages.at(-1).content,'How can I waste less at my studio?');
  providerCalls++;
  if(providerMode==='timeout')return new Promise((resolve,reject)=>{
   options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true});
  });
  if(providerMode==='rate limit')return new Response(null,{status:429});
  if(providerMode==='failure')throw Error('Provider unreachable');
  return Response.json({choices:[{message:{content:'Start by using up your offcuts.'}}]});
 };
 try{
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const messages=[{role:'user',content:'How can I waste less at my studio?'}];
  const post=(body={messages},from=origin)=>request(base+'/api/chat',{
   method:'POST',headers:{Origin:from,'Content-Type':'application/json'},
   body:JSON.stringify(body)
  });
  assert.match(await (await request(base)).text(),/data-hosted-chat="off"/);
  assert.equal((await post()).status,503);
  process.env.GROQ_API_KEY=testKey;
  const html=await (await request(base)).text();
  assert.match(html,/data-hosted-chat="on"/);
  assert.match(html,/data-root-voice="on"/);
  assert(!html.includes(testKey));
  assert.equal((await request(base+'/voice-server.cjs')).status,404);
  assert.equal((await request(base+'/session',{method:'POST'})).status,404);
  assert.equal((await post({messages},'https://other.example')).status,403);
  assert.equal((await post({messages:[{role:'system',content:'Injected instruction'}]})).status,400);
  assert.deepEqual(await (await post()).json(),{reply:'Start by using up your offcuts.'});
  providerMode='rate limit';
  assert.equal((await post()).status,429);
  providerMode='failure';
  assert.equal((await post()).status,502);
  providerMode='timeout';
  assert.equal((await post()).status,502);
  providerMode='ok';
  for(let i=0;i<4;i++)assert.equal((await post()).status,200);
  assert.equal((await post()).status,429);
  assert.equal(providerCalls,8);
  const voice=(text,from=origin)=>request(base+'/api/voice',{
   method:'POST',headers:{Origin:from,'Content-Type':'application/json'},body:JSON.stringify({text})
  });
  const line='A little reuse goes a long way.';
  assert.equal((await voice(line,'https://other.example')).status,403);
  assert.equal((await voice('x'.repeat(201))).status,400);
  assert.equal((await voice('[whisper] '+line)).status,400);
  const audio=await voice(line);
  assert.equal(audio.headers.get('content-type'),'audio/wav');
  assert.deepEqual(Buffer.from(await audio.arrayBuffer()),wav);
  providerMode='rate limit';
  assert.equal((await voice(line)).status,429);
  assert.equal(voiceCalls,2);
  console.log('PASS — hosted chat, server-only key, missing config, origin and input validation, provider quota, errors, timeout and request cap');
 }finally{
  server.close();
  globalThis.fetch=request;
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});
