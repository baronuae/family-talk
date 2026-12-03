/* Over: shows "is calling you" notifications, also when the app is closed, and reopens the app when one is tapped. */
self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(self.clients.claim())});
/* a fetch handler is needed for some browsers to offer "Install app"; requests go to the network unchanged */
self.addEventListener("fetch",function(e){});
self.addEventListener("push",function(e){
  var d={};try{d=e.data?e.data.json():{}}catch(x){}
  e.waitUntil(caches.open("over-meta").then(function(c){return c.match("meta")}).then(function(r){return r?r.json():{}}).catch(function(){return {}}).then(function(m){
    var ar=m&&m.lang==="ar",known=m&&m.contacts&&typeof d.from==="string"?m.contacts[d.from]:"";
    var name=String(known||"").slice(0,20)||(ar?"جهة اتصال":"A contact");
    var msg=d.t==="msg";
    var body=msg?(ar?name+" أرسل لك رسالة. افتح Over لقراءتها.":name+" sent you a message. Open Over to read it."):(ar?name+" يتصل بك. اضغط للرد.":name+" is calling you. Tap to answer.");
    var note=function(){return self.registration.showNotification("Over",{body:body,tag:msg?"ft-msg":"ft-ring",renotify:true,requireInteraction:!msg,icon:"icon-192.png",badge:"icon-192.png",vibrate:msg?[200]:[350,150,350,150,500,150,350],data:{from:d.from||""}});};
    if(msg||typeof d.from!=="string"||!known)return note();
    /* remember the call so the app can list it as missed if it is not answered */
    return caches.open("over-meta").then(function(c){return c.match("missed").then(function(r){return r?r.json():[]}).catch(function(){return []}).then(function(l){l=(Array.isArray(l)?l:[]).slice(-19);l.push({a:d.from,ts:Date.now()});return c.put("missed",new Response(JSON.stringify(l),{headers:{"content-type":"application/json"}}))})}).catch(function(){}).then(note);
  }));
});
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){if("focus" in list[i])return list[i].focus()}
    return self.clients.openWindow("./");
  }));
});
