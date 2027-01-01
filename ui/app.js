'use strict';
const $=id=>document.getElementById(id);
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons={
 logo:'M2 11 21 3l-7 19-3-8-9-3ZM11 14 21 3M4 17l-2 2m6-1-4 4',
 edit:'M14 5l5 5M4 20l5-1L21 7l-5-5L4 14Z',
 board:'M3 4h18v16H3zM3 9h18M9 9v11',
 rules:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6',
 chat:'M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5',
 note:'M5 3h14v18H5ZM9 8h6m-6 4h6m-6 4h4',
 hand:'M3 7h17l-4-4m4 4-4 4M21 17H4l4 4m-4-4 4-4',
 add:'M12 5v14M5 12h14',ok:'M4 12l5 5L20 6',next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',
 alert:'M12 3 2 21h20ZM12 10v4m0 3v.3',close:'M5 5l14 14M19 5 5 19',
 save:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',copy:'M8 8h13v13H8ZM4 16H3V3h13v1',
 folder:'M2 5h8l2 3h10v12H2Z',history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
const e=escapeText;
let latest=0;
let api,state,rev,page='board',online=false,busy=false,failed=false,saving=Promise.resolve(),timer;
const current=()=>state.projects[state.index];
const t=(tr,en)=>state.en?en:tr;
const b=(id,label,key='',style='',disabled=false)=>'<button type="button" data-do="'+id+'" class="'+style+'" '+(disabled?'disabled':'')+'>'+(key?icon(key):'')+label+'</button>';
const ib=(id,label,key,disabled=false)=>'<button type="button" class="icon" data-do="'+id+'" title="'+label+'" aria-label="'+label+'" '+(disabled?'disabled':'')+'>'+icon(key)+'</button>';
function toast(s){clearTimeout(timer);$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',4000)}
function persist(){
  latest++;
  const snapshot=JSON.parse(JSON.stringify(state));
  if($('saved')) $('saved').textContent=t('Kaydediliyor…','Saving…');
  saving=saving.then(async()=>{
    if(failed)return;
    if(!await api.save(rev,snapshot))throw Error();
    rev++;
    if($('saved')&&rev===latest) $('saved').textContent=t('Kaydedildi','Saved');
  }).catch(()=>{failed=true;render();toast(t('Kayıt durdu. Yedek alıp yeniden açın.','Saving stopped. Back up and reopen.'))});
  return saving;
}
function show(title,html,submit,caption=t('Kaydet','Save')){
  const modal=$('modal');
  modal.innerHTML='<form class="stack"><div class="spread"><h2>'+e(title)+'</h2>'+ib('cancel',t('Kapat','Close'),'close')+'</div>'+html+
    '<div class="spread"><small id="error" role="alert"></small><div class="row">'+b('cancel',t('Vazgeç','Cancel'))+'<button class="primary">'+caption+'</button></div></div></form>';
  modal.querySelector('form').onsubmit=ev=>{
    ev.preventDefault();
    const err=submit(Object.fromEntries(new FormData(ev.target)));
    if(err){$('error').textContent=err;return}
    modal.close();persist();render();
  };
  modal.showModal();
}
const field=(label,name,value='',attr='')=>'<label>'+label+'<input name="'+name+'" value="'+e(value)+'" required '+attr+'></label>';
const number=(label,name,value,max)=>field(label,name,value,'type="number" min="1" max="'+max+'"');
const memo=(label,name,val='',required='')=>'<label>'+label+'<textarea rows="3" name="'+name+'" maxlength="3000" '+required+'>'+e(val)+'</textarea></label>';
function ruleForm(i){
  const p=current(),r=p.rules[i]||{name:'',term:'',start:p.at,end:p.count,note:'',ban:false};
  show(t('Sahne kuralı','Scene rule'),field(t('Kural adı','Rule name'),'name',r.name,'maxlength="60"')+
    '<label>'+t('Metinde','In the text')+'<select name="ban"><option value="0">'+t('Şunlardan biri geçmeli','Require one of')+'</option><option value="1" '+(r.ban?'selected':'')+'>'+t('Hiçbiri geçmemeli','Avoid all')+'</option></select></label>'+
    field(t('İfadeler • seçenekleri | ile ayır','Phrases • separate alternatives with |'),'term',r.term,'maxlength="500"')+
    '<div class="row">'+number(t('İlk sahne','From'),'start',r.start,p.count)+number(t('Son sahne','Through'),'end',r.end,p.count)+'</div>'+
    memo(t('Neden veya çözüm (isteğe bağlı)','Reason or fix (optional)'),'note',r.note),v=>{
      if(+v.start>+v.end||!v.name.trim()||!v.term.replaceAll('|','').trim())return t('Adı, ifadeyi ve aralığı kontrol et.','Check name, phrases and range.');
      const obj={...v,ban:v.ban==='1',start:+v.start,end:+v.end};
      if(i<0)p.rules.push(obj);else p.rules[i]=obj;
    });
}
function nav(){
  return {board:t('Sahne masası','Scene desk'),chat:t('Yerel sohbet','Local chat'),rules:t('Kurallar','Rules'),note:t('Proje hafızası','Memory'),hand:t('Oturum devri','Handoff'),history:t('Hata geçmişi','Issue history')};
}
function render(){
  const p=current(),menu=nav();
  document.documentElement.lang=state.en?'en':'tr';
  $('side').innerHTML='<div class="brand">'+icon('logo')+'ContextPilot</div><label class="cap" for="project">'+t('Proje','Project')+'</label>'+
    '<select id="project" '+(busy?'disabled':'')+'>'+state.projects.map((x,i)=>'<option value="'+i+'" '+(i===state.index?'selected':'')+'>'+e(x.name)+'</option>').join('')+'</select>'+
    b('new',t('Yeni proje','New project'),'add','',busy)+'<div class="cap">'+t('Çalışma alanı','Workspace')+'</div>'+
    Object.entries(menu).map(([k,v])=>b('page:'+k,v,k,k===page?'on':'')).join('')+
    '<div class="bottom">'+b('data',t('Yedekler','Backups'),'folder','',busy)+b('lang',state.en?'Türkçe':'English','globe')+
    '<div class="model"><span class="dot '+(online?'ready':'')+'"></span>Qwen3 1.7B · '+(online?t('Hazır','Ready'):t('Çevrimdışı','Offline'))+'</div></div>';
  $('top').innerHTML='<div class="row"><h2>'+menu[page]+'</h2></div><div class="row"><span id="saved" class="muted" role="status">'+(failed?t('Kayıt durdu! Yedek al.','Save failed! Back up.'):t('Yerel kayıt','Local storage'))+'</span>'+b('copy',t('Devri kopyala','Copy handoff'),'copy')+b('roll',t('Yeni oturum','New session'),'hand','primary',busy)+'</div>';
  $('content').innerHTML=({board,chat,rules,notes,hand,history,note:notes})[page](p);
  if(page==='board')refresh();
  if($('talk'))$('talk').scrollTop=$('talk').scrollHeight;
}
function board(p){
  return '<div class="hero">'+$('rail').innerHTML+'<div class="cap">'+(p.demo?t('Örnek proje','Demo project'):t('Aktif proje','Current project'))+'</div><h1>'+e(p.name)+'</h1><div class="row">'+
    ib('prev',t('Önceki','Previous'),'prev',p.at===1||busy)+'<select aria-label="'+t('Sahne','Scene')+'" id="scene" '+(busy?'disabled':'')+'>'+Array.from({length:p.count},(_,i)=>'<option value="'+(i+1)+'" '+(p.at===i+1?'selected':'')+'>'+t('Sahne ','Scene ')+(i+1)+' / '+p.count+'</option>').join('')+'</select>'+ib('next',t('Sonraki','Next'),'next',p.at===p.count||busy)+'</div></div>'+
    '<div class="grid"><div class="stack"><section class="panel stack"><div class="spread"><h2><label for="editor">'+t('Sahne metni','Scene text')+'</label></h2>'+ib('paste',t('Başka sohbetten metin ekle','Enter text from another chat'),'copy')+'</div>'+
    '<textarea id="editor" maxlength="24000" placeholder="'+t('Sahneyi yaz veya bir yapay zekâ yanıtı yapıştır…','Write a scene or paste an AI response…')+'">'+e(p.scenes[p.at]||'')+'</textarea>'+
    '<div class="spread wrap"><small id="chars"></small>'+b('ask',t('Qwen ile düzenle','Revise with Qwen'),'chat','',busy)+'</div></section><div id="alerts" class="stack" aria-live="polite"></div></div>'+
    '<section class="panel"><div class="spread"><h2>'+t('Etkin kurallar','Active rules')+'</h2>'+ib('rule',t('Kural ekle','Add rule'),'add')+'</div><div id="checks"></div></section></div>';
}
function refresh(){
  const p=current(),text=p.scenes[p.at]||'',checks=Engine.audit(p,text),bad=checks.filter(x=>!x.ok);
  $('chars').textContent=text.length+t(' karakter',' characters');
  $('checks').innerHTML=checks.map(({rule:r,ok})=>'<div class="rule"><span class="mark '+(ok?'good':'warn')+'" title="'+(ok?t('Uygun','Match'):t('Uyarı','Warning'))+'">'+icon(ok?'ok':'alert')+'</span><div class="grow"><h3>'+e(r.name)+'</h3><p>'+desc(r)+'</p><small>'+t('Sahne ','Scene ')+r.start+'–'+r.end+'</small></div>'+ib('rule:'+p.rules.indexOf(r),t('Düzenle','Edit'),'edit')+'</div>').join('')||'<p class="muted">'+t('Bu sahne için + ile kural ekle.','Use + to add a rule for this scene.')+'</p>';
  $('alerts').innerHTML=!checks.length||!text.trim()?'':bad.length?bad.map(({rule:r})=>'<div class="notice warn">'+icon('alert')+'<div class="grow"><h3>'+e(r.name)+' · '+(r.ban?t('Kaçınılacak ifade bulundu','Avoided phrase found'):t('Gerekli ifade eksik','Required phrase missing'))+'</h3><p>'+desc(r)+'</p><p>'+e(r.note)+'</p></div>'+b('log:'+p.rules.indexOf(r),t('Kayda al','Log'))+'</div>').join(''):'<div class="notice good">'+icon('ok')+t('Tüm ifade kontrolleri geçti.','All phrase checks passed.')+'</div>';
}
function desc(r){return (r.ban?t('Kaçın','Avoid'):t('Gerekli','Require'))+' · '+e(r.term.split('|').join(' / '))}
function rules(p){
 return '<div class="stack"><div class="spread"><p>'+t('İfadeler sahne aralığında aranır. Anlam ve olumsuzluk denetlenmez.','Phrase matching within each range. Meaning and negation are not checked.')+'</p>'+b('rule',t('Kural ekle','Add rule'),'add','primary')+'</div>'+p.rules.map((r,i)=>'<section class="panel"><div class="spread"><div class="grow"><h2>'+e(r.name)+' <small> · '+r.start+'–'+r.end+'</small></h2><p>'+desc(r)+'</p><small>'+e(r.note)+'</small></div>'+ib('rule:'+i,t('Düzenle','Edit'),'edit')+ib('remove:'+i,t('Kaldır','Remove'),'close')+'</div></section>').join('')+'</div>';
}
function notes(p){
 return '<div class="stack"><div class="spread"><p>'+t('Onayladığın kararlar oturumlar arasında korunur.','Pinned decisions persist across sessions.')+'</p>'+b('note',t('Not ekle','Add note'),'add','primary')+'</div>'+p.notes.map((n,i)=>'<div class="panel row"><div class="grow text">'+e(n)+'</div>'+ib('note:'+i,t('Düzenle','Edit'),'edit')+ib('unpin:'+i,t('Kaldır','Remove'),'close')+'</div>').join('')+'</div>';
}
function history(p){
 return '<div class="stack">'+(p.log.slice().reverse().map(x=>'<div class="panel stack"><div class="spread"><b>'+e(x.reason)+'</b>'+b('goto:'+x.at,t('Sahne ','Scene ')+x.at,'next','',busy)+'</div><p class="text">'+e(x.text)+'</p></div>').join('')||'<p class="panel">'+t('Uyarılarda “Kayda al” ile hatalı metni düzeltmeden önce saklayabilirsin.','Use Log on a warning to keep the original text before editing.')+'</p>')+'</div>';
}

function hand(p){
 return '<div class="stack"><section class="panel stack"><div class="spread"><h2>'+t('Devir önizlemesi','Handoff preview')+'</h2>'+b('export',t('Dosyaya yaz','Save file'),'save')+'</div><p class="muted">'+t('Yeni sohbete kopyalamadan önce özel bilgileri kontrol et. Son dört mesaj eklenir.','Review private details before sharing. Includes the last four messages.')+'</p><pre>'+e(Engine.handoff(p,state.en))+'</pre></section>'+
 p.sessions.slice().reverse().map(s=>'<details class="panel"><summary>'+t('Sahne ','Scene ')+s.at+' · '+new Date(s.when).toLocaleString()+'</summary><pre>'+e(s.text)+'</pre><hr><pre>'+e(s.chat.map(m=>m.role+' · '+m.content).join('\n\n'))+'</pre></details>').join('')+'</div>';
}
function chat(p){
 const carried=!p.chat.length && p.sessions.at(-1)?.chat.length;
 const all=(carried?p.sessions.at(-1).chat.slice(-2):p.chat).map((m,i)=>{
   const mine=m.role==='user';
   return '<div class="bubble '+(mine?'mine':'')+'"><b>'+(mine?t('Sen','You'):'Qwen3')+' · '+t('Sahne ','Scene ')+(m.at||p.at)+'</b><p class="text">'+e(m.content)+'</p>'+
    (!mine?'<div class="row wrap">'+b((carried?'reuse:':'use:')+i,t('Sahneye aktar','Use as scene'),'edit','ghost',busy)+b((carried?'repin:':'pin:')+i,t('Not olarak tut','Pin note'),'note','ghost')+'</div>'+
    (m.warnings||[]).map(w=>'<div class="notice warn">'+e(w)+'</div>').join(''):'')+'</div>';
 }).join('');
 return '<section class="panel stack"><div class="spread"><h2>'+t('Oturum ','Session ')+(p.sessions.length+1)+' · '+t('Sahne ','Scene ')+p.at+'</h2><span class="tag good">'+Math.floor(p.chat.length/2)+' / 6</span></div><p class="muted">'+t('6 yanıttan sonra otomatik devir. Son mesajlar ve etkin kurallar yeni oturuma eklenir.','Automatic handoff after 6 replies. Recent messages and active rules carry over.')+'</p>'+
 (!online?'<div class="notice warn">'+t('Ollama ve qwen3:1.7b gerekli.','Start Ollama with qwen3:1.7b installed.')+b('retry',t('Tekrar dene','Retry'))+'</div>':'')+
 '<div class="chat" id="talk">'+(all||'<p class="muted">'+(p.sessions.length?t('Son devir hazır. Önceki mesajlar Oturum devri bölümünde.','Handoff ready. Previous messages are in Handoff.'):t('Sahneyle ilgili bir soru sor.','Ask a question about this scene.'))+'</p>')+(busy?'<p role="status">'+t('Qwen yanıt hazırlıyor…','Qwen is working…')+'</p>':'')+'</div>'+
 '<textarea id="draft" aria-label="'+t('Mesaj','Message')+'" maxlength="1800" rows="3" '+(busy?'disabled':'')+'>'+e(p.draft)+'</textarea><div class="spread"><small>Ctrl + Enter</small>'+b('send',t('Gönder','Send'),'logo','primary',busy||!online)+'</div></section>';
}
async function send(){
 const p=current();
 if(!p.draft.trim()||busy||!online)return;
 busy=true;render();
 try{
  const answer=await api.chat(Engine.messages(p,state.en));
  if(!answer)throw Error();
  const warnings=Engine.audit(p,answer).filter(x=>!x.ok).map(x=>x.rule.name+' · '+(x.rule.ban?t('Kaçın','Avoid'):t('Eksik','Missing'))+' · '+x.rule.term);
  p.chat.push({role:'user',content:p.draft,at:p.at},{role:'assistant',content:answer,at:p.at,warnings});
  p.draft='';
  if(p.chat.length===12){Engine.roll(p,state.en);toast(t('Oturum devredildi. Son yanıt arşivde.','Session handed off. Last reply archived.'))}
  await persist();
 }catch{online=false;toast(t('Yanıt alınamadı. Mesajın saklandı.','No response. Draft saved.'))}
 finally{busy=false;render()}
}
function go(n){
 if(busy)return;
 const p=current();p.at=Math.max(1,Math.min(p.count,n));page='board';
}
function pin(i,value){
 const p=current();
 show(t('Kalıcı not','Pinned note'),memo(t('Karar veya tercih','Decision or preference'),'note',value,'required'),v=>{
 if(!v.note.trim())return t('Not boş olamaz.','Note required.');
 if(i<0)p.notes.push(v.note);else p.notes[i]=v.note;
 });
}
async function act(id){
 const [op,index]=id.split(':'),i=index===undefined?-1:Number(index),p=current();
 switch(op){
 case 'page': page=index;break;
 case 'cancel':return $('modal').close();
 case 'lang':state.en=!state.en;break;
 case 'prev':go(p.at-1);break;
 case 'next':go(p.at+1);break;
 case 'goto':go(i);break;
 case 'new':return show(t('Yeni proje','New project'),field(t('Proje adı','Project name'),'name','','maxlength="80"')+number(t('Sahne veya adım sayısı','Number of scenes or steps'),'count',60,500),v=>{
 if(!v.name.trim())return t('Ad gerekli.','Name required.');
 state.index=state.projects.push(Engine.project(v.name.trim(),+v.count))-1;page='board';
 });
 case 'rule':if(busy)return toast(t('Yanıtı bekle.','Wait for the reply.'));return ruleForm(i);
 case 'remove':case 'unpin':return show(t('Kayıt kaldırılsın mı?','Remove this item?'),'<p class="text">'+e(op==='remove'?p.rules[i].name:p.notes[i])+'</p>',()=>{(op==='remove'?p.rules:p.notes).splice(i,1)},t('Kaldır','Remove'));
 case 'note':return pin(i,p.notes[i]||'');
 case 'repin':return pin(-1,p.sessions.at(-1).chat.slice(-2)[i].content);
 case 'pin':return pin(-1,p.chat[i].content);
 case 'log':{
 const reason=p.rules[i].name+' · '+p.rules[i].term;
 if(!p.log.some(l=>l.at===p.at&&l.reason===reason&&l.text===p.scenes[p.at]))p.log.push({at:p.at,text:p.scenes[p.at],reason});
 toast(t('Hata geçmişine kaydedildi.','Logged.'));break}
 case 'reuse':case 'paste':case 'use':return show(t('Sahne metnini değiştir','Replace scene text'),memo(t('Yeni metin','New text'),'text',op==='use'?p.chat[i].content:op==='reuse'?p.sessions.at(-1).chat.slice(-2)[i].content:'','required').replace('3000','24000'),v=>{p.scenes[p.at]=v.text;page='board'});
 case 'ask':if(!p.draft)p.draft=t('Bu sahneyi etkin kurallara göre düzelt. Yalnızca yeni sahne metnini yaz.','Revise this scene using the active rules. Return only the scene text.');page='chat';break;
 case 'send':return send();
 case 'retry':online=await api.status();break;
 case 'copy':{
 const area=document.createElement('textarea');area.value=Engine.handoff(p,state.en);document.body.append(area);area.select();
 const done=document.execCommand('copy');area.remove();
 if(done)return toast(t('Devir metni kopyalandı.','Handoff copied.'));
 page='hand';toast(t('Metni seçip Ctrl+C kullan.','Select text and press Ctrl+C.'));break}
 case 'roll':return show(t('Yeni oturuma geç','Start new session'),'<p>'+t('Mevcut sohbet arşivlenir. Kurallar, notlar ve sahneler korunur.','Current chat will be archived. Rules, notes and scenes stay available.')+'</p>',()=>{Engine.roll(p,state.en);page='chat'},t('Devret','Continue'));
 case 'export':if(await api.export(Engine.handoff(p,state.en),false))toast(t('Dosya kaydedildi.','File saved.'));return;
 case 'data':$('modal').innerHTML='<div class="stack"><div class="spread"><h2>'+t('Yerel veriler','Local data')+'</h2>'+ib('cancel',t('Kapat','Close'),'close')+'</div><p>'+t('Yedek tüm projeleri ve sohbetleri içerir. Dosya şifrelenmez. Geri yükleme mevcut projeleri silmeden kopyalarını ekler.','Backups contain all projects and chats in plaintext. Restore appends copies without deleting existing projects.')+'</p>'+b('backup',t('JSON yedeği al','Save JSON backup'),'save')+b('restore',t('Yedekten ekle','Import backup'),'folder')+'</div>';$('modal').showModal();return;
 case 'backup':$('modal').close();if(await api.export(JSON.stringify(state,null,2),true))toast(t('Yedek kaydedildi.','Backup saved.'));return;
 case 'restore':{
 $('modal').close();const x=await api.restore();if(!x)return;
 if(!Array.isArray(x.projects)||!x.projects.length||!x.projects.every(Engine.valid))throw Error();
 return show(t('Projeler eklensin mi?','Import projects?'),'<p>'+x.projects.length+t(' proje eklenecek.',' projects will be added.')+'</p>',()=>{state.index=state.projects.length;state.projects=state.projects.concat(x.projects);page='board'});
 }
 }
 persist();render();
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-do]');
 if(btn)act(btn.dataset.do).catch(()=>toast(t('İşlem tamamlanamadı. Dosyayı ve uzantısını kontrol et.','Action failed. Check the file and extension.')));
});
document.addEventListener('input',ev=>{
 const el=ev.target,p=current();
 if(el.id==='editor'){p.scenes[p.at]=el.value;refresh();persist()}
 if(el.id==='draft'){p.draft=el.value;persist()}
});
document.addEventListener('change',ev=>{
 if(ev.target.id==='project'){state.index=+ev.target.value;page='board'}
 else if(ev.target.id==='scene')go(+ev.target.value);else return;
 persist();render();
});
document.addEventListener('keydown',ev=>{if(ev.target.id==='draft'&&ev.ctrlKey&&ev.key==='Enter')send()});
window.addEventListener('pywebviewready',async()=>{
 try{
 api=window.pywebview.api;
 const saved=await api.load();rev=latest=saved.rev;state=saved.data||{projects:[Engine.demo()],index:0,en:false};
 render();if(!saved.data)await persist();
 online=await api.status();if(!$('modal').open&&!['editor','draft'].includes(document.activeElement.id))render();
 }catch{$('content').textContent='ContextPilot • Yerel kayıt açılamadı. / Could not open local workspace.'}
});
