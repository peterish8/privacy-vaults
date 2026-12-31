// The game itself: screens, input, score, saving. Drawing is in scene.js, rules in engine.js.
{
const E=Engine,Q=QUESTIONS,$=i=>document.getElementById(i),KEY='privacy-vaults-1',still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const RANK=[[1,'Newcomer'],[2,'Locksmith'],[4,'Keyholder'],[6,'Safecracker'],[8,'Vault expert'],[10,'Vault master']];
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l3 6.5 7 .8-5.200 4.800 1.400 7L12 17.800 5.800 21.300l1.400-7L2 9.500l7-.8z"/></svg>';
const fresh=()=>({v:1,tier:1,stay:0,score:0,streak:0,best:0,seen:[],got:{},stars:0,sound:true,buzz:true,flat:false,vault:null});
// S is the whole save: S.vault holds the open grid and how each of its answers went.
let S=fresh(),scene=null,screen='start',now=-1,quiet=false,anchor=null,drag=null,cur=0,last=null,timer=0,sayT=0,ending=false,seed=()=>Date.now()%1e9+Math.floor(Math.random()*1e6);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const good=s=>s&&s.v>0&&E.TIERS[s.tier]&&Array.isArray(s.seen)&&s.got&&(!s.vault||s.vault.g&&s.vault.log&&s.vault.qs.every(q=>Q[q]));
const V=()=>S.vault,cellsOf=k=>E.path(V().n,...V().w[k]),doneMap=()=>V().log,left=()=>V().qs.filter((_,k)=>!V().log[k]).length;
const cap=s=>s[0].toUpperCase()+s.slice(1),sleep=ms=>new Promise(r=>setTimeout(r,ms));

function newVault(){const v=E.makeVault(Q,SECRETS,S.tier,S.seen,seed(),room());S.vault={...v,log:{},note:[],gem:false,x:{t:0,miss:0,hint:0},pts:0,peak:0};save()}

/* ---------- layout ---------- */
let tile=30;
const side=()=>innerHeight<=520&&innerWidth/innerHeight>=1.3;
const edges=()=>{const c=getComputedStyle($('safe')),f=k=>parseFloat(c['padding'+k])||0;return{t:f('Top'),r:f('Right'),b:f('Bottom'),l:f('Left')}}; // a notch or a home bar
// The most letters across that still leave each tile about 20 px wide on this screen. 17 fits the longest key ideas.
function room(){const W=innerWidth,H=innerHeight,e=edges(),px=side()?H-e.t-e.b-12:Math.min(W-e.l-e.r-12,H-e.t-e.b-250);return Math.max(17,Math.floor(px/20.5))}
function layout(){
  const W=innerWidth,H=innerHeight,s=edges(),el=screen=='end'?$('end'):$('card'),sd=side()||screen=='end'&&W>=900&&!!scene,h=screen=='start'?0:el.offsetHeight;
  const top=s.t+(side()?4:W>=760?68:56),bottom=side()?Math.max(4,s.b):sd?10:h+Math.max(8,s.b)+(W>=760?16:8),left=s.l,right=sd?el.offsetWidth+(side()?Math.max(8,s.r)+6:W>=900?Math.round(W*.03)+10:16):s.r;
  scene?.resize(W,H,{top,bottom,right,left,tight:side()||W<760&&H-top-bottom<W*1.15?2:W<760?1:0}); // short screens show the letters without the bolt plate: the dots up top count the bolts
  if(!V())return;const n=V().n;let r;
  if(scene)r=scene.homeRect();else{const w=Math.min(W-right-left-(W<760?20:28),H-top-bottom-18,720);r={x:left+(W-right-left-w)/2,y:top+(H-top-bottom-w)/2,w,h:w}}
  Object.assign($('board').style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});tile=r.w/n;
  $('grid').style.fontSize=tile*(scene?.6:.68)+'px'}
function cardSize(){ // one card height per vault, so that the grid doesn't jump between questions
  const c=$('card');c.style.minHeight='';let m=0;const q=$('q').textContent,l=$('len').textContent;for(const i of V().qs){$('q').textContent=Q[i].q;$('len').textContent=hintLine(Q[i],1);m=Math.max(m,c.offsetHeight)}
  $('q').textContent=q;$('len').textContent=l;c.style.minHeight=m+'px'}
