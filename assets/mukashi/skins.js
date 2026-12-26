(()=>{let sets=[['6','9'],['A','7'],['2','3'],['4','5'],['8','10'],['J','Q'],['K','JOKER']],suits=['♠','♥','♦','♣'];
let seg=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'],bits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
function digit(n,pix){
return '<svg viewBox="0 0 '+(n.length*7-1)+' 10" aria-label="'+n+'">'+Array.from(n,(x,j)=>'<g transform="translate('+7*j+',0)">'+(pix?[...bits[x]].map((row,y)=>[4,2,1].map((z,k)=>row&z?'<rect x="'+2*k+'" y="'+2*y+'" width="2" height="2"/>':'').join('')).join(''):[ [1,0,4,1.3],[4.7,1,1.3,3.8],[4.7,5.2,1.3,3.8],[1,8.7,4,1.3],[0,5.2,1.3,3.8],[0,1,1.3,3.8],[1,4.4,4,1.2]].map(([a,b,w,h],k)=>seg[x].includes('abcdefg'[k])?'<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" rx=".3"/>':'').join(''))+'</g>').join('')+'</svg>'}
function face(i,n,s){let j=n==='JOKER';return '<span class="face f'+i+(j?' j':[1,2].includes(s)?' r':'')+'">'+((i===3||i===9)&&Number(n)?digit(n,i===9):'<b>'+n+'</b>')+'<i>'+(j?'★':suits[s])+'</i></span>'}
const ops=['＋','−','×','÷'],shapes=['M12 3V21M3 12H21','M3 12H21','M5 5L19 19M5 19L19 5','M3 12H21M12 4V4.3M12 19.7V20']
const deco=[
'<path fill="#f57213" d="M0 55V21Q5 32 8 35Q17 29 13 14Q25 27 21 39L28 32L27 46L40 51Q62 44 60 26L67 33L71 12L80 30V55Z"/><path fill="#ffca44" d="M0 55V39L7 47L14 33L23 54H64L73 35L77 45L80 39V55Z"/>',
'<path fill="#55dbf9" d="M0 30Q12 50 38 43T80 32V54H0Z"/><path fill="#bffaff" d="M0 42Q17 36 36 47T80 38V54H0Z"/><g fill="none" stroke="#caf6ff"><circle cx="12" cy="16" r="5"/><circle cx="20" cy="27" r="2"/><circle cx="61" cy="10" r="3"/></g>',
'<path fill="#ffdd44" d="M15 0L3 26L14 24L7 51L26 17L15 19L26 0ZM68 54L77 30L67 32L75 4L55 39L65 37L57 54Z"/>',
'<g fill="#fdf3bd"><path d="M12 7L17 15L12 23L7 15ZM66 30L70 37L66 44L62 37Z"/><circle cx="21" cy="37" r="1.5"/><circle cx="68" cy="10" r="2"/><circle cx="48" cy="5" r="1"/></g><path stroke="#dbb9ff" fill="none" d="M0 50Q21 59 78 10"/>',
'<g fill="none" stroke="#fbc17e" stroke-width="1.3"><path d="M0 48a18 18 0 0 1 36 0M5 48a13 13 0 0 1 26 0M10 48a8 8 0 0 1 16 0M45 0a18 18 0 0 0 36 0M50 0a13 13 0 0 0 26 0M55 0a8 8 0 0 0 16 0"/></g><g fill="#f4ce81"><path d="M7 6L12 13L7 20L2 13ZM72 31L77 38L72 45L67 38Z"/></g>']
function pic(i){return '<div class="mkOps t'+i+'">'+ops.map((o,k)=>'<button type="button" aria-label="'+Mukashi.op[i].name+' '+o+'" aria-pressed="false" >'+(i>=10?'<svg class="decor" viewBox="0 0 80 54" preserveAspectRatio="none">'+deco[i-10]+'</svg>':'')+'<svg viewBox="0 0 24 24"><path d="'+shapes[k]+'" stroke="currentColor" stroke-linecap="'+(i===9?'square':'round')+'" stroke-width="'+(i===9?5:4)+'" fill="none"/></svg></button>').join('')+'</div>'}
const M=window.Mukashi;
M.odds=[50,20,2,10,1,10,5,2];
M.names=['200マスコイン','星のかけら','遭遇の魔法陣','ガチャチケット','奇跡のガチャチケット','またたび','金運のお守り','豪運のお守り'];
M.icon=i=>i?'<i class="mkIcon" style="background-position:'+i%4*100/3+'% '+(i>3?100:0)+'%"></i>':'🪙';
M.day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
M.rate=()=>{try{return JSON.parse(localStorage.getItem('mathspeed-v4-profile'))?.pouch?.circle===M.day()&&MasEventControl.production()!=='none'?.15:.10}catch{return .10}};
M.card=(n,s,k=M.skin)=>'<span class="mkCard">'+face(k-1,n,s)+'</span>';
M.opsPreview=k=>pic(k-1);
M.preview=x=>{let k=Number(x.id.slice(x.type.length));if(!k)return x.type==='face'?'🂡':'＋';return x.type==='face'?'<span class="mkSample">'+M.card('6',1,k)+'</span>':pic(k-1).replace(/<button/g,'<button disabled tabindex="-1"').replace(/<\/button>.*<\/div>/,'</button></div>')};
M.paintOps=sel=>{
 const node=document.getElementById('ops');if(!node)return;
 if(node.dataset.styleId!==String(M.opId)){
 node.dataset.styleId=M.opId;
 node.classList.remove('mkOps',...Array.from({length:15},(_,i)=>'t'+i));
 if(M.opId){node.classList.add('mkOps','t'+(M.opId-1));const box=document.createElement('div');box.innerHTML=pic(M.opId-1);node.innerHTML=box.firstChild.innerHTML}
 else node.innerHTML=ops.map(x=>'<button>'+x+'</button>').join('');
 [...node.children].forEach((b,i)=>b.dataset.op=['+','-','×','÷'][i])
 }
 for(const b of node.children){b.classList.toggle('active',sel===b.dataset.op);b.setAttribute('aria-pressed',String(sel===b.dataset.op))}
};
M.apply=()=>{let d={};try{d=JSON.parse(localStorage.getItem('mathspeed-v10-1-cosmetics'))||{}}catch{}
 const value=k=>M[k].findIndex(x=>x.id===d.equipped?.[k]&&d.owned?.[k+'s']?.includes(x.id))+1;
 M.skin=value('face');M.opId=value('op');M.paintOps(null)};
})();