// Everything you see in 3D. The game (main.js) only calls the methods returned at the bottom.
window.THEMES=[
 {wall:'#2b48d8',door:'#1c31a6',tile:'#fff6e0',ink:'#14205f',hit:'#ffcf2e'},
 {wall:'#e4513a',door:'#b0301c',tile:'#fff3e8',ink:'#4a130a',hit:'#6fdccb'},
 {wall:'#12938a',door:'#0a6662',tile:'#f7faec',ink:'#06403f',hit:'#ffae45'},
 {wall:'#8f3172',door:'#651c50',tile:'#fff0f4',ink:'#3d0d2f',hit:'#ffc83a'},
 {wall:'#eb9a16',door:'#b9690a',tile:'#fffaf0',ink:'#3b2405',hit:'#86b0ff'},
 {wall:'#39435a',door:'#1b2233',tile:'#f3efe4',ink:'#171c2a',hit:'#ff8a63'}];
window.KEEPSAKES=['The key','The padlock','The cookie','The sealed letter','The shield','The fingerprint','The covered camera','The ID card','The quiet phone','The golden star'];

window.createScene=function(canvas,opt){
const T=THREE,still=opt.still; // still = the player asked for less motion
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,2,420);
const C=h=>new T.Color(h),mix=(a,b,t)=>C(a).lerp(C(b),t),V=(x,y,z)=>new T.Vector3(x,y,z);

/* ---------- time, tweens ---------- */
let now=0,awake=0,tweens=[],shadowOn=0,dead=false;
const ease={out:t=>1-Math.pow(1-t,3),io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back:t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2),in:t=>t*t*t,lin:t=>t};
const wake=(ms=400)=>{awake=Math.max(awake,now+ms)};
function tween(ms,fn,e='out',delay=0){return new Promise(ok=>{if(dead)return ok();if(still)ms=Math.min(ms,1),delay=0;tweens.push({a:now+delay,ms,fn,e:ease[e],ok});wake(ms+delay+200)})}
const wait=ms=>tween(ms,()=>{},'lin');

/* ---------- light: a small softbox studio for reflections, one key light with shadow ---------- */
{const s=new T.Scene();s.background=C('#6d7488');
 const box=(w,h,x,y,z,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:C(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 box(9,5,-5,8,5,'#fff6e6',7);box(4,9,9,1,4,'#dfe9ff',4);box(12,3,0,-8,4,'#ffd9b8',1.6);box(3,3,-9,-1,6,'#ffffff',3);
 const p=new T.PMREMGenerator(R);scene.environment=p.fromScene(s,.03).texture;p.dispose()}
const hemi=new T.HemisphereLight('#ffffff','#8a86a0',.55),key=new T.DirectionalLight('#fff3df',2.1);
key.position.set(-9,15,22);key.castShadow=true;Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-14,near:4,far:60});key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=4;
const inner=new T.PointLight('#ffe2a8',0,30,1.4);inner.position.set(0,2.5,-2.4);scene.add(hemi,key,key.target,inner);

/* ---------- shapes and materials ---------- */
function rr(w,h,r,cx=0,cy=0,P=T.Shape){const s=new P(),x=cx-w/2,y=cy-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s}
const slab=(sh,d,b=.06,seg=4,cs=8)=>new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:seg,curveSegments:cs});
const ring=(w,h,r,t,d,cy,b=.06)=>{const s=rr(w,h,r,0,cy);s.holes.push(rr(w-2*t,h-2*t,Math.max(.05,r-t),0,cy,T.Path));return slab(s,d,b)};
const std=(c,r=.42,m=0)=>new T.MeshStandardMaterial({color:C(c),roughness:r,metalness:m,envMapIntensity:.75});
const M={wall:std('#2b48d8',.55),door:std('#1c31a6',.36),box:std('#ffffff',.4),dark:std('#0c1024',.8),steel:std('#c9ced8',.26,.85),brass:std('#e0a93a',.28,.8),
 paper:std('#fff6e0',.7),hit:std('#ffcf2e',.4),glow:new T.MeshBasicMaterial({color:'#fff3d0'}),ink:std('#14205f',.5),red:std('#e4513a',.45),white:std('#ffffff',.5),cookie:std('#c98a48',.85),choc:std('#4a2a18',.6)};
const mesh=(g,m,x=0,y=0,z=0,p=scene,sh=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!!sh;p.add(o);return o};

