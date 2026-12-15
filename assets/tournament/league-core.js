'use strict';
// Pure draft logic. IDs, not names or authentication UIDs, identify competitors.
(function(root){
 const entries=o=>Object.entries(o||{});
 const roster=d=>Object.fromEntries(entries(d?.players).filter(([,p])=>p.status==='approved').sort(([a],[b])=>a.localeCompare(b)).map(([id,p])=>[id,{name:p.name,grade:p.grade}]));
 const signature=r=>JSON.stringify(entries(r).sort(([a],[b])=>a.localeCompare(b)).map(([id,p])=>[id,p.name,p.grade]));
 const count=n=>Math.max(1,Math.min(32,Math.ceil(n/5)));
 const validCount=n=>Number.isInteger(n)&&n>=1&&n<=32;
 const label=i=>i<=26?String.fromCharCode(64+i):'A'+String.fromCharCode(64+i-26);
 const normalize=(r,a,n)=>Object.fromEntries(entries(r).map(([id])=>[id,Number.isInteger(a?.[id])&&a[id]>=1&&a[id]<=n?a[id]:0]));
 function generate(r,n,random=Math.random){if(!validCount(n))throw Error('リーグ数は1〜32です。');const ids=entries(r).map(([id,p])=>({id,grade:p.grade,tie:random()})).sort((a,b)=>b.grade-a.grade||a.tie-b.tie||a.id.localeCompare(b.id));const a={};ids.forEach((p,i)=>{const q=Math.floor(i/n),j=i%n;a[p.id]=(q%2?n-j:j+1)});return a}
 function groups(r,a,n){if(!validCount(n))throw Error('リーグ数が不正です。');const g=Array.from({length:n},(_,i)=>({number:i+1,label:label(i+1),members:[]}));const unassigned=[];for(const [id,p] of entries(r)){const x={id,...p};const k=a?.[id];if(Number.isInteger(k)&&k>=1&&k<=n)g[k-1].members.push(x);else unassigned.push(x)}for(const l of g){l.members.sort((a,b)=>a.grade-b.grade||a.name.localeCompare(b.name,'ja')||a.id.localeCompare(b.id));l.matches=l.members.length*(l.members.length-1)/2}return {groups:g,unassigned,total:g.reduce((s,l)=>s+l.matches,0)}}
 function validate(r,a,n,forPublish=false){if(!validCount(n))throw Error('リーグ数は1〜32です。');if(signature(r)!==signature(Object.fromEntries(entries(r).filter(([id])=>Object.hasOwn(a||{},id)))))throw Error('最新の承認済み選手を反映してください。');if(entries(a).some(([id,k])=>!Object.hasOwn(r,id)||!Number.isInteger(k)||k<0||k>n))throw Error('編成に不正な選手またはリーグがあります。');const x=groups(r,a,n);if(forPublish&&(x.unassigned.length||x.groups.some(g=>g.members.length<2)))throw Error('全員を割り当て、各リーグを2人以上にしてください。');return x}
 function canPublish(d,tid,active,now){const c=d.public;if(!c?.published||tid!==active)throw Error('公開済みの現行大会のみ正式発表できます。');if(c.entryEnabled&&now<c.entryEnd)throw Error('募集期間終了後、または受付を停止してから正式発表してください。');if(now<c.entryStart)throw Error('募集開始前は発表できません。');if(now>=c.qualEnd)throw Error('予選終了後は正式発表できません。');if(entries(d.applications).some(([,a])=>a.status==='pending'))throw Error('承認待ちの申請をすべて処理してください。');if(d.qualifierPublished)throw Error('既に発表済みです。');const draft=d.qualifierDraft;if(!draft)throw Error('仮編成を保存してください。');const r=roster(d);if(draft.rosterSignature!==signature(r))throw Error('参加者が変わりました。最新の選手を反映して再保存してください。');validate(r,draft.assignments,draft.leagueCount,true);return {leagueCount:draft.leagueCount,assignments:{...draft.assignments},roster:r,publishedAt:now,revision:draft.revision};}
 function launchPlan(d,tid,active,t,build){
  const c=d.public;
  if(!c||!Number.isFinite(t)||!Number.isFinite(c.entryEnd)||!Number.isFinite(c.qualStart)||!Number.isFinite(c.qualEnd)||t<c.entryEnd||t<c.qualStart||t>=c.qualEnd)throw Error('募集終了後、予選期間内に開幕してください。');
  if(d.duelTest||tid.startsWith('duel-test-'))throw Error('本大会専用です。');
  if(d.qualifierGames||d.qualifierMatches||d.qualifierResults||d.qualifierFinalized||d.qualifierFrozen||d.qualifierDuelEnabled)throw Error('既存の対戦・結果があります。通常の管理機能で確認してください。');
  const published=canPublish(d,tid,active,t);
  const g=groups(published.roster,published.assignments,published.leagueCount);
  if(tid==='2026-winter-01'&&(published.leagueCount!==4||Math.max(...g.groups.map(x=>x.members.length))-Math.min(...g.groups.map(x=>x.members.length))>1))throw Error('第1回大会は人数差1人以内の4リーグにしてください。');
  const games=build({...d,qualifierPublished:published});
  if(Object.keys(games).length!==g.total||g.total<1)throw Error('対戦組の数が一致しません。');
  return {published,games,total:g.total,sizes:g.groups.map(x=>x.members.length)};
 }
 const api={roster,signature,count,validCount,label,normalize,generate,groups,validate,canPublish,launchPlan};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MSLeague=api;
})(typeof window!=='undefined'?window:globalThis);
