const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync('index.html','utf8');
const nodes={};
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.dataset={};this.validity={valid:true};this.style={};this.checked=true}
 get valueAsNumber(){return Number(this.value)}
 get selectedOptions(){return [this.children.find(o=>o.value===this.value)||this.children[0]]}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=a}
 add(v){this.append(v)}
 setAttribute(){}
 focus(){}
 showModal(){this.open=true}
 close(){this.open=false;this.onclose?.()}
 getContext(){return new Proxy({},{get:()=>()=>{}})}
}
for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){assert(!nodes[id],id);nodes[id]=new Element(id)}
nodes.scanType.value='New purchase';
const inputs=[50,35,15,10].map(value=>Object.assign(new Element('input'),{value}));
let saved=JSON.stringify({practice:'Home',records:[]});
class MockRecognition{ start(track){this.track=track;this.onstart()} stop(){this.onend()} abort(){} }
const fakeSynth={getVoices:()=>[],speak(u){this.last=u},cancel(){}};
const context={console,bench:process.argv.includes('--bench'),crypto:require('crypto').webcrypto,TextEncoder,AbortController,AbortSignal,btoa,confirm:()=>true,assert,
 window:{SpeechRecognition:MockRecognition,speechSynthesis:fakeSynth,SpeechSynthesisUtterance:class{constructor(t){this.text=t}},addEventListener(){}},Option:class{constructor(text,value=text){Object.assign(this,{text,value,dataset:{}})}},
 navigator:{},setTimeout,clearTimeout,clearInterval,document:{body:new Element("body"),getElementById:id=>{assert(nodes[id],id);return nodes[id]},createElement:t=>new Element(t),querySelectorAll:s=>s==='#dims input'?inputs:[],addEventListener(){}},
 localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},csv:fs.readFileSync('sample-deliveries.csv','utf8')
};
vm.createContext(context);
vm.runInContext(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')),context);
vm.runInContext(fs.readFileSync('AmazonIndia.gs','utf8'),context);
context.connectorFeed=verifyConnector();
vm.runInContext("(async()=>{"+run.toString()+";"+verifyClassification.toString()+";"+verifyFolders.toString()+";"+verifyLearning.toString()+";"+verifyQRRecovery.toString()+";"+verifyProductLookup.toString()+";"+verifyDeliverySync.toString()+";"+verifyShoppingImport.toString()+";await run();changePlace('QA sandbox',true);await verifyClassification();changePlace('Custom lists',true);await verifyFolders();changePlace('Business',true);await verifyLearning();await verifyQRRecovery();changePlace('Barcode tests',true);await verifyProductLookup();changePlace('Delivery tests',true);await verifyDeliverySync();changePlace('Shopping tests',true);await verifyShoppingImport()})()",context).then(()=>console.log('PASS')).catch(err=>{console.error(err);process.exitCode=1});
function verifyConnector(){
 const properties=new Map();
 const events=[];
 let held=false,driveFile='';
 const lock={
  tryLock(){assert.equal(held,false);held=true;return true},
  waitLock(){assert.equal(held,false);held=true},
  releaseLock(){assert.equal(held,true);held=false}
 };
 const services={
  console:{log(){}},
  LockService:{getScriptLock:()=>lock},
  PropertiesService:{getUserProperties:()=>({
   getProperty:key=>properties.get(key),
   setProperty:(key,value)=>properties.set(key,value)
  })},
  Gmail:{Users:{Messages:{
   list(account,options){
    assert.equal(account,'me');assert.match(options.q,/from:amazon\.in/);
    events.push('gmail search');return {messages:[{id:'delivery'},{id:'unrelated'}]};
   },
   get(account,id){
    events.push('gmail read');
    const headers=[
     {name:'From',value:id==='delivery'?'delivery@amazon.in':'other@example.com'},
     {name:'Subject',value:'Delivered today'},
     {name:'Authentication-Results',value:'dkim=pass header.d=amazon.in;'}
    ];
    const body=Buffer.from('123-4567890-1234567\nItem: Cotton towels\nQuantity: 2').toString('base64url');
    return {payload:{headers,mimeType:'text/plain',body:{data:body}}};
   }
  }}},
  Drive:{Files:{
   create(metadata,blob){
    assert.equal(metadata.name,'ROOT-Amazon-India.json');
    events.push('drive create');driveFile=blob.getDataAsString();return {id:'private-fixture'};
   },
   update(metadata,id,blob){
    assert.equal(id,'private-fixture');
    events.push('drive update');driveFile=blob.getDataAsString();
   }
  }},
  Utilities:{
   DigestAlgorithm:{SHA_256:'sha256'},
   computeDigest:(algorithm,value)=>require('node:crypto').createHash(algorithm).update(value).digest(),
   base64EncodeWebSafe:bytes=>Buffer.from(bytes).toString('base64url')+'=',
   base64DecodeWebSafe:value=>Buffer.from(value,'base64url'),
   newBlob:value=>({getDataAsString:()=>Buffer.from(value).toString('utf8')})
  }
 };
 vm.createContext(services);
 vm.runInContext(fs.readFileSync('AmazonIndia.gs','utf8'),services);
 services.syncRootDeliveries();
 const firstFeed=driveFile;
 services.syncRootDeliveries();
 assert.equal(driveFile,firstFeed);
 assert.equal(JSON.parse(firstFeed).length,1);
 assert.equal(JSON.parse(firstFeed)[0].quantity,2);
 assert.equal(events.filter(e=>e==='drive create').length,1);
 assert.equal(events.filter(e=>e==='drive update').length,1);
 assert(!firstFeed.includes('123-4567890-1234567'));
 const beforePause=events.length;
 services.pauseRootDeliverySync();services.syncRootDeliveries();
 assert.equal(events.length,beforePause);
 assert.equal(held,false);
 services.resumeRootDeliverySync();services.syncRootDeliveries();
 assert.equal(events.filter(e=>e==='drive update').length,2);
 console.log('PASS — mocked Gmail and Drive export, unrelated mail rejected, paused sync has no service calls');
 return firstFeed;
}
async function verifyDeliverySync(){
 const orderId='123-4567890-1234567',name='Cotton towels',date=day();
 const row={orderId,name,status:'Delivered',quantity:2,purchaseDate:date,deliveryDate:date};
 const [key]=await deliveryKeys(orderId,name);
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(orderId)));
 const feedId=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_');
 assert.equal(JSON.parse(connectorFeed)[0].orderId,feedId);
 await importOrders([row]);
 await Promise.all([importOrders([row]),importOrders(JSON.parse(connectorFeed))]);
 assert.equal(here().length,2);
 assert.equal(studio.deliveries[key].delivered,2);
 assert.match(reply('What did I buy on Amazon today?').text,/Cotton towels/i);
 await importOrders([{...row,quantity:1},{...row,quantity:4,status:'Cancelled'}]);
 assert.equal(inStock().length,2);
 assert.match($('result').textContent,/Check 1 delivery/);
 await importOrders([{...row,quantity:3}]);
 assert.equal(inStock().length,3);
 const used=here()[0].id;
 save({...studio,records:studio.records.map(item=>item.id===used?{...item,type:'Used'}:item)});
 const returned={...row,orderId:feedId,status:'Returned',quantity:1};
 await importOrders([returned]);await importOrders([returned]);
 assert.equal(inStock().length,1);
 assert.equal(here().filter(item=>item.type===returnedStage).length,1);
 assert.equal(here().find(item=>item.id===used).type,'Used');
 await importOrders([{...returned,quantity:3}]);
 assert.equal(inStock().length,0);
 assert.equal(studio.deliveries[key].returned,2);
 assert.match($('result').textContent,/Check 1 delivery/);
 changePlace('Wrong delivery place',true);
 await importOrders([{...row,quantity:4}]);
 assert.equal(here().length,0);
 changePlace('Delivery tests',false);
 const legacy={...row,orderId:'older',name:'Legacy item'};
 const [oldKey]=await deliveryKeys(legacy.orderId,legacy.name);
 save({...studio,imported:[...(studio.imported||[]),oldKey]});
 await importOrders([legacy]);
 assert.equal(here().length,3);
 assert.match($('result').textContent,/Check 1 delivery/);
 const file={size:100,text:async()=>JSON.stringify([{...row,quantity:4}])};
 const session=++watchSession;
 writable=false;await readFile(file,session);writable=true;
 assert.equal(studio.deliveries[key].delivered,3);
 await readFile(file,session);
 assert.equal(studio.deliveries[key].delivered,4);
 assert.equal(inStock().length,1);
 const pending=readFile({size:100,text:async()=>JSON.stringify([{...row,quantity:5}])},session);
 disconnect();await pending;
 assert.equal(studio.deliveries[key].delivered,4);
 await importOrders([]);
 assert.equal(inStock().length,1);
 console.log('PASS — delivery deltas, connector and file deduplication, returns, legacy records, retry and disconnect');
}
async function verifyShoppingImport(){
 const orderId='SAMPLE-123',name='Cotton cleaning cloth',date=day();
 const fileHeader='Order Reference,Product Name,Quantity,Status,Delivery Date\n';
 const file=body=>$('shoppingFile').onchange({target:{files:[{size:500,text:async()=>body}],value:'test.csv'}});
 const confirmImport=()=>$('confirmShoppingImport').onclick();
 const delivered={orderId,name,quantity:2,status:'Delivered',deliveryDate:date};
 $('shoppingApp').value='flipkart';
 await importOrders([delivered]);
 await file(fileHeader+[orderId,name,2,'Delivered',date].join(',')+'\nSAMPLE-456,Frying pan,1,Cancelled,');
 assert.equal($('shoppingPreview').hidden,false);
 assert.equal(here().filter(i=>i.origin==='Flipkart').length,0);
 writable=false;
 try{await confirmImport()}finally{writable=true}
 assert.equal($('shoppingPreview').hidden,false);
 assert.equal(here().filter(i=>i.origin==='Flipkart').length,0);
 await Promise.all([confirmImport(),confirmImport()]);
 assert.equal(here().filter(i=>i.origin==='Flipkart').length,2);
 assert.equal(here().filter(i=>i.origin==='Amazon India').length,2);
 assert.match(reply('What arrived from Flipkart today?').text,/2 × Cotton cleaning cloth/);

 $('shoppingReference').value=orderId;
 $('shoppingProduct').value=name;
 $('shoppingNumber').value='2';
 $('shoppingStatus').value='Delivered';
 $('shoppingDate').value=date;
 $('shoppingOrder').onsubmit({preventDefault(){}});
 await confirmImport();
 assert.equal(here().length,4);
 await file(JSON.stringify([{...delivered,quantity:1,status:'Returned'}]));
 await confirmImport();
 const returned=here().filter(i=>i.type===returnedStage);
 assert.equal(returned.length,1);
 assert.equal(returned[0].origin,'Flipkart');
 await file(JSON.stringify([{...delivered,quantity:1,status:'Returned'}]));
 await confirmImport();
 assert.equal(here().filter(i=>i.type===returnedStage).length,1);

 await file(fileHeader+'SAMPLE-456,Frying pan,1,Delivered,\nBROKEN,partial');
 assert.equal($('shoppingPreview').hidden,true);
 assert.match($('result').textContent,/wrong number of columns/);
 await file(JSON.stringify([{...delivered,deliveryDate:'2026-02-31'}]));
 assert.equal($('shoppingPreview').hidden,true);
 assert.match($('result').textContent,/YYYY-MM-DD/);
 await file(JSON.stringify([{...delivered,orderId:'SAMPLE-789'}]));
 $('cancelShoppingImport').onclick();
 await confirmImport();
 assert.equal(here().length,4);

 await file(JSON.stringify([{...delivered,orderId:'SAMPLE-789'}]));
 const inFlight=confirmImport();
 $('add').onclose();
 await inFlight;
 assert.equal(here().length,4);
 assert.equal($('shoppingPreview').hidden,true);
 console.log('PASS — Flipkart preview, duplicate and return handling, retailer separation, validation and cancellation');
}
async function verifyQRRecovery(){
 const before=here().length;
 const camera=$('camera'),status=$('result'),preview=$('preview');
 navigator.mediaDevices={getUserMedia:async()=>{throw Object.assign(Error('denied'),{name:'NotAllowedError'})}};
 await scan('a code with no saved match');
 assert.equal($('match').hidden,false);
 await camera.onclick();
 assert.match(status.textContent,/Camera access blocked.*QR image/);
 assert.equal($('match').hidden,true);
 assert.equal(preview.hidden,true);
 assert.equal(camera.textContent,'Start camera');
 let grant,stopped=false;
 navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{grant=resolve});
 const attempt=camera.onclick();
 await camera.onclick();
 grant({getTracks:()=>[{stop(){stopped=true}}]});
 await attempt;
 assert.equal(stopped,true);
 assert.equal(status.textContent,'Camera stopped.');
 await scan('   ');
 assert.match(status.textContent,/Unreadable QR code/);
 assert.equal(here().length,before);
 console.log('PASS — camera denial, late permission after cancellation, unreadable QR payload, no inventory writes');
}
async function verifyProductLookup(){
 const code='3017620422003',none='2000000000008';
 let calls=0,respond,signal;
 const response={ok:true,status:200,json:async()=>({code,name:'Test spread',brand:'Test brand',size:'400 g'})};
 globalThis.fetch=async(url,options)=>{
  assert.equal(url,'/api/product');
  assert.equal(JSON.parse(options.body).code,code);
  calls++;return response;
 };
 await scan('https://id.gs1.org/01/'+code+'/21/private-serial');
 assert.equal(calls,0);
 assert.equal($('lookupCode').hidden,false);
 await $('lookupCode').onclick();
 assert.match($('codeDescription').textContent,/Test spread · Test brand · 400 g/);
 assert.equal(here().length,0);
 $('rejectCode').onclick();$('confirmCode').onclick();
 assert.equal(here().length,0);
 $('productCode').value=code;
 const submit=()=>$('codeForm').onsubmit({preventDefault(){}});
 await submit();
 $('confirmCode').onclick();$('confirmCode').onclick();
 assert.equal(here().length,1);
 assert.equal(here()[0].gtin,'0'+code);
 await scan(code);
 assert.equal($('codeSuggestion').hidden,false);
 assert.equal(here().length,1);
 assert.equal(calls,2);
 $('productCode').value='3017620422004';await submit();
 assert.equal(calls,2);
 assert.match($('result').textContent,/Check the barcode/);
 $('productCode').value=none;
 globalThis.fetch=async()=>({status:404});
 await submit();
 assert.match($('result').textContent,/No product found/);
 assert.equal(here().length,1);
 globalThis.fetch=async()=>{throw Error('Offline')};
 await submit();
 assert.match($('result').textContent,/Online lookup is unavailable/);
 $('productName').value='Workshop screws';$('productName').oninput();$('storeItem').onclick();
 assert.equal(here()[0].name,'Workshop screws');
 globalThis.fetch=async(url,options)=>{signal=options.signal;return new Promise(resolve=>{respond=resolve})};
 await scan(none);
 const lookup=$('lookupCode').onclick();
 $('add').onclose();
 assert.equal(signal.aborted,true);
 respond(response);await lookup;
 assert.equal($('codeSuggestion').hidden,true);
 assert.equal(here().length,2);
 console.log('PASS — scanned and entered codes, confirmation, rejection, checksum, no results, offline entry and cancelled lookup');
}
async function verifyLearning(){
 const list="Bathroom|Oral care:toothpaste,dental floss,electric toothbrush|Hair care:conditioner,hair serum,shampoo|Bathing:shower gel,bath soap,loofah|Skin care:face wash,sunscreen,body lotion|Cleaning:toilet cleaner,tile cleaner,toilet brush\nGardening|Seeds:tomato seeds,seed packet,sapling|Soil:coco peat,potting mix,vermicompost|Watering:garden hose,watering can,sprinkler|Tools:trowel,garden rake,gardening gloves|Planters:grow bag,terracotta pot,flower pot\nGarage|Tools:mallet,spanner,socket set|Fasteners:hex nut,wall plug,bolt|Auto parts:wiper blade,oil filter,spark plug|Fluids:motor oil,coolant,brake fluid|Car care:car shampoo,car polish,car wax\nMall|Footwear:running shoes,trainers,loafers|Electronics:smartphone,keyboard,usb cable|Fashion:jeans,kurta,t shirt|Accessories:leather wallet,backpack,sunglasses|Beauty:lipstick,mascara,perfume\nCafé|Coffee:espresso,cold brew,arabica beans|Tea:matcha,green tea,chai|Bakery:croissant,banana bread,muffin|Takeaway:coffee cup,paper straw,cup sleeve|Equipment:espresso machine,coffee grinder,milk frother\nRestaurant|Produce:spinach,onion,fresh basil|Spices:ground turmeric,cumin,garam masala|Pantry:basmati rice,atta,dal|Cookware:frying pan,pressure cooker,ladle|Tableware:dinner plate,spoon,tumbler".split('\n'),cases=[];for(const line of list){const [section,...items]=line.split('|');defineFolders(section,items.map(s=>s.split(':')[0]).join(','));for(const pair of items){let [cat,names]=pair.split(':');for(const name of names.split(','))cases.push({section,name,cat})}}
 const plan=folderPlan(studio,studio.practice);
 for(const c of cases){
  const r=suggest(c,studio,plan);
  assert.equal(shelfOf(r.id)?.name,c.cat,c.name+' · '+r.why)
 }
 assert.equal(pathName(shelfOf(suggest({name:'trowel'}).id)),'Gardening › Tools');
 assert.equal(pathName(shelfOf(suggest({name:'spanner'}).id)),'Garage › Tools');
 assert.equal(suggest({name:'unknown prism'}).id,'');
 assert.equal(suggest({name:'used coffee wrapper'}).id,'');
 assert.equal(profileFor().keepChat,false);
 rememberExchange('anything','answer');assert.equal(profileFor().chats.length,0);
 save(withProfile(studio,{keepChat:true,reviewFirst:true}));
 rememberExchange('where is the soap','bathroom');
 assert.equal(profileFor().chats.length,1);
 const original=studio.practice;
 assert.equal(JSON.parse(localStorage.getItem(storageKey)).profiles.find(p=>p.place===original).keepChat,true);
 const garden=findFolder('Gardening Tools').id,garage=findFolder('Garage Tools').id;
 for(const [section,id] of [['Garage',garage],['Gardening',garden]]){
  assert(save(learnFolder(studio,{name:'Skyrail',section},id)))
 }
 assert.equal(suggest({name:'Skyrail',section:'Garage'}).id,garage);
 assert.equal(suggest({name:'Skyrail',section:'Gardening'}).id,garden);
 assert.equal(suggest({name:'Skyrail'}).id,'');
 assert.equal(statReport().n,0);
 const pastry=findFolder('Bakery').id,coffee=findFolder('Coffee').id;
 for(const name of ['espresso','cappuccino','latte','mocha']){
  assert.equal(suggest({name}).id,coffee);
  assert(save(learnFolder(studio,{name},pastry)));
  assert.equal(suggest({name}).id,pastry)
 }
 assert.equal(statReport().n,4);assert.equal(statReport().ok,0);
 const cautious=suggest({name:'arabica'});
 assert.equal(cautious.id,'');assert.equal(cautious.candidate,coffee);
 assert(save(learnFolder(studio,{name:'arabica'},coffee)));
 assert(save(learnFolder(studio,{name:'robusta'},coffee)));
 assert(save(learnFolder(studio,{name:'cold brew'},coffee)));
 assert(save(learnFolder(studio,{name:'coffee powder'},coffee)));
 assert.equal(suggest({name:'americano'}).id,coffee);
 assert.equal(statReport().ok,4);
 assert(save(learnFolder(studio,{name:'espresso'},pastry)));
 assert.equal(statReport().ok,4);
 const memo=JSON.parse(localStorage.getItem(storageKey));
 assert.equal(suggest({name:'latte'},memo).id,pastry);
 $('openBrain').onclick();assert.equal($('signals').children.length,4);$('brain').close();
 changePlace('Private sandbox',true);assert(!profileFor().keepChat);assert.equal(profileFor().events.length,0);
 assert.equal(suggest({name:'espresso'}).id,'');
 changePlace(original,false);assert(profileFor().reviewFirst);
 $('journalMode').checked=false;$('journalMode').onchange();assert.equal(profileFor().chats.length,0);
 $('clearLearning').onclick();assert.equal(profileFor().events.length,0);
 assert.equal(suggest({name:'latte'}).id,coffee);
 assert.throws(()=>readCatalogue('name,quantity\ntest,-1'));
 assert.throws(()=>readCatalogue('sku,quantity\nFood,1'));
 assert.throws(()=>readCatalogue('name,sku,quantity\nItem,3'));
 const raw=readCatalogue('sku,section,name,quantity\n001,Café,"coffee grinder, new",2\n002,Garage,spanner,3\n003,,mystery object,5');
 assert.equal(raw[0].sku,'001');
 const rows=await scoreRows(raw,studio,studio.practice);
 assert.equal(rows[1].r.id,garage);assert.equal(rows[2].r.id,'');
 assert.equal(readCatalogue(csvCatalogue(rows)).length,3);
 assert.equal(readCatalogue('[{"name":"Spanner","quantity":2.5}]')[0].quantity,2.5);
 catalogues.set(studio.practice,raw);await refreshCatalogue();assert.equal($('bulkList').children.length,3);
 $('bulkFilter').value='unfiled';filterCatalogue();assert.equal($('bulkList').children.length,1);
 assert.equal(here().length,0);
 console.log('PASS - '+cases.length+' domain cases in six settings, feedback, performance policy, opt-in history, isolation, review, catalogue import and export');
 if(bench){
  const t=Date.now();
  const data=Array.from({length:100000},(_,n)=>{const c=cases[n%cases.length];return [n,c.section,c.name+' model '+n,3].join(',')}).join('\n');
  const input=readCatalogue('sku,section,name,quantity\n'+data);
  const result=await scoreRows(input,studio,studio.practice);
  assert.equal(result.length,100000);
  const actual=result.filter((x,n)=>plan.byId.get(x.r.id)?.name===cases[n%cases.length].cat).length;
  console.log('Synthetic 100000 rows · '+actual+' expected matches in '+(Date.now()-t)+' ms');
  assert.equal(actual,100000)
 }
}
async function verifyFolders(){
 assert.equal(folders().length,0);
 reply('add orange juice');reply('yes');assert.equal(here()[0].folder,'');
 assert.match(reply('Create section Kitchen').text,/What categories/);
 assert.match(reply('Beverage, Freeze items, Snacks').text,/Created/);
 assert.equal(folders().length,3);
 const beverage=findFolder('Beverage'),cold=findFolder('Freeze items'),snacks=findFolder('Snacks');
 assert.equal(here()[0].folder,beverage.id);
 const cases=[
  [beverage,'fresh orange juice|Coca Cola|mango lassi|hot chocolate|soft drink|iced tea|coffee|chocolate milk|7up|Frooti'],
  [cold,'frozen pizza|frozen peas|kulfi|ice cream|frozen snacks|box of ice cream|ice cubes'],
  [snacks,'packet of chips|popcorn|Lays|crisps|bag of chips|Britannia cookies|namkeen|cheese crackers|salted wafers'],
  [null,'unknown ornament|empty juice bottle|coffee wrapper|ice cream tub|paint can']
 ];
 let n=0;
 for(const [c,line] of cases)for(const name of line.split('|')){
  assert.equal(suggest({name}).id,c?.id||'',name);n++
 }
 assert(defineFolders('kitchen',' snacks ').error);
 assert.equal(folders().length,3);
 assert.match(reply('add two frozen pizzas and one coffee').text,/Freeze items/);reply('yes');
 assert.equal(here().filter(i=>i.folder===cold.id).length,2);
 assert.match(reply('show items in kitchen').text,/4 in stock/);
 assert.match(reply('Add one Zingo').text,/Where should I file/);reply('Snacks');reply('cancel');
 assert.equal(suggest({name:'Zingo'}).id,'');
 reply('Add one Zingo');reply('Snacks');reply('yes');
 assert.equal(suggest({name:'Large Zingo'}).id,snacks.id);
 assert.match(reply('add one cookie to Beverage').text,/Beverage/);reply('yes');
 assert.equal(suggest({name:'cookie'}).id,beverage.id);
 await scan('{"name":"mango juice"}');assert.equal(here()[0].folder,beverage.id);
 await importOrders([{orderId:'new-order',name:'frozen paratha',status:'Delivered',quantity:1}]);
 assert.equal(here()[0].folder,cold.id);
 $('sectionName').value='Desk';$('shelfNames').value='Project grey';$('shelfHints').value='paper clips, spiral binder';
 $('shelfForm').onsubmit({preventDefault(){}});
 const desk=findFolder('Project grey');
 assert.equal(suggest({name:'large paper clips'}).id,desk.id);
 $('productName').value='spiral binder';$('productName').oninput();
 assert.equal($('fileTo').value,desk.id);
 $('units').value='2';$('storeItem').onclick();
 assert.equal(here()[0].folder,desk.id);
 $('filterShelf').value=desk.id;render();assert.equal($('records').children.length,2);
 $('filterShelf').value=':kitchen';render();assert.equal($('records').children.length,8);
 $('allItems').onclick();
 const allCount=here().length;
 assert(defineFolders('Work','Oddments','spiral binder',desk.id).added);
 assert.equal(here()[0].folder,desk.id);assert.equal(shelfOf(desk.id).name,'Oddments');
 assert(removeFolder(desk.id));assert.equal(here().length,allCount);assert.equal(here()[0].folder,'');
 const stored=JSON.parse(localStorage.getItem(storageKey));
 assert.equal(suggest({name:'Zingo'},stored).id,snacks.id);
 assert(defineFolders('Office','Snacks').added);
 assert.equal(findFolder('Snacks'),null);
 assert.equal(suggest({name:'nachos'}).id,'');
 assert.equal(findFolder('Kitchen Snacks').id,snacks.id);
 reply('add a battery to Kitchen > Snacks');reply('yes');
 assert.equal(here()[0].folder,snacks.id);assert.equal(here()[0].category,'Special handling');
 const place=studio.practice;
 changePlace('Different place',true);assert.equal(folders().length,0);
 assert.equal(suggest({name:'Zingo'}).id,'');
 assert(defineFolders('','Studio > Cubbies, Tins').added);
 assert.equal(findFolder('Cubbies').section,'Studio');
 changePlace(place,false);assert.equal(folders().length,4);
 assert.equal(suggest({name:'Zingo'}).id,snacks.id);
 assert(removeFolder(snacks.id));assert.equal(suggest({name:'Zingo'}).id,'');
 console.log('PASS - '+n+' personal category examples, nested paths, place isolation, learning, collisions, hints, filters, cancellation, rename, deletion, stock, scan, manual and order entry');
}
// Keep these cases separate from the training catalogue. The suite is a
// regression check of expected behaviours, not a population accuracy estimate.
async function verifyClassification(){
 const fixtures={
  'Glass':['Borosilicate flask','Tall glass bottles','glass storage jar'],
  'Plastic':['Rigid plastic tubes','white plastic tub','HDPE shampoo bottle'],
  'Metal':['Stainless steel dabba','crumpled aluminium foil','copper pipe'],
  'Textiles':['faded blue jeans','cotton canvas','pink wool sweater'],
  'Wood':['bamboo strip','oak wood scrap','wooden stirrer'],
  'Paper & cardboard':['Classmate ruled notebook','flattened cardboard boxes','blue chart paper'],
  'Electronics':['Apple iPhone 15','USB charging cable','old wired headphones'],
  'Personal care':['Lux soaps','mint toothpaste','Dove body wash'],
  'Art supplies':['colour pencils','wax crayons','paint brushes'],
  'Sanitary':['used sanitary pads','disposable diapers'],
  'Special handling':['drained AA batteries','glass cleaner','paint tins','broken glass jar','used CFL bulb','plastic medicine bottle','expired pesticide','cracked glass thermometer','mouldy bread'],
  'Food & garden':['banana peels','crushed egg shells','dry tea leaves'],
  'Food & drink':['fresh apples','two eggs','sealed oats'],
  'Rubber':['old rubber mat','discarded tyre'],
  'Needs review':['empty bottle','Amul ice cream tub','mystery cube','paper cup with plastic lid','steel and wood','milk carton','Apple iPhone case','toothpaste tube','plastic coated paper','refill pouch','glass jar with metal lid','unlabelled box','empty tub','jar']
 };
 let n=0;
 for(const [label,names] of Object.entries(fixtures))for(const name of names){
  assert.equal(categoryFor({name}),label,name);n++
 }
 console.log('PASS - '+n+' classification cases, '+model.count+' distinct catalogue examples');
 assert.throws(()=>train({Glass:'glass',Metal:'glass'}));
 assert.equal(train({Glass:'glass|GLASS|glass'}).count,1);
 assert.match(reply('Classify a plastic tube').text,/Plastic/);
 assert.match(reply('What should I do with a plastic tube?').text,/residue/);
 assert.match(reply('What should I do with an ice cream tub?').text,/rigid plastic/);
 const home=studio.practice;
 assert.match(reply('Add two bottles').text,/packaging/);
 assert.match(reply('glass').text,/yes or cancel/);assert.equal(here().length,0);
 reply('cancel');assert.equal(here().length,0);
 reply('Add two bottles');reply('glass');reply('yes');
 assert.equal(here().length,2);assert(here().every(r=>r.category==='Glass'));
 assert.equal(categoryFor({name:'bottle'}),REVIEW);
 assert.match(reply('add one bottle').text,/packaging/);reply('cancel');
 reply('Store two Nimbo tokens');reply('metal');reply('yes');
 assert.equal(categoryFor({name:'large Nimbo token'}),'Metal');
 const stored=JSON.parse(localStorage.getItem(storageKey));
 assert.equal(stored.records.filter(i=>i.place===home).length,4);assert.equal(stored.records[0].category,'Metal');
 assert.equal(classify({name:'Nimbo token'},stored).label,'Metal');
 changePlace('Café',true);assert.equal(categoryFor({name:'Nimbo tokens'}),REVIEW);
 reply('add an unknown brick');changePlace(home,false);reply('yes');assert.equal(here().length,4);
 assert.equal(categoryFor({name:'Nimbo tokens'}),'Metal');
 const r=here()[0];markCategory(r,'Wood');assert.equal(here()[0].category,'Wood');
 markCategory(r,null);assert.equal(here()[0].category,REVIEW);
 assert.equal(classify({name:'AA battery',override:'Glass'}).label,'Special handling');
 reply('add one plastic tube and two notebooks');reply('yes');
 assert.equal(here().length,7);assert.equal(here()[0].category,'Plastic');assert.equal(here()[2].category,'Paper & cardboard');
 reply('add unknown sample');reply('skip');reply('yes');assert.equal(here()[0].category,REVIEW);
 assert.match(reply('show items for review').text,/unknown sample/);
 await scan('{"name":"Wool blanket"}');assert.equal(here()[0].category,'Textiles');
 await importOrders([{orderId:'new',name:'Stainless steel bowl',quantity:2,status:'Delivered'}]);
 assert.equal(here()[0].category,'Metal');
 $('productName').value='Unfamiliar gadget';$('units').value='3';$('checkName').onsubmit({preventDefault(){}});
 assert.equal($('newCategory').value,REVIEW);$('newCategory').value='Electronics';$('storeItem').onclick();
 assert.equal(here().filter(i=>i.category==='Electronics').length,3);
 assert.equal($('storeItem').hidden,true);
 $('reviewQueue').onclick();assert.equal($('category').value,REVIEW);
 $('allItems').onclick();
 reply('add waste cardboard box');reply('yes');assert.match(reply('reuse ideas').text,/divider/);
 const before=here().length;
 const write=localStorage.setItem;localStorage.setItem=()=>{throw Error('full')};
 reply('add ten apples');assert.match(reply('yes').text,/couldn’t save/);assert.equal(here().length,before);
 $('openInv').onclick();
 const item=here()[0],stage=$('records').children[0].children[2].children[0];
 stage.value='Used';stage.onchange();
 assert.equal(stage.value,item.type);
 assert.equal(here()[0].type,item.type);
 assert.equal($('learnStatus').textContent,storageSaveError);
 localStorage.setItem=write;
 stage.value='Used';stage.onchange();
 assert.equal(here()[0].type,'Used');
 assert.equal($('learnStatus').textContent,'');
 $('inventory').close();
 console.log('PASS - confirmation, learning, storage, place boundaries, manual entry, scan, import, reuse and failed writes');
}
async function run(){
 assert.equal(studio.records.length,0);
 await scan(demoQR);
 assert.equal(studio.records.length,1);
 assert.equal(categoryFor(studio.records[0]),'Personal care');
 await scan('https://example.com/unknown');
 assert.equal(studio.records.length,1);assert(!$('match').hidden);
 $('known').value=studio.records[0].id;$('bind').onclick();
 await scan('https://example.com/unknown');
 assert.equal(studio.records.length,3);
 const feed=parseOrders(csv);await importOrders(feed);await importOrders(feed);
 assert.equal(studio.records.length,6);
 assert.equal(studio.records.filter(i=>i.name==='Glass jar').length,2);
 assert.equal(studio.records.filter(i=>i.name==='Laptop').length,0);
 assert.equal(parseOrders('Order ID,Product Name,Quantity,Status\n1,"Paper, white",1,Delivered')[0].name,'Paper, white');
 const control=$('records').children[0].children[2].children[1].children[1];
 control.value='Metal';control.onchange();
 assert.equal(categoryFor({name:'Glass jar large'}),'Metal');
 changePlace('My library',true);assert.equal(here().length,0);
 assert.equal(categoryFor({name:'Glass jar large'}),'Glass');changePlace('My space',false);
 assert.equal(categoryFor({name:'Paint container'}),'Special handling');
 const from='Amazon <orders@amazon.in>',body='123-4567890-1234567\nItem: Glass jar\nQty: 2',auth='dkim=pass header.i=@amazon.in;';
 assert.equal(extractDelivery(from,'Delivered today',body,auth).quantity,2);
 assert.equal(extractDelivery(from,'Cancelled',body,auth),null);
 assert.equal(extractDelivery(from,'Delivered',body,''),null);
 assert.equal(extractDelivery('fraud@example.com','Delivered',body,auth),null);
 assert.equal(extractDelivery(from,'Delivered',body+'\nItem: soap',auth),null);
 await importOrders(parseOrders('orderId,name,quantity,status,asin,gtin\n14,Cotton bag,1,Delivered,B012345678,1234567890123'));
 await scan('https://www.amazon.in/dp/B012345678?ref=test');
 assert.equal(studio.records[0].name,'Cotton bag');
 await scan('https://id.gs1.org/01/01234567890123');
 assert.equal(studio.records.length,9);
 await scan('https://unknown.example/dp/B012345678');
 assert.equal(studio.records.length,9);
 assert.match(reply("tell me that do we have soaps in stocks").text,/3 × Dove soap/);
 assert.match(reply("have you stocked the items that i have bought todays from amazon").text,/can’t verify/);
 await importOrders([{orderId:'x',name:'Soap',brand:'Lux',quantity:2,status:'Delivered',purchaseDate:day()}]);
 assert.match(reply("what have I bought today from Amazon").text,/2 × Lux Soap/);
 assert.match(reply("do we have soaps in stock").text,/5 units/);
 assert.match(reply("What should I do with my ice cream tub that I bought yesterday?").text,/rigid plastic/);
 assert.match(reply('yeah, it can be used in future').text,/Save one/);
 assert.match(reply('yes').text,/Saved for reuse/);
 assert.equal(here()[0].type,'Usable leftover');
 assert.match(reply('add three Pears soaps').text,/Say yes/);
 reply('yes');assert.match(reply('how many Pears soaps do we have').text,/3 units/);
 reply('mark one Pears soap as used');reply('yes');assert.match(reply('how many Pears soaps do we have').text,/2 units/);
 reply('add two eggs');reply('cancel');assert.match(reply('do we have eggs').text,/couldn’t find/);
 assert.match(reply('Create place Kitchen').text,/Kitchen/);assert.equal(here().length,0);
 assert.match(reply('switch to My space').text,/My space/);
 assert.match(reply('how does recycling work').text,/pulp/);
 assert.match(reply('Can I recycle a battery').text,/battery collection/);
 assert.match(reply('Which bin does my bottle go in?').text,/made of/);
 const glassSorting=reply('Glass, clean and intact');
 assert.match(glassSorting.text,/dry waste.*local collector/);
 assert.match(glassSorting.source,/cpcb\.gov\.in/);
 assert.match(reply('Which bin for a pizza box?').text,/grease/);
 assert.match(reply('It has grease and is greasy').text,/out of clean dry recycling/);
 assert.match(reply('Can I recycle plastic coated paper?').text,/paper-only/);
 assert.match(reply('Which bin for broken glass?').text,/Keep broken glass separate/);
 assert.match(reply('Which bin for a glass jar with a metal lid?').text,/Check the container and lid separately/);
 assert.match(reply('Can I recycle paper and plastic?').text,/bonded together/);
 assert.match(reply('They are stuck together').text,/out of paper-only/);
 assert.match(reply('Which bin for a used diaper?').text,/separately for sanitary/);
 assert.match(reply('How do I sort banana peels?').text,/wet waste/);
 assert.match(reply('Which bin for a plastic tube?').text,/residue/);
 assert.match(reply('It held paint').text,/authorised collection route/);
 assert.match(reply('Which bin for a mystery object?').text,/made of/);
 assert.match(reply('Do we have any soaps?').text,/Lux/);
 const disposalCases=[
  ['How do I dispose of wet waste?',/Remove packaging.*authorised wet-waste/,'cpcb.gov.in'],
  ['How should I dispose of dry waste?',/accepts.*non-recyclable dry waste/,'cpcb.gov.in'],
  ['How can I dispose of used sanitary pads?',/Securely wrap.*separate sanitary stream/,'cpcb.gov.in'],
  ['Where can I drop off an expired medicine?',/Keep it separate.*authorised collector/,'cpcb.gov.in'],
  ['How do I dispose of a used battery?',/confirm the battery type and condition/,'eprbattery.cpcb.gov.in'],
  ['Where can I take an old laptop?',/intact.*take-back.*registered e-waste recycler/,'eprewaste.cpcb.gov.in'],
  ['How do I dispose of a glass jar?',/Empty them.*whether your collector accepts/,'epa.gov'],
  ['Where do I take an aluminium can?',/Remove food residue.*dry/,'epa.gov'],
  ['How do I dispose of clean cardboard?',/Flatten boxes.*ask before/,'epa.gov'],
  ['How do I get rid of a plastic bottle?',/remove residue.*Confirm the exact shape/,'epa.gov'],
  ['How do I dispose of a milk carton?',/Empty the packaging.*ask the local collector/,'epa.gov'],
  ['Where do I take old fabric?',/donation service that confirms acceptance/,'cpcb.gov.in'],
  ['How do I dispose of building rubble?',/designated collection or drop-off route/,'cpcb.gov.in']
 ];
 for(const [message,pattern,host] of disposalCases){
  const result=reply(message);
  assert.match(result.text,pattern,message);
  assert.match(result.text,/ward sanitation office or gram panchayat/,message);
  assert(result.source.includes(host),message);
  assert.doesNotMatch(result.text,/(?:^|[.!?] )your (?:municipality|collector) (?:will take|takes|accepts)\b/i,message);
 }
 assert.match(reply('How do I dispose of a bottle?').text,/made of/);
 assert.match(reply('It is glass and intact').text,/Empty them.*remove food residue/);
 assert.match(reply('How do I dispose of a mystery object?').text,/made of/);
 const specialCases=[
  ['Can I recycle a battrie with cardboard?',/battery collection.*confirm the battery type/,'eprbattery.cpcb.gov.in'],
  ['Can I reuse a pait tin for storing food?',/Do not pour.*or reuse the container/,'swm.cpcb.gov.in'],
  ['Could I make a garden planter with an old paint can?',/Do not pour.*or reuse the container/,'swm.cpcb.gov.in'],
  ['Where can I take a swollen labtop battery?',/Do not charge, puncture or remove an embedded battery/,'epa.gov'],
  ['Which bin for a laptop with a battery inside?',/whole device with its battery/,'eprewaste.cpcb.gov.in'],
  ['Where do I take a glass jar with unknown liquid?',/Do not open, pour out, mix or reuse/,'epa.gov'],
  ['Can I recycle an expired pesticide bottle with paper?',/special-care.*avoid ordinary recycling/,'swm.cpcb.gov.in'],
  ['Which bin for a battery and a paint can?',/paint collection and a separate battery collection route/,'swm.cpcb.gov.in'],
  ['Can I reuse a fluorescent tube?',/special-care.*avoid ordinary recycling or reuse/,'swm.cpcb.gov.in']
 ];
 resetTurn();
 for(const [message,pattern,host] of specialCases){
  const result=reply(message);
  assert.match(result.text,pattern,message);
  assert(result.source?.includes(host),message);
 }
 reply('Which bin for a paint tin?');
 assert.match(reply('Can I reuse it?').text,/or reuse the container/);
 reply('Which bin for a worn out battery?');
 assert.match(reply('Save it for reuse').text,/Skip DIY reuse/);
 assert(!pendingAction);
 assert.equal(classify({name:'pait tin',override:'Metal'}).label,'Special handling');
 assert.equal(classify({name:'bottle with unknown liquid',override:'Glass'}).label,'Special handling');
 assert.equal(classify({name:'paint brushes'}).label,'Art supplies');
 const reuseTestPlace=studio.practice;
 changePlace('Reuse regression fixtures',true);
 const jarFixture=record('Jam jar','','Test');
 const boxFixture=record('Cardboard box','','Test',stages[2]);
 save({...studio,records:[jarFixture,boxFixture,...studio.records]});
 for(const [item,idea,expectedId] of [
  ['glass jar',/pen holder/,jarFixture.id],
  ['cardboard box',/drawer dividers/,boxFixture.id],
  ['plastic tub',/cables or stationery/,null]
 ]){
  const before=here().length;
  assert.match(reply('How can I reuse a '+item+'?').text,idea);
  assert.match(reply('Another idea').text,/buttons|templates|offcuts/);
  assert.match(reply('Save it for reuse').text,/Say yes or cancel/);
  assert.equal(here().length,before);
  assert.match(reply('Yes').text,/Saved for reuse/);
  if(expectedId)assert.equal(here().find(i=>i.id===expectedId).type,stages[1]);
  assert.match(reply('Save it for reuse').text,/already/);
  assert.equal(here().length,before+(expectedId?0:1));
 }
 assert.match(reply('Can I reuse a cracked plastic tub?').text,/Skip this reuse/);
 assert.doesNotMatch(reply('Save it for reuse').text,/Say yes/);
 changePlace('Reuse confirmation fixtures',true);
 reply('Can I reuse a plastic tub?');
 reply('Save it for reuse');
 const addedElsewhere=record('Ice cream tub','','Test',stages[1]);
 save({...studio,records:[addedElsewhere,...studio.records]});
 assert.match(reply('Yes').text,/already/);
 assert.equal(here().length,1);
 changePlace(reuseTestPlace,false);
 const purchaseTestPlace=studio.practice;
 changePlace('Pre-purchase fixtures',true);
 const purchaseFixtures=[
  record('Cardboard offcuts','','Test',stages[1]),
  record('Paper offcuts','','Test',stages[1]),
  record('Plastic tub','','Test',stages[1]),
  record('Greasy cardboard','','Test',stages[1]),
  record('Drawer dividers','','Test',stages[2]),
  record('Notebook','','Test'),
  record('Notebook','','Test')
 ];
 save({...studio,records:[...purchaseFixtures,...studio.records]});
 const craftCheck=reply('Should I buy drawer dividers for my craft drawer?').text;
 assert.match(craftCheck,/Possible substitute:.*Cardboard offcuts.*Measure the drawer/);
 assert.doesNotMatch(craftCheck,/Greasy cardboard|already have/);
 const cafeCheck=reply('Do we need to buy menu signs for our café counter?').text;
 assert.match(cafeCheck,/Cardboard offcuts.*dry display away from food preparation/);
 const foodCheck=reply('Should I buy a plastic tub for serving hot soup?');
 assert.match(foodCheck.text,/no suitable match.*direct food or drink contact/i);
 assert.doesNotMatch(foodCheck.text,/Saved leftovers|Possible substitute/);
 assert.match(foodCheck.source,/fssai\.gov\.in/);
 assert.match(reply('Should I buy two notebooks?').text,/2 × Notebook.*cover your requested quantity/);
 assert.match(reply('Should I buy three notebooks?').text,/2 of the 3 requested exact units/);
 assert.match(reply('Should I buy new paper offcuts?').text,/Saved leftovers:.*Paper offcuts/);
 assert.equal(here().length,purchaseFixtures.length);
 changePlace('Pre-purchase isolation',true);
 assert.match(reply('Should I buy drawer dividers?').text,/no suitable match/i);
 changePlace(purchaseTestPlace,false);
 assert.match(reply('How big is the waste problem').text,/2.56/);
 const builtLessons=offlineLessons();
 assert.equal(recyclingLessons.length,5);
 assert.match(builtLessons,/^<!doctype html>/);
 assert.doesNotMatch(builtLessons,/<script|<iframe|\bsrc=/i);
 assert.equal($('lessons').innerHTML,lessonMarkup());
 for(const lesson of recyclingLessons){
  assert(builtLessons.includes(lesson.title));
  assert(builtLessons.includes(lesson.date));
  assert(builtLessons.includes(lesson.detail));
  assert.equal(reply(lesson.question).source,sources[lesson.ref][1]);
  assert.equal(reply(lesson.question).text,lesson.detail);
 }
 assert.deepEqual(reply('How can I prevent waste?').buttons,['What can I check before buying?']);
 assert.match(reply('How do I check local disposal rules?').text,/wet, dry, sanitary and special-care/);
 assert.match(reply('Teach me composting').text,/dry leaves/);
 assert.match(reply('What do I do with an old phone').text,/take-back/);
 const quizStart=reply('Quiz me');
 assert.match(quizStart.text,/Question 1 of 3.*paint/);
 assert.equal(quizStart.buttons.length,4);
 assert.match(reply('option four').text,/Choose one of the three/);
 const quizMiss=reply('A');
 assert.match(quizMiss.text,/Good try.*Special care.*0 \/ 1/);
 assert(quizMiss.source.includes('cpcb.gov.in'));
 assert.equal(reply('Special care').text,quizMiss.text);
 assert.match(reply('Try again').text,/Practice retry/);
 assert.match(reply('number two').text,/right.*0 \/ 1/i);
 const quizSecond=reply('Next question');
 assert.match(quizSecond.text,/Question 2 of 3.*cardboard/);
 assert.match(reply(quizSecond.buttons[2]).text,/right.*1 \/ 2/i);
 assert.match(reply('Next question').text,/Question 3 of 3.*shattered/);
 assert.match(reply('Skip question').text,/Round complete.*1 \/ 3/);
 assert.match(reply('New quiz round').text,/Question 1 of 3.*compost/);
 assert.match(reply('Check stock').text,/stock|unit/i);
 assert.equal(turn.quiz,null);
 assert.match(reply('Quiz me').text,/Question 1 of 3.*jar/);
 assert.match(reply('End quiz').text,/Quiz ended/);
 assert.equal(new Set(quizQuestions.map(([question])=>question)).size,quizQuestions.length);
 assert.match(lookup('Do we have any soaps'),/Lux/);
 $('speak').checked=false;
 $('talk').onclick();assert(active&&mic);
 const say=text=>{mic.onresult({results:[{isFinal:true,0:{transcript:text}}]});mic.onend()};
 say('Do we have soaps in stock?');
 assert.match(window.speechSynthesis.last.text,/Dove/);
 window.speechSynthesis.last.onend();
 await new Promise(r=>setTimeout(r,400));assert(active&&mic);
 for(const [commands,dialog,title] of [
  [['Open Learning log','Show my learning logs'],'brain',/Learning log is open/],
  [['Open Bulk catalogue','Open the bulk catalog'],'bulk',/Bulk catalogue is open/]
 ]){
  for(const command of commands){
   say(command);
   assert.equal($(dialog).open,true);
   assert.match(window.speechSynthesis.last.text,title);
   $('interrupt').onclick();
  }
  say('Close');assert.equal($(dialog).open,false);
  $('interrupt').onclick();
 }
 say('Add two Lux soaps');assert(pendingAction);$('interrupt').onclick();assert(mic);
 say('yes');assert.equal(here().filter(i=>i.name==='Lux soaps').length,2);
 $('interrupt').onclick();say('stop listening');assert(!active&&!mic);
 $('talk').onclick();mic.onerror({error:'not-allowed'});assert(!active);assert.match($('voice').textContent,/denied/);
 $('talk').onclick();
 const disconnected=mic;
 disconnected.onerror({error:'network'});disconnected.onend();
 assert(active&&!mic);assert.match($('voice').textContent,/Reconnecting/);
 await new Promise(r=>setTimeout(r,850));
 assert(active&&mic&&mic!==disconnected);
 mic.onerror({error:'network'});
 assert(!active&&!mic);assert.match($('voice').textContent,/Windows \+ H/);
 Recognition.available=async ({langs})=>langs[0]==='en-US'?'downloadable':'unavailable';
 Recognition.install=async ({langs})=>langs[0]==='en-US';
 await $('talk').onclick();
 assert(active&&mic.processLocally);assert.equal(mic.lang,'en-US');
 $('talk').onclick();
 const track={enabled:true,stopped:false,addEventListener(){},stop(){this.stopped=true}};
 let requests=0;
 window.navigator={mediaDevices:{async getUserMedia({audio,video}){
  assert.equal(audio.echoCancellation,true);
  assert.equal(audio.noiseSuppression,true);
  assert.equal(audio.autoGainControl,true);
  assert.equal(video,false);
  requests++;
  return {getAudioTracks:()=>[track],getTracks:()=>[track]};
 }}};
 await $('talk').onclick();
 assert.equal(mic.track,track);
 assert.equal(mic.continuous,true);
 const first={isFinal:true,0:{transcript:'Do we have'}};
 mic.onresult({results:[first]});
 await new Promise(r=>setTimeout(r,700));
 mic.onspeechstart();
 await new Promise(r=>setTimeout(r,1100));
 assert(active&&mic.track===track);
 mic.onresult({results:[first,{isFinal:true,0:{transcript:'soaps in stock?'}}]});
 await new Promise(r=>setTimeout(r,1750));
 assert.match(window.speechSynthesis.last.text,/Dove/);
 assert.equal(track.enabled,false);
 window.speechSynthesis.last.onend();
 await new Promise(r=>setTimeout(r,260));
 for(let i=0;i<3;i++){
  mic.onerror({error:'no-speech'});mic.onend();
  assert.match($('voice').textContent,/No speech caught/);
  await new Promise(r=>setTimeout(r,640));
  assert(active&&mic.track===track);
 }
 say('Do we have soaps in stock?');
 assert.equal(track.enabled,false);
 window.speechSynthesis.last.onend();
 await new Promise(r=>setTimeout(r,260));
 assert.equal(mic.track,track);assert.equal(track.enabled,true);assert.equal(requests,1);
 $('talk').onclick();
 assert(track.stopped);
 document.body.dataset.hostedChat='on';
 let requestsToChat=0;
 globalThis.fetch=async (url,options)=>{
  assert.equal(url,'/api/chat');
  const messages=JSON.parse(options.body).messages;
  assert.equal(messages.length,requestsToChat?3:1);
  requestsToChat++;
  return requestsToChat===1?{ok:true,json:async()=>({reply:'Try designing with what you already have.'})}:{ok:false,status:429};
 };
 await respond('I want to make my workshop less wasteful over time');
 assert.match(lastReply.text,/designing/);
 await respond('Could that fit into a weekly routine');
 assert.match(lastReply.text,/not sure I understood/);
 respond('Do we have soaps in stock?');
 assert.match(lastReply.text,/Dove/);assert.equal(requestsToChat,2);
 resetTurn();
 const discussion=[];
 globalThis.fetch=async (url,options)=>{
  const {messages}=JSON.parse(options.body);
  discussion.push(messages);
  const text=discussion.length===1?'Use the fabric for tool wraps and the plywood as a backing for labels.':
   'With palm-sized plywood, try standalone tags instead of a drawer organiser.';
  return {ok:true,json:async()=>({reply:text})};
 };
 await respond('My workshop has fabric offcuts and small pieces of plywood. How could I reuse them?');
 assert.match(lastReply.text,/fabric.*plywood/);
 assert.equal(lastReply.hosted,true);
 await respond('What about the plywood if the pieces are only palm sized?');
 assert.match(lastReply.text,/palm-sized.*tags/);
 assert.equal(discussion[1].length,3);
 assert.match(discussion[1][0].content,/fabric offcuts/);
 assert.match(discussion[1][1].content,/tool wraps/);
 respond('Can I reuse a paint can?');
 assert.match(lastReply.text,/special care/);
 respond('Which bin for broken glass?');
 assert.match(lastReply.text,/Keep broken glass separate/);
 await respond('How can I reuse a clean plastic ice cream tub?');
 assert.match(lastReply.text,/spare cables or stationery/);
 await respond('What if I don’t have a lid?');
 assert.match(lastReply.text,/open tray/);
 await respond('Can I reuse a clean glass jar?');
 assert.match(lastReply.text,/pen holder/);
 await respond('What if I do not have a lid?');
 assert.match(lastReply.text,/lid isn’t needed/);
 await respond('Can I repurpose a clean cardboard box?');
 assert.match(lastReply.text,/drawer dividers/);
 await respond('Another idea');
 assert.match(lastReply.text,/templates/);
 assert.equal(discussion.length,2);
 respond('Quiz me');
 assert.match(lastReply.text,/Question 1 of 3/);
 respond('End quiz');
 assert.equal(discussion.length,2);
 globalThis.fetch=async ()=>({ok:false,status:429});
 await respond('How could I reuse fabric offcuts and small pieces of plywood?');
 assert.match(lastReply.text,/tool wraps.*plywood/);
 assert.match($('hostedStatus').textContent,/temporarily unavailable/);
 assert.equal($('hostedStatus').hidden,false);
 globalThis.fetch=async ()=>({ok:true,json:async()=>({reply:'Make a weekly offcut box.'})});
 await $('talk').onclick();
 say('I want a weekly routine that wastes less');
 await new Promise(r=>setTimeout(r,0));
 assert.match(window.speechSynthesis.last.text,/weekly offcut box/);
 const firstPlayback=window.speechSynthesis.last;
 firstPlayback.onerror();
 const fallbackPlayback=window.speechSynthesis.last;
 assert.notEqual(fallbackPlayback,firstPlayback);
 assert.equal(fallbackPlayback.text,firstPlayback.text);
 fallbackPlayback.onerror();
 assert(active&&!mic&&!track.enabled);
 assert.match($('voice').textContent,/Listening again/);
 await new Promise(r=>setTimeout(r,260));
 assert(active&&mic.track===track&&track.enabled);
 say('Do we have soaps in stock?');
 assert.match(window.speechSynthesis.last.text,/Dove/);
 window.speechSynthesis.last.onend();
 $('talk').onclick();
 document.body.dataset.rootVoice='on';
 globalThis.URL={createObjectURL:()=> 'blob:root-test',revokeObjectURL(){}};
 let audioPlayer;
 window.Audio=class {
  constructor(src){assert.equal(src,'blob:root-test');audioPlayer=this}
  play(){return Promise.resolve()}
  pause(){this.paused=true}
 };
 let speechRequests=0;
 globalThis.fetch=async (url,options)=>{
  assert.equal(url,'/api/voice');
  assert.match(JSON.parse(options.body).text,/Dove/);
  speechRequests++;
  return speechRequests===1?{ok:true,blob:async()=>({})}:{ok:false,status:429};
 };
 const chunks=speechChunks('Use clean cardboard. '+('Measure the drawer first. '.repeat(16)),195);
 assert(chunks.length>1&&chunks.every(chunk=>chunk.length<=195));
 assert.match(chunks[0],/Use clean cardboard\./);
 await $('talk').onclick();
 say('Do we have soaps in stock?');
 await new Promise(r=>setTimeout(r,0));
 assert(audioPlayer&&active&&!track.enabled);
 audioPlayer.onended();
 await new Promise(r=>setTimeout(r,260));
 assert(active&&mic.track===track&&track.enabled);
 say('Do we have soaps in stock?');
 await new Promise(r=>setTimeout(r,0));
 assert.match(window.speechSynthesis.last.text,/Dove/);
 assert.equal(speechRequests,2);
 $('talk').onclick();
 document.body.dataset.rootVoice='off';
 document.body.dataset.hostedChat='off';
 resetTurn();
 const voiceTestPlace=studio.practice;
 changePlace('Voice workflow fixtures',true);
 defineFolders('Studio','Paper, Tools');
 const papers=findFolder('Studio Paper'),tools=findFolder('Studio Tools');
 const note=record('Notebook','','Test'),jar=record('Glass jar','','Test',stages[2]);
 const scrap=record('Cardboard offcuts','','Test',stages[1]);
 const delivery=record('Cotton towel','','Amazon India');
 save({...studio,records:[note,jar,scrap,delivery,...studio.records]});
 assert.match(reply('Open delivery import').text,/choose a file/);
 assert($('add').open&&$('amazon').open);
 $('add').close();
 assert.match(reply('Review imported deliveries').text,/1 record/);
 assert.equal($('search').value,'Amazon India');
 assert.match(reply('Clear inventory filters').text,/4 records/);
 assert.match(reply('Filter to leftovers').text,/1 record/);
 assert.equal($('stage').value,stages[1]);
 assert.match(reply('Search inventory for cardboard').text,/1 record/);
 assert.match(reply('Search inventory for notebook').text,/0 records/);
 assert.match(reply('File notebook under Studio Paper').text,/Say yes or cancel/);
 assert.match(reply('Cancel').text,/Nothing changed/);
 assert.notEqual(here().find(i=>i.id===note.id).filing,papers.id);
 assert.match(reply('File notebook under Studio Paper').text,/Say yes or cancel/);
 assert.match(reply('Yes').text,/Filed Notebook/);
 assert.equal(here().find(i=>i.id===note.id).filing,papers.id);
 reply('Clear inventory filters');
 assert.match(reply('Filter by category Studio Paper').text,/Filtering to Studio › Paper/);
 assert.equal($('filterShelf').value,papers.id);
 assert.match(reply('Filter by section Studio').text,/Filtering to Studio/);
 assert.equal($('filterShelf').value,':studio');
 assert.match(reply('Save glass jar for reuse').text,/Say yes or cancel/);
 assert.match(reply('Yes').text,/Saved for reuse/);
 assert.equal(here().find(i=>i.id===jar.id).type,stages[1]);
 assert.match(reply('Save glass jar for reuse').text,/already/);
 assert.match(reply('Save a broken glass jar for reuse').text,/condition check/);
 const startCamera=$('camera').onclick;
 let cameraRequests=0;
 $('camera').onclick=()=>cameraRequests++;
 assert.match(reply('Scan a QR code').text,/Allow camera access/);
 assert.equal(cameraRequests,1);
 $('camera').onclick=startCamera;
 await $('talk').onclick();
 say('File notebook under Studio Tools');
 assert(pendingAction);
 $('interrupt').onclick();
 say('Yes');
 assert.equal(here().find(i=>i.id===note.id).filing,tools.id);
 $('talk').onclick();
 $('inventory').close();$('add').close();
 changePlace(voiceTestPlace,false);
 assert.match(reply('How is plastic recycled?').text,/flakes/);
 console.log('PASS — simulated voice turns, spoken confirmation, interrupt, stop and denied permissions');
 console.log('PASS — stock, waste, sources, places, contextual reuse, confirmations, QR, Amazon, category learning');
}