/* ---------- the room: wall of deposit boxes, steel frame, corridor behind ---------- */
const DY=.68,DW=11.7,DH=13.1,room=new T.Group();scene.add(room); // the door is taller than the grid: the bolts sit on top
{const s=rr(130,130,1);s.holes.push(rr(DW+.2,DH+.2,1,0,DY,T.Path));mesh(new T.ExtrudeGeometry(s,{depth:1.4,bevelEnabled:false,curveSegments:8}),M.wall,0,0,-2,room)}
mesh(ring(DW+1.5,DH+1.5,1.5,.72,.62,DY,.1),M.steel,0,0,-.62,room);
const rivet=new T.InstancedMesh(new T.SphereGeometry(.13,10,6),M.steel,28);room.add(rivet);
{let i=0;const m=new T.Matrix4(),w=DW/2+.38,h=DH/2+.38;for(let k=0;k<7;k++){const t=-1+k/3;for(const[x,y]of[[t*(w-1),h],[t*(w-1),-h],[w,t*(h-1)],[-w,t*(h-1)]]){m.makeScale(1,1,.5);m.setPosition(x,y+DY,.08);rivet.setMatrixAt(i++,m)}}}
const BX=[];for(let y=-27.25;y<27;y+=2.05)for(let x=-29.7;x<30;x+=3.3){if(Math.abs(x)<9.1&&y>-8&&y<9.9)continue;BX.push([x+(Math.round(y/2.05)%2?0:0),y])}
const bg=slab(rr(3.02,1.78,.22),.34,.08,1,2),boxes=new T.InstancedMesh(bg,M.box,BX.length),plates=new T.InstancedMesh(slab(rr(.62,.86,.3),.05,.03,1,3),M.steel,BX.length),holes=new T.InstancedMesh(new T.CircleGeometry(.12,10),M.dark,BX.length*2);
for(const o of[boxes,plates,holes]){o.receiveShadow=true;o.castShadow=o==boxes;o.frustumCulled=false;room.add(o)}
const boxZ=BX.map(()=>0);
function putBox(i){const m=new T.Matrix4(),[x,y]=BX[i],z=boxZ[i];m.setPosition(x,y,-.62+z);boxes.setMatrixAt(i,m);m.setPosition(x+.85,y,-.18+z);plates.setMatrixAt(i,m);
 m.setPosition(x+.85,y+.1,-.095+z);holes.setMatrixAt(i*2,m);m.makeScale(.55,1.1,1);m.setPosition(x+.85,y-.1,-.094+z);holes.setMatrixAt(i*2+1,m);for(const o of[boxes,plates,holes])o.instanceMatrix.needsUpdate=true}
BX.forEach((_,i)=>putBox(i));
const hall=new T.Group();scene.add(hall);hall.visible=false;
const hallA=std('#fff6e0',.6),hallB=std('#2b48d8',.5),end=new T.MeshBasicMaterial({color:'#fff3d0'});
for(let i=0;i<6;i++)mesh(ring(DW+.1-i*.28,DH+.1-i*.28,1,.5,1.9,DY,.05),i%2?hallA:hallB,0,0,-4-i*2.1,hall,0);
mesh(new T.PlaneGeometry(16,18),end,0,DY,-16,hall,0);
const plinth=mesh(new T.CylinderGeometry(1.5,1.75,.6,40),M.steel,0,-2.9,-5,hall);mesh(new T.CylinderGeometry(1.25,1.25,.1,40),M.glow,0,-2.56,-5,hall,0);

/* ---------- the door ---------- */
function cylBack(){const g=new T.Group();g.add(new T.Mesh(new T.TorusGeometry(1.7,.2,12,40),M.brass));for(let i=0;i<3;i++){const b=new T.Mesh(new T.CylinderGeometry(.14,.14,3.4,12),M.brass);b.rotation.z=i*Math.PI/3;g.add(b)}return g} // the hand wheel on the inside
const hinge=new T.Group();hinge.position.set(-DW/2,0,-.5);scene.add(hinge);const door=new T.Group();door.position.set(DW/2,0,.5);hinge.add(door);
mesh(slab(rr(DW,DH,.95,0,DY),1.05,.12),M.door,0,0,-1.2,door);
mesh(new T.ShapeGeometry(rr(10.3,10.3,.3)),M.dark,0,0,.005,door);
mesh(ring(10.98,10.98,.62,.38,.3,0,.08),M.door,0,0,-.02,door);
mesh(slab(rr(10.98,1.18,.42,0,6.3),.42,.1),M.door,0,0,0,door);
mesh(ring(DW-1.6,DH-1.6,.9,.5,.12,DY,.05),M.steel,0,0,-1.42,door);for(const y of[-3.4,.68,4.76])mesh(slab(rr(DW-2.4,.7,.3),.16,.05),M.steel,0,y,-1.46,door);{const o=cylBack();o.position.set(0,.68,-1.7);door.add(o)}
for(const y of[-3.6,4.4])mesh(new T.CylinderGeometry(.34,.34,1.9,20),M.steel,-DW/2-.05,y,.1,door);
const bolts=[];
function makeBolts(k){for(const b of bolts){door.remove(b.bar,b.lamp,b.cup);b.lamp.material.dispose()}bolts.length=0;
 const gap=Math.min(1.7,9.6/k),R0=Math.min(.36,gap*.27);for(let i=0;i<k;i++){const x=(i-(k-1)/2)*gap;
  const bar=mesh(new T.CylinderGeometry(R0,R0,1.04,20),M.steel,x,7.2,.16,door);const cup=mesh(new T.TorusGeometry(R0*.95,.06,8,24),M.steel,x,6.3,.54,door,0);
  const lamp=mesh(new T.SphereGeometry(R0*.82,18,12),new T.MeshStandardMaterial({color:'#2a2f45',roughness:.25,emissive:'#000000'}),x,6.3,.46,door,0);lamp.scale.z=.55;bolts.push({bar,lamp,cup})}}

