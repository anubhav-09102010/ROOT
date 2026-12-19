// Run with node conversation-tests.cjs. Uses isolated product fixtures, never live records.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const html=fs.readFileSync('index.html','utf8');
const results=[],timings=[];
const tests=[];
let group='';
const test=(title,goal,fn)=>tests.push({title,goal,fn,group});
function setup({demo=process.argv.includes('--demo'),data=fixture,states=new Map()}={}){
 const nodes={};
 class NodeStub {
  constructor(){this.children=[];this.value='';this.dataset={};this.style={};this.checked=false}
  append(...a){this.children.push(...a)} add(x){this.append(x)} replaceChildren(...a){this.children=a}
  focus(){} scrollIntoView(){} setAttribute(){}
  showModal(){this.open=true}close(){this.open=false;this.onclose?.()}
  click(){this.onclick?.()}
 }
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){nodes[id]=new NodeStub()}
 nodes.scanType.value='New purchase';
 class Recognition{start(){this.onstart()}abort(){}}
 const synth={getVoices:()=>[],speak(u){this.last=u},cancel(){}};
 const ctx=vm.createContext({crypto:require('crypto').webcrypto,TextEncoder,console,setTimeout,clearTimeout,
 document:{getElementById:id=>nodes[id],createElement:()=>new NodeStub(),body:new NodeStub(),addEventListener(){},querySelectorAll:()=>[]},
 window:{location:{search:demo?'?demo=1':''},addEventListener(){},SpeechRecognition:Recognition,speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text}}},
 localStorage:{getItem:k=>states.get(k)||null,setItem:(k,v)=>states.set(k,v)},confirm:()=>true,Option:class{constructor(text,value=text){this.text=text;this.value=value}}});
 const run=s=>vm.runInContext(s,ctx);
 run(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')));
 if(data)run('const FIXTURE='+JSON.stringify(data)+';save({...studio,records:FIXTURE.flatMap(([name,n,offset,status])=>Array.from({length:n},()=>({...record(name,"","Fixture",status||stages[0]),purchaseDate:offset===null?"":day(offset)})))});');
 const turns=[];
 function ask(input,expected,voice=false){
  ctx.input=input;const t=performance.now();
  if(voice){
   run('mic.onresult({results:[{isFinal:true,0:{transcript:input}}]});mic.onend()')
  }else run('respond(input)');
  const elapsed=performance.now()-t;
  const actual=input==="Stop listening"?run("$('voice').textContent"):run('lastReply?.text||""');
  turns.push({input,actual,voice});timings.push(elapsed);
  if(expected)assert.match(actual,expected);
  return actual
 }
 const units=name=>run('inStock().filter(i=>i.name==='+JSON.stringify(name)+').length');
 return {ask,run,turns,units,nodes,synth,voice:(x,r)=>ask(x,r,true)}
}
const fixture=[
 ['Orange juice',2,-1],['Pepsi',3,0],['Dove soap',3,0],['Lux soap',2,-1],['Masala chips',2,null],
 ['USB charger',1,null],['Steel spanner',1,-1],['Garden trowel',1,-1],['Notebook',3,null],['Glass jar',1,null],
 ['Cardboard box',1,null,'Usable leftover'],['AA battery',1,null,'Waste to sort']
];
const check=(...pairs)=>({ask})=>{for(const [q,a] of pairs)ask(q,a)};
group='Conversation';
test('Greet ROOT','Respond warmly to a casual opening.',check(['Hey ROOT!',/hey|hi/i]));
test('A quick check-in','Acknowledge small talk.',check(['How are you doing?',/ready|here/i]));
test('Say thanks','Reply briefly to appreciation.',check(['Thanks a ton!',/anytime|glad/i]));
test('Feeling overwhelmed','Offer one manageable starting point.',check(['I don’t know where to start',/one thing|one item/i]));
test('Misunderstanding','Acknowledge a correction without arguing.',check(['You got that wrong',/slow|one item/i]));
test('Unrelated request','Avoid inventing a weather report.',check(['Will it rain on Sunday?',/not sure|didn.t understand/i]));
test('Repeat naturally','Repeat the last answer exactly.',({ask})=>{const a=ask('Any snacks left?',/chip/i);assert.equal(ask('Come again?'),a)});
test('Help on demand','Describe useful actions in plain language.',check(['What can you do?',/shelves|stock/i]));
group='Finding products';
test('Thirst without keywords','Find both drinks and exclude toiletries.',({ask})=>{const a=ask('I’m thirsty',/Orange juice.*Pepsi/);assert.doesNotMatch(a,/soap/)});
test('Offer a guest a drink','Recognise a reworded request.',check(['What can I offer my guests to drink?',/5 units/]));
test('Something to eat','Find an available snack.',check(['Anything to munch on?',/Masala chips/]));
test('Hinglish drinks','Recognise a short Hindi phrase in Latin letters.',check(['Peene ko kya hai?',/Pepsi/]));
test('Polite lookup','Return the two brands and five soaps.',check(['Could you please check how many soaps we have?',/5 units.*Dove.*Lux/]));
test('Garage request','Find a tool by noun.',check(['Have we got a spanner?',/Steel spanner/]));
test('Garden request','Handle an informal availability question.',check(['Got any trowels?',/Garden trowel/]));
test('Avoid a duplicate purchase','Check stock before buying more.',check(['Should I buy another notebook?',/already have 3/]));
test('Unknown product','Be clear when rice is absent.',check(['Do we have rice?',/couldn.t find.*rice/i]));
test('Out of stock','Exclude waste from available products.',check(['Do we have batteries?',/couldn.t find/i]));
group='Context';
test('Filter by brand','Narrow five soaps to two Lux.',check(['Do we have soap?',/5 units/],['Just the Lux ones',/2 units.*Lux/]));
test('Switch to the other brand','Retain the previous comparison set.',check(['How many soaps?',/5 units/],['What about Dove?',/3 units/],['And the other one?',/2 units.*Lux/]));
test('Purchase date follow-up','Select the two juices bought yesterday.',check(['Anything to drink?',/Pepsi/],['Which one did I buy yesterday?',/Orange juice.*yesterday/i]));
test('Move the date window','Use the original list when switching days.',check(['Do we have soaps?',/5 units/],['Which did I buy yesterday?',/Lux/],['What about today?',/Dove/]));
test('Unknown date','Do not treat the date of logging as purchase evidence.',check(['Do we have a USB charger?',/USB charger/],['When did I buy it?',/don.t have|can.t verify/]));
test('Explain the count','Explain which records went into the count.',check(['How many notebooks?',/3 units/],['How do you know?',/counted.*stock/i]));
test('Reset the conversation','Drop the previous reference, retain inventory.',({ask,units})=>{ask('Any soap?',/5 units/);ask('Start over',/Fresh start/);ask('How many are left?',/what should i count/i);assert.equal(units('Lux soap'),2)});
test('Place isolation','Do not carry a product reference into a new place.',check(['Do we have soap?',/Dove/],['Create place Workshop',/Workshop/],['I used one',/which item/i]));
group='Inventory actions';
test('Everyday purchase','Ask first, then save the requested quantity.',({ask,units})=>{ask('I just picked up two pencils',/yes or cancel/i);assert.equal(units('pencils'),0);ask('Go ahead',/Added/);assert.equal(units('pencils'),2)});
test('Change quantity','Replace the pending amount before saving.',({ask,units})=>{ask('Add two eggs',/2 ×/);ask('Actually, make it three',/3 ×/);ask('Yep',/Added/);assert.equal(units('eggs'),3)});
test('Back out','Cancel and ignore a later yes.',({ask,units})=>{ask('Add four eggs',/4 ×/);ask('Never mind',/nothing changed/i);ask('Yes',/no change/i);assert.equal(units('eggs'),0)});
test('Mixed confirmation','Avoid committing on “yes, but wait”.',({ask,units})=>{ask('Add two eggs',/yes or cancel/i);ask('Yes, but wait',/hold off/i);assert.equal(units('eggs'),0)});
test('Use by reference','Use exactly one of the previously selected drinks.',({ask,units})=>{ask('Anything to drink?',/5 units/);ask('Which one did I purchase yesterday?',/Orange juice/);ask('I just finished one',/Mark 1/);ask('Yeah',/1 left/);assert.equal(units('Orange juice'),1);assert.equal(units('Pepsi'),3)});
test('Clarify a brand','Ask before choosing between two soaps.',({ask,units})=>{ask('I used one soap',/Which one/);ask('The Lux one',/Lux.*yes or cancel/i);ask('Confirm',/Done/);assert.equal(units('Lux soap'),1);assert.equal(units('Dove soap'),3)});
test('Clarify by position','Resolve “the second one” using the spoken order.',({ask,units})=>{ask('What drinks do we have?',/Orange juice.*Pepsi/);ask('I drank one',/Which/);ask('The second one',/Pepsi/);ask('Okay',/Done/);assert.equal(units('Pepsi'),2)});
test('Correct a usage count','Adjust two to one and check the result.',({ask,units})=>{ask('I used two notebooks',/2 ×/);ask('Make that one',/1 ×/);ask('Yes',/2 left/);assert.equal(units('Notebook'),2)});
test('Overdraw protection','Refuse to use more than available.',({ask,units})=>{ask('I used five notebooks',/only see 3/);assert.equal(units('Notebook'),3)});
test('Undo a mistake','Restore only the changed unit after approval.',({ask,units})=>{ask('I finished one Pepsi',/Mark/);ask('Yes',/Done/);ask('Undo that',/back in stock/);assert.equal(units('Pepsi'),2);ask('Yes',/Restored/);assert.equal(units('Pepsi'),3)});
test('Expired action','Refuse a stale confirmation.',({ask,run,units})=>{ask('Add two eggs',/yes or cancel/i);run('pendingAction.expires=0');ask('Yes',/expired/i);assert.equal(units('eggs'),0)});
test('Interrupt with another question','Drop an unfinished edit when the user asks something else.',({ask,units})=>{ask('Add two eggs',/yes or cancel/i);ask('Do we have notebooks?',/Notebook/);ask('Sure',/no change/i);assert.equal(units('eggs'),0)});
group='Reuse and sorting';
test('Use available scraps','Suggest something based on a saved leftover.',check(['What can I make from leftovers?',/Cardboard box.*divider/i]));
test('Another idea','Keep the object but vary the project.',check(['How can I reuse a glass jar?',/pen holder/i],['Another idea',/buttons|beads/i]));
test('Save a jar without duplicates','Move one existing jar into leftovers.',({ask,run})=>{ask('Can I reuse a glass jar?',/pen holder/i);ask('Save it for reuse',/Mark/);ask('Yes',/Saved for reuse/);assert.equal(run("here().filter(i=>i.name==='Glass jar').length"),1);assert.equal(run("here().find(i=>i.name==='Glass jar').type"),'Usable leftover')});
test('Already saved','Avoid a second record for a saved box.',check(['How can I reuse a cardboard box?',/divider/i],['Keep it for later',/already/i]));
test('Check material','Ask what an ambiguous jar is made of.',check(['Can I reuse a jar?',/made of/i]));
test('Hazard override','Reject ordinary craft suggestions for chemical packaging.',({ask})=>{const a=ask('Can I reuse a chemical glass jar?',/skip reuse|authorised|separate/i);assert.doesNotMatch(a,/pen holder/)});
test('Education and quiz','Move from explanation to a practice answer.',check(['How is plastic recycled?',/flakes/],['Quiz me',/paint/],['special care',/right/i]));
group='Simulated voice';
test('Speech to response','Send a recognised phrase to the speaker.',({voice,run,synth})=>{run("$('talk').onclick()");voice('Any snacks left?',/chips/);assert.match(synth.last.text,/chips/)});
test('Cut playback short','Interrupt speech and restart listening.',({voice,run})=>{run("$('talk').onclick()");voice('Do we have any soap?',/Dove/);run("$('interrupt').onclick()");assert(run('active&&!!mic'));voice('Just Lux',/Lux/)});
test('Stop listening','Stop the session without committing a pending addition.',({voice,run,units})=>{run("$('talk').onclick()");voice('Add two eggs',/yes or cancel/i);run("$('interrupt').onclick()");voice('Stop listening');assert(run('!active&&!mic&&!pendingAction'));assert.equal(units('eggs'),0)});
test('Microphone denied','Explain denial and keep typing available.',({run,ask,turns})=>{run("$('talk').onclick();mic.onerror({error:'not-allowed'})");const actual=run("$('voice').textContent");turns.push({voice:true,input:'[Permission denied]',actual});assert.match(actual,/denied/);ask('Do we have soap?',/5 units/)});
test('Ten-turn voice simulation','Finish ten connected turns, verify one change and resume without a click.',async({run,voice,units})=>{
 run("$('talk').onclick()");
 const script=[['Hi',/Hey/],['Do we have anything to drink?',/Pepsi/],['Which one did I buy yesterday?',/Orange juice/],['I finished one',/Mark/],['Yes',/1 left/],['How many now?',/1 unit/],['Do we have soap?',/5 units/],['Just Dove',/3 units/],['How do you know?',/filter/i],['Thanks',/glad|anytime/i]];
 for(const [q,a] of script){
  voice(q,a);run('while(utter)utter.onend()');await new Promise(r=>setTimeout(r,270));assert(run('active&&!!mic'))
 }
 assert.equal(units('Orange juice'),1)
});

