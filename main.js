import { drawLabel, labelFonts } from './label.js?v=6';
import {FULL_VS,GLOBE_FS,DEEP_FS,TIN_VS,TIN_FS,OIL_VS,OIL_FS} from './shaders.js?v=6';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const Q=new URLSearchParams(location.search), root=document.documentElement;
const calm=Q.has('calm')?{matches:true}:matchMedia('(prefers-reduced-motion: reduce)');
const cv=$('#view'); const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){ root.classList.add('plain','landed','still'); } else start();

function start(){
gl.clearColor(.15,.21,.06,1); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0,0,0,0);
/* ---------- set up ---------- */
const prog=(vs,fs)=>{ const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p,h); }
  ['a','p','n','uv','part'].forEach((n,i)=>gl.bindAttribLocation(p,n==='a'?0:i-1,n)); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
  const u={}; for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){ const x=gl.getActiveUniform(p,i); u[x.name.replace('[0]','')]=gl.getUniformLocation(p,x.name); } return {p,u}; };
const G=prog(FULL_VS,GLOBE_FS), D=prog(FULL_VS,DEEP_FS), K=prog(TIN_VS,TIN_FS), O=prog(OIL_VS,OIL_FS);
const full=gl.createVertexArray(); gl.bindVertexArray(full); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const small=Math.min(screen.width,screen.height)<700||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096, sfx=small?'-s':'';
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
const tex=(unit,src,repeat)=>{ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([4,8,14,255]));
  const put=im=>{ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); if(aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8); dirty=true; };
  if(typeof src!=='string'){ put(src); return Promise.resolve(); }
  return new Promise(ok=>{ const im=new Image(); im.onload=()=>{ (im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>{put(im);ok();}); }; im.onerror=()=>ok(); im.src='img/'+src; }); };
let dirty=true;

/* ---------- the tin: shape ---------- */
const V=[],I=[]; let vc=0; const push=(p,n,u,pt)=>{ V.push(...p,...n,...u,pt); return vc++; };
const grid=(rows,cols)=>{ const b=vc-rows*cols; for(let i=0;i<rows-1;i++) for(let j=0;j<cols-1;j++){ const a=b+i*cols+j; I.push(a,a+1,a+cols,a+1,a+cols+1,a+cols); } };
{ const W=.353,Dp=.155,r=.11,pts=[]; const corners=[[-W+r,-Dp+r,270,180],[-W+r,Dp-r,180,90],[W-r,Dp-r,90,0],[W-r,-Dp+r,0,-90]]; pts.push([0,-Dp,0,-1]);
  for(const [x,z,a,b] of corners) for(let i=0;i<=12;i++){ const t=(a+(b-a)*i/12)*Math.PI/180; pts.push([x+r*Math.cos(t),z+r*Math.sin(t),Math.cos(t),Math.sin(t)]); } pts.push([0,-Dp,0,-1]);
  let s=0; const len=[0]; for(let i=1;i<pts.length;i++){ s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); len.push(s); } const n=pts.length;
  for(const [y,v] of [[-.475,1],[.475,0]]) pts.forEach((p,i)=>push([p[0],y,p[1]],[p[2],0,p[3]],[len[i]/s,v],0)); grid(2,n);
  for(const y of [-.482,.482]){ const m=17,sq=c=>Math.sign(c)*Math.abs(c)**.7; for(let k=0;k<m;k++){ const a=k/(m-1)*Math.PI*2,c=Math.cos(a),q=Math.sin(a); pts.forEach(p=>push([p[0]+p[2]*(sq(c)*.0105-.001),y+sq(q)*.0185,p[1]+p[3]*(sq(c)*.0105-.001)],[p[2]*c,q,p[3]*c],[0,0],1)); } grid(m,n); }
  for(const [y,up] of [[.474,1],[-.474,-1]]){ for(const [o,dy,ny] of [[.011,.010,0],[.012,-.005,.1],[.016,-.008,1],[.03,-.007,1],[9,-.007,1]]) pts.forEach(p=>push(o>1?[0,y+up*dy,0]:[p[0]-p[2]*o,y+up*dy,p[1]-p[3]*o],ny<.5?[-p[2],up*ny,-p[3]]:[0,up,0],[0,0],1.2)); grid(5,n); }
  const lathe=(pr,part,cx=.19,cz=0)=>{ const m=40; for(const q of pr) for(let j=0;j<=m;j++){ const a=j/m*Math.PI*2; push([cx+q[0]*Math.cos(a),q[1],cz+q[0]*Math.sin(a)],[q[2]*Math.cos(a),q[3],q[2]*Math.sin(a)],[0,0],part); } grid(pr.length,m+1); };
  lathe([[.086,.464,1,0],[.087,.480,1,0],[.084,.487,.7,.7],[.080,.489,0,1],[.058,.489,0,1],[.056,.487,-.7,.7],[.056,.468,-1,0]],2);
  lathe([[.050,.38,1,0],[.050,.40,1,0],[.044,.43,1,.2],[.040,.483,1,0],[.044,.487,1,0],[.044,.493,1,0],[.040,.496,0,1],[.0,.496,0,1]],3);
  lathe([[.071,.486,1,0],[.073,.501,1,0],[.070,.507,.7,.7],[.066,.508,0,1],[.052,.508,0,1],[.049,.503,-.6,.8],[.038,.503,0,1],...[.034,.027,.020,.013].flatMap(q=>[[q,.503,.6,.8],[q-.0022,.5055,0,1],[q-.0044,.503,-.6,.8]]),[0,.503,0,1]],4);
  { const m=48,k=10; for(let i=0;i<=m;i++){ const a=i/m*Math.PI*2; for(let j=0;j<=k;j++){ const b=j/k*Math.PI*2,rr=.0435+.0050*Math.cos(b); push([.19+rr*Math.cos(a),.5085+.0045*Math.sin(b),rr*Math.sin(a)],[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)],[0,0],5); } } grid(m+1,k+1); }
}
const tinV=gl.createVertexArray(); gl.bindVertexArray(tinV); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);
[[0,3,0],[1,3,12],[2,2,24],[3,1,32]].forEach(([l,s,o])=>{ gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,s,gl.FLOAT,false,36,o); });
// strides: 3+3+2+1 floats
gl.bindVertexArray(null);