/* ---------- letter tiles: one draw for all bodies, one for all letters ---------- */
let th=THEMES[0],vault=null,n=0,S=1,tiles=null,letters=null,st=[],moving=new Set(),atlas=null,atlasPx=0;
const tileBody=(b,seg,cs)=>new T.ExtrudeGeometry(rr(.94-2*b,.94-2*b,.13),{depth:.355-b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:seg,curveSegments:cs}),tileGeo=[tileBody(.06,2,2),tileBody(.055,1,2)],face=new T.PlaneGeometry(.93,.93);face.translate(0,0,.358);
function drawAtlas(px){ // drawn close to its size on screen, so that small letters stay sharp
 px=Math.max(32,Math.min(128,Math.ceil(px/8)*8));if(px==atlasPx)return;atlasPx=px;const c=document.createElement('canvas');c.width=c.height=px*6;const g=c.getContext('2d');
 g.fillStyle='#fff';g.textAlign='center';g.textBaseline='alphabetic';g.font=`700 ${px*.74}px "Red Hat Mono",ui-monospace,Menlo,monospace`;
 for(let i=0;i<26;i++)g.fillText(String.fromCharCode(65+i),(i%6+.5)*px,(Math.floor(i/6)+.5)*px+px*.265);
 atlas?.dispose();atlas=new T.CanvasTexture(c);atlas.anisotropy=4;atlas.colorSpace=T.SRGBColorSpace;atlas.minFilter=T.LinearMipmapLinearFilter;if(letters){letters.material.map=atlas;letters.material.needsUpdate=true}}
const cellPos=i=>[(i%n+.5)*S-5,5-(Math.floor(i/n)+.5)*S];
function buildTiles(v){
 if(tiles){door.remove(tiles,letters);tiles.dispose();letters.dispose()}n=v.n;S=10/n;const N=n*n;
 tiles=new T.InstancedMesh(tileGeo[n>15?1:0],std('#ffffff',.5),N);tiles.castShadow=tiles.receiveShadow=true;tiles.frustumCulled=false;
 const g=face.clone(),off=new Float32Array(N*2);for(let i=0;i<N;i++){const k=v.g.charCodeAt(i)-65;off[i*2]=(k%6)/6;off[i*2+1]=1-(Math.floor(k/6)+1)/6}
 g.setAttribute('aOff',new T.InstancedBufferAttribute(off,2));
 const m=new T.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false,toneMapped:false});
 m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aOff;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=uv/6.0+aOff;')};
 letters=new T.InstancedMesh(g,m,N);letters.frustumCulled=false;letters.renderOrder=2;letters.instanceMatrix=tiles.instanceMatrix;
 door.add(tiles,letters);const ink=C(th.ink);
 st=Array.from({length:N},(_,i)=>{const[x,y]=cellPos(i);letters.setColorAt(i,ink);const l=.965+((i*7919)%17)/17*.05;return{x,y,z:0,vz:0,tz:0,rx:0,ry:0,sc:1,base:C(th.tile).multiplyScalar(l),c:C(th.tile).multiplyScalar(l),to:null,kind:''}});
 st.forEach((_,i)=>putTile(i));letters.instanceColor.needsUpdate=true}