function colours(){const t=THEMES[(S.v-1)%THEMES.length];for(const k of['wall','door','tile','ink','hit'])document.documentElement.style.setProperty('--'+k,t[k]);document.querySelector('meta[name=theme-color]').content=t.wall}

/* ---------- small helpers for the screen ---------- */
function say(t,cls='',ms=2600){const e=$('say');clearTimeout(sayT);e.textContent=t;e.className=t?'on '+cls:'';if(t&&ms)sayT=setTimeout(()=>e.className='',ms)}
let shown=0;
function score(to,ms=700){const a=shown,t0=performance.now();shown=to;if(still||!ms)return void($('score').textContent=to.toLocaleString('en'));
  const f=t=>{const k=Math.max(0,Math.min(1,(t-t0)/ms));$('score').textContent=Math.round(a+(to-a)*(1-Math.pow(1-k,3))).toLocaleString('en');if(k<1&&shown==to)requestAnimationFrame(f)};requestAnimationFrame(f)}
function hud(pop){const v=V(),d=Object.keys(v.log).length;$('vno').innerHTML='<i>Vault </i>'+S.v;$('pips').setAttribute('aria-label',`${d} of ${v.qs.length} bolts pulled`);
  $('pips').innerHTML=v.qs.map((_,i)=>`<i class="${i<d?'on':''}${pop&&i==d-1?' pop':''}"></i>`).join('');
  const m=E.times(S.streak);$('streak').hidden=S.streak<1;$('streak').textContent='×'+m;$('streak').title=`${S.streak} in a row without a hint`;if(pop&&!still)$('streak').animate([{transform:'scale(1.5) rotate(-8deg)'},{transform:'none'}],{duration:380,easing:'cubic-bezier(.3,1.6,.5,1)'})}
function fly(text,x,y,to){if(still)return;const e=document.createElement('div');e.className='fly';e.textContent=text;document.body.append(e);const r=to.getBoundingClientRect(),w=e.offsetWidth/2,h=e.offsetHeight/2;
  e.animate([{transform:`translate(${x-w}px,${y-h}px) scale(.3)`,opacity:0},{transform:`translate(${x-w}px,${y-h-26}px) scale(1.15)`,opacity:1,offset:.22},{transform:`translate(${x-w}px,${y-h-32}px) scale(1)`,opacity:1,offset:.55},{transform:`translate(${r.x+r.width/2-w}px,${r.y+r.height/2-h}px) scale(.45)`,opacity:.6}],{duration:1050,easing:'cubic-bezier(.5,0,.3,1)'}).onfinish=()=>e.remove()}
const buzz=p=>{if(S.buzz)try{navigator.vibrate?.(p)}catch{}};
function hintLine(q,h){const w=q.a.split(' ').map(x=>x.length);return(w.length>1?`${w.length} words, ${w.join(' + ')} letters, no spaces.`:`One word, ${w[0]} letters.`)+(q.s?' British spelling, with an s.':'')+(h?` Starts with ${q.a[0]}.`:'')}

/* ---------- the letters as page text (for keyboards, screen readers and the flat view) ---------- */
function board(){const v=V();$('grid').style.gridTemplateColumns=`repeat(${v.n},1fr)`;$('grid').innerHTML=Array.from({length:v.n},(_,r)=>`<div role="row">`+Array.from({length:v.n},(_,c)=>`<span role="gridcell" id="c${r*v.n+c}">${v.g[r*v.n+c]}</span>`).join('')+'</div>').join('');
  cur=Math.floor(v.n/2)*(v.n+1);for(const[c,k]of marked())paint(c,k)}
const paint=(cells,k)=>cells.forEach(i=>$('c'+i).classList.add(k));
const marked=()=>[...V().note.map(k=>[cellsOf(k),'note']),...(V().gem?[[E.path(V().n,...V().s),'gem']]:[]),...Object.entries(V().log).map(([k,x])=>[cellsOf(+k),x.how=='shown'?'shown':'hit'])];
function select(cells){document.querySelectorAll('#grid .sel').forEach(e=>{e.classList.remove('sel');e.removeAttribute('aria-selected')});cells.forEach(i=>{$('c'+i).classList.add('sel');$('c'+i).setAttribute('aria-selected',true)});scene?.select(cells)}
const unring=()=>{const e=document.querySelector('#grid .ring');if(e){e.classList.remove('ring');scene?.calm(+e.id.slice(1))}};
function ring(){const i=V().w[now][0];unring();$('c'+i).classList.add('ring');scene?.ring(i)}