/* ---------- vectors ---------- */
const nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}, sub=(a,b)=>a.map((v,i)=>v-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ll=(lat,lon,r=1)=>{const a=lat*Math.PI/180,o=lon*Math.PI/180;return [r*Math.cos(a)*Math.cos(o),r*Math.sin(a),-r*Math.cos(a)*Math.sin(o)]};
const look=(from,to,up)=>{const f=nrm(sub(to,from)),r=nrm(cross(f,up)),u=cross(r,f);return [...r,...u,...f]};
const IZMIR=[38.4,27.1], SEA=[-30.6,32.2];
const key=(ks,t)=>{ let i=0; while(i<ks.length-2&&t>ks[i+1][0]) i++; const a=ks[i],b=ks[i+1],p=ks[Math.max(0,i-1)],n=ks[Math.min(ks.length-1,i+2)],u=cl((t-a[0])/(b[0]-a[0])),h=b[0]-a[0];
  return a.slice(1).map((v,j)=>{ j++; const m0=i? (b[j]-p[j])/(b[0]-p[0])*h:0, m1=i<ks.length-2?(n[j]-a[j])/(n[0]-a[0])*h:0,u2=u*u,u3=u2*u; return (2*u3-3*u2+1)*v+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[j]+(u3-u2)*m1; }); };
const NIGHT=[[0,38.6,33,Math.log(.62),24],[.18,38,33,Math.log(.66),22],[.5,6,30,Math.log(2.3),0],[.82,-28.6,27.5,Math.log(.68),24],[1,-29,27,Math.log(.62),26]];

/* ---------- state ---------- */
let W=0,H=0,tall=false,scale=1,quality=small?.8:1; const cap=small?2:1.5;
const size=()=>{ W=innerWidth; H=cv.clientHeight||innerHeight; tall=W/H<.8; scale=Math.min(devicePixelRatio||1,cap)*quality; const w=Math.round(W*scale),h=Math.round(H*scale); if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;} dirty=true; };
addEventListener('resize',size); size();
const forced=Q.has('f')?+Q.get('f'):null;   // test only: ?f=1 shows the finished opening at once
let tm=Q.has('f')?20:0, globeAsked=false;
const hero=$('#hero'), origin=$('#origin'), slots=$$('.tin-slot').map(el=>({el,spin:0,vel:0,drag:false,open:0,tip:0,tv:0,want:0,full:1,oil:[],blobs:[],acc:0,drip:0,wait:0}));
const setLanded=()=>{ root.classList.add('landed'); globeTex(); };
/* ---------- the opening film: the tin spins, opens and pours, then the pour loops ---------- */
const intro=$('.intro'), loop=$('.loop'), POUR=4.3; let still=false, atTop=true;
const toStill=()=>{ if(still) return; still=true; root.classList.add('still'); intro.pause(); loop.pause(); setLanded(); };
const toLoop=()=>{ if(still) return; intro.pause(); setLanded(); loop.play().then(()=>root.classList.add('looping')).catch(e=>{ if(atTop&&e.name!=='AbortError') toStill(); }); };
const play=()=>{ if(still) return; root.classList.remove('landed','looping'); loop.pause(); loop.currentTime=0; intro.currentTime=0; intro.play().catch(e=>{ if(atTop&&e.name!=='AbortError') toStill(); }); };
const shape=()=>{ const k=innerWidth/innerHeight<=.8?'tall':'wide'; if(intro.dataset.k===k) return false; intro.dataset.k=k; intro.poster=`film/first-${k}.jpg`; intro.src=`film/intro-${k}.mp4`; loop.src=`film/loop-${k}.mp4`; return true; };
intro.addEventListener('timeupdate',()=>{ if(intro.currentTime>POUR) setLanded(); });
intro.addEventListener('ended',toLoop); intro.addEventListener('error',toStill); loop.addEventListener('error',toStill);
$('#skip').onclick=toLoop;
$('#again').onclick=()=>{ scrollTo({top:0,behavior:'smooth'}); play(); };
const watchTop=on=>{ if(on===atTop||still) return; atTop=on; const v=root.classList.contains('looping')?loop:intro; if(on) v.play().catch(()=>{}); else { v.pause(); setLanded(); } };
if(calm.matches) toStill(); else { shape(); if(forced!==null||scrollY>80) toLoop(); else { play(); setTimeout(()=>{ if(intro.currentTime<.05&&atTop&&!root.classList.contains('looping')) toStill(); },7000); }
  addEventListener('resize',()=>{ if(!still&&shape()) toLoop(); }); }