const tm=new T.Matrix4(),tq=new T.Quaternion(),te=new T.Euler(),tp=V(0,0,0),ts=V(1,1,1);
function putTile(i){const t=st[i];te.set(t.rx,t.ry,0);tq.setFromEuler(te);tp.set(t.x+(t.dx||0),t.y,t.z*S);ts.setScalar(S*t.sc);tm.compose(tp,tq,ts);tiles.setMatrixAt(i,tm);tiles.setColorAt(i,t.c);tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true}
const lookOf=t=>t.kind=='hit'?C(th.hit):t.kind=='shown'?mix(th.tile,th.wall,.3):t.kind=='gem'?C('#ffffff').lerp(C(th.wall),.12):t.kind=='note'?mix(th.tile,th.hit,.4):t.base;
function aim(i,z,col){const t=st[i];t.tz=z;t.to=col;moving.add(i);wake(500)}
const rest=i=>{const t=st[i];aim(i,t.kind=='hit'||t.kind=='shown'||t.kind=='gem'?-.14:0,lookOf(t))};
function stepTiles(dt){if(!moving.size)return;for(const i of moving){const t=st[i];
  if(still){t.z=t.tz;t.vz=0}else{t.vz+=((t.tz-t.z)*420-t.vz*26)*dt;t.z+=t.vz*dt}
  if(t.to)t.c.lerp(t.to,still?1:1-Math.exp(-dt*16));
  if(Math.abs(t.z-t.tz)<.004&&Math.abs(t.vz)<.03&&(!t.to||Math.abs(t.c.r-t.to.r)+Math.abs(t.c.g-t.to.g)+Math.abs(t.c.b-t.to.b)<.006)&&!t.busy){t.z=t.tz;if(t.to)t.c.copy(t.to);moving.delete(i)}
  putTile(i)}shadowOn=2;wake(120)}

/* ---------- shredded paper ---------- */
const PN=260,shred=new T.InstancedMesh(new T.BoxGeometry(.62,.1,.012),new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide}),PN),sp=Array.from({length:PN},()=>({l:0}));let spAt=0;
shred.frustumCulled=false;shred.visible=false;scene.add(shred);for(let i=0;i<PN;i++){shred.setMatrixAt(i,tm.makeScale(0,0,0));shred.setColorAt(i,C('#fff'))}
function burst(x,y,z,num,pow=1,cols=[th.hit,th.tile,th.tile],size=1){if(still)return;for(let i=0;i<num;i++){const p=sp[spAt],a=Math.random()*6.28,u=Math.random();Object.assign(p,{l:1,d:.45+Math.random()*.5,x:x+(Math.random()-.5)*.5,y:y+(Math.random()-.5)*.5,z,vx:Math.cos(a)*u*7*pow,vy:(Math.sin(a)*u*6+4)*pow,vz:(3+Math.random()*7)*pow,a:Math.random()*6,b:Math.random()*6,va:(Math.random()-.5)*16,vb:(Math.random()-.5)*16,s:(.5+Math.random()*.7)*size});shred.setColorAt(spAt,C(cols[i%cols.length]));spAt=(spAt+1)%PN}shred.instanceColor.needsUpdate=true;shred.visible=true;wake(300)}
function stepShred(dt){if(!shred.visible)return;let live=0;for(let i=0;i<PN;i++){const p=sp[i];if(p.l<=0)continue;live++;p.l-=dt*p.d;const k=Math.exp(-dt*1.9);p.vx*=k;p.vz*=k;p.vy=p.vy*k-15*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.a+=p.va*dt;p.b+=p.vb*dt;
  te.set(p.a,p.b,p.a*.5);tq.setFromEuler(te);tp.set(p.x,p.y,p.z);ts.setScalar(Math.max(0,p.s*Math.min(1,p.l*5)));tm.compose(tp,tq,ts);shred.setMatrixAt(i,tm)}shred.instanceMatrix.needsUpdate=true;if(live)wake(100);else shred.visible=false}

