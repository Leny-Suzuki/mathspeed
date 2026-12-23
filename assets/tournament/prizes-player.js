(()=>{'use strict';const C=MSPrizes,{esc}=MST,LOCAL='mathspeed-tournament-prize-wallet-v1';let busy=false,notice='';
function hex(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}
function wallet(){if(localStorage.getItem('mathspeed-parental-locked-v1')==='1')throw Error('保護者設定により操作できません。');if(parent!==window&&parent.MSCloudHost){const host=parent.MSCloudHost.attach(window);if(!host?.prizeIdentity||!host?.syncPrize)throw Error('クラウドセーブ画面を再読み込みしてから受け取ってください。');return {id:'c-'+host.prizeIdentity(),sync:()=>host.syncPrize()};}if(localStorage.getItem('ms-cloud-game-enrolled-v1')==='1')throw Error('クラウドセーブからゲームを再開してください。');let id=localStorage.getItem(LOCAL);if(!/^l-[a-f0-9]{32}$/.test(id||'')){id='l-'+hex();localStorage.setItem(LOCAL,id);}return {id,sync:async()=>{}};}
function view(grant,receipt,failed){if(failed)return '<section class="panel"><h2>大会賞品</h2><p>賞品情報を確認できませんでした。公開後に再読み込みしてください。</p></section>';if(!grant)return '';if(!C.validGrant(grant))return '<section class="panel"><h2>大会賞品</h2><p>賞品情報が不正です。先生に相談してください。</p></section>';const received=receipt?.status==='received';return '<section class="panel" id="prizePanel"><h2>🏆 大会賞品</h2><div class="card"><h3>'+esc(grant.rank)+'</h3><p><b>'+grant.coins.toLocaleString()+' MC</b>'+(grant.avatar?' ＋ チャンピオン・トロフィア（限定アバター）':'')+'</p><p>'+(received?'受取完了！':'大会へのご参加ありがとう！')+'</p>'+(received?'':('<button id="prizeClaim" type="button" '+(busy?'disabled':'')+'>'+ (receipt?.status==='reserved'?'受け取りを再開':'賞品を受け取る')+'</button><p class="muted">いつも遊んでいるセーブで受け取ってね。一人一回限り。</p>'))+'<p id="prizeNotice" role="status">'+esc(notice)+'</p></div></section>';}
function tell(s,render){notice=s;render();}
async function claim({db,tid,pid,uid,grant,render,stillBound}){if(busy||!C.validGrant(grant))return;busy=true;notice='受け取り処理中…';render();try{
 const perform=async()=>{if(!stillBound())throw Error('参加資格が変わりました。');const w=wallet(),root=db.ref('tournaments/'+tid),ref=root.child('finalsPrizeClaims/'+pid);
 const latest=(await root.child('finalsPrizeGrants/'+pid).once('value')).val();if(!C.validGrant(latest)||latest.rank!==grant.rank||latest.coins!==grant.coins||latest.avatar!==grant.avatar)throw Error('賞品情報が変わりました。もう一度確認してください。');
 const res=await ref.transaction(v=>v===null?{wallet:w.id,status:'reserved'}:undefined,undefined,false),r=res.snapshot?.val();if(r?.status==='received'){tell('すでに受け取っています。',render);return;}
 if(r?.status!=='reserved'||r.wallet!==w.id)throw Error('別のセーブ・端末で受け取りが始まっています。れにー先生に相談してください。');
 if(!stillBound()||wallet().id!==w.id)throw Error('参加資格またはセーブが変わりました。');
 const value=C.apply(localStorage.getItem(C.PROFILE),tid,pid,latest);if(value.added)localStorage.setItem(C.PROFILE,value.value);await w.sync();if(!stillBound()||wallet().id!==w.id)throw Error('参加資格またはセーブが変わりました。');
 // Retry is harmless on the same save, because the coins and receipt are stored in one profile write.
 const check=C.apply(localStorage.getItem(C.PROFILE),tid,pid,latest);if(check.added)throw Error('受け取り記録を保存できませんでした。');
 const out=await ref.transaction(v=>v?.status==='reserved'&&v.wallet===w.id?{wallet:w.id,status:'received'}:undefined,undefined,false);
 if(out.snapshot?.val()?.status!=='received'||out.snapshot.val().wallet!==w.id)throw Error('受取完了の確認ができません。もう一度受け取りを再開してください。');
 tell('賞品の受け取り完了！ タイトルに戻ると反映されます。',render);
 };if(navigator.locks?.request)await navigator.locks.request('mathspeed-tournament-prize-wallet-v1',perform);else await perform();
 }catch(e){tell(MST.error(e),render);}finally{busy=false;render();}}
window.MSPrizesPlayer={view,claim,reset:()=>{notice=''}};
})();
