(()=>{'use strict';
const $=id=>document.getElementById(id);
async function fetchTournament(){
  const base=window.MS_RANK_FIREBASE_CONFIG?.databaseURL;
  if(!base) throw new Error('no databaseURL');
  const read=async p=>{const r=await fetch(base+'/'+p+'.json',{cache:'no-store'});if(!r.ok) throw new Error('read failed');return r.json();};
  const id=await read('tournamentActive');
  if(!id) return null;
  const pub=await read('tournaments/'+encodeURIComponent(id)+'/public');
  if(!pub?.published) return null;
  const players=await read('tournaments/'+encodeURIComponent(id)+'/players')||{};
  let approved=0,pending=0;
  for(const v of Object.values(players)){
    if(!v||typeof v!=='object') continue;
    const st=v.status||v.state||v.result||'';
    if(v.approved===true||st==='approved'||st==='active'||st==='accepted') approved++;
    else if(st==='pending'||st==='applied'||st==='requested'||st===''||v.approved===false) pending++;
  }
  return {id,pub,approved,pending};
}
function remainLabel(end, now){const ms=end-now;if(ms<=0)return '募集終了';const hours=Math.ceil(ms/36e5);if(hours<=24)return '締切まであと'+hours+'時間';return '締切まであと'+Math.ceil(ms/864e5)+'日';}
function install(){
  const e=$('msEventLauncher');
  if(!e||$('msTourLauncher')) return;
  const row=document.createElement('div');
  row.className='msHyakkiHomeRow';
  const b=document.createElement('button');
  b.type='button';
  b.id='msTourLauncher';
  b.innerHTML='<span>🏆 大会</span><strong id="msTourStatus">大会情報</strong>';
  b.onclick=()=>location.href='tournament.html';
  row.append(b);
  e.parentElement.after(row);
  const style=document.createElement('style');
  style.textContent='#titleOverlay #msTourLauncher{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:34px;padding:5px 12px!important;border:2px solid #f6d17b!important;border-radius:8px;background:linear-gradient(#f3d18a,#b27b32)!important;color:#30200e!important;-webkit-text-fill-color:#30200e!important;box-shadow:0 3px 0 #69481c;font-weight:900;font-size:clamp(12px,1.25vw,17px)}#msTourStatus{font-size:clamp(10px,1vw,14px)}#msTourLauncher.recruiting #msTourStatus{background:#852a35;color:#fff2c1!important;-webkit-text-fill-color:#fff2c1!important;padding:2px 8px;border-radius:4px}#msTourLauncher.near-close #msTourStatus{background:#6c2230;color:#fff5d1!important;-webkit-text-fill-color:#fff5d1!important;padding:2px 8px;border-radius:4px}#titleOverlay .ms108Home{overflow-y:auto;overscroll-behavior:contain;justify-content:safe center}#titleOverlay .ms108Home>*{flex-shrink:0}#msTourNews{margin:8px auto;padding:10px;width:100%;max-width:520px;border:2px solid #d3ac63;border-radius:8px;background:#14233f;color:#ffe4a4;text-align:center}#msTourNews[hidden]{display:none!important}#msTourNews img{width:100%;border-radius:4px;display:block}#msTourNews .prize{display:flex;align-items:center;gap:10px;text-align:left}#msTourNews .prize img{width:24%;max-width:95px;background:white}#msTourNews button{margin:8px auto;display:block}#msTourNews p{margin:5px 0;font-size:13px}@media(max-height:580px) and (orientation:landscape){#titleOverlay #msTourLauncher{min-height:25px;padding:2px 6px!important;font-size:11px}}';
  document.head.append(style);
  async function refresh(){
    try{
      const t=await fetchTournament();
      if(!t){$('msTourStatus').textContent='大会情報';b.classList.remove('recruiting','near-close');return;}
      const now=Date.now(), c=t.pub, open=!!c.entryEnabled && now>=c.entryStart && now<c.entryEnd;
      b.classList.remove('recruiting','near-close');
      if(open){
        const remaining=c.entryEnd-now;
        if(remaining<=36e5*36){$('msTourStatus').textContent='締切間近！ '+t.approved+'人';b.classList.add('near-close');}
        else {$('msTourStatus').textContent=t.approved>0?(t.approved+'人 参加中！'):'参加者募集中！';b.classList.add('recruiting');}
      }else if(now<c.entryStart){$('msTourStatus').textContent='募集開始前';}
      else if(now<c.entryEnd){$('msTourStatus').textContent='受付停止中';}
      else {$('msTourStatus').textContent='募集終了';}
      b.title=t.approved+'人承認済み'+(t.pending?'／承認待ち'+t.pending+'人':'')+' ・ '+remainLabel(c.entryEnd,now);
    }catch(e){$('msTourStatus').textContent='大会情報';b.classList.remove('recruiting','near-close');}
  }
  refresh();window.addEventListener('focus',refresh);setInterval(refresh,60000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
