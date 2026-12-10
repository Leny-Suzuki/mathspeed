/* Runs before every original game script. Guest mode leaves Storage untouched. */
(()=>{'use strict';const C=window.MSGameSave;if(!C)return;
let host=null,registered=false;try{registered=localStorage.getItem(C.MARKER)==='1';if(parent!==window&&parent.MSCloudHost)host=parent.MSCloudHost.attach(window);}catch(_){}
if(!host&&!registered){window.addEventListener('storage',e=>{if(e.key===C.MARKER&&e.newValue==='1')location.reload();});window.MSOpenCloudSave=()=>{try{if(C.isDebug(localStorage,sessionStorage)){alert('開発者モードを通常状態に戻してから登録してね。');return;}}catch(_){return;}location.href='./cloud-save.html';};return;}
const proto=Storage.prototype,get=proto.getItem,set=proto.setItem,remove=proto.removeItem,clear=proto.clear;
const local=window.localStorage, blocked=()=>{throw new Error('クラウドセーブが利用できません。再接続してください。');};
proto.getItem=function(k){k=String(k);if(this!==local)return get.call(this,k);if(C.allowed(k))return host?host.get(k):blocked();if(C.legacy(k)||C.debugKey(k))return null;return get.call(this,k);};
proto.setItem=function(k,v){k=String(k);if(this!==local)return set.call(this,k,v);if(C.allowed(k)){if(!host||sessionStorage.getItem('mathspeed-dev-full-active-v101215')==='1')return blocked();return host.set(k,String(v));}if(C.debugKey(k)||C.legacy(k))return blocked();return set.call(this,k,v);};
proto.removeItem=function(k){k=String(k);if(this!==local)return remove.call(this,k);if(C.allowed(k))return host?host.remove(k):blocked();if(C.debugKey(k)||C.legacy(k))return blocked();return remove.call(this,k);};
proto.clear=function(){if(this===local)return blocked();return clear.call(this);};
if(!host){document.documentElement.style.visibility='hidden';if(parent!==window){try{if(parent.MSCloudHost)return;}catch(_){}}const name=location.pathname.split('/').pop()||'index.html';location.replace('./cloud-save.html?next='+encodeURIComponent(name+location.search+location.hash));return;}
window.MSOpenCloudSave=()=>host.settings();
// Prevent activation of developer full-unlock tools in a linked account.
for(const event of ['click','pointerdown','keydown'])document.addEventListener(event,e=>{if(e.target?.closest?.('#devModeOverlay,#catDebugPanel,#versionBadge,#msReleaseVersion')&&!(e.target?.closest?.('#devClose,#catDevClose'))){e.stopImmediatePropagation();e.preventDefault();}},true);
const hideDev=()=>{const style=document.createElement('style');style.textContent='#devModeOverlay,#catDebugPanel{display:none!important}';document.head.append(style);};hideDev();
window.addEventListener('pageshow',e=>{if(e.persisted)host.reload();});
})();