/* ---------- drops you can push around ---------- */
const NB=small?9:14, B=[...Array(NB)].map((_,i)=>{ const z=((i*37)%NB)/NB; return {x:0,y:(i*.618)%1.2-.1,vx:0,vy:0,r:(small?.017:.022)+Math.pow(z,2.2)*(small?.040:.074),o:((i*.754)%1),z}; });
const ptr={x:9,y:9,on:false}; addEventListener('pointermove',e=>{ptr.x=(e.clientX-W/2)/H;ptr.y=1-e.clientY/H;ptr.on=true}); addEventListener('pointerleave',()=>ptr.on=false); addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
let lane='edges', lastY=scrollY; const lanes=$$('[data-lane]'); const Sbuf=new Float32Array(56);
function drops(dt,dy){ const a=W/H/2; let best=1e9; for(const l of lanes){ const r=l.getBoundingClientRect(), d=r.top>H*.6?1e8+r.top:r.bottom<H*.4?1e8-r.bottom:0; if(d<best){best=d;lane=l.dataset.lane;} }
  B.forEach((b,i)=>{ let hx; if(tall) hx=(b.o<.5?-1:1)*(a+b.r*.45-b.o%.5*.016); else if(lane==='right') hx=mix(a*.16,a*.98,b.o); else if(lane==='left') hx=-mix(a*.16,a*.98,b.o); else hx=(b.o<.5?-1:1)*mix(a*.78,a*1.0,(b.o*2)%1);
    if(calm.matches) b.x=hx; b.vx+=(hx-b.x)*1.6*dt; b.vy+=((.018+b.z*.03)-b.vy)*1.4*dt;
    if(ptr.on){ const X=b.x-ptr.x,Y=b.y-ptr.y,d=Math.hypot(X,Y),k=.17+b.r; if(d<k){ const p=(1-d/k)*3.2*dt; b.vx+=X/(d+.01)*p; b.vy+=Y/(d+.01)*p; } }
    b.vx*=Math.exp(-1.9*dt); b.vy*=Math.exp(-.7*dt); b.x+=b.vx*dt; b.y+=b.vy*dt+dy/H*(.35+b.z*.55);
    const m=b.r+.12; if(b.y>1+m) b.y=-m+(b.y-1-m)%.2; if(b.y<-m) b.y=1+m-(-m-b.y)%.2;
    Sbuf.set([b.x,b.y,b.r,0],i*4); }); }

