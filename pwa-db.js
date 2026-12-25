// Armazenamento do app instalado: guarda no aparelho e sincroniza com o script do Google do dono.
// Imita a parte de "db" que o app usa (doc().get / set / onSnapshot). Sem dados pessoais aqui.
(function(){
 // document.open() apaga os ouvintes de eventos: por isso eles são registrados de novo a cada carga deste arquivo.
 function listen(){
  addEventListener('online',function(){window.PWA_SYNC_NOW()});
  addEventListener('offline',function(){window.PWA_STATUS()});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')window.PWA_SYNC_NOW()});
  setTimeout(function(){window.PWA_SYNC_NOW()},0);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){window.PWA_RECONF()});else setTimeout(function(){window.PWA_RECONF()},0);
 }
 if(window.claude&&window.claude.__pwa){listen();return}
 var P='pwa-doc:',PATHS=['app/estado','app/fonemas','app/caixa'],L={},timer=null,busy=false,again=false;
 function cfg(){try{return JSON.parse(localStorage.getItem('pwa-cfg')||'null')}catch(e){return null}}
 function synced(){return localStorage.getItem('pwa-synced')==='1'}
 function rd(p){try{return JSON.parse(localStorage.getItem(P+p)||'null')}catch(e){return null}}
 function wr(p,o){localStorage.setItem(P+p,JSON.stringify(o))}
 function clone(x){return x==null?x:JSON.parse(JSON.stringify(x))}
 function snap(p){var r=rd(p);return {exists:!!(r&&r.data),data:function(){return r&&r.data?clone(r.data):undefined},metadata:{fromCache:false}}}
 function emit(p){(L[p]||[]).slice().forEach(function(cb){try{cb(snap(p))}catch(e){console.error(e)}})}
 function hhmm(t){var d=new Date(t);return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
 function dia(t){var d=new Date(t),h=new Date();return d.toDateString()===h.toDateString()?'hoje às '+hhmm(t):('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' às '+hhmm(t)}
 // texto do status, mostrado no lugar de "Salvo na nuvem"
 function statusText(){
  var t=+localStorage.getItem('pwa-last')||0,pend=localStorage.getItem('pwa-pend')==='1',err=localStorage.getItem('pwa-err')||'';
  var ult=t?' Última sincronização com o Drive: '+dia(t)+'.':'';
  if(!navigator.onLine)return (pend?'Só neste aparelho: sem internet. O que você fez vai para o Drive quando a internet voltar.':'Sem internet. Nada pendente.')+ult;
  if(err)return 'Erro ao sincronizar ('+err+'). '+(pend?'O que você fez está só neste aparelho; tento de novo.':'')+ult;
  if(pend)return 'Enviando para o Drive…'+ult;
  return t?'Sincronizado com o Drive '+dia(t)+'.':'Ainda não sincronizado.';
 }
 window.PWA_STATUS=function(){var el=document.getElementById('sync');if(el)el.textContent=statusText()};
 async function sync(){
  var c=cfg();if(!c||!c.url){window.PWA_STATUS();return false}
  if(!navigator.onLine){window.PWA_STATUS();return false}
  if(busy){again=true;return false}busy=true;var ok=false;
  var docs={};PATHS.forEach(function(p){var r=rd(p);if(r&&r.data)docs[p]=r});
  var enviados=JSON.stringify(docs);
  try{
   var res=await fetch(c.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({senha:c.senha,op:'sync',docs:docs})});
   if(!res.ok)throw new Error('o script respondeu com erro '+res.status);var j=await res.json();if(!j.ok)throw new Error(j.erro==='senha'?'senha errada':(j.erro||'erro'));
   PATHS.forEach(function(p){var s=j.docs&&j.docs[p],l=rd(p);if(s&&s.data&&(!l||!l.data||s.mt>l.mt)){wr(p,s);emit(p)}});
   localStorage.setItem('pwa-synced','1');localStorage.setItem('pwa-last',String(Date.now()));localStorage.removeItem('pwa-err');
   // só limpa o "pendente" se nada mudou durante o envio
   var agora={};PATHS.forEach(function(p){var r=rd(p);if(r&&r.data)agora[p]=r});
   if(JSON.stringify(agora)===enviados||JSON.stringify(agora)===JSON.stringify(j.docs||{}))localStorage.removeItem('pwa-pend');else again=true;
   ok=true;
  }catch(e){localStorage.setItem('pwa-err',String(e&&e.message||e).slice(0,80))}
  busy=false;window.PWA_STATUS();if(again){again=false;queue()}
  return ok;
 }
 function queue(){clearTimeout(timer);timer=setTimeout(sync,3000)}
 function doc(p){return {
  get:async function(){return snap(p)},
  set:async function(d){wr(p,{data:clone(d),mt:synced()?Date.now():1});localStorage.setItem('pwa-pend','1');emit(p);window.PWA_STATUS();queue()},
  onSnapshot:function(cb){(L[p]=L[p]||[]).push(cb);setTimeout(function(){cb(snap(p))},0);return function(){L[p]=(L[p]||[]).filter(function(x){return x!==cb})}}
 }}
 var db={doc:doc};
 window.claude={__pwa:true,use:function(n){return Promise.resolve(n==='db'?db:null)}};
 window.PWA_SYNC_NOW=sync;
 // botão em Mais para trocar o endereço do script ou a senha, sem apagar nada
 window.PWA_RECONF=function(){
  var ref=document.getElementById('bk-st');if(!ref||document.getElementById('pwa-reconf'))return;
  var b=document.createElement('button');b.id='pwa-reconf';b.className='pri';b.textContent='Trocar endereço ou senha';
  b.onclick=function(){localStorage.setItem('pwa-reconf','1');location.reload()};
  ref.parentNode.insertBefore(b,ref);
 };
 listen();
})();