/* ---------- keepsakes ---------- */
const cyl=(r,h,m,x,y,z,p,seg=36)=>{const o=mesh(new T.CylinderGeometry(r,r,h,seg),m,x,y,z,p);o.rotation.x=Math.PI/2;return o};
const MAKE=[
 g=>{const o=mesh(new T.TorusGeometry(.62,.2,14,40),M.brass,0,1,0,g);mesh(slab(rr(.32,2.3,.1),.22,.06),M.brass,0,-.7,-.11,g);mesh(slab(rr(.62,.26,.06),.22,.05),M.brass,.36,-1.35,-.11,g);mesh(slab(rr(.46,.26,.06),.22,.05),M.brass,.3,-.9,-.11,g)},
 g=>{mesh(new T.TorusGeometry(.62,.17,14,30,Math.PI),M.steel,0,.45,0,g);mesh(new T.CylinderGeometry(.17,.17,.5,16),M.steel,-.62,.25,0,g);mesh(new T.CylinderGeometry(.17,.17,.5,16),M.steel,.62,.25,0,g);mesh(slab(rr(2.1,1.7,.35),.7,.12),M.hit,0,-.8,-.35,g);cyl(.22,.1,M.ink,0,-.65,.5,g);mesh(slab(rr(.16,.55,.05),.08,.02),M.ink,0,-.92,.45,g)},
 g=>{const s=new T.Shape();s.absarc(0,0,1.3,1.15,6.05);s.absarc(1.1,.75,.32,-1.1,-3.3,true);s.absarc(.62,1.02,.3,-.9,-3.6,true);mesh(slab(s,.3,.13,4,20),M.cookie,0,0,-.15,g);for(const[x,y,r]of[[-.5,.55,.2],[-.75,-.25,.17],[.1,-.1,.21],[-.1,-.8,.18],[.6,-.55,.19],[.05,.75,.14],[-.35,.1,.12]]){const c=mesh(new T.SphereGeometry(r,14,10),M.choc,x,y,.27,g);c.scale.z=.6}},
 g=>{mesh(slab(rr(2.9,1.9,.14),.16,.06),M.paper,0,0,-.1,g);const s=new T.Shape();s.moveTo(-1.36,.86);s.lineTo(0,-.32);s.lineTo(1.36,.86);s.closePath();mesh(slab(s,.05,.03,2),M.white,0,0,.12,g);cyl(.34,.14,M.red,0,-.22,.24,g);mesh(new T.TorusGeometry(.2,.035,8,24),M.red,0,-.22,.32,g)},
 g=>{const f=k=>{const s=new T.Shape();s.moveTo(0,1.5*k);s.quadraticCurveTo(.75*k,1.12*k,1.25*k,1.15*k);s.quadraticCurveTo(1.4*k,-.6*k,0,-1.6*k);s.quadraticCurveTo(-1.4*k,-.6*k,-1.25*k,1.15*k);s.quadraticCurveTo(-.75*k,1.12*k,0,1.5*k);return s};mesh(slab(f(1),.3,.12,4,16),M.steel,0,0,-.2,g);mesh(slab(f(.76),.12,.06,3,16),M.red,0,0,.16,g);mesh(slab(rr(.24,.9,.1),.12,.04),M.white,.2,-.02,.32,g).rotation.z=-.7;mesh(slab(rr(.24,.5,.1),.12,.04),M.white,-.3,-.16,.32,g).rotation.z=.75},
 g=>{cyl(1.45,.26,M.ink,0,0,-.05,g,48);for(let i=0;i<5;i++){const r=.22+i*.24;const t=mesh(new T.TorusGeometry(r,.055,8,40,3.6+((i*37)%10)/9),M.hit,0,-.12,.12,g);t.rotation.z=-.6+i*1.35;t.scale.y=1.12}},
 g=>{mesh(slab(rr(2.5,1.7,.3),.6,.1),M.white,0,-.1,-.3,g);cyl(.62,.4,M.ink,-.35,-.1,.45,g);cyl(.46,.1,M.steel,-.35,-.1,.66,g);mesh(slab(rr(1.35,1.42,.2),.1,.05),M.red,-.12,-.1,.74,g);mesh(new T.SphereGeometry(.09,12,8),M.hit,.98,.45,.42,g);mesh(slab(rr(.7,.25,.08),.4,.04),M.white,.4,.86,-.2,g)},
 g=>{mesh(slab(rr(2.9,1.85,.22),.12,.05),M.white,0,-.15,-.06,g);mesh(slab(rr(2.9,.42,.2,0,.56),.13,.05),M.hit,0,0,-.05,g);cyl(.3,.06,M.ink,-.85,.1,.14,g);const b=mesh(new T.CylinderGeometry(.45,.45,.06,30,1,false,0,Math.PI),M.ink,-.85,-.72,.14,g);b.rotation.set(Math.PI/2,Math.PI/2,0);for(const[y,w]of[[.05,1.3],[-.28,1.05],[-.61,1.2]])mesh(slab(rr(w,.15,.07),.04,.01),M.steel,.15+w/2-.3,y,.1,g);mesh(new T.TorusGeometry(.2,.05,8,24),M.steel,0,1,0,g)},
 g=>{mesh(slab(rr(1.6,2.9,.3),.2,.07),M.ink,0,0,-.1,g);mesh(slab(rr(1.36,2.5,.2),.04,.02),M.paper,0,0,.17,g);mesh(new T.TorusGeometry(.24,.07,10,24,Math.PI),M.red,0,.18,.27,g);mesh(slab(rr(.78,.6,.12),.1,.04),M.red,0,-.12,.22,g)},
 g=>{const s=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.72:1.55,a=Math.PI/2+i*Math.PI/5;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}s.closePath();mesh(slab(s,.36,.16,5),M.brass,0,0,-.2,g)}];