/* ---------- draw ---------- */
const use=(P)=>{ gl.useProgram(P.p); gl.uniform2f(P.u.R,cv.width,cv.height); gl.uniform1f(P.u.T,tm); return P.u; };
const tri=()=>{ gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES,0,3); };
const PA=ll(...IZMIR), PB=ll(...SEA); const units={world:0,turkey:1,south:2,clouds:3,lights:4,southlights:5};
function globe(keys,t,o){ const [la,lo,ld,ti]=key(keys,t), d=Math.exp(ld)*(tall?1.75:1), Tn=ll(la,lo), E=nrm(cross([0,1,0],Tn)), Nn=cross(Tn,E), a=ti*(tall?.72:1)*Math.PI/180;
  const C=Tn.map((v,i)=>v+d*(Math.cos(a)*v-Math.sin(a)*Nn[i])), M3=look(C,Tn,Nn), u=use(G);
  gl.uniform3fv(u.C,C); gl.uniformMatrix3fv(u.B,false,M3); gl.uniform1f(u.foc,1.65); gl.uniform1f(u.night,o.night); gl.uniform1f(u.prog,o.prog); gl.uniform1f(u.alpha,o.alpha); gl.uniform1f(u.fog,o.fog); gl.uniform2f(u.shift,o.sx,o.sy);
  gl.uniform3fv(u.sun,nrm(ll(18,62).map((v,i)=>v*.8+Tn[i]*.75))); gl.uniform3fv(u.PA,PA); gl.uniform3fv(u.PB,PB); for(const k in units) gl.uniform1i(u[k],units[k]); tri(); }
function deep(depth,line,glow){ const u=use(D); gl.uniform1f(u.depth,depth); gl.uniform1f(u.line,line??0); gl.uniform1f(u.lineOn,line==null?0:1); gl.uniform4fv(u.S,Sbuf); gl.uniform1i(u.N,NB); gl.uniform3f(u.glow,...glow); gl.uniform1f(u.sy,scrollY/H); tri(); }
/* ---------- tipping the tin: the oil inside runs out ---------- */
const TIP=1.92, turn=(M,v)=>[M[0]*v[0]+M[3]*v[1]+M[6]*v[2],M[1]*v[0]+M[4]*v[1]+M[7]*v[2],M[2]*v[0]+M[5]*v[1]+M[8]*v[2]];
function pose(s){ const r=s.r, k=ss(0,.5,s.tip), y=mix(s.yaw+s.spin,-.3,k), x=mix(s.pitch,.10,k), a=s.tip*TIP, cy=Math.cos(y),sy=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x),c=Math.cos(a),q=Math.sin(a), M=[];
  for(const [i,j,l] of [[cy,sx*sy,-cx*sy],[0,cx,sx],[sy,-sx*cy,cx*cy]]) M.push(c*i-q*j,q*i+c*j,l);
  const unit=r.height*.86, fit=Math.min(1,r.width/(unit*(r.width<520?1.5:1.3))), side=r.width<520?.25:.10, z=unit*mix(1,fit,k); // smaller while lying down, so it stays on the screen
  return {M,z:z/H*2,x:(r.left+r.width/2+z*side*k)/W*2-1,y:1-(r.top+r.height/2-z*.24*k)/H*2+Math.sin(tm*.8)*.006,cap:s.open>0?[ss(0,.35,s.open),ss(.15,.6,s.open),ss(.5,1,s.open)]:s.cap}; }
