// The rules of the game, with nothing about drawing. Works in the page and in Node.
(function(root){
const DIRS=[[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]]; // across, down, two diagonals, then the same four backwards
// Eight difficulty steps. n = grid size, k = answers, dirs = how many of DIRS are allowed, hard = how much the filler copies the answers, frag = false starts
const TIERS=[null,
 {n:12,k:4,dirs:3,hard:.15,frag:0,d:1},{n:14,k:5,dirs:4,hard:.3,frag:0,d:1},{n:16,k:5,dirs:6,hard:.45,frag:0,d:1.3},{n:16,k:6,dirs:8,hard:.6,frag:0,d:1.7},
 {n:17,k:6,dirs:8,hard:.75,frag:2,d:2},{n:18,k:6,dirs:8,hard:.85,frag:4,d:2.3},{n:19,k:7,dirs:8,hard:.95,frag:6,d:2.6},{n:20,k:7,dirs:8,hard:1,frag:9,d:3}];
const TOP=TIERS.length-1;
const size=(tier,max)=>Math.min(TIERS[tier].n,max||99); // small screens get a smaller grid, never smaller letters
const flat=s=>s.replace(/ /g,'').toUpperCase(),turn=s=>[...s].reverse().join('');
const par=n=>12+n*n*.12; // seconds that a steady player needs for one answer

function rng(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
// Rude words are kept only as hashes, so the page itself doesn't spell them out.
const RUDE=new Set([3821608330,4038432605,4040698271,4139098319,3853066291,2776738819,3129769727,2905819863,3565607237,912780580,292387540,1461297535,1739613470,3478928831,1118056122,1738707625,1616499594,1957536570,2171170606,2890636747,960991326,2756612659,1882233720,1480169176,1426167239,989860552,2865098299,1140582950,1922960407,2277018227,3012347088,2242719966,3998181152,4278265441,2498263709,3224396825,1288474364,310477166,886211709,3522275508,112769168,1885042747,1524546973,3852048498,4019191330,777767214,1625984302,4138860677,1376158250,3317874953,530179341,2123067701,2492307141,3064488520,3152024371,2932431001,1561963249,1603955815,2201160208,642806360,3377640710,2489567815,2065403595,544421728,1652794983,1770520619,743648299,660333348,937349921,452109277,3670493704,1529660161,2411550927,3163083136,2742866165,2845058790,1900155887,1029008040,720122299,1831812623,2418200255,2435081613,585087965,1558974762,2798585620,1154100756,3295349451,2992752202,609892727,3649551325,3448219897,3028811461,10835710,2989382755,1212849520,308420450,698548269,4183096002,2918407179,2758944264,1918958295,1851847819,2896856762,2861435813,827864537,953508984,3280457212,1192360511,3020767997,746880098,3110770460,983393885,1186580324,442674150,2269512605,1371100776,4270528519,1483622003,2698895365]),RLEN=7;

const LINES={};
function lines(n){ // every full line of the grid, in all eight directions
  if(LINES[n])return LINES[n];const L=[];
  for(const[dr,dc]of DIRS)for(let r=0;r<n;r++)for(let c=0;c<n;c++){const a=r-dr,b=c-dc;if(a>=0&&a<n&&b>=0&&b<n)continue;
    const l=[];for(let y=r,x=c;y>=0&&y<n&&x>=0&&x<n;y+=dr,x+=dc)l.push(y*n+x);L.push(l)}
  return LINES[n]=L}
function find(g,n,w){const o=[];for(const l of lines(n)){if(l.length<w.length)continue;const s=l.map(i=>g[i]||'.').join('');let k=-1;while((k=s.indexOf(w,k+1))>=0)o.push(l.slice(k,k+w.length))}return o}
function rude(g,n){const o=[];for(const l of lines(n))for(let i=0;i<l.length;i++){let s='';for(let j=i;j<l.length&&j-i<RLEN;j++){const c=g[l[j]];if(!c)break;s+=c;if(s.length>2&&RUDE.has(hash(s)))o.push(l.slice(i,j+1))}}return o}

// Builds one grid. words = answers without spaces, extra = the secret word. Each appears exactly once.
function makeGrid(words,extra,tier,seed,max){
  const T=TIERS[tier],n=size(tier,max),R=rng(seed),pick=a=>a[Math.floor(R()*a.length)];
  const all=[...words,extra],bag=words.join(''),PLAIN='EEEAAAIIOOTTNNRRSSLLDDCCUUMMPPHHGGBBFFYYWWKVXJQZ';
  for(let t=0;t<600;t++){
    const g=Array(n*n).fill(''),P={},use={};let ok=true;
    for(const w of [...all].sort((a,b)=>b.length-a.length)){
      const c=[];
      for(let d=0;d<T.dirs;d++){const[dr,dc]=DIRS[d];
        for(let r=0;r<n;r++)for(let q=0;q<n;q++){
          const er=r+dr*(w.length-1),ec=q+dc*(w.length-1);if(er<0||er>=n||ec<0||ec>=n)continue;
          let x=0,bad=false;const cells=[];
          for(let i=0;i<w.length;i++){const k=(r+dr*i)*n+q+dc*i;cells.push(k);if(g[k]){if(g[k]!==w[i]){bad=true;break}x++}}
          if(bad||Object.values(P).some(p=>{let s=0;for(const k of p)if(cells.includes(k)&&++s>1)return true}))continue;
          // spread the directions, and like diagonals and backwards more as it gets harder
          c.push({cells,d,x})}}
      if(!c.length){ok=false;break}
      // first a direction (unused ones first, diagonals and backwards more as it gets harder), then a place, crossing others if it can
      const ds=[...new Set(c.map(o=>o.d))],wt=ds.map(d=>Math.pow(.12,use[d]||0)*(d>3?.6+tier*.14:1)*(d%4>1?1+tier*.06:1));
      let s=wt.reduce((a,b)=>a+b,0)*R(),i=0;while(i<ds.length-1&&(s-=wt[i])>0)i++;
      const here=c.filter(o=>o.d==ds[i]),cross=here.filter(o=>o.x),o=pick(cross.length&&R()<.6?cross:here);
      o.cells.forEach((k,i)=>g[k]=w[i]);P[w]=o.cells;use[o.d]=(use[o.d]||0)+1}
    if(!ok)continue;
    const fixed=g.map(Boolean);
    for(let f=0;f<T.frag;f++){ // false starts: the first letters of an answer that lead nowhere
      const w=pick(words),m=4+Math.floor(R()*2),s=w.slice(0,m),[dr,dc]=pick(DIRS),r=Math.floor(R()*n),q=Math.floor(R()*n),er=r+dr*(m-1),ec=q+dc*(m-1);
      if(er<0||er>=n||ec<0||ec>=n)continue;const cells=[...s].map((_,i)=>(r+dr*i)*n+q+dc*i);
      if(cells.every((k,i)=>!g[k]||g[k]===s[i]))cells.forEach((k,i)=>g[k]=s[i])}
    const fill=()=>R()<T.hard?pick(bag):pick(PLAIN);
    for(let i=0;i<n*n;i++)if(!g[i])g[i]=fill();
    const inside=c=>Object.values(P).some(p=>c.every(k=>p.includes(k)));
    for(let u=0;u<200;u++){
      const hit=rude(g,n).filter(c=>!inside(c));
      for(const w of all)for(const c of find(g,n,w))if(c.join()!==P[w].join())hit.push(c);
      if(!hit.length){const ends=w=>[P[w][0],P[w][w.length-1]];return{n,g:g.join(''),w:words.map(ends),s:ends(extra)}}
      let stuck=false;for(const h of hit){const f=h.filter(k=>!fixed[k]);if(f.length)g[pick(f)]=fill();else stuck=true}
      if(stuck)break}}
  return null}

// Chooses the questions for the next vault: new ones first, core ideas early, difficulty near the player's level.
function choose(Q,tier,seen,seed,max){
  const T=TIERS[tier],R=rng(seed),out=[];
  const rank=Q.map((q,i)=>({i,w:flat(q.a),v:(seen.includes(i)?100+seen.lastIndexOf(i):0)+Math.abs(q.d-T.d)-(q.c?1:0)-(i<2?1.5:0)+R()*.9})).filter(o=>o.w.length<=size(tier,max)).sort((a,b)=>a.v-b.v);
  for(const o of rank){if(out.length==T.k)break;const b=turn(o.w);
    if(out.some(p=>p.w.includes(o.w)||o.w.includes(p.w)||p.w.includes(b)||b.includes(p.w)))continue;out.push(o)}
  return out.map(o=>o.i)}

function makeVault(Q,SECRETS,tier,seen,seed,max){
  for(let t=0;t<40;t++){
    const qs=choose(Q,tier,seen,seed+t,max),R=rng(seed+t),words=qs.map(i=>flat(Q[i].a));
    const extra=SECRETS[Math.floor(R()*SECRETS.length)];if(words.some(w=>w.includes(extra)))continue;
    const m=makeGrid(words,extra,tier,seed*31+t,max);if(m)return{tier,qs,extra,...m}}
  throw Error('no grid')}

// A straight line of cells from a towards b, snapped to the nearest of eight directions.
function path(n,a,b){
  const r=Math.floor(a/n),c=a%n,dy=Math.floor(b/n)-r,dx=b%n-c;if(!dx&&!dy)return[a];
  const k=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4,sx=Math.round(Math.cos(k)),sy=Math.round(Math.sin(k));
  const m=Math.max(sx?Math.abs(dx):0,sy?Math.abs(dy):0),o=[];
  for(let i=0;i<=m;i++){const y=r+sy*i,x=c+sx*i;if(y<0||y>=n||x<0||x>=n)break;o.push(y*n+x)}
  return o}
// What did the player mark? a and b are where the finger really was; loose forgives one cell at each end.
function judge(v,p,a,b,loose,now){
  const n=v.n,e=p[p.length-1],near=(x,y)=>Math.abs(Math.floor(x/n)-Math.floor(y/n))<2&&Math.abs(x%n-y%n)<2;
  const same=w=>w[0]==p[0]&&w[1]==e||w[0]==e&&w[1]==p[0],close=w=>near(w[0],a)&&near(w[1],b)||near(w[0],b)&&near(w[1],a);
  const all=[now,...v.w.keys()].filter((k,i,A)=>k>=0&&A.indexOf(k)==i);
  let k=all.find(k=>same(v.w[k]));if(k==null&&same(v.s))return{secret:true};
  if(k==null&&loose){k=all.find(k=>close(v.w[k]));if(k==null&&close(v.s))return{secret:true}}
  if(k!=null)return{k};
  if(now>=0&&p.length>2){const c=path(n,...v.w[now]);if(p.every(x=>c.includes(x)))return{part:c.length}}
  return{}}

// How hard one answer is to spot: idea, backwards or diagonal, short words hide better.
function trick(Q,v,k){const p=path(v.n,...v.w[k]),r=Math.floor(p[1]/v.n)-Math.floor(p[0]/v.n),c=p[1]%v.n-p[0]%v.n;return Q[v.qs[k]].d+(r&&c?.8:0)+(c<0||!c&&r<0?.8:0)+(10-p.length)*.06}
// The next question in the same vault: a harder one after a good answer, an easier one after a struggle.
function next(Q,v,done,last){
  const o=v.qs.map((_,k)=>k).filter(k=>!done[k]).sort((a,b)=>trick(Q,v,a)-trick(Q,v,b));if(!o.length)return-1;
  return last==null?o[0]:last>.75?o[o.length-1]:last<.4?o[0]:o[o.length>>1]}

// 0 to 1 for one answer, from time, wrong picks and hints.
function grade(n,x){if(x.how=='shown')return 0;const t=Math.min(1,Math.max(.2,1.2-.45*x.t/par(n)));return Math.max(0,(t-Math.max(0,x.miss-1)*.08)*(x.how=='hint'?.45:1))}
// After a vault: move the difficulty (stay = vaults already played at this size). Early vaults may jump two steps, later ones move one at a time.
function adapt(tier,vault,marks,stay=0){const m=marks.reduce((a,b)=>a+b,0)/marks.length;
  const by=m>=.88?(vault<=3?2:1):m>=.62||m>=.4&&stay>=2?1:m<.36?-1:0;return{mean:m,tier:Math.max(1,Math.min(TOP,tier+by))}}
function points(v,k,x,streak){if(x.how=='shown')return 0;const p=path(v.n,...v.w[k]),r=Math.floor(p[1]/v.n)-Math.floor(p[0]/v.n),c=p[1]%v.n-p[0]%v.n;
  const base=p.length*10*(r&&c||c<0||r<0?1.5:1),fast=Math.max(0,1-x.t/(par(v.n)*1.5))*.6;
  return Math.round(base*(1+fast)*times(streak)*(x.how=='hint'?.5:1)/5)*5}
const times=s=>1+Math.min(8,Math.max(0,s))*.25;
function stars(marks,hints){const m=marks.reduce((a,b)=>a+b,0)/marks.length;return !hints&&m>=.62?3:m>=.36?2:1}
function change(a,b,max){ // tells the player in words what the next vault does
  const A={...TIERS[a],n:size(a,max)},B={...TIERS[b],n:size(b,max)},w=[];
  if(b>a){if(B.n>A.n)w.push(`the grid grows to ${B.n} by ${B.n}`);if(A.dirs<=4&&B.dirs>4)w.push('words start running backwards');else if(A.dirs<4&&B.dirs>=4)w.push('a second diagonal joins in');else if(A.dirs<8&&B.dirs==8)w.push('all eight directions are in play');if(!A.frag&&B.frag)w.push('false starts appear')}
  else if(B.n<A.n)w.push(`the grid eases to ${B.n} by ${B.n}`);
  return w}
const api={DIRS,TIERS,TOP,size,flat,par,rng,hash,find,rude,makeGrid,makeVault,choose,path,judge,next,grade,adapt,points,times,stars,change};
if(typeof module!='undefined')module.exports=api;else root.Engine=api;
})(this);