const keep=new T.Group();keep.position.set(0,.1,-5);hall.add(keep);let keepSpin=0;
function setKeep(i){keep.traverse(o=>o.geometry?.dispose());keep.clear();MAKE[i%MAKE.length](keep);keep.traverse(o=>{o.castShadow=false});keep.scale.setScalar(1.35)}
function thumb(i,px=160){ // a still picture of one keepsake for the shelf
 const s=new T.Scene(),g=new T.Group(),c=new T.PerspectiveCamera(26,1,.1,50),old=new T.Vector2(),pr=R.getPixelRatio();s.environment=scene.environment;s.add(new T.HemisphereLight('#fff','#999',1),g);const d=new T.DirectionalLight('#fff',2);d.position.set(-3,5,6);s.add(d);MAKE[i](g);g.rotation.set(.12,-.45,0);c.position.set(0,0,9);
 R.getSize(old);R.setPixelRatio(1);R.setSize(px,px,false);R.setClearColor(0,0);const bg=scene.background;R.clear();R.render(s,c);const u=canvas.toDataURL('image/png');R.setPixelRatio(pr);R.setSize(old.x,old.y,false);R.setClearColor(0,1);g.traverse(o=>o.geometry?.dispose());scene.background=bg;wake(200);return u}

/* ---------- camera ---------- */
const view={x:0,y:0,z:40,lx:0,ly:0},home={x:0,y:0,z:40},tan=Math.tan(Math.PI/12);let W=1,H=1,mode='play',shake=0,sway={x:0,y:0,tx:0,ty:0,on:1},pad={top:60,bottom:170,right:0,left:0,tight:0},ppu=30;
function frame(uw,uh,cy,top,bottom){ // where the camera stands so that uw by uh units fit between the bars
 const h=Math.max(120,H-top-bottom),u=Math.min((W-pad.right-pad.left)/uw,h/uh,64);const z=H/u/2/tan,py=top+h/2;return{x:(pad.right-pad.left)/2/u,y:cy+(py-H/2)/u,z,u}}
function setHome(){const f=mode=='open'?frame(11.6,11.2,-.1,pad.top,pad.bottom):frame(...[[10.95,13.35,1.2],[10.5,12.7,1.05],[10.5,10.7,0]][pad.tight],pad.top,pad.bottom);Object.assign(home,f);ppu=f.u}
function resize(w,h,p){W=w;H=h;Object.assign(pad,p);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();setHome();if(mode!='start'&&!flying){view.x=view.lx=home.x;view.y=view.ly=home.y;view.z=home.z}else if(mode=='start')startPose();if(n)drawAtlas(10/n*ppu*R.getPixelRatio()*1.25);wake(300)}
function startPose(){const wide=W/H>1,z=wide?34:Math.max(40,21/(W/H)/2/tan);Object.assign(view,{x:wide?-19:-11,y:wide?7:9,z:z*(wide&&W/H<2?1.06:.92),lx:wide?Math.min(-6.2,-10.4+(W/H-1.3)*4.6):.3,ly:wide?.8:-5.2})}
let flying=false;
async function moveCam(to,ms,e='io'){flying=true;const a={...view};await tween(ms,t=>{for(const k in to)view[k]=a[k]+(to[k]-a[k])*t},e);flying=false}
const toHome=(ms=900)=>{setHome();drawAtlas(10/n*ppu*R.getPixelRatio()*1.25);return moveCam({x:home.x,y:home.y,z:home.z,lx:home.x,ly:home.y},ms)};
function placeCam(dt){const k=1-Math.exp(-dt*7);sway.x+=((sway.on?sway.tx:0)-sway.x)*k;sway.y+=((sway.on?sway.ty:0)-sway.y)*k;if(Math.abs((sway.on?sway.tx:0)-sway.x)>.002)wake(80);
 let sx=0,sy=0;if(shake>.001&&!still){shake*=Math.exp(-dt*9);sx=Math.sin(now*.11)*shake;sy=Math.cos(now*.143)*shake;wake(60)}
 cam.position.set(view.x+sway.x*1.1+sx,view.y+sway.y*.8+sy,view.z);cam.lookAt(view.lx+sx,view.ly+sy,0);cam.updateMatrixWorld()}

