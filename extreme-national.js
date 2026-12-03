/* Extreme clear registrations: one marker per anonymous Firebase UID. */
(function(){'use strict';
 const root='extremeClears';
 let ready=null, queue=Promise.resolve(), serial=0;
 function load(src){return new Promise((resolve,reject)=>{const el=document.createElement('script');let timer;const fail=()=>{clearTimeout(timer);el.remove();reject(new Error('集計用ファイルを読み込めません'));};el.src=src;el.onload=()=>{clearTimeout(timer);resolve()};el.onerror=fail;timer=setTimeout(fail,12000);document.head.appendChild(el);});}
 function connect(){if(!ready)ready=(async()=>{
  if(!window.firebase)await load('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
  if(!window.firebase.auth)await load('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js');
  if(!window.firebase.database)await load('https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js');
  if(!window.MS_RANK_FIREBASE_CONFIG)await load('./ranking-firebase-config.js?v=11.1.0');
  if(!window.MSRanking)await load('./ranking-client.js?v=11.4.8');
  return window.MSRanking.init();
 })().catch(e=>{ready=null;throw e});return ready;}
 function show(s){const el=document.getElementById('msExtremeNationalCount');if(el)el.textContent=s;}
 function timeout(p,ms=12000){let id;return Promise.race([p,new Promise((_,reject)=>{id=setTimeout(()=>reject(new Error('集計の接続がタイムアウトしました')),ms)})]).finally(()=>clearTimeout(id));}
 function refresh(clears){const request=++serial;show('全国の完全制覇者：集計中…');
  queue=queue.catch(()=>{}).then(async()=>{try{
   const {db,uid}=await timeout(connect(),55000);
   const ref=db.ref(root);
   if(Number(clears)>0)await timeout(ref.child(uid).set(true));
   const snap=await timeout(ref.once('value'));let count=0;snap.forEach(child=>{if(child.val()===true)count++;});
   if(request===serial)show('全国の完全制覇者：'+count.toLocaleString('ja-JP')+'人');
  }catch(e){if(request===serial)show('全国の完全制覇者：集計できません');}});
  return queue;
 }
 window.MasExtremeNational={refresh};
})();
