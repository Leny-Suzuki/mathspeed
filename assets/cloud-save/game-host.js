/* Cloud game host. A separate named Firebase app protects the existing tournament auth. */
(()=>{'use strict';
const C=window.MSGameSave,$=id=>document.getElementById(id), PATH='cloudSaveGameV1', DOMAIN='@game.mathspeed.invalid';
const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
const token=hex(16),idRx=/^MS-(?:[0-9A-F]{8}-){3}[0-9A-F]{8}$/i,pwRx=/^(?:[0-9A-F]{8}-){4}[0-9A-F]{8}$/i;
const local=window.localStorage, ss=window.sessionStorage, frame=$('gameFrame');
const launchParams=new URLSearchParams(location.search);
let next=C.page(launchParams.get('next')||'index.html');
// Only redirects from the game auto-start. Opening Settings directly stays manual.
let autoStart=launchParams.has('next')&&local.getItem(C.MARKER)==='1', autoQueued=false, localLock=null, lockPending=null;
const lastKey=uid=>'ms-cloud-game-last-lease-v1:'+uid;
function lastLease(){try{return user?local.getItem(lastKey(user.uid)):null;}catch(_){return null;}}
function rememberLease(){if(localLock&&user){try{local.setItem(lastKey(user.uid),token);}catch(_){}}}
function releaseLocalLock(){if(localLock){const unlock=localLock;localLock=null;unlock();}}
async function acquireLocalLock(){
 if(localLock)return true;
 if(!navigator.locks?.request)return false; // no automatic takeover of an active lease on unsupported browsers
 if(lockPending)return lockPending;
 lockPending=new Promise((resolve,reject)=>{
  navigator.locks.request('mathspeed-cloud-game-play-v1',{ifAvailable:true,mode:'exclusive'},lock=>{
   if(!lock){reject(Error('このブラウザの別のタブでマスピードが開いています。そちらを閉じてから再開してね。'));return;}
   return new Promise(unlock=>{localLock=unlock;resolve(true);});
  }).catch(reject);
 });
 try{return await lockPending;}finally{lockPending=null;}
}
function endAuto(){autoStart=false;$('startup').hidden=true;if(!playing)$('panel').hidden=false;}
if(autoStart){$('startup').hidden=false;$('panel').hidden=true;setTimeout(()=>{if(autoStart&&!busy){endAuto();render();}},8000);}
$('startupManual').onclick=()=>{if(!busy){endAuto();render();}};
function scheduleAuto(){
 if(!autoStart||autoQueued||busy||playing||!online()||!loaded||!user||!current||recordError||locked()||C.isDebug(local,ss))return;
 autoQueued=true;queueMicrotask(async()=>{
  autoQueued=false;if(!autoStart||busy||playing||!online()||!loaded||!user||!current||recordError||locked())return;
  busy=true;try{
   const hasLock=await acquireLocalLock();
   if(!autoStart||!online()||!user||!current||locked())return;
   const other=current.lease&&current.leaseUntil>now()&&current.lease!==token;
   const same=hasLock&&lastLease()===current.lease;
   // Never silently take an active remote lease or hide a conflicting local journal.
   if((other&&!same)||pending().some(j=>C.recovery(j,current)==='conflict')){releaseLocalLock();return;}
   await takeAndPlay(true);
  }catch(e){msg(err(e),true);if(!playing)releaseLocalLock();}
  finally{busy=false;endAuto();render();}
 });
}
let app,auth,db,user,ref,listener,current=null,loaded=false,connected=false,authReady=false,offsetReady=false,offset=0,recordError='',busy=false,playing=false,draft=null,draftRev=0,draftEpoch=0,inflight=null,renewing=false,timer=null,chosen=null,historyRev='',notice='',credentialsFor='',stopping=false;
const now=()=>Math.round(Date.now()+offset),online=()=>connected&&authReady&&offsetReady;
const locked=()=>local.getItem('mathspeed-parental-locked-v1')==='1';
const own=()=>!!(online()&&loaded&&!recordError&&user&&C.active(current,token,now())&&!locked());
const idOf=u=>u?.email?.endsWith(DOMAIN)?u.email.slice(0,-DOMAIN.length).toUpperCase():'';
const journalKey=t=>C.JOURNAL+user.uid+':'+t;
const summary=p=>{const d=C.summary(p);return `${d.coins.toLocaleString('ja-JP')} MC / ガチャアバター ${d.avatar}体 / 実績 ${d.trophies}個 / ひみつきち ${d.base?'あり':'未作成'} / 保存項目 ${d.keys}件`;};
const date=n=>new Date(n).toLocaleString('ja-JP');
function msg(s,bad=false){notice=s||'';$('msg').textContent=notice;$('msg').className=bad?'bad':'ok';}
function err(e){const code=String(e?.code||'');if(/invalid-credential|wrong-password|user-not-found|invalid-login-credentials|invalid-email/.test(code))return 'IDまたはパスワードが違います。';if(/permission.denied/i.test(code+' '+e?.message))return 'Firebaseルールで拒否されました。11.4.19のルールを確認してください。';if(/network|disconnected/i.test(code))return '通信が切れています。';return String(e?.message||e||'不明なエラー');}
function download(name,content){const u=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);}
function exportPayload(p,name){C.decode(p);download(name,JSON.stringify({format:'mathspeed-game-save-v1',exportedAt:new Date().toISOString(),data:C.decode(p)},null,2));}
function journals(){if(!user)return [];const prefix=C.JOURNAL+user.uid+':',found=[];for(let i=0;i<local.length;i++){const k=local.key(i);if(!k?.startsWith(prefix))continue;try{const j=JSON.parse(local.getItem(k));if(j&&j.token===k.slice(prefix.length)&&/^[a-f0-9]{32}$/.test(j.token)&&Number.isSafeInteger(j.epoch)&&Number.isSafeInteger(j.baseRev)){C.decode(j.payload);found.push({...j,key:k});}}catch(_){}}
return found.sort((a,b)=>b.savedAt-a.savedAt);}
function pending(){return journals().filter(j=>C.recovery(j,current)!=='saved');}
function clearSavedJournals(){if(!current)return;for(const j of journals())if(C.recovery(j,current)==='saved')local.removeItem(j.key);}
function writeJournal(payload){if(!user)throw Error('アカウント未確認');local.setItem(journalKey(token),JSON.stringify({token,epoch:draftEpoch,baseRev:draftRev,payload,savedAt:Date.now()}));}
function dirty(){return !!(draft&&current&&C.encode(draft)!==current.payload);}
function rememberPage(){try{const u=new URL(frame.contentWindow.location.href);if(u.origin===location.origin)next=C.page(u.pathname.split('/').pop()+u.search+u.hash);}catch(_){}}
function stopGame(reason){if(playing){endAuto();rememberPage();playing=false;frame.hidden=true;frame.src='about:blank';$('gameStatus').hidden=true;$('panel').hidden=false;document.body.classList.remove('playing');}if(reason)msg(reason,true);}
function ensureActive(){if(!own()||!playing||!draft||draftEpoch!==current.epoch||(!inflight&&draftRev!==current.rev)){stopGame('クラウドとの接続またはプレイ権を確認できません。最新の記録から再開してください。');render();throw Error('クラウドセーブが停止しました');}}
function mutate(k,value,remove=false){ensureActive();if(!C.allowed(k))throw Error('保存対象外');if(C.isDebug(local,ss)){stopGame('開発者テスト中はクラウド保存できません。');render();throw Error('開発者テスト中');}if(remove&&!Object.hasOwn(draft,k)||!remove&&draft[k]===value)return;const n={...draft};if(remove)delete n[k];else n[k]=value;try{const payload=C.encode(n);writeJournal(payload);draft=n;schedule();renderStatus();}catch(e){stopGame('端末内の未同期記録を保護できないため、ゲームを停止しました。'+err(e));render();throw e;}}
function openGame(){if(!own()||!draft||draftEpoch!==current.epoch||draftRev!==current.rev)throw Error('最新の記録を確認してから再開してください');if(C.isDebug(local,ss))throw Error('開発者モードを通常状態に戻してから利用してください');if(playing)return;playing=true;endAuto();$('panel').hidden=true;document.body.classList.add('playing');frame.hidden=false;frame.src=next;$('gameStatus').hidden=false;renderStatus();}
window.MSCloudHost={attach(w){if(!playing||frame.contentWindow!==w||!own()||!draft)return null;return {prizeIdentity(){ensureActive();return user.uid;},async syncPrize(){ensureActive();await flush();ensureActive();if(dirty()||inflight)throw Error('クラウド保存の完了を確認できません。');},get(k){ensureActive();return Object.hasOwn(draft,k)?draft[k]:null;},set(k,v){mutate(k,v);},remove(k){mutate(k,'',true);},settings(){setTimeout(()=>{stopGame();flush().catch(e=>msg(err(e),true));render();},0);},reload(){setTimeout(()=>{if(playing&&own())frame.contentWindow.location.reload();},0);}};}};
function renderStatus(){if(!playing)return;const d=dirty()||!!inflight;$('gameStatus').textContent=d?'☁ 同期中…':'☁ 保存済み';$('gameStatus').className=d?'pending':'';}
function schedule(){if(timer!==null)return;timer=setTimeout(()=>{timer=null;flush().catch(e=>{stopGame('保存に失敗しました。未同期記録を保護しています。'+err(e));render();});},350);}
function adopt(r){if(!r){current=null;return;}if(!current||r.epoch>current.epoch||(r.epoch===current.epoch&&(r.rev>current.rev||(r.rev===current.rev&&r.leaseUntil>=current.leaseUntil))))current=r;}
async function tx(fn){if(!online()||!ref)throw Error('Firebaseに接続されていません');const r=ref;const result=await r.transaction(v=>fn(v),undefined,false);if(ref!==r)throw Error('アカウントが変わりました');const rec=result.snapshot?.val();if(rec)adopt(rec);return {ok:result.committed,record:rec};}
async function flush(){if(timer!==null){clearTimeout(timer);timer=null;}if(inflight){await inflight;return flush();}if(!draft||!current||!dirty())return;if(!own()||draftEpoch!==current.epoch||draftRev!==current.rev)throw Error('別の端末に切り替わったため未同期記録を送信できません');
const payload=C.encode(draft),epoch=draftEpoch,rev=draftRev,uid=user.uid;let task;
task=(async()=>{const out=await tx(v=>C.save(v,token,now(),epoch,rev,payload));if(!out.ok)throw Error('保存番号またはプレイ端末が変わりました');if(!user||user.uid!==uid||!own()||current.epoch!==epoch||current.rev!==out.record.rev)throw Error('端末が切り替わりました');draftRev=out.record.rev;if(C.encode(draft)===out.record.payload)local.removeItem(journalKey(token));else writeJournal(C.encode(draft));clearSavedJournals();})();inflight=task;renderStatus();try{await task;}finally{if(inflight===task)inflight=null;renderStatus();render();}if(dirty())schedule();}
function loadDraft(rec){draft=C.decode(rec.payload);draftRev=rec.rev;draftEpoch=rec.epoch;}
function onRecord(v){try{if(v){C.decode(v.payload);for(const h of Object.values(v.history||{}))C.decode(h.payload);if(!Number.isSafeInteger(v.rev)||!Number.isSafeInteger(v.epoch))throw Error('記録番号が不正');}adopt(v);loaded=true;recordError='';if(v&&user)local.setItem(C.MARKER,'1');if(playing&&(!own()||draftEpoch!==current?.epoch||(!inflight&&draftRev!==current?.rev)))stopGame('別の端末へ切り替わったか、セーブが更新されました。最新の記録から再開してね。');if(!playing&&draft&&!inflight&&own()&&draftEpoch===current.epoch&&draftRev===current.rev)clearSavedJournals();}catch(e){recordError=err(e);loaded=false;stopGame('記録を安全に読み込めませんでした。'+recordError);}render();}
function detach(){stopGame();releaseLocalLock();if(ref&&listener)ref.off('value',listener);ref=null;listener=null;current=null;loaded=false;draft=null;draftRev=0;draftEpoch=0;recordError='';historyRev='';chosen=null;}
function bind(u){if(u&&user?.uid===u.uid&&ref)return;detach();user=u;if(!u){render();return;}if(!idRx.test(idOf(u))){recordError='ゲーム用アカウントではありません。ログアウトしてください。';render();return;}ref=db.ref(PATH+'/'+u.uid);const r=ref;listener=s=>{if(r===ref)onRecord(s.val());};r.on('value',listener,e=>{if(r!==ref)return;recordError=err(e);loaded=false;stopGame(recordError);render();});render();}
function render(){if(playing){renderStatus();return;}scheduleAuto();if(autoStart&&(recordError||(authReady&&!user)||locked()||(loaded&&!current)))endAuto();$('conn').textContent=recordError||(!authReady?'認証確認中…':online()?'Firebase 接続済み':'通信を待っています');$('conn').className='status '+(online()&&!recordError?'ok':'bad');$('authBox').hidden=!!user;$('account').hidden=!user;$('back').disabled=busy||locked();const localOK=!C.isDebug(local,ss);$('create').disabled=busy||!online()||!localOK||locked();$('login').disabled=busy||!online()||!localOK||locked();$('exportLocal').disabled=!localOK||locked();try{$('localSummary').textContent=localOK?summary(C.encode(C.snapshot(local))):'開発者モードを通常状態に戻してね。';}catch(e){$('localSummary').textContent=err(e);$('create').disabled=true;}
if(!user)return;const o=own(),other=!!(current&&current.lease&&current.leaseUntil>now()&&current.lease!==token),credentialOK=!credentialsFor||credentialsFor!==user.uid||$('ack').checked;
$('accountId').textContent=idOf(user)||'アカウント';$('lease').textContent=recordError||(!loaded?'記録を読み込み中…':!online()?'オフライン・操作停止':!current?'初期登録が完了していません':o?'この端末がプレイ権を持っています':other?'別の端末でプレイ中です':'この端末で続きを遊べます');$('lease').className='status '+(o?'ok':other||recordError?'bad':'');$('summary').textContent=current?summary(current.payload):'';$('rev').textContent=current?'保存番号 '+current.rev+' / '+date(current.updatedAt):'';
$('switchWarn').hidden=!other;$('play').textContent=other?'この端末へ切り替えて遊ぶ':'この端末で続きを遊ぶ';$('play').disabled=busy||!!inflight||!online()||!loaded||!!recordError||!current||!credentialOK||!localOK||locked()||(other&&!$('switchAck').checked);$('saveNow').disabled=busy||!o;$('release').disabled=busy||!o;$('logout').disabled=busy;$('initAgain').hidden=!loaded||!!current;$('initAgain').disabled=busy||!online()||!!recordError||!localOK||locked();$('exportCloud').disabled=!current||locked();
const p=pending();$('pendingBox').hidden=!p.length;if(p.length){const j=p[0],kind=C.recovery(j,current);$('pendingInfo').textContent=(kind==='recover'?'同じ保存番号の未同期記録があります。再開すると安全に再送します。':'別の保存番号の未同期記録があります。クラウドへ自動上書きしません。')+' '+date(j.savedAt)+' / '+summary(j.payload);}
const hk=current?user.uid+':'+current.rev:'none';if(hk!==historyRev){historyRev=hk;chosen=null;const el=$('history');el.replaceChildren();if(current){for(const h of [{rev:current.rev,savedAt:current.updatedAt,payload:current.payload,latest:true},...C.SLOTS.map(k=>current.history?.[k]).filter(Boolean)]){const div=document.createElement('div'),t=document.createElement('b'),p=document.createElement('p');t.textContent=(h.latest?'最新':'保存番号 '+h.rev)+'　'+date(h.savedAt);p.textContent=summary(h.payload);div.append(t,p);if(!h.latest){const b=document.createElement('button');b.textContent='この記録を確認';b.onclick=()=>{chosen={rev:h.rev,source:current.rev,payload:h.payload};render();};div.append(b);}el.append(div);}}else el.textContent='保存履歴はまだありません。';}
$('restoreInfo').hidden=$('restore').hidden=$('cancelRestore').hidden=!chosen;if(chosen)$('restoreInfo').textContent='復元すると現在の冒険はこの記録に置き換わります。現在の記録は履歴に残ります。 '+summary(chosen.payload);$('restore').disabled=busy||!o||!chosen||dirty()||locked();}
async function job(fn,offline=false){if(busy)return;endAuto();if(!offline&&!online()){msg('通信がつながってから操作してね。',true);return;}if(locked()){msg('プレイ制限中です。',true);return;}busy=true;msg('処理中…');render();try{await fn();}catch(e){msg(err(e),true);}finally{busy=false;render();}}
async function firstRecord(data){await acquireLocalLock();if(!ref)throw Error('認証を確認してください');await ref.once('value');const r=await tx(v=>C.init(v,token,now(),data));if(!r.ok)throw Error('既存のクラウド記録があるため初期登録しませんでした');local.setItem(C.MARKER,'1');rememberLease();loadDraft(r.record);}
function showCred(id,pw,uid){credentialsFor=uid;$('newId').value=id;$('newPw').value=pw;$('credentials').hidden=false;$('ack').checked=false;}
function credentialText(){return '引き継ぎID: '+$('newId').value+'\nパスワード: '+$('newPw').value;}
async function copy(value,input){try{await navigator.clipboard.writeText(value);msg('コピーしました。');}catch(_){const el=input||$('copyFallback');el.hidden=false;el.value=value;el.focus();el.select();let ok=false;try{ok=document.execCommand('copy');}catch(_){}msg(ok?'コピーしました。':'文字を選択しました。端末のコピー操作でコピーしてね。');}}
$('create').onclick=()=>job(async()=>{if(C.isDebug(local,ss))throw Error('開発者モードを通常状態に戻してください');const data=C.snapshot(local),id='MS-'+hex(16).toUpperCase().match(/.{8}/g).join('-'),pw=hex(20).toUpperCase().match(/.{8}/g).join('-');const a=await auth.createUserWithEmailAndPassword(id.toLowerCase()+DOMAIN,pw);if(user?.uid!==a.user.uid)bind(a.user);showCred(id,pw,a.user.uid);await firstRecord(data);msg('登録できました。引き継ぎ情報を保管してから遊んでね。');});
$('login').onclick=()=>job(async()=>{if(C.isDebug(local,ss))throw Error('開発者モードを通常状態に戻してください');const id=$('id').value.trim().toUpperCase(),pw=$('pw').value.trim().toUpperCase();if(!idRx.test(id)||!pwRx.test(pw))throw Error('IDとパスワードの形式を確認してね');const a=await auth.signInWithEmailAndPassword(id.toLowerCase()+DOMAIN,pw);if(user?.uid!==a.user.uid)bind(a.user);$('pw').value=$('bundle').value='';$('credentials').hidden=true;credentialsFor='';msg('ログインしました。最新の記録を確認してね。');});
$('parse').onclick=()=>{const s=$('bundle').value.toUpperCase(),id=s.match(/MS-(?:[0-9A-F]{8}-){3}[0-9A-F]{8}/),pw=s.match(/(?:[0-9A-F]{8}-){4}[0-9A-F]{8}/);if(!id||!pw){msg('まとめてコピーした引き継ぎ情報を貼り付けてね。',true);return;}$('id').value=id[0];$('pw').value=pw[0];msg('入力欄に反映しました。');};
$('ack').onchange=$('switchAck').onchange=render;document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>copy($(b.dataset.copy).value,$(b.dataset.copy)));$('copyBoth').onclick=()=>copy(credentialText());$('downloadCred').onclick=()=>download('マスピード_引き継ぎ情報.txt',credentialText());
$('exportLocal').onclick=()=>{try{if(C.isDebug(local,ss)||locked())throw Error('通常状態で保存してください');exportPayload(C.encode(C.snapshot(local)),'マスピード_端末記録.json');}catch(e){msg(err(e),true);}};
$('initAgain').onclick=()=>job(async()=>{if(C.isDebug(local,ss))throw Error('開発者モードを通常状態に戻してください');await firstRecord(C.snapshot(local));msg('初期登録しました。');});
async function takeAndPlay(automatic=false){const hasLock=await acquireLocalLock();if(inflight)await inflight.catch(()=>{});if(!current||recordError||!loaded)throw Error('記録を読み込んでね');if(credentialsFor===user.uid&&!$('ack').checked)throw Error('先に引き継ぎ情報を保管してね');if(C.isDebug(local,ss))throw Error('開発者モードを通常状態に戻してください');const before=current,other=before.lease&&before.leaseUntil>now()&&before.lease!==token;const same=hasLock&&lastLease()===before.lease;if(other&&!(automatic?same:$('switchAck').checked||same))throw Error('端末切り替えを確認してください');if(automatic&&pending().some(j=>C.recovery(j,before)==='conflict'))throw Error('未同期の記録を確認してください');const j=pending().find(x=>C.recovery(x,before)==='recover');const out=await tx(v=>{if(!v||v.epoch!==before.epoch||v.rev!==before.rev)return;return C.take(v,token,now(),before.epoch,!!other);});if(!out.ok||!own())throw Error('別の端末が先に更新しました。最新の記録を確認してね');rememberLease();loadDraft(out.record);if(j){writeJournal(j.payload);draft=C.decode(j.payload);await flush();if(!dirty()&&j.key!==journalKey(token))local.removeItem(j.key);}local.setItem(C.MARKER,'1');$('switchAck').checked=false;msg('最新の記録から再開します。');openGame();}
$('play').onclick=()=>job(()=>takeAndPlay(false));$('saveNow').onclick=()=>job(async()=>{await flush();if(dirty())throw Error('未同期の記録があります');msg('クラウドに保存済みです。');});
$('release').onclick=()=>job(async()=>{await flush();if(!own())throw Error('プレイ権が変わりました');const e=current.epoch,r=await tx(v=>C.release(v,token,now(),e));if(!r.ok)throw Error('端末を解放できませんでした');draft=null;releaseLocalLock();msg('端末を解放しました。別端末で遊べます。');});
$('logout').onclick=()=>job(async()=>{if(own()){await flush();if(own()){const e=current.epoch;await tx(v=>C.release(v,token,now(),e));}}await auth.signOut();$('credentials').hidden=true;credentialsFor='';$('newId').value=$('newPw').value='';$('copyFallback').value='';msg('ログアウトしました。もう一度ログインすれば続きから遊べます。');},true);
$('exportCloud').onclick=()=>{try{if(current&&!locked())exportPayload(current.payload,'マスピード_クラウド記録.json');}catch(e){msg(err(e),true);}};
$('pendingExport').onclick=()=>{try{const p=pending();if(p.length&&!locked())download('マスピード_未同期記録.json',JSON.stringify({format:'mathspeed-pending-v1',records:p.map(j=>({epoch:j.epoch,baseRev:j.baseRev,savedAt:j.savedAt,data:C.decode(j.payload)}))},null,2));}catch(e){msg(err(e),true);}};
$('cancelRestore').onclick=()=>{chosen=null;render();};$('restore').onclick=()=>job(async()=>{if(!own()||!chosen||chosen.source!==current.rev||dirty())throw Error('最新の保存を確認してから復元してください');const {rev,epoch}=current,payload=chosen.payload;const out=await tx(v=>C.save(v,token,now(),epoch,rev,payload));if(!out.ok)throw Error('復元できませんでした');loadDraft(out.record);chosen=null;msg('過去の記録を新しい保存として復元しました。');});
$('back').onclick=()=>{if(local.getItem(C.MARKER)!=='1'&&!user){location.href='./index.html';return;}if(user&&current&&!$('play').disabled)$('play').click();else msg('クラウドの記録にログインしてから遊んでね。',true);};
try{if(!window.firebase||!window.MS_RANK_FIREBASE_CONFIG)throw Error('Firebase SDKの読み込みに失敗しました');app=firebase.initializeApp(window.MS_RANK_FIREBASE_CONFIG,'mathspeed-cloud-game-v1');auth=app.auth();db=app.database();db.ref('.info/connected').on('value',s=>{connected=s.val()===true;if(!connected&&playing){stopGame('通信が切れました。通信が戻ってから最新の記録を確認して再開してね。');}else if(connected&&!playing&&notice.startsWith('通信が切れました。'))msg('通信が戻りました。最新の記録を確認して再開してね。');render();});db.ref('.info/serverTimeOffset').on('value',s=>{if(typeof s.val()==='number'){offset=s.val();offsetReady=true;}render();});auth.onAuthStateChanged(u=>{authReady=true;bind(u);},e=>{recordError=err(e);render();});}catch(e){recordError=err(e);msg(recordError,true);render();}
setInterval(()=>{if(playing&&!own())stopGame('プレイ権または通信が切れました。最新の記録を確認してね。');render();},1000);
setInterval(async()=>{if(!own()||renewing||inflight||(!playing&&!busy))return;renewing=true;const epoch=current.epoch;try{const out=await tx(v=>C.renew(v,token,now(),epoch));if(!out.ok)throw Error('プレイ権が変わりました');}catch(e){stopGame('通信確認に失敗しました。'+err(e));render();}finally{renewing=false;}},12000);
window.addEventListener('storage',e=>{if(e.key==='mathspeed-parental-locked-v1'&&locked()){stopGame('この端末はプレイ制限中です。');render();}});window.addEventListener('pagehide',()=>{if(draft&&dirty())flush().catch(()=>{});});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&playing&&!own()){stopGame('プレイ権を確認できません。');render();}else if(document.hidden&&draft&&dirty())flush().catch(()=>{});});
})();