/* ---------- the loop: draws only while something moves, and lowers quality on slow devices ---------- */
let q=opt.quality??2,times=[],last=0;
function setQ(v){q=v;R.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.5,2][v]));R.setSize(W,H,false);shadowOn=2;if(key.castShadow!=(v>0)){key.castShadow=v>0;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)})}wake(300)}
function loop(t){if(dead)return;requestAnimationFrame(loop);const raw=t-last;last=t;const dt=Math.min(.05,raw/1000)||.016;now+=Math.min(raw,100)||16;
 if(document.hidden)return;
 if(now>awake&&!tweens.length)return void(times.length=0);
 for(const w of tweens.slice()){if(now<w.a)continue;const k=Math.min(1,(now-w.a)/Math.max(1,w.ms));w.fn(w.e(k),k);if(k>=1){tweens.splice(tweens.indexOf(w),1);w.ok()}}
 stepTiles(dt);stepShred(dt);if(keepSpin){keep.rotation.y=still?-.35:Math.sin(now*.0011)*.85;keep.position.y=.1+(still?0:Math.sin(now*.002)*.12);if(now<keepSpin)wake(100)}
 placeCam(dt);if(shadowOn>0&&key.castShadow){R.shadowMap.needsUpdate=true;shadowOn--}
 R.render(scene,cam);
 if(raw<400){times.push(raw);if(times.length>=50){const s=times.sort((a,b)=>a-b),p=s[25];times=[];api.ms=p;if(p>26&&q>0)setQ(q-1);else if(p>60&&q==0)opt.onSlow?.(p)}}}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();opt.onLost?.()});

/* ---------- what the game can ask for ---------- */
const ray=new T.Raycaster(),plane=new T.Plane(V(0,0,1),0),pt=V(0,0,0);
function setTheme(i){th=THEMES[i%THEMES.length];const nx=THEMES[(i+1)%THEMES.length];scene.background=C(th.wall);M.wall.color.copy(mix(th.wall,'#000000',.12));M.door.color.set(th.door);M.hit.color.set(th.hit);hallB.color.set(nx.wall);hallA.color.set(nx.tile);end.color.copy(mix(nx.hit,'#ffffff',.3));
 for(let k=0;k<BX.length;k++){const r=(k*2654435761>>>0)/4294967296;boxes.setColorAt(k,r<.07?C(th.hit):r<.13?C(th.tile):mix(th.wall,r<.5?'#000000':'#ffffff',.07*r))}boxes.instanceColor.needsUpdate=true}
