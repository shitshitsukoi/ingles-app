// Guarda a casca e todos os sons dos fonemas já na instalação, para funcionar sem internet. Não guarda nada do script do Google. Ao atualizar, apaga só os caches antigos deste app (prefixo "ingles-"): outros apps do mesmo github.io dividem o armazenamento.
var C='ingles-v5',BASE=['./','index.html','pwa-db.js','manifest.webmanifest','icon-192.png','icon-512.png','som/ae-eh.json','som/ah-ae.json','som/d-j.json','som/dh.json','som/ed.json','som/er.json','som/fim.json','som/h-r.json','som/ih-iy.json','som/l-fim.json','som/m-n.json','som/oh-aw.json','som/s-ini.json','som/schwa.json','som/t-ch.json','som/th.json','som/uh-uw.json','som/z-s.json'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(BASE)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('ingles-')===0&&k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
 var u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.indexOf('/som/')>=0){ // sons: do cache, senão baixa e guarda
  e.respondWith(caches.open(C).then(function(c){return c.match(e.request).then(function(r){return r||fetch(e.request).then(function(n){if(n.ok)c.put(e.request,n.clone());return n})})}));return}
 // casca: tenta a rede (para pegar versão nova), senão usa o cache
 e.respondWith(fetch(e.request).then(function(n){if(n.ok){var cp=n.clone();caches.open(C).then(function(c){c.put(e.request,cp)})}return n}).catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||caches.match('index.html')})}));
});
