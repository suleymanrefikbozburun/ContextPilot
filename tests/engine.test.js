const assert = require('node:assert/strict');
const test = require('node:test');
const engine = require('../ui/engine.js');

test('camera regression appears only on scene 35', () => {
  const p = engine.demo();
  for (let i=1;i<=60;i++) {
    const failures = engine.audit(p,p.scenes[i],i).filter(x=>!x.ok);
    assert.deepEqual(failures.map(x=>x.rule.name),i===35?['Kamera']:[]);
  }
});
test('wardrobe and bag change at inclusive boundaries', () => {
  const p = engine.demo();
  for (const [i,term] of [[24,'siyah mont'],[25,'beyaz gömlek'],[40,'kırmızı çanta'],[41,'mavi çanta']])
    assert(engine.active(p,i).some(r=>r.term===term));
});
test('handoff archives chat and preserves current context',()=>{
  const p=engine.demo();
  p.chat=[{role:'user',content:'hello'},{role:'assistant',content:'world'}];
  const snap=engine.roll(p);
  assert.match(snap.text,/beyaz gömlek/);
  assert.doesNotMatch(snap.text,/siyah mont/);
  assert.equal(p.chat.length,0);
  assert.equal(engine.messages(p)[2].content,'world');
  assert(engine.valid(JSON.parse(JSON.stringify(p))));
});
test('isolated projects and invalid imports',()=>{
  const p=engine.project('A',60),q=engine.project('B',60);
  p.notes.push('test');
  assert(!engine.handoff(q).includes('test'));
  assert(!engine.valid({...p,at:0}));
  assert(!engine.valid({...p,rules:[null]}));
  assert(!engine.valid({...p,chat:[{role:'system',content:'bad'}]}));
});
test('Turkish case and alternate phrases',()=>{
  const p=engine.demo();
  const checks=engine.audit(p,'BEYAZ GÖMLEK KIRMIZI ÇANTA SARSILIR');
  assert.deepEqual(checks.map(x=>x.ok),[true,true,false]);
});