/* ---------- questions ---------- */
function ask(){now=E.next(Q,V(),V().log,last);const q=Q[V().qs[now]],x=V().x;$('q').textContent=q.q;$('len').textContent=hintLine(q,x.hint);
  $('hint').textContent=['Hint','Where is it?','Show me'][x.hint];$('hint').classList.remove('nudge');
  for(const e of[$('q'),$('len')]){e.classList.remove('in');void e.offsetWidth;e.classList.add('in')}if(x.hint>1)ring()}
function reveal(k,how){ // an answer is found, or shown
  const v=V(),x=v.x,q=Q[v.qs[k]],cells=cellsOf(k),pts=E.points(v,k,{...x,how},S.streak);
  if(how=='found')S.streak++;else S.streak=0;
  S.best=Math.max(S.best,S.streak);v.peak=Math.max(v.peak,S.streak);
  v.log[k]={how,g:E.grade(v.n,{...x,how}),t:Math.round(x.t),miss:x.miss};last=v.log[k].g;v.pts+=pts;S.score+=pts;v.x={t:0,miss:0,hint:0};
  S.got[v.qs[k]]=how;if(!S.seen.includes(v.qs[k]))S.seen.push(v.qs[k]);else S.seen=S.seen.filter(i=>i!=v.qs[k]).concat(v.qs[k]);save();
  quiet=true;anchor=null;unring();say('');select([]);paint(cells,how=='shown'?'shown':'hit');
  const d=Object.keys(v.log).length;scene?.mark(cells,how=='shown'?'shown':'hit');
  if(how!='shown'){Sound.found(cells.length,S.streak);buzz([12,40,18]);const mid=cells[cells.length>>1],p=scene?scene.at(mid):(r=>[r.x+r.width/2,r.y+r.height/2])($('c'+mid).getBoundingClientRect());fly('+'+pts,p[0],p[1],$('score'))}
  setTimeout(()=>{scene?.bolt(d-1);Sound.bolt();hud(true);score(S.score)},still?0:Math.min(900,cells.length*46+120));
  $('gota').textContent=(how=='shown'?'It was: ':'')+q.a;$('gotn').textContent=q.n;$('gotr').textContent=q.r;const ms=Math.max(3200,1500+q.n.length*38);$('got').style.setProperty('--t',ms+'ms');$('got').hidden=false;
  clearTimeout(timer);timer=setTimeout(onward,ms)}
function onward(){if(!quiet||ending)return;clearTimeout(timer);if(!left())return finish();quiet=false;$('got').hidden=true;ask();scene?.ripple()}
$('got').onclick=onward;

function check(p,a,b,loose){const v=V(),r=E.judge(v,p,a,b,loose,now);
  if(r.k===now)return reveal(now,v.x.hint?'hint':'found');
  select([]);
  if(r.secret){if(v.gem)return say('You already have the secret word.');v.gem=true;const pts=150;v.pts+=pts;S.score+=pts;save();const c=E.path(v.n,...v.s);paint(c,'gem');scene?.mark(c,'gem');Sound.secret();score(S.score);const q=scene?.at(c[c.length>>1]);if(q)fly('+150',q[0],q[1],$('score'));return say(`Secret word! ${cap(v.extra.toLowerCase())}, 150 points.`)}
  if(r.k!=null&&v.log[r.k])return say(`You've already used ${Q[v.qs[r.k]].a.toLowerCase()}.`);
  if(r.k!=null){if(!v.note.includes(r.k)){v.note.push(r.k);save();const c=cellsOf(r.k);paint(c,'note');scene?.mark(c,'note');Sound.star(0)}return say("Good eye! That answers another question in this vault, so I've marked it for later.",'',3600)}
  Sound.wrong();buzz(45);scene?.wrong(p);
  if(r.part)return say(`You're on it. The whole answer is ${r.part} letters.`);
  if(p.length>2)v.x.miss++;say(`${p.map(i=>v.g[i]).join('')} isn't it. Keep looking.`)}

