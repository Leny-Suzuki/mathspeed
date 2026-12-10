/* Mathspeed cloud save pilot: pure transition functions, shared by browser and tests. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MSCloudCore=api;})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 const TTL=45000, LIMIT=100000, SLOTS=['h1','h2','h3','h4'];
 const sample=()=>({coins:23500,avatars:6,trophies:8,furniture:5,stage:1});
 const valid=d=>d&&Object.keys(d).length===5&&['coins','avatars','trophies','furniture','stage'].every(k=>Number.isSafeInteger(d[k])&&d[k]>=0&&d[k]<=999999999);
 function encode(d){if(!valid(d))throw Error('記録の形式が正しくありません');return JSON.stringify(d);}
 function decode(p){if(typeof p!=='string'||p.length>LIMIT)throw Error('記録が不正です');const d=JSON.parse(p);if(!valid(d))throw Error('記録が不正です');return d;}
 const token=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
 function init(r,s,now,d){if(r!==null||!token(s))return;return {schema:1,rev:1,epoch:1,lease:s,leaseUntil:now+TTL,updatedAt:now,payload:encode(d)};}
 const active=(r,s,now)=>!!r&&token(s)&&r.lease===s&&r.leaseUntil>now;
 function take(r,s,now,epoch,force){if(!r||!token(s)||r.epoch!==epoch)return;if(active(r,s,now))return {...r,leaseUntil:now+TTL};if(r.lease&&r.leaseUntil>now&&!force)return;return {...r,epoch:r.epoch+1,lease:s,leaseUntil:now+TTL};}
 function renew(r,s,now,epoch){if(!active(r,s,now)||r.epoch!==epoch)return;return {...r,leaseUntil:now+TTL};}
 function release(r,s,now,epoch){if(!r||r.lease!==s||r.epoch!==epoch)return;return {...r,epoch:r.epoch+1,lease:'',leaseUntil:0};}
 function save(r,s,now,epoch,rev,change){if(!active(r,s,now)||r.epoch!==epoch||r.rev!==rev)return;const d=decode(r.payload), next=change(d,r);if(!next)return;const payload=encode(next);const history={h1:{rev:r.rev,savedAt:r.updatedAt,payload:r.payload}};for(let i=1;i<SLOTS.length;i++){let prev=r.history&&r.history[SLOTS[i-1]];if(prev)history[SLOTS[i]]=prev;}
 return {...r,rev:r.rev+1,updatedAt:now,leaseUntil:now+TTL,payload,history};}
 function restore(r,s,now,epoch,rev,oldRev){return save(r,s,now,epoch,rev,(_d,current)=>{const item=Object.values(current.history||{}).find(h=>h.rev===oldRev);return item?decode(item.payload):undefined;});}
 return {TTL,LIMIT,SLOTS,sample,valid,encode,decode,active,init,take,renew,release,save,restore};
});
