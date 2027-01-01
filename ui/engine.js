'use strict';
const Engine = (() => {
  const active = (p,n=p.at) => p.rules.filter(r=>r.start<=n && n<=r.end);
  const norm = s => s.normalize('NFC').toLocaleLowerCase('tr').replaceAll('ı','i').replace(/\s+/g,' ').trim();
  function audit(p,text,n=p.at) {
    return active(p,n).map(rule=>{
      const found = rule.term.split('|').some(t=>norm(t) && norm(text).includes(norm(t)));
      return {rule,ok:rule.ban ? !found : found};
    });
  }
  function project(name,count) {
    return {name,count,at:1,scenes:{},rules:[],notes:[],log:[],sessions:[],chat:[],draft:''};
  }
  function demo() {
    const p=project('Son Tren',60);
    p.demo=true; p.at=35;
    p.rules=[
      ['Kıyafet','siyah mont',1,24,false,''],
      ['Kıyafet','beyaz gömlek',25,60,false,'Deniz, 25. sahnede montunu çıkardı.'],
      ['Çanta','kırmızı çanta',1,40,false,''],
      ['Çanta','mavi çanta',41,60,false,''],
      ['Kamera','sallanır|sarsılır|sarsıntı',4,50,true,'3. sahnede görüntü bozuldu. Yavaş takip kullan.'],
      ['Kamera','sabit',51,60,false,'']
    ].map(([name,term,start,end,ban,note])=>({name,term,start,end,ban,note}));
    for(let i=1;i<=60;i++){
      const outfit=i<25?'siyah mont':'beyaz gömlek';
      const bag=i<=40?'kırmızı':'mavi';
      const camera=i===35?'Kamera hızla sağa sola sallanır.':i<4||i>50?'Kamera sabit kalır.':'Kamera Deniz’i yavaşça takip eder.';
      const action=['perona çıkar','saate bakar','elindeki bileti inceler','ufka bakar','treni bekler'][(i-1)%5];
      p.scenes[i]='Deniz üzerinde '+outfit+', elinde '+bag+' çantayla '+action+'. '+camera;
    }
    p.notes=['Deniz, gün batımında son trene yetişmeye çalışıyor.'];
    return p;
  }
  function handoff(p,en=false) {
    const t=(a,b)=>en?b:a;
    const rule=r=>'- '+r.name+' ['+r.start+'–'+r.end+'] '+(r.ban?t('Kaçın','Avoid'):t('Gerekli','Require'))+' → '+r.term+(r.note?' · '+r.note:'');
    return ['# '+p.name,'## '+t('Sahne','Scene')+' '+p.at+' / '+p.count,p.scenes[p.at]||'—',
      '## '+t('Geçerli kurallar','Active rules'),...active(p).map(rule),
      '## '+t('Yaklaşan değişiklikler','Upcoming changes'),...p.rules.filter(r=>r.start>p.at).map(rule),
      '## '+t('Kalıcı notlar','Pinned notes'),...p.notes.map(x=>'- '+x),
      '## '+t('Açık uyarılar','Open warnings'),...audit(p,p.scenes[p.at]||'').filter(v=>!v.ok).map(v=>rule(v.rule)),
      '## '+t('Son konuşma','Recent conversation'),...p.chat.slice(-4).map(m=>m.role+' · '+m.content)].join('\n');
  }
  function roll(p,en=false) {
    const record={text:handoff(p,en),at:p.at,when:Date.now(),chat:p.chat};
    p.sessions.push(record);p.chat=[];return record;
  }
  function messages(p,en=false) {
    const info=handoff({...p,chat:[],rules:active(p)},en);
    const system=(en?'Answer in English. Follow the current scene rules.':'Türkçe cevap ver. Geçerli sahne kurallarına uy.')+'\n'+info.slice(0,3000);
    const previous=p.sessions.at(-1)?.chat.slice(-2)||[];
    return [{role:'system',content:system},...previous.concat(p.chat).slice(-5).map(m=>({role:m.role,content:m.content.slice(-700)})),{role:'user',content:p.draft}];
  }
  function valid(p) {
    const str=x=>typeof x==='string';
    const idx=n=>Number.isInteger(n)&&n>=1&&n<=p.count;
    const history=arr=>Array.isArray(arr)&&arr.every(x=>x&&['user','assistant'].includes(x.role)&&str(x.content));
    return p&&str(p.name)&&p.name.trim()&&Number.isInteger(p.count)&&p.count<=500&&idx(p.at)
      && p.scenes&&typeof p.scenes==='object'&&!Array.isArray(p.scenes)&&Object.entries(p.scenes).every(([k,v])=>idx(+k)&&str(v))
      &&Array.isArray(p.rules)&&p.rules.every(r=>r&&str(r.name)&&str(r.term)&&str(r.note)&&typeof r.ban==='boolean'&&idx(r.start)&&idx(r.end)&&r.start<=r.end)
      &&Array.isArray(p.notes)&&p.notes.every(str)&&Array.isArray(p.log)&&p.log.every(l=>l&&idx(l.at)&&str(l.text)&&str(l.reason))
      &&history(p.chat)&&str(p.draft)&&Array.isArray(p.sessions)&&p.sessions.every(x=>x&&str(x.text)&&idx(x.at)&&Number.isFinite(x.when)&&history(x.chat));
  }
  return {project,demo,active,audit,handoff,roll,messages,valid};
})();
if(typeof module!=='undefined') module.exports=Engine;