function pour(s,dt){ if(s.el.dataset.tin!=='hero'||!dt) return;
  const on=s.want>0||s.held; s.open=cl(s.open+(on||s.tip>.06?dt/.55:-dt/.55));
  if(s.held){ if(s.open>.8) s.tip+=(s.aim-s.tip)*Math.min(1,dt*9); s.tv=0; } else { const to=s.open>.8?s.want:0; s.tv+=((to-s.tip)*17-s.tv*8.2)*dt; s.tip+=s.tv*dt; }
  const starts=mix(.84,.70,s.full), flow=s.open>.8&&s.full>0?cl((s.tip-starts)/.16):0; // a fuller tin starts to pour sooner
  s.full=flow>0?Math.max(0,s.full-dt*flow/9):s.tip<.2?Math.min(1,s.full+dt*.7):s.full;
  if(s.full<=0&&s.want){ s.want=0; label(s); }
  for(const l of [s.oil,s.blobs]){ for(const n of l){ n.v[1]-=4.6*dt; for(let i=0;i<3;i++) n.p[i]+=n.v[i]*dt; } while(l.length&&l[0].p[1]<-3.4) l.shift(); }
  if(!s.r) return; const M=pose(s).M, at=turn(M,[.19,.597,0]), d=turn(M,[0,1,0]), sp=.22+.26*flow, wob=1+.10*Math.sin(tm*9)*(1-flow*.5);
  const node=r=>({p:[...at],v:[d[0]*sp,d[1]*sp-.05,d[2]*sp],r,sp});
  if(flow>.10){ s.acc+=dt; if(s.acc>=1/75){ s.acc=0; s.oil.push(node(.0305*Math.sqrt(flow)*wob)); if(s.oil.length>170) s.oil.shift(); } s.last=true; }
  else { if(s.last){ s.oil.push(node(0)); s.last=false; s.drip=6; s.wait=.12; } if(s.drip>0&&s.tip>.3&&(s.wait-=dt)<0){ s.drip--; s.wait=.16+.10*(6-s.drip); s.blobs.push(node(.017-.0012*(6-s.drip))); } } }
const oilV=gl.createVertexArray(), oilB=gl.createBuffer(), oilA=new Float32Array(5*6*420); gl.bindVertexArray(oilV); gl.bindBuffer(gl.ARRAY_BUFFER,oilB); gl.bufferData(gl.ARRAY_BUFFER,oilA.byteLength,gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12); gl.bindVertexArray(null);
function drawOil(s,P){ let k=0; const put=(p,ox,oy,a,b)=>{ if(k>oilA.length-5) return; oilA[k++]=p[0]+ox;oilA[k++]=p[1]+oy;oilA[k++]=p[2];oilA[k++]=a;oilA[k++]=b; };
  const wide=n=>n.r*Math.sqrt(n.sp/Math.max(n.sp,Math.hypot(...n.v)))*1.12+.7/(P.z*H*.5*scale), L=s.oil, S=L.map((n,i)=>{ const a=L[Math.max(0,i-1)].p,b=L[Math.min(L.length-1,i+1)].p,x=a[0]-b[0],y=a[1]-b[1],l=Math.hypot(x,y)||1; return [-y/l,x/l,wide(n)]; });
  const ball=(n,r)=>{ const st=1+Math.min(.5,Math.abs(n.v[1])*.12); for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,-1],[1,1],[-1,1]]) put(n.p,a*r,b*r*st,a,b); };
  for(let i=0;i<L.length-1;i++){ const a=L[i],b=L[i+1],A=S[i],B=S[i+1]; if(!a.r) continue; for(const [n,q,g] of [[a,A,-1],[a,A,1],[b,B,-1],[a,A,1],[b,B,1],[b,B,-1]]) put(n.p,q[0]*q[2]*g,q[1]*q[2]*g,q[0]*g,q[1]*g); }
  for(let i=0;i<L.length;i++) if(L[i].r&&(!i||!L[i-1].r)) ball(L[i],S[i][2]*1.35);
  for(const n of s.blobs) ball(n,wide(n)*1.2);
  gl.useProgram(O.p); gl.uniform4f(O.u.place,P.x,P.y,P.z,0); gl.uniform1f(O.u.asp,W/H); gl.bindVertexArray(oilV); gl.bindBuffer(gl.ARRAY_BUFFER,oilB); gl.bufferSubData(gl.ARRAY_BUFFER,0,oilA.subarray(0,k)); gl.drawArrays(gl.TRIANGLES,0,k/5); }
