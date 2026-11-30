/* マスピード 簡易プレイ制限 Ver.11.3.18 | 同一ブラウザ内のみ */
(()=>{'use strict';
 const KEY='mathspeed-parental-locked-v1';
 const PIN_HASH='8e8c0900';
 const hash=text=>{let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')};
 const valid=pin=>/^\d{7}$/.test(pin)&&hash('maspeed-parental-v1:'+pin)===PIN_HASH;
 const locked=()=>{try{return localStorage.getItem(KEY)==='1'}catch(e){return false}};
 // Mask the page before its content is rendered if this device was locked previously.
 if(locked())document.documentElement.classList.add('ms-guardian-locked');
 const css=document.createElement('style');css.textContent=`
 html.ms-guardian-locked body>:not(#msGuardianOverlay){visibility:hidden!important;pointer-events:none!important}
 #msGuardianVersion{position:absolute!important;right:.8%!important;top:1.2%!important;z-index:80!important;min-width:96px;min-height:32px;padding:5px 12px!important;background:#141d44e8!important;border:2px solid #efc46e!important;border-radius:8px!important;color:#fff3d0!important;-webkit-text-fill-color:#fff3d0!important;letter-spacing:.03em!important;font:700 clamp(12px,1.4vw,20px) Georgia,serif!important;cursor:pointer!important;user-select:none!important;-webkit-user-select:none!important;touch-action:none!important}
 #titleOverlay .titlePanel.titleArt:after{pointer-events:none!important;opacity:0!important}
 #msGuardianOverlay{position:fixed!important;inset:0!important;z-index:2147483647!important;display:none;justify-content:center;align-items:center;background:rgba(4,11,29,.97)!important;padding:18px;color:#ffefcf!important;font-family:system-ui,sans-serif!important;visibility:visible!important;pointer-events:auto!important}
 #msGuardianOverlay.ms-open{display:flex!important}
 #msGuardianOverlay .ms-guardian-panel{width:min(420px,100%);background:linear-gradient(155deg,#223765,#101b38)!important;border:2px solid #f2c97a!important;border-radius:17px!important;padding:28px 21px!important;text-align:center;box-shadow:0 18px 65px #000a!important}
 #msGuardianOverlay h2{color:#fff0bc!important;font-size:23px!important;margin:7px 0 14px!important}
 #msGuardianOverlay p{color:#d3deef!important;font-size:14px!important;line-height:1.6!important}
 #msGuardianOverlay input{font:inherit!important;font-size:24px!important;letter-spacing:.21em!important;border:2px solid #708eb7!important;border-radius:9px!important;padding:11px 13px!important;text-align:center!important;width:100%!important;box-sizing:border-box!important;background:#f8f5ee!important;color:#14233c!important;-webkit-text-fill-color:#14233c!important}
 #msGuardianOverlay .ms-guardian-buttons{display:flex;gap:9px;margin-top:16px}
 #msGuardianOverlay button{flex:1;background:#bd9247!important;border:1px solid #e8bd70!important;border-radius:10px!important;color:#151f38!important;-webkit-text-fill-color:#151f38!important;padding:12px 10px!important;font-weight:800!important;font-size:15px!important;cursor:pointer!important}
 #msGuardianOverlay #msGuardianCancel{background:#344968!important;color:white!important;-webkit-text-fill-color:white!important}
 #msGuardianOverlay .ms-guardian-error{color:#ffd2b3!important;min-height:23px;margin-top:9px;font-size:13px}
 html.ms-guardian-locked body{overflow:hidden!important}
 `;document.head.append(css);
 let pane,input,error,subtitle,submit,cancel,tip;let isLocked=locked();let currentMode=isLocked?'unlock':'activate';
 function init(){
  pane=document.createElement('div');pane.id='msGuardianOverlay';pane.setAttribute('role','dialog');pane.setAttribute('aria-modal','true');pane.setAttribute('aria-label','プレイ制限の設定');
  pane.innerHTML='<div class="ms-guardian-panel"><div style="font-size:36px">🔒</div><h2 id="msGuardianHeading">プレイ制限</h2><p id="msGuardianSubtitle"></p><label for="msGuardianPin" style="display:block;font-size:13px;margin:16px 0 7px">保護者・教員の暗証番号（7桁）</label><input id="msGuardianPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="7" autocomplete="off" placeholder="•••••••"><div id="msGuardianError" class="ms-guardian-error" aria-live="polite"></div><div class="ms-guardian-buttons"><button type="button" id="msGuardianCancel">キャンセル</button><button type="button" id="msGuardianSubmit">決定</button></div><p style="font-size:11px!important;margin-top:14px">この端末・ブラウザだけの簡易制限です。ブラウザの保存データを消すと解除される場合があります。</p></div>';
  document.body.append(pane);
  input=document.getElementById('msGuardianPin');error=document.getElementById('msGuardianError');subtitle=document.getElementById('msGuardianSubtitle');submit=document.getElementById('msGuardianSubmit');cancel=document.getElementById('msGuardianCancel');
  submit.addEventListener('click',verify);input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();verify();}});
  cancel.addEventListener('click',()=>{if(!isLocked)close();else{input.value='';error.textContent='ロック解除には暗証番号が必要です。';}});
  document.addEventListener('keydown',e=>{if(!isLocked)return;if(!pane.contains(e.target)){e.stopImmediatePropagation();e.preventDefault()}},true);
  setupVersionLongPress();if(isLocked)open('unlock');
 }
 function open(mode){currentMode=mode;pane.classList.add('ms-open');const unlock=mode==='unlock';document.getElementById('msGuardianHeading').textContent=unlock?'🔒 プレイ制限中':'🔐 プレイ制限を設定';subtitle.textContent=unlock?'マスピードを遊ぶには、保護者・教員の暗証番号を入力してください。':'暗証番号を入力すると、このブラウザのマスピード全体をロックします。';submit.textContent=unlock?'制限を解除する':'ゲーム全体をロック';cancel.hidden=unlock;input.value='';error.textContent='';setTimeout(()=>input.focus(),50)}
 function close(){if(isLocked)return;pane.classList.remove('ms-open');input.blur()}
 function verify(){const pin=input.value.trim();if(!valid(pin)){error.textContent='暗証番号が違います。7桁で入力してください。';input.value='';input.focus();return}
  if(currentMode==='activate'){try{localStorage.setItem(KEY,'1')}catch(e){error.textContent='このブラウザでは保存できません。設定を確認してください。';return}isLocked=true;document.documentElement.classList.add('ms-guardian-locked');open('unlock');}
  else{try{localStorage.removeItem(KEY)}catch(e){error.textContent='保存領域を更新できませんでした。';return}isLocked=false;document.documentElement.classList.remove('ms-guardian-locked');close()}
 }
 function setupVersionLongPress(){const title=document.querySelector('#titleOverlay .titlePanel.titleArt');if(!title)return;const b=document.createElement('button');b.type='button';b.id='msGuardianVersion';b.textContent='Ver.11.3.18';b.title='保護者・教員用：5秒長押し';b.setAttribute('aria-label','バージョン 11.3.16。5秒長押しでプレイ制限を設定');title.append(b);
  let timer=null;const stop=()=>{if(timer!==null){clearTimeout(timer);timer=null}};
  b.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.stopPropagation();stop();timer=setTimeout(()=>{timer=null;open('activate')},5000)});
  for(const evt of ['pointerup','pointercancel','pointerleave'])b.addEventListener(evt,e=>{e.stopPropagation();stop()});
  b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault()});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat&&timer===null)timer=setTimeout(()=>{timer=null;open('activate')},5000)}});
  b.addEventListener('keyup',stop);b.addEventListener('blur',stop);
 }
 window.addEventListener('storage',e=>{if(e.key!==KEY)return;isLocked=locked();document.documentElement.classList.toggle('ms-guardian-locked',isLocked);if(isLocked)open('unlock');else close()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){isLocked=locked();document.documentElement.classList.toggle('ms-guardian-locked',isLocked);if(isLocked)open('unlock')}});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();