/* ---------- pointer and keyboard ---------- */
const grid=$('grid'),idle=()=>quiet||now<0||screen!='play';
const at=e=>{if(scene)return scene.pick(e.clientX,e.clientY);const b=grid.getBoundingClientRect(),n=V().n,f=(v,s)=>Math.max(0,Math.min(n-1,Math.floor(v/s*n)));return f(e.clientY-b.top,b.height)*n+f(e.clientX-b.left,b.width)};
let len=0;const live=p=>{select(p);if(p.length!=len){Sound.step(p.length-1);if(p.length>1)buzz(6)}len=p.length;say(p.map(i=>V().g[i]).join(''),'pick',0)};
const first=()=>say(`${V().g[anchor]} is your first letter. Now pick the last one.`,'',0);
// Under a fingertip the letter shows in a bubble above it, or below it near the top of the screen.
const lens=(e,i)=>{const on=e&&e.pointerType!='mouse'&&tile<44,l=$('lens');l.classList.toggle('on',!!on);if(on){l.textContent=V().g[i];l.style.transform=`translate(${Math.max(32,Math.min(innerWidth-32,e.clientX))}px,${e.clientY<120?e.clientY+76:e.clientY-70}px)`}};
let lastTouch=-1e4;
function tap(i,loose){if(anchor==null){anchor=i;select([i]);buzz(6);return first()}
  if(anchor==i){anchor=null;select([]);return say('Cancelled. Pick a first letter.')}
  const s=anchor;anchor=null;check(E.path(V().n,s,i),s,i,loose)}
grid.addEventListener('pointerdown',e=>{if(e.button||drag||screen!='play')return;e.preventDefault();Sound.start();grid.focus({preventScroll:true});key(false);if(quiet)onward();if(idle())return;
  try{grid.setPointerCapture(e.pointerId)}catch{}const a=at(e);if(a<0)return;len=0;drag={id:e.pointerId,a,b:a,x:e.clientX,y:e.clientY};lens(e,a);live(anchor==null?[a]:E.path(V().n,anchor,a))});
grid.addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const b=at(e);if(b<0)return;lens(e,b);if(b==drag.b)return;drag.b=b;if(b!=drag.a)drag.moved=1;live(E.path(V().n,drag.moved?drag.a:anchor??drag.a,b))});
grid.addEventListener('pointerup',e=>{lastTouch=performance.now();if(!drag||e.pointerId!=drag.id)return;const{a,b,moved,x,y}=drag,loose=e.pointerType!='mouse';drag=null;lens();if(idle())return select([]);
  const slip=loose&&Math.hypot(e.clientX-x,e.clientY-y)<16; // a tap that rolled onto the next tile is still a tap
  if(moved&&a!=b&&!slip){anchor=null;return check(E.path(V().n,a,b),a,b,loose)}
  tap(a,loose)});