const tipB=$('#tip')||document.createElement('button'); function label(s){ tipB.setAttribute('aria-pressed',s.want>0); tipB.textContent=s.want>0?'Stand it up':'Tip it and pour'; }
const tipTo=(s,w)=>{ s.want=w; s.spin=Math.atan2(Math.sin(s.spin),Math.cos(s.spin)); s.vel=0; label(s); if(calm.matches){ s.oil=[];s.blobs=[];s.full=1;s.tip=w;s.tv=0;s.open=w; if(w) for(let i=0;i<80;i++) pour(s,1/75); s.full=1; } dirty=true; };
function tins(vis){ if(!vis.length) return; gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); const u=use(K); gl.uniform1i(u.label,6); gl.uniform1f(u.alpha,1); gl.bindVertexArray(tinV);
  for(const s of vis){ const P=pose(s); gl.useProgram(K.p); gl.bindVertexArray(tinV);
    gl.uniformMatrix3fv(u.Rm,false,P.M); gl.uniform4f(u.place,P.x,P.y,P.z,ss(.55,1,s.open)); gl.uniform1f(u.asp,W/H); gl.uniform3fv(u.cap,P.cap); gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_INT,0); if(s.oil.length||s.blobs.length) drawOil(s,P); }
  gl.disable(gl.DEPTH_TEST); }
