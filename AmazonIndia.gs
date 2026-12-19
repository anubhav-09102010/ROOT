// Optional Google Apps Script connector. Enable Gmail v1 and Drive v3.
function extractDelivery(from, subject, body, auth) {
  if (!/^(?:[^<>]*<)?[\w.+-]+@(?:[\w-]+\.)*amazon\.in>?$/i.test(from.trim())) return null;
  if (!/\bdkim=pass\b[^;]*header\.(?:i|d)=(?:@)?(?:[\w-]+\.)*amazon\.in\b(?!\.)/i.test(auth)) return null;
  if (!/^delivered\b/i.test(subject) || /returned|cancelled|canceled|refunded|undelivered|failed delivery|not delivered/i.test(subject)) return null;
  const ids = [...new Set(body.match(/\b\d{3}-\d{7}-\d{7}\b/g) || [])];
  if (ids.length !== 1 || /\b(?:returned|refunded|cancelled|not delivered)\b/i.test(body)) return null;
  const names = body.match(/^(?:product(?: name)?|item(?: name)?)\s*:[ \t]*.+$/gim) || [];
  const counts = body.match(/^(?:quantity|qty)\s*:[ \t]*\d+[ \t]*$/gim) || [];
  if (names.length > 1 || counts.length > 1) return null;
  const quoted = subject.match(/^Delivered\s*:\s*["“]([^"”]+)["”]\s*$/i);
  const name = names.length ? names[0].replace(/^[^:]+:/,'').trim() : quoted && quoted[1];
  if (!name || name.length > 280 || /[<>]|…|\.{3}|https?:|@/.test(name)) return null;
  // A single explicitly named product is tracked as one unit if no count is supplied.
  const quantity = counts.length ? Number(counts[0].split(':')[1]) : 1;
  if (quantity<1 || quantity>100) return null;
  return {orderId:ids[0],name,quantity,status:'Delivered'};
}
function plainPart(p) {
  if (p.filename) return '';
  if (p.mimeType==='text/plain' && p.body && p.body.data) {
    return Utilities.newBlob(Utilities.base64DecodeWebSafe(p.body.data)).getDataAsString();
  }
  return (p.parts||[]).map(plainPart).join('\n');
}
function pauseRootDeliverySync() {
  setRootDeliverySyncPaused(true);
}
function resumeRootDeliverySync() {
  setRootDeliverySyncPaused(false);
}
function setRootDeliverySyncPaused(paused) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    PropertiesService.getUserProperties().setProperty('deliverySyncPaused',String(paused));
    console.log(paused ? 'ROOT delivery sync paused.' : 'ROOT delivery sync resumed.');
  } finally { lock.releaseLock(); }
}
function syncRootDeliveries() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const prop = PropertiesService.getUserProperties();
    if (prop.getProperty('deliverySyncPaused') === 'true') {
      console.log('ROOT delivery sync is paused.');
      return;
    }
    const matches = Gmail.Users.Messages.list('me',{
      q:'from:amazon.in subject:delivered newer_than:30d',maxResults:100
    }).messages || [];
    const rows = [];
    for (const m of matches) {
      const mail = Gmail.Users.Messages.get('me',m.id,{format:'full'});
      const header = key => (mail.payload.headers.find(h=>h.name.toLowerCase()===key)||{}).value||'';
      const row = extractDelivery(header('from'),header('subject'),plainPart(mail.payload),header('authentication-results'));
      if (!row) continue;
      row.orderId = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,row.orderId));
      rows.push(row);
    }
    const name='ROOT-Amazon-India.json';
    const blob = Utilities.newBlob(JSON.stringify(rows),'application/json',name);
    const id = prop.getProperty('feed');
    if (id) Drive.Files.update({},id,blob);
    else prop.setProperty('feed',Drive.Files.create({name,mimeType:'application/json'},blob,{fields:'id'}).id);
    console.log('Recognised '+rows.length+' of '+matches.length+' candidate delivery emails.');
  } finally { lock.releaseLock(); }
}