const api={ms:0,wake,refont(){const p=atlasPx;atlasPx=0;if(p)drawAtlas(p)},setQ,get quality(){return q},theme:()=>th,resize,
 build(v,theme,done){ // done: {hits:[[cells,kind]], bolts:n}
  setTheme(theme);vault=v;drawAtlas(10/v.n*ppu*R.getPixelRatio()*1.25);buildTiles(v);makeBolts(v.qs.length);hinge.rotation.y=0;hall.visible=false;inner.intensity=0;keepSpin=0;mode='play';
  for(const[c,k]of done.hits)for(const i of c)if(st[i].kind!='hit')st[i].kind=k;st.forEach((t,i)=>{if(t.kind){t.c.copy(lookOf(t));t.z=t.tz=t.kind=='note'?0:-.14;putTile(i)}});
  for(let i=0;i<done.bolts;i++)setBolt(i,1);shadowOn=2;wake(500)},
 startPose(){mode='start';startPose();wake(500)},toHome,
 async intro(){if(still)return;shadowOn=2; // tiles drop into place in a diagonal wave
  await Promise.all(st.map((t,i)=>{const d=(i%n+Math.floor(i/n))*(420/n)+((i*53)%40),z=t.tz,rx=-2.4;t.z=7;t.rx=rx;t.sc=0;t.busy=1;putTile(i);return tween(520,(e,k)=>{t.z=Math.max(z-.05,7+(z-7)*e);t.rx=rx*(1-e);t.sc=Math.min(1,k*3);putTile(i);shadowOn=2},'back',d).then(()=>{t.z=z;t.rx=0;t.busy=0})}))},
 pick(x,y){ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},cam);plane.constant=-.3*S;if(!ray.ray.intersectPlane(plane,pt))return-1;const c=Math.floor((pt.x+5)/S),r=Math.floor((5-pt.y)/S),cl=v=>Math.max(0,Math.min(n-1,v));return cl(r)*n+cl(c)},
 rect(){const a=V(-5,5,.3*S).project(cam),b=V(5,-5,.3*S).project(cam);return{x:(a.x+1)/2*W,y:(1-a.y)/2*H,w:(b.x-a.x)/2*W,h:(a.y-b.y)/2*H}},
 homeRect(){const u=ppu*home.z/(home.z-.3*S);return{x:W/2-(5+home.x)*u,y:H/2-(5-home.y)*u,w:10*u,h:10*u}},
 at(i){const[x,y]=cellPos(i),p=V(x,y,.4).project(cam);return[(p.x+1)/2*W,(1-p.y)/2*H]},
 select(cells){const s=new Set(cells);for(let i=0;i<st.length;i++){const t=st[i],on=s.has(i);if(on){if(!t.sel){t.sel=1;t.vz=Math.max(t.vz,6)}aim(i,.62,mix(th.tile,th.hit,.62))}else if(t.sel){t.sel=0;rest(i)}}sway.on=!cells.length;wake(300)},
 wrong(cells){for(const i of cells){const t=st[i];t.sel=0;rest(i);if(!still){t.busy=1;tween(340,(e,k)=>{t.dx=Math.sin(k*22)*.13*S*(1-k)},'lin').then(()=>{t.dx=0;t.busy=0})}}sway.on=1},
 mark(cells,kind,fx=1){ // one answer: a wave of flips along the word, with paper flying off it
  sway.on=1;return Promise.all(cells.map((i,j)=>{const t=st[i];t.sel=0;if(kind!='note'||!t.kind)t.kind=t.kind=='hit'?'hit':kind;if(still||!fx){rest(i);return}
   t.busy=1;moving.add(i);const d=j*46;setTimeout(()=>{if(kind!='note'&&kind!='shown')burst(t.x,t.y,.6,n>16?3:5,.8,[th.hit,th.tile,th.hit],.62);t.to=lookOf(t)},d);
   return tween(460,(e,k)=>{t.rx=-Math.PI*2*e;t.tz=Math.sin(Math.PI*k)*1.5+(kind=='note'?0:-.14)*k},'out',d).then(()=>{t.rx=0;t.busy=0;rest(i)})}))},
 ring(i){const t=st[i];t.busy=1;moving.add(i);t.to=C(th.hit);const go=c=>{if(!t.busy||c>8)return void(t.busy=0,rest(i));tween(700,(e,k)=>{t.tz=Math.sin(Math.PI*k)*.55},'lin').then(()=>go(c+1))};go(0)},
 calm(i){if(st[i]){st[i].busy=0;rest(i)}},
 ripple(){if(still)return;for(let i=0;i<st.length;i++){const t=st[i];if(t.sel||t.busy)continue;tween(420,(e,k)=>{if(!t.sel&&!t.busy){t.tz=Math.sin(Math.PI*k)*.22;moving.add(i)}},'lin',(i%n+Math.floor(i/n))*22).then(()=>{if(!t.sel&&!t.busy)rest(i)})}},
 bolt(i){shake=.2;key.castShadow&&(shadowOn=4);const w=[...BX.keys()].sort(()=>Math.random()-.5).slice(0,9);w.forEach((b,j)=>tween(520,(e,k)=>{boxZ[b]=still?0:Math.sin(Math.PI*k)*.5;putBox(b);shadowOn=2},'lin',j*35));const p=bolts[i].bar.position;burst(p.x,7.2,.6,8,.7,['#ffffff',th.hit],.5);return tween(300,e=>setBolt(i,e),'back')},
 async open(k){ // the big moment
  setKeep(k);hall.visible=true;keepSpin=now+40000;keep.scale.setScalar(.01);mode='open';setHome();sway.tx=sway.ty=0;shake=.35;
  tween(1500,e=>{inner.intensity=e*42},'io');const cm=moveCam({x:home.x,y:home.y,z:home.z,lx:home.x,ly:home.y},1700);
  await wait(180);tween(900,e=>keep.scale.setScalar(.01+1.34*e),'back',650);for(let i=0;i<4;i++)setTimeout(()=>{if(mode=='open')burst((i-1.5)*2.4,1,-2,42,1.5,[th.hit,'#ffffff',THEMES[(THEMES.indexOf(th)+1)%THEMES.length].wall,th.tile],1.1)},still?0:380+i*170);
  await tween(1500,e=>{hinge.rotation.y=-1.92*e;shadowOn=2},'io');await cm},
 async through(){ // fly past the keepsake into the next vault
  tween(420,e=>{keep.position.y=.1+e*7;keep.scale.setScalar(1.35*(1-e)+.01)},'in');await moveCam({x:0,y:DY,z:-7,lx:0,ly:DY},still?1:1050,'in');keep.position.y=.1},
 arrive(){mode='play';setHome();Object.assign(view,{x:home.x-9,y:home.y+5,z:home.z*1.35,lx:home.x,ly:home.y})},
 burst,look(x,y){if(still||mode=='open')return;sway.tx=(x/W-.5)*1.6;sway.ty=-(y/H-.5)*1.2;wake(200)},
 thumb,stop(){dead=true;for(const w of tweens.splice(0))w.ok();R.dispose()} // nothing may keep waiting for a scene that is gone
 ,info:()=>({calls:R.info.render.calls,tris:R.info.render.triangles,q,ms:api.ms})};
function setBolt(i,e){const b=bolts[i];b.bar.position.y=7.2-.93*e;b.bar.visible=e<.97;const k=Math.min(1,Math.max(0,e));b.lamp.material.color.copy(mix('#2a2f45',th.hit,k));b.lamp.material.emissive.copy(C(th.hit)).multiplyScalar(k*.75);shadowOn=2}
setQ(q);requestAnimationFrame(t=>{last=t;loop(t)});
return api};