const steps=$$('#open li');
function frame(dt){
  const y=scrollY, dy=y-lastY; lastY=y; const hr=hero.getBoundingClientRect(), s=cl(-hr.top/(hr.height-H)), under=s>=.98||hr.bottom<=0;
  root.style.setProperty('--sink',ss(.04,.62,s)); root.classList.toggle('sinking',s>.02); watchTop(!under);
  root.classList.toggle('deep',under); drops(dt,dy); const max=root.scrollHeight-H, depth=cl((y-hero.offsetHeight+H)/(max-hero.offsetHeight+H)*1.05);
  gl.viewport(0,0,cv.width,cv.height); gl.disable(gl.BLEND);
  const vis=[]; let glow=[0,.5,0];
  for(const o of slots){ const r=o.el.getBoundingClientRect(); if(r.bottom<-80||r.top>H+80) continue; const c=(r.top+r.height/2)/H; o.r=r; o.cap=[0,0,0]; o.pitch=.16+(c-.5)*.30; o.yaw=-.42+(c-.5)*1.5;
    if(o.el.dataset.tin==='open'){ const b=$('#open').getBoundingClientRect(), p=cl(-b.top/(b.height-H)); o.cap=[ss(.06,.30,p),ss(.36,.60,p),ss(.68,.92,p)]; o.pitch=.62; o.yaw=-.35+p*.35; const n=p<.33?0:p<.66?1:2; steps.forEach((l,i)=>l.classList.toggle('on',i===n)); }
    const g=cl(1.25-Math.abs(c-.5)*1.7); if(g>glow[2]) glow=[(r.left+r.width/2-W/2)/H,1-c,g*(tall?.45:1)]; vis.push(o); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  deep(depth,null,glow);
  const or=origin.getBoundingClientRect(), oa=ss(H*.75,H*.12,or.top)*ss(H*.30,H*.92,or.bottom);
  if(oa>0){ const p=cl(-or.top/(or.height-H)); globe(NIGHT,p,{night:1,prog:ss(.14,.80,p),alpha:oa,fog:0,sx:tall?0:W/H*.17,sy:tall?.20:0}); origin.dataset.at=p<.46?'a':'b'; }
  tins(vis);
}
/* ---------- loop: only as fast as this device can go ---------- */
let last=0,acc=0,cnt=0,idle=0;
function tick(now){ requestAnimationFrame(tick); const dt=Math.min(.05,(now-last)/1000||.016), raw=now-last; last=now; if(document.hidden) return;
  if(calm.matches){ if(scrollY===lastY&&!dirty) return; dirty=false; frame(0); return; }
  if(forced===null) tm+=dt; else if(Q.has('live')) tm+=dt;
  for(const o of slots){ if(!o.drag){ o.spin+=o.vel*dt; o.vel*=Math.exp(-1.6*dt); if(Math.abs(o.vel)<.15) o.spin-=Math.atan2(Math.sin(o.spin),Math.cos(o.spin))*Math.min(1,dt*.9); } }
  for(const o of slots) pour(o,dt);
  frame(dt); dirty=false;
  if(raw<200&&forced===null){ acc+=raw; if(++cnt===45){ const m=acc/cnt; acc=cnt=0; if(m>20.5&&quality>.7){quality*=.82;size();idle=0;} else if(m<17.5&&quality<1&&++idle>8){quality=Math.min(1,quality*1.1);size();idle=-20;} } } }
tipB.onclick=()=>{ const s=slots.find(o=>o.el.dataset.tin==='hero'); if(!s.want&&s.full<.4) s.full=1; tipTo(s,s.want?0:1); };
for(const o of slots){ let px=0,pt=0,py=0,st=0; const tips=o.el.dataset.tin==='hero'; const el=o.el; el.addEventListener('pointerdown',e=>{o.drag=true;py=e.clientY;st=o.tip;px=e.clientX;pt=e.timeStamp;o.vel=0;el.setPointerCapture(e.pointerId)}); el.addEventListener('pointermove',e=>{ if(!o.drag)return; const dn=(e.clientY-py)/260; if(tips&&e.pointerType!=='touch'&&!calm.matches&&(o.held||Math.abs(dn)>.09)){ if(!o.held){o.held=true;st=o.tip;} o.aim=cl(st+dn,0,1.08); } const d=(e.clientX-px)*.0095,t=Math.max(8,e.timeStamp-pt)/1000; o.spin+=d; dirty=true; if(calm.matches){px=e.clientX;return;} o.vel=mix(o.vel,d/t,.5); px=e.clientX;pt=e.timeStamp; }); const up=()=>{ o.drag=false; if(o.held){ o.held=false; tipTo(o,o.aim>.45?1:0); } }; el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
  el.addEventListener('keydown',e=>{ const k={ArrowLeft:-1,ArrowRight:1}[e.key]; if(k){ if(calm.matches){o.spin+=k*.4;dirty=true;} else o.vel+=k*3.5; e.preventDefault(); } }); }
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.add('plain','landed','still')});
root.classList.add('ready');
function globeTex(){ if(globeAsked) return; globeAsked=true; Promise.all([tex(0,`world${sfx}.jpg`,true),tex(1,`turkey${sfx}.jpg`),tex(2,`south${sfx}.jpg`),tex(3,'clouds.jpg',true),tex(4,`lights${sfx}.jpg`,true),tex(5,`southlights${sfx}.jpg`)]); }
tex(6,(()=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#141a28';x.fillRect(0,0,2,2);return c})());
Promise.race([Promise.all(labelFonts.map(q=>document.fonts.load(q,'mestyS\u0131\u011f'))),new Promise(r=>setTimeout(r,4000))]).catch(()=>{}).then(()=>{ tex(6,drawLabel(small?1:2)); dirty=true; });
window.mesty={get s(){return {quality,still,atTop,t:intro.currentTime,loop:loop.currentTime}},frame};
requestAnimationFrame(tick);
}
/* WhatsApp button: only shows once a number is filled in */
{ const w=document.querySelector('#wa'), n=(w?.dataset.number||'').replace(/\D/g,''); if(n){ w.href='https://wa.me/'+n+'?text='+encodeURIComponent('Hi, I would like to know more about Mesty olive oil.'); w.hidden=false; } }
