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
    var from=typeof d.from==="string"?d.from:"",tag="ft-ring-"+from;
    /* the caller stopped ringing: take the ringing notice away and leave a missed call */
    if(d.t==="stop"){
      return self.registration.getNotifications({tag:tag}).then(function(l){l.forEach(function(n){n.close()})}).catch(function(){}).then(function(){
        return self.registration.showNotification("Over",{body:ar?"فاتتك مكالمة من "+name:"Missed call from "+name,tag:"ft-miss-"+from,icon:"icon-192.png",badge:"icon-192.png",data:{from:from,miss:true}});
      });
    }
    if(d.t==="test")return self.registration.showNotification(ar?"✅ الرنين يعمل":"✅ Ringing works",{body:ar?"هذا الجوال سيرن عندما يتصل بك أحد وOver مغلق.":"This phone will ring when someone calls you and Over is closed.",tag:"ft-test",renotify:true,icon:"icon-192.png",badge:"icon-192.png",vibrate:[600,200,600,200,600],data:{}});
    var msg=d.t==="msg";
    if(msg)return self.registration.showNotification("Over",{body:ar?name+" أرسل لك رسالة. افتح Over لقراءتها.":name+" sent you a message. Open Over to read it.",tag:"ft-msg",renotify:true,icon:"icon-192.png",badge:"icon-192.png",vibrate:[200],data:{from:from}});
    /* a call: the caller sends this again every few seconds, so the phone keeps ringing until it is answered or stopped */
    var body=ar?"📞 "+name+" يتصل بك… اضغط «رد»":"📞 "+name+" is calling you… tap Answer";
    var note=function(){return self.registration.showNotification(ar?"مكالمة Over":"Over call",{body:body,tag:tag,renotify:true,requireInteraction:true,silent:false,icon:"icon-192.png",badge:"icon-192.png",
      vibrate:[600,200,600,200,600,200,600,200,600],actions:[{action:"ans",title:ar?"✅ رد":"✅ Answer"},{action:"dec",title:ar?"❌ رفض":"❌ Decline"}],data:{from:from}});};
    if(!from||!known)return note();
    /* remember the call once so the app can list it as missed if it is not answered */
    return self.registration.getNotifications({tag:tag}).then(function(l){
      if(l.length)return;
      return caches.open("over-meta").then(function(c){return c.match("missed").then(function(r){return r?r.json():[]}).catch(function(){return []}).then(function(x){x=(Array.isArray(x)?x:[]).slice(-19);x.push({a:from,ts:Date.now()});return c.put("missed",new Response(JSON.stringify(x),{headers:{"content-type":"application/json"}}))})});
    }).catch(function(){}).then(note);
  }));
});
self.addEventListener("notificationclick",function(e){
  var d=e.notification.data||{},from=d.from||"";e.notification.close();
  if(e.action==="dec")return;
  var ans=!d.miss&&from&&e.action!=="open";
  var url="./"+(ans?"#ans="+from:"");
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){if("focus" in list[i]){if(ans)list[i].postMessage({k:"ans",from:from});return list[i].focus()}}
    return self.clients.openWindow(url);
  }));
});
