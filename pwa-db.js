// Armazenamento do app instalado: guarda no aparelho e sincroniza com o script do Google do dono.
// Imita a parte de "db" que o app usa (doc().get / set / onSnapshot). Sem dados pessoais aqui.
(function(){
 if(window.claude&&window.claude.__pwa)return;
 var P='pwa-doc:',PATHS=['app/estado','app/fonemas'],L={},firstDone=false,timer=null,busy=false,again=false;
 function cfg(){try{return JSON.parse(localStorage.getItem('pwa-cfg')||'null')}catch(e){return null}}
 function synced(){return localStorage.getItem('pwa-synced')==='1'}
 function rd(p){try{return JSON.parse(localStorage.getItem(P+p)||'null')}catch(e){return null}}
 function wr(p,o){localStorage.setItem(P+p,JSON.stringify(o))}
 function clone(x){return x==null?x:JSON.parse(JSON.stringify(x))}
 function snap(p,fc){var r=rd(p);return {exists:!!(r&&r.data),data:function(){return r&&r.data?clone(r.data):undefined},metadata:{fromCache:!!fc}}}
 function emit(p,fc){(L[p]||[]).slice().forEach(function(cb){try{cb(snap(p,fc))}catch(e){console.error(e)}})}
 function setStatus(o){window.PWA_SYNC=Object.assign(window.PWA_SYNC||{},o);try{dispatchEvent(new Event('pwa-sync'))}catch(e){}}
 function finish(){if(!firstDone){firstDone=true;PATHS.forEach(function(p){emit(p,false)})}}
 async function sync(){
  var c=cfg();if(!c||!c.url){finish();return}
  if(!navigator.onLine){setStatus({off:true});finish();return}
  if(busy){again=true;return}busy=true;
  var docs={};PATHS.forEach(function(p){var r=rd(p);if(r&&r.data)docs[p]=r});
  try{
   var res=await fetch(c.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({senha:c.senha,op:'sync',docs:docs})});
   var j=await res.json();if(!j.ok)throw new Error(j.erro||'erro');
   PATHS.forEach(function(p){var s=j.docs&&j.docs[p],l=rd(p);if(s&&s.data&&(!l||!l.data||s.mt>l.mt)){wr(p,s);emit(p,false)}});
   localStorage.setItem('pwa-synced','1');setStatus({t:Date.now(),err:'',off:false});
  }catch(e){setStatus({err:String(e&&e.message||e)})}
  busy=false;finish();if(again){again=false;queue()}
 }
 function queue(){clearTimeout(timer);timer=setTimeout(sync,3000)}
 function doc(p){return {
  get:async function(){return snap(p,false)},
  set:async function(d){wr(p,{data:clone(d),mt:synced()?Date.now():1});emit(p,false);queue()},
  onSnapshot:function(cb){(L[p]=L[p]||[]).push(cb);setTimeout(function(){var r=rd(p);cb(snap(p,!(r&&r.data)&&!firstDone))},0);return function(){L[p]=(L[p]||[]).filter(function(x){return x!==cb})}}
 }}
 var db={doc:doc};
 window.claude={__pwa:true,use:function(n){return Promise.resolve(n==='db'?db:null)}};
 window.PWA_SYNC_NOW=sync;
 addEventListener('online',function(){sync()});
 document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')sync()});
 setTimeout(sync,0);
})();