(async()=>{
 const states=new Map();
 const personal=setup({demo:false,data:[['Personal mug',1,null]],states});
 const demo=setup({demo:true,data:null,states});
 assert.equal(demo.units('Dove soap'),3);
 assert.equal(demo.units('Personal mug'),0);
 assert.match(demo.ask('What arrived from Amazon today?'),/notebook/i);
 demo.ask('Mark one Dove soap as used',/mark/i);demo.ask('Yes',/2 left|updated/i);
 assert.equal(setup({demo:true,data:null,states}).units('Dove soap'),2);
 assert.equal(setup({demo:false,data:null,states}).units('Personal mug'),1);
 assert.equal(personal.units('Dove soap'),0);
 console.log('PASS — the release demo seeds once and stores changes separately');
 assert.equal(tests.length,50);
 for(const [i,t] of tests.entries()){
  const c=setup();let fail='';
  try{await t.fn(c)}catch(e){fail=e.message;console.log('FAIL',i+1,t.title,fail,c.turns.slice(-1))}
  finally{c.run('hangup()')}
  results.push({id:i+1,title:t.title,group:t.group,goal:t.goal,turns:c.turns,fail})
 }
 const passed=results.filter(x=>!x.fail).length;
 timings.sort((a,b)=>a-b);
 const data={passed,fixture,results,turns:results.reduce((s,v)=>s+v.turns.length,0),median:timings[Math.floor(timings.length/2)],p95:timings[Math.floor(timings.length*.95)]};
 console.log('Conversation tests',passed,'/ 50',data.turns,'turns, median',data.median,'p95',data.p95);
 if(!process.argv.includes('--no-report'))fs.writeFileSync(process.argv.includes('--demo')?'demo-results.json':'conversation-results.json',JSON.stringify(data,null,2));
 if(passed!==50)process.exitCode=1
})().catch(err=>{console.error(err);process.exitCode=1});