grid.addEventListener('pointercancel',()=>{drag=null;lens();select(anchor==null?[]:[anchor]);say('')});
grid.addEventListener('click',e=>{if(performance.now()-lastTouch<900)return;const c=e.target.closest('span');if(c&&!idle())tap(+c.id.slice(1),true)}); // screen readers send only a click
grid.addEventListener('contextmenu',e=>e.preventDefault());
grid.addEventListener('touchstart',e=>{if(e.touches.length==1&&e.cancelable)e.preventDefault()},{passive:false}); // no scroll, swipe back or pull to refresh from the letters
function key(on){document.querySelector('#grid .cur')?.classList.remove('cur');if(on){$('c'+cur).classList.add('cur');grid.setAttribute('aria-activedescendant','c'+cur)}else grid.removeAttribute('aria-activedescendant')}
grid.addEventListener('focus',()=>{if(grid.matches(':focus-visible')&&!drag&&V())key(true)});grid.addEventListener('blur',()=>key(false));
grid.addEventListener('keydown',e=>{if(!V())return;const n=V().n,m={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
  if(m){e.preventDefault();const r=Math.floor(cur/n),c=cur%n,f=v=>Math.max(0,Math.min(n-1,v));cur=f(r+m[0])*n+f(c+m[1]);key(true);if(anchor!=null&&!idle())live(E.path(n,anchor,cur))}
  else if(e.key=='Enter'||e.key==' '){e.preventDefault();Sound.start();if(quiet)return onward();if(idle())return;key(true);if(anchor==null){anchor=cur;select([cur]);Sound.tap();first()}else{const s=anchor;anchor=null;if(s==cur){select([]);say('Cancelled. Pick a first letter.')}else{const p=E.path(n,s,cur);check(p,s,p.at(-1),false)}}}
  else if(e.key=='Escape'&&anchor!=null){anchor=null;select([]);say('Cancelled. Pick a first letter.')}});
addEventListener('pointermove',e=>{if(e.pointerType=='mouse'&&scene&&screen=='play'&&!drag)scene.look(e.clientX,e.clientY)});
$('hint').onclick=()=>{if(idle())return;Sound.start();Sound.tap();const x=V().x,q=Q[V().qs[now]];x.hint++;anchor=null;select([]);
  if(x.hint>2)return reveal(now,'shown');
  if(S.streak){S.streak=0;hud()}save();$('hint').classList.remove('nudge');$('hint').textContent=['','Where is it?','Show me'][x.hint];$('len').textContent=hintLine(q,1);
  if(x.hint==1)say(`It starts with ${q.a[0]}.`);else{ring();say('The jumping tile is its first letter.'.replace('jumping tile',scene&&!still?'jumping tile':'ringed tile'))}};
// time per answer, counted only while the page is in view; a long struggle earns one free nudge
setInterval(()=>{if(screen!='play'||quiet||document.hidden||$('dlg').open||!V())return;const x=V().x,p=E.par(V().n);x.t=Math.min(p*4,x.t+1);if(x.t%5==0)save();
  if(x.t==Math.round(p*1.5)&&!x.hint)$('hint').classList.add('nudge');
  if(x.t==Math.round(p*2.6)&&!x.hint&&S.tier<=4){ring();say('Here’s a free nudge. The marked tile is its first letter.','',4500)}},1000);

/* ---------- screens ---------- */
function show(s){screen=s;$('start').hidden=s!='start';$('hud').hidden=s=='start';$('board').hidden=$('card').hidden=s!='play';$('end').hidden=s!='end'}
const doneFor=()=>({hits:marked(),bolts:Object.keys(V().log).length});
function setup(){colours();board();scene?.build(V(),S.v-1,doneFor())}
async function enter(from){ // into the open vault
  if(!V())newVault();ending=false;quiet=true;now=-1;last=null;$('got').hidden=true;show('play');setup();hud();shown=S.score;score(S.score,0);Sound.key(S.v-1);$('q').textContent=$('len').textContent='';cardSize();
  if(scene&&from!='flat'){const sc=scene;if(from=='next')sc.arrive();layout();$('board').style.visibility='hidden';const m=sc.toHome(still?1:from=='next'?1300:1500);await sleep(still?0:350);const i=Object.keys(V().log).length?null:sc.intro();await m;await i;$('board').style.visibility=''}
  layout();quiet=false;if(!left())return finish();ask();if(S.v==1&&!Object.keys(V().log).length)say(matchMedia('(pointer:coarse)').matches?'Drag across the answer, or tap its first and last letter':'Drag across the answer in the letters','',5200)}
async function finish(){if(ending)return;ending=true;quiet=true;now=-1;clearTimeout(timer);const v=V(),L=v.qs.map((_,k)=>v.log[k]),g=L.map(x=>x.g),hints=L.filter(x=>x.how!='found').length;
  const a=E.adapt(S.tier,S.v,g,S.stay),st=E.stars(g,hints),old=S.tier,no=S.v,why=E.change(old,a.tier,room()),keep=(no-1)%KEEPSAKES.length,rank=RANK.findLast(r=>no>=r[0]),up=rank[0]==no;
  // the result is saved before the show, so closing the page here loses nothing
  S.stars+=st;S.stay=a.tier==old?S.stay+1:0;S.tier=a.tier;S.v++;S.vault=null;save();
  $('got').hidden=true;say('');$('hud').hidden=false;
  $('endh').textContent=no==10?'All ten vaults are open':`Vault ${no} is open`;$('stars').setAttribute('aria-label',`${st} of 3 stars`);$('stars').innerHTML=STAR.repeat(3);
  $('keep').innerHTML=no<=10?`Inside: <b>${KEEPSAKES[keep].toLowerCase()}</b>, keepsake ${no} of 10.${v.gem?' You also found the secret word.':''}${up&&no>1?` You're now a <b>${rank[1].toLowerCase()}</b>.`:''}`:`You've met <b>${Object.keys(S.got).length} of ${Q.length}</b> questions so far.`;
  const quick=Math.min(...L.filter(x=>x.how=='found').map(x=>x.t));
  $('stats').innerHTML=[['Points',v.pts.toLocaleString('en')],['No hints',`${L.length-hints} of ${L.length}`],...(isFinite(quick)?[['Fastest find',Math.max(1,quick)+' s']]:[])].map(([k,b])=>`<div><dt>${k}</dt><dd>${b}</dd></div>`).join('');
  $('nextup').textContent=a.tier>old?`${a.mean>=.88?'Quick work':'Steady work'}, so the next vault steps up${why.length?': '+why.join(', and ').replace(/, and (?=.*, and )/g,', '):'. The filler letters get trickier'}.`:a.tier<old?`Next, ${why[0]||'the words get easier to spot'}, so you can find your rhythm.`:a.tier==E.TOP?'You are on the hardest setting. Next, a new grid of the same size.':'The next vault stays at this level, with new questions.';
  if(scene){screen='end';$('card').hidden=$('board').hidden=true;$('end').hidden=false;$('end').style.visibility='hidden';layout();Sound.open();buzz([30,60,30,60,60]);await scene.open(no>10?9:keep);$('end').style.visibility='';$('end').style.animation='none';void $('end').offsetWidth;$('end').style.animation=''}
  else{await sleep(500);show('end');Sound.open()}
  show('end');$('endh').focus({preventScroll:true});
  [...$('stars').children].forEach((e,i)=>{if(i<st)setTimeout(()=>{e.classList.add('on');Sound.star(i)},still?0:350+i*330)})}
let busy=false;
$('next').onclick=async()=>{if(busy)return;busy=true;Sound.start();$('end').hidden=true;newVault();const w=$('wipe'),nx=THEMES[(S.v-1)%THEMES.length].tile;w.style.setProperty('--wipe',nx);
  if(scene){Sound.whoosh();const t=scene.through();await sleep(still?0:720);await w.animate([{opacity:0},{opacity:1}],{duration:still?120:330,fill:'forwards'}).finished;await t}
  const p=enter(scene?'next':'flat');w.animate([{opacity:1},{opacity:0}],{duration:still?120:520,fill:'forwards'});await p;busy=false};
$('review').onclick=()=>menu(true);

/* ---------- menu ---------- */
let pics=null;
function menu(book){const n=Object.keys(S.got).length,k=Math.min(10,S.v-1);$('dlgh').textContent=book?'What I learned':'Menu';for(const e of['snd','snd2']){$(e).textContent=S.sound?'Sound on':'Sound off';$(e).setAttribute('aria-pressed',S.sound)}
  $('v3d').textContent=scene?'3D view on':'3D view off';$('v3d').setAttribute('aria-pressed',!!scene);$('reset').textContent='Start over';sure=0;$('vib').hidden=!navigator.vibrate||!matchMedia('(pointer:coarse)').matches;vibText();
  if(scene&&!pics)try{pics=KEEPSAKES.map((_,i)=>scene.thumb(i))}catch{}
  $('shelf').innerHTML=KEEPSAKES.map((t,i)=>i<k?`<div>${pics?`<img alt="" src="${pics[i]}">`:'<b>★</b>'}${t}</div>`:`<div class="no"><b>?</b>Vault ${i+1}</div>`).join('');
  $('bookh').textContent=`Notebook: ${n} of ${Q.length}`;$('bar').firstElementChild.style.width=n/Q.length*100+'%';
  $('book').innerHTML=n?[...S.seen].reverse().filter(i=>S.got[i]).map(i=>`<li><b>${Q[i].a}</b><br>${Q[i].n}<small>${Q[i].r}</small></li>`).join(''):'<li>Each answer you find is written down here, with the rule behind it.</li>';
  $('dlg').showModal();$('dlg').scrollTop=0;if(book)$('bookh').scrollIntoView()}
const vibText=()=>{$('vib').textContent=S.buzz?'Vibration on':'Vibration off';$('vib').setAttribute('aria-pressed',S.buzz)};
$('vib').onclick=()=>{S.buzz=!S.buzz;vibText();buzz(30);save()};
let sure=0;$('menu').onclick=()=>menu();$('shut').onclick=()=>$('dlg').close();$('dlg').addEventListener('click',e=>{if(e.target==$('dlg'))$('dlg').close()});
for(const i of['snd','snd2'])$(i).onclick=()=>{S.sound=!S.sound;Sound.set(S.sound);for(const e of['snd','snd2']){$(e).textContent=S.sound?'Sound on':'Sound off';$(e).setAttribute('aria-pressed',S.sound)}Sound.tap();save()};
$('reset').onclick=()=>{if(!sure){sure=1;$('reset').textContent='Clear all progress?';return}const{sound,buzz,flat}=S;S={...fresh(),sound,buzz,flat};save();$('dlg').close();clearTimeout(timer);enter(scene?'next':'flat')};
$('v3d').onclick=async()=>{if(scene){drop();S.flat=true}else{S.flat=false;$('v3d').textContent='Loading 3D';if(!await rise(1)){say('3D isn’t available on this device.');S.flat=true}else if(V()&&screen=='play'){scene.build(V(),S.v-1,doneFor());layout();await scene.toHome(1)}else if(screen=='end'){$('next').click()}}
  save();$('v3d').textContent=scene?'3D view on':'3D view off';$('v3d').setAttribute('aria-pressed',!!scene);layout()};

/* ---------- 3D on and off ---------- */
function drop(note){if(!scene)return;scene.stop();scene=null;$('stage').innerHTML='';document.body.classList.add('flat');$('board').style.visibility='';layout();if(note)say(note,'',5000)}
async function library(){if(window.THREE)return true; // three.js is this page's own file; show what has arrived so far
  try{const r=await fetch('lib/three.min.js'),b=r.body?.getReader();let got=0;while(b){const{done,value}=await b.read();if(done)break;got+=value.length;$('load').textContent=`Loading the 3D vault: ${Math.round(got/1024)} KB`}}catch{}
  return new Promise(ok=>{const s=document.createElement('script');s.src='lib/three.min.js';s.onload=()=>ok(!!window.THREE);s.onerror=()=>ok(false);document.head.append(s)})}
async function rise(force){try{const c=document.createElement('canvas');if(!document.createElement('canvas').getContext('webgl2'))return false;if(!await library())return false;
    await Promise.race([Promise.all([document.fonts.load('700 40px "Red Hat Mono"','A'),document.fonts.load('700 20px "Rethink Sans"','A')]).catch(()=>{}),sleep(2500)]);
    $('stage').append(c);scene=createScene(c,{still,onLost:()=>drop('The 3D view stopped, so here is the flat one. Your progress is safe.'),onSlow:()=>{if(!force)drop('3D is slow on this device, so I switched to the flat view. You can turn it back on in the menu.')}});
    document.body.classList.remove('flat');document.fonts.load('700 40px "Red Hat Mono"','A').then(()=>scene?.refont()).catch(()=>{});return true}catch(e){console.warn(e);scene=null;$('stage').innerHTML='';document.body.classList.add('flat');return false}}

/* ---------- start ---------- */
let ready=null;
for(const t of['pointerup','keydown'])addEventListener(t,()=>Sound.start(),true); // phones allow sound only after a touch, and stop it after a call
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();Sound.rest()}});
$('play').onclick=async()=>{Sound.start();if($('play').disabled)return;$('play').disabled=true;await Promise.race([ready,sleep(9000)]);$('play').disabled=false;if(screen=='start')enter(scene?'start':'flat')};
let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(V()&&screen=='play')cardSize();layout()},60)});
async function begin(){let s=null;try{s=JSON.parse(localStorage.getItem(KEY))}catch{}S=good(s)?{...fresh(),...s}:fresh();if(!V())newVault();Sound.set(S.sound);$('snd').textContent=S.sound?'Sound on':'Sound off';$('snd').setAttribute('aria-pressed',S.sound);
  colours();if(S.v>1||Object.keys(V().log).length)$('play').textContent=`Carry on with vault ${S.v}`;
  ready=(S.flat?Promise.resolve(false):rise()).then(ok=>{$('load').textContent=ok||S.flat?'':'3D isn’t available here, so you’ll get the flat view.';if(ok&&screen=='start'){scene.resize(innerWidth,innerHeight,{});scene.build(V(),S.v-1,doneFor());scene.startPose();scene.resize(innerWidth,innerHeight,{})}});
  await ready}
begin();
}
