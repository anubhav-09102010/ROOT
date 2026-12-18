// Run with node waste-knowledge-tests.cjs [path-to-index.html].
// All records are synthetic. The test runner never calls a hosted chat provider.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));

class NodeStub{
 constructor(){this.children=[];this.value='';this.style={};this.dataset={}}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
 add(item){this.append(item)}
 setAttribute(){}
 scrollIntoView(){}
 click(){this.onclick?.()}
}
const nodes=new Map(Array.from(html.matchAll(/\bid="([^"]+)"/g),([,id])=>[id,new NodeStub()]));
const storage=new Map();
const context=vm.createContext({
 console,TextEncoder,crypto:require('node:crypto').webcrypto,setTimeout,clearTimeout,
 document:{body:new NodeStub(),getElementById:id=>nodes.get(id),createElement:()=>new NodeStub(),querySelectorAll:()=>[],addEventListener(){}},
 window:{addEventListener(){}},localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
 Option:class{constructor(text,value=text){this.text=text;this.value=value}}
});
const run=source=>vm.runInContext(source,context);
run(script);
const cases=[];
let turns=0,lastInput='';
const prefixes=['','Root, ','Hey Root, ','Please ','Could you please ','Would you please ','Can you please ','So ','Well, ','Listen, '];
const endings=['?','!','.','?','?','?','?','?','?','?'];
function ask(input,pattern,domain){
 lastInput=input;
 context.input=input;
 const output=run('reply(input)');
 turns++;
 assert.match(output.text,pattern,input+' → '+output.text);
 if(domain)assert(output.source&&new URL(output.source).hostname.endsWith(domain),input+' source: '+output.source);
 return output;
}
function add(level,name,action){cases.push({level,name,action})}
function fixture(rows=[],place='My space'){
 context.fixture=rows;context.place=place;
 run(`resetTurn();save({...studio,practice:place,places:['My space','Studio B'],
  records:fixture.map(([name,stage=0,where=place])=>({...record(name,'','Test',stages[stage]),place:where}))});resetTurn();`);
}

// Level 1: everyday items, including all household streams and dedicated routes.
const everyday=[
 ['banana peels',/wet waste/i],['coffee grounds',/wet waste/i],['food scraps',/wet waste/i],
 ['clean cardboard',/dry waste/i],['clean newspaper',/dry waste/i],['clean plastic bottle',/dry waste/i],
 ['intact glass jar',/dry waste/i],['empty aluminium can',/dry waste/i],['clean steel can',/dry waste/i],
 ['used diaper',/sanitary/i],['used sanitary pad',/sanitary/i],['discarded paint tin',/special care/i],
 ['expired medicine',/special.care/i],['used CFL bulb',/special.care/i],['AA battery',/battery collection/i],
 ['old laptop',/registered e-waste/i],['old mobile phone',/registered e-waste/i],['a milk carton',/bonded layers/i],
 ['broken glass',/broken glass separate/i],['a mirror',/separate from bottle and jar/i]
];
const sorting=[
 item=>'Which bin for '+item,item=>'How do I sort '+item,item=>'Can I recycle '+item,
 item=>'Which bin takes '+item,item=>'What bin for '+item,item=>'How should I sort '+item,
 item=>'What bin takes '+item,item=>'Which bin is for '+item,item=>'How to sort '+item,
 item=>'Which bin '+(/(?:s|grounds)$/.test(item)?'do ':'does ')+item+' go in'
];
for(const [item,expected] of everyday)for(const format of sorting){
 add('1. Everyday sorting',format(item),()=>ask(format(item)+'?',expected));
}

// Level 2: answer a missing material, condition or separation question.
const clarifications=[
 ['bottle','It is glass and intact',/dry waste/i],['empty bottle','It is plastic and clean',/dry waste/i],
 ['jar','Glass, clean and intact',/dry waste/i],['old cup','It is coated paper',/paper-only/i],
 ['plain box','It is made of cardboard and dry',/dry waste/i],['a bag','It is plastic film',/dedicated|collection point/i],
 ['an empty cup','It is a paper cup',/bonded layers/i],['mystery packaging','It is a milk carton',/paper-only/i],
 ['a pizza box','It is greasy and has food stuck to it',/out of clean dry recycling/i],
 ['an old pizza box','It is clean and dry',/clean, dry pizza-box cardboard.*dry waste/i],
 ['paper and plastic','They are stuck together',/paper-only/i],
 ['plastic with paper','They come apart easily',/each part separately/i],
 ['a plastic tube','There is still residue',/exact tube/i],
 ['a used plastic tube','It held paint',/special care/i],
 ['a cracked bottle','It is glass',/broken glass separate/i],
 ['an unidentified item','It is a used sanitary pad',/sanitary/i],
 ['an empty container','It is an expired pesticide bottle',/special.care/i],
 ['a mystery object','It is a labtop',/registered e-waste/i],
 ['a suspicious package','It contains unknown liquid',/set it aside for review/i],
 ['a used plastic tube with a cap','It is empty and held toothpaste',/exact tube/i]
];
for(const [item,detail,expected] of clarifications)for(let i=0;i<prefixes.length;i++){
 const input=prefixes[i]+sorting[i](item)+endings[i];
 add('2. Sorting follow-ups',input+' → '+detail,()=>{
  ask(input,/\?|What was|Check the container and lid/i);
  ask(detail,expected);
 });
}

// Level 3: practical use of stock and leftovers, with different real quantities.
const purchases=[
 ['drawer dividers','cardboard offcuts',/measure the drawer/i],['café counter signs','cardboard offcuts',/away from food preparation/i],
 ['scrapbook supplies','paper offcuts',/large enough/i],['menu signs','cardboard offcuts',/upright/i],
 ['paper craft supplies','paper offcuts',/glue or paint/i]
];
for(const [item,scrap,fit] of purchases)for(let quantity=1;quantity<=20;quantity++){
 add('3. Reuse and purchasing',item+' with '+quantity+' saved pieces',()=>{
  fixture([...Array.from({length:quantity},()=>[scrap,1]),['greasy cardboard',1],['other-place material',1,'Studio B']]);
  const output=ask('Should I buy '+item+'?',fit);
  assert.match(output.text,new RegExp(quantity+' × '+scrap,'i'));
  assert.doesNotMatch(output.text,/greasy|other-place/i);
 });
}
const reuseJobs=[
 ['glass jar','Jam jar',/pen holder/i],['cardboard box','Cardboard box',/drawer dividers/i],
 ['plastic tub','Rigid plastic tub',/cables or stationery/i],['ice cream tub','Ice cream tub',/cables or stationery/i],
 ['glass jar','Pickle jar',/pen holder/i]
];
for(const [idea,product,expected] of reuseJobs)for(let i=0;i<20;i++){
 add('3. Reuse and purchasing',product+' in '+(i%2?'stock':'waste')+' with '+(i+1)+' unrelated records',()=>{
  fixture([[product,i%2?0:2],...Array.from({length:i+1},()=>['Notebook'])]);
  ask('How can I reuse a '+idea+'?',expected);
  ask('Save it for reuse',/mark.*say yes/i);
  ask('Yes',/saved for reuse/i);
  ask('Save it for reuse',/already/i);
  context.product=product;
  assert.equal(run('here().filter(row=>row.name===product).length'),1);
  assert.equal(run('here().find(row=>row.name===product).type'),'Usable leftover');
 });
}

// Level 4: a lesson and its follow-up, then the same principle applied to an item.
const lessons=[
 ['How big is the waste problem','What counts as municipal waste',/2\.56/,/Industrial and construction/i,'How do I dispose of building rubble',/designated collection/i],
 ['How can I prevent waste','What can I check before buying',/borrow|repair/i,/quantity/i,'Should I buy another notebook',/already have 2/i],
 ['How does recycling work','Why does food residue matter',/pulp|flakes/i,/collector/i,'Which bin for greasy paper',/out of clean dry/i],
 ['How do I check local disposal rules','What do I ask my local collector',/four|sanitary/i,/exact item/i,'How do I dispose of household waste',/ward sanitation/i],
 ['Teach me composting','Why add dry leaves to compost',/dry leaves/i,/carbon/i,'How do I sort vegetable scraps',/wet waste/i]
];
for(const [start,question,summary,detail,application,expected] of lessons)for(let i=0;i<10;i++)for(const punct of ['?','.']){
 add('4. Applied lessons',prefixes[i]+start+punct,()=>{
  fixture([['Notebook'],['Notebook']]);
  const output=ask(prefixes[i]+start+punct,summary);
  assert(output.source);
  assert.deepEqual(Array.from(output.buttons),[question+'?']);
  assert(ask(question+'?',detail).source);
  ask(application+'?',expected);
  const offline=run('offlineLessons()');
  assert.doesNotMatch(offline,/<script|<iframe|\bsrc=/i);
  assert(offline.includes(question));
 });
}
const hazards=[
 ['swollen laptop battery',/manufacturer.*before moving/i,'epa.gov'],
 ['used lithium battery',/battery collection/i,'cpcb.gov.in'],
 ['a battrie and a paint can',/separate battery collection/i,'cpcb.gov.in'],
 ['a labtop with its battery',/whole device with its battery/i,'cpcb.gov.in'],
 ['a glass jar containing unknown liquid',/set it aside for review/i,'epa.gov'],
 ['a used syringe',/special.care/i,'cpcb.gov.in'],
 ['expired medicine',/special.care/i,'cpcb.gov.in'],
 ['a fluorescent tube',/special.care/i,'cpcb.gov.in'],
 ['a discarded pesticide bottle',/special.care/i,'cpcb.gov.in'],
 ['a used paint can',/original label/i,'cpcb.gov.in']
];
for(const [item,expected,domain] of hazards)for(const prefix of prefixes){
 const input=prefix+'How do I dispose of '+item+'?';
 add('4. Applied lessons',input,()=>ask(input,expected,domain));
}

// Level 5: score complete quiz rounds, then apply a related real-world decision.
const choiceForms=[n=>String(n),n=>'option '+['A','B','C'][n-1],n=>'number '+['one','two','three'][n-1]];
const correctChoices=[[2,3,1],[2,3,1],[2,3,1]];
const choicesFor=[
 [1,1,1],[1,1,2],[1,1,3],[1,2,1],[1,2,2],[1,2,3],[1,3,1],[1,3,2],[1,3,3],
 [2,1,1],[2,1,2],[2,1,3],[2,2,1],[2,2,2],[2,2,3],[2,3,1],[2,3,2],[2,3,3],
 [3,1,1],[3,1,2],[3,1,3],[3,2,1],[3,2,2],[3,2,3],[3,3,1],[3,3,2],[3,3,3]
];
for(let i=0;i<200;i++){
 const roundIndex=i%3,forms=i%choiceForms.length;
 const applied=hazards[i%hazards.length];
 const plan=choicesFor[Math.floor(i/3)%choicesFor.length];
 add('5. Quiz and application',('round '+(roundIndex+1)+' responses '+plan.join('/')+' then '+applied[0]),()=>{
  const shown=[];
  for(let r=0;r<=roundIndex;r++){
   const output=ask(r?'New quiz round':'Quiz me',/Question 1 of 3/);
   shown.push(output.text);
  }
  assert.equal(new Set(shown).size,shown.length);
  let score=0;
  for(let q=0;q<3;q++){
   const correct=correctChoices[roundIndex][q],choice=plan[q],skip=(i+q)%13===0;
   if(!skip&&choice===correct)score++;
   const scorePattern=new RegExp('First-try score: '+score+' / '+(q+1));
   const scored=ask(skip?'Skip question':choiceForms[(forms+q)%3](choice),scorePattern);
   assert(scored.source);
   if(!skip&&choice!==correct&&(i+q)%2===0){
    ask('Try again',/Practice retry/i);
    ask(choiceForms[(forms+1)%3](correct),scorePattern);
   }
   if(q<2)ask('Next question',new RegExp('Question '+(q+2)+' of 3'));
  }
  ask('How do I dispose of '+applied[0]+'?',applied[1],applied[2]);
 });
}

assert.equal(cases.length,1000);
const summary=new Map();
let failures=0;
for(const {level,name,action} of cases){
 const totals=summary.get(level)||{passed:0,total:0};
 totals.total++;
 summary.set(level,totals);
 try{fixture();action();totals.passed++}
 catch(error){
  if(failures<25)console.error(level,name,'\n  Last input:',lastInput,'\n ',error.message);
  failures++;
 }
}
for(const [level,{passed,total}] of summary)console.log(level+': '+passed+'/'+total);
console.log((cases.length-failures)+'/'+cases.length+' scenario cases passed across '+turns+' chat turns.');
if(failures)process.exitCode=1;
