import {FULL_VS,GLOBE_FS,OCEAN_FS,DEEP_FS,TIN_VS,TIN_FS} from './shaders.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const Q=new URLSearchParams(location.search), root=document.documentElement;
const calm=Q.has('calm')?{matches:true}:matchMedia('(prefers-reduced-motion: reduce)');
const cv=$('#view'); const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){ root.classList.add('plain','landed'); } else start();

function start(){
/* ---------- set up ---------- */
const prog=(vs,fs)=>{ const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p,h); }
  ['a','p','n','uv','part'].forEach((n,i)=>gl.bindAttribLocation(p,n==='a'?0:i-1,n)); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
  const u={}; for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){ const x=gl.getActiveUniform(p,i); u[x.name.replace('[0]','')]=gl.getUniformLocation(p,x.name); } return {p,u}; };
const G=prog(FULL_VS,GLOBE_FS), O=prog(FULL_VS,OCEAN_FS), D=prog(FULL_VS,DEEP_FS), K=prog(TIN_VS,TIN_FS);
const full=gl.createVertexArray(); gl.bindVertexArray(full); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const small=Math.min(screen.width,screen.height)<700||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096, sfx=small?'-s':'';
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
const tex=(unit,src,repeat)=>{ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([4,8,14,255]));
  const put=im=>{ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); if(aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8); dirty=true; };
  if(typeof src!=='string'){ put(src); return Promise.resolve(); }
  return new Promise(ok=>{ const im=new Image(); im.onload=()=>{ (im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>{put(im);ok();}); }; im.onerror=()=>ok(); im.src='img/'+src; }); };
let dirty=true;

/* ---------- the tin: label ---------- */
function drawLabel(){
  const w=2048,h=1322,c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); let sd=7; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  x.fillStyle='#1b2030'; x.fillRect(0,0,w,h);
  const leaf=(px,py,a,l,f)=>{ x.save(); x.translate(px,py); x.rotate(a); x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(l*.3,-l*.2,l*.75,-l*.16,l,0); x.bezierCurveTo(l*.75,l*.12,l*.3,l*.14,0,0); x.fillStyle=f; x.fill(); x.strokeStyle='rgba(20,28,44,.75)'; x.lineWidth=1.5; x.beginPath(); x.moveTo(l*.06,0); x.lineTo(l*.92,-l*.01); x.stroke(); x.restore(); };
  const olive=(px,py,r,a)=>{ x.save(); x.translate(px,py); x.rotate(a); x.beginPath(); x.ellipse(0,0,r*1.22,r*.92,0,0,7); const g=x.createRadialGradient(-r*.35,-r*.35,r*.1,0,0,r*1.25); g.addColorStop(0,'#8fa3b8'); g.addColorStop(.45,'#62788f'); g.addColorStop(1,'#3e5168'); x.fillStyle=g; x.fill(); x.restore(); };
  const branch=(px,py,a,len,s)=>{ let q=[px,py],an=a; const n=6; x.lineWidth=3*s; x.strokeStyle='#5c7087'; x.lineCap='round';
    for(let i=0;i<n;i++){ const nx=q[0]+Math.cos(an)*len/n, ny=q[1]+Math.sin(an)*len/n; x.beginPath(); x.moveTo(...q); x.lineTo(nx,ny); x.stroke(); q=[nx,ny]; an+=(rnd()-.45)*.28;
      const L=(62+rnd()*26)*s; leaf(...q,an-.75-rnd()*.3,L,rnd()>.45?'#55697f':'#3c4e64'); leaf(...q,an+.75+rnd()*.3,L*.92,rnd()>.45?'#4a5e75':'#374960');
      if(i%2===1){ const o=an+(rnd()>.5?1.5:-1.5), d=30*s; olive(q[0]+Math.cos(o)*d,q[1]+Math.sin(o)*d,19*s,o); if(rnd()>.4) olive(q[0]+Math.cos(o+.9)*d*1.25,q[1]+Math.sin(o+.9)*d*1.25,18*s,o+.6); } }
    leaf(...q,an,74*s,'#5f748b'); };
  const panel=(cx,front)=>{ const pw=470,l=cx-pw/2; x.save(); x.beginPath(); x.rect(l,0,pw,h); x.clip(); const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#141a28'); g.addColorStop(1,'#101622'); x.fillStyle=g; x.fillRect(l,0,pw,h);
    [[-240,90,.35,330],[250,60,2.5,300],[-250,420,-.3,330],[245,500,3.5,320],[-30,460,-.5,230],[-240,760,.5,300],[60,860,1.3,270],[250,800,2.6,300],[-250,1130,-.45,340],[240,1200,3.7,330],[20,1010,2.2,200]].forEach(b=>branch(cx+b[0],b[1],b[2],b[3],1.05)); x.restore();
    x.fillStyle='rgba(16,22,34,.55)'; };
  panel(w/2,true); panel(6,false); panel(w-6,false);
  const cx=w/2; // front
  const shade=(y,ry,rx,k)=>{ x.save(); x.translate(cx,y); x.scale(rx/ry,1); const g=x.createRadialGradient(0,0,0,0,0,ry); g.addColorStop(0,`rgba(16,22,34,${k})`); g.addColorStop(.65,`rgba(16,22,34,${k*.85})`); g.addColorStop(1,'rgba(16,22,34,0)'); x.fillStyle=g; x.fillRect(-ry,-ry,ry*2,ry*2); x.restore(); };
  shade(265,150,250,1); shade(712,95,235,1); shade(1208,60,130,1);
  x.strokeStyle='#c9d3de'; x.lineWidth=3; const L=cx-196,Rr=cx+196,tp=62,bt=1208; x.beginPath(); x.moveTo(cx-92,bt); x.lineTo(L+16,bt); x.quadraticCurveTo(L,bt,L,bt-16); x.lineTo(L,tp+16); x.quadraticCurveTo(L,tp,L+16,tp); x.lineTo(Rr-16,tp); x.quadraticCurveTo(Rr,tp,Rr,tp+16); x.lineTo(Rr,bt-16); x.quadraticCurveTo(Rr,bt,Rr-16,bt); x.lineTo(cx+92,bt); x.stroke();
  x.textAlign='center'; x.fillStyle='#fbfaf6'; x.font='168px "Caveat Brush"'; x.fillText('mesty',cx,300);
  const mw=x.measureText('mesty').width; x.save(); x.translate(cx-mw/2+6,214); x.rotate(-.95); x.fillStyle='#4fae5a'; x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(12,-18,34,-16,46,0); x.bezierCurveTo(32,12,12,12,0,0); x.fill(); x.restore();
  x.fillStyle='#6fbf62'; x.font='34px "Caveat Brush"'; x.fillText('Flavours that mesmerise',cx-4,352);
  x.fillStyle='#fbfaf6'; x.font='600 46px Figtree'; if('letterSpacing' in x) x.letterSpacing='4px'; x.fillText('EXTRA VIRGIN',cx,706); x.fillText('OLIVE OIL',cx,762); if('letterSpacing' in x) x.letterSpacing='0px';
  x.fillRect(cx-150,646,300,3); x.fillRect(cx-150,786,300,3);
  x.font='600 66px Figtree'; x.fillText('1 L',cx-26,1230); x.fillText('\u212e',cx+50,1230);
  for(const sx of [w*.25,w*.75]){ x.fillStyle='#fbfaf6'; x.font='92px "Caveat Brush"'; x.fillText('mesty',sx,300); x.font='600 24px Figtree'; x.fillStyle='#b9c4d1'; x.fillText('EXTRA VIRGIN OLIVE OIL',sx,356); x.fillStyle='#e0a91c'; x.beginPath(); x.moveTo(sx,640); x.bezierCurveTo(sx+3,720,sx+30,745,sx+30,778); x.arc(sx,778,30,0,Math.PI); x.bezierCurveTo(sx-30,745,sx-3,720,sx,640); x.fill(); }
  return c; }

/* ---------- the tin: shape ---------- */
const V=[],I=[]; let vc=0; const push=(p,n,u,pt)=>{ V.push(...p,...n,...u,pt); return vc++; };
const grid=(rows,cols)=>{ const b=vc-rows*cols; for(let i=0;i<rows-1;i++) for(let j=0;j<cols-1;j++){ const a=b+i*cols+j; I.push(a,a+1,a+cols,a+1,a+cols+1,a+cols); } };
{ const W=.25,Dp=.15,r=.075,pts=[]; const corners=[[-W+r,-Dp+r,270,180],[-W+r,Dp-r,180,90],[W-r,Dp-r,90,0],[W-r,-Dp+r,0,-90]]; pts.push([0,-Dp,0,-1]);
  for(const [x,z,a,b] of corners) for(let i=0;i<=12;i++){ const t=(a+(b-a)*i/12)*Math.PI/180; pts.push([x+r*Math.cos(t),z+r*Math.sin(t),Math.cos(t),Math.sin(t)]); } pts.push([0,-Dp,0,-1]);
  let s=0; const len=[0]; for(let i=1;i<pts.length;i++){ s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); len.push(s); } const n=pts.length;
  for(const [y,v] of [[-.475,1],[.475,0]]) pts.forEach((p,i)=>push([p[0],y,p[1]],[p[2],0,p[3]],[len[i]/s,v],0)); grid(2,n);
  for(const y of [-.482,.482]){ const m=11; for(let k=0;k<m;k++){ const a=k/(m-1)*Math.PI*2,c=Math.cos(a),q=Math.sin(a); pts.forEach(p=>push([p[0]+p[2]*(c*.0105-.001),y+q*.0155,p[1]+p[3]*(c*.0105-.001)],[p[2]*c,q,p[3]*c],[0,0],1)); } grid(m,n); }
  for(const [y,up] of [[.474,1],[-.474,-1]]){ for(const k of [0,.5,.93,1]) pts.forEach(p=>push([p[0]*k,y+(k===1?up*.012:0),p[1]*k],[0,up,0],[0,0],1)); grid(4,n); }
  const lathe=(pr,part,cx=.125,cz=0)=>{ const m=40; for(const q of pr) for(let j=0;j<=m;j++){ const a=j/m*Math.PI*2; push([cx+q[0]*Math.cos(a),q[1],cz+q[0]*Math.sin(a)],[q[2]*Math.cos(a),q[3],q[2]*Math.sin(a)],[0,0],part); } grid(pr.length,m+1); };
  lathe([[.078,.474,1,0],[.078,.486,1,0],[.076,.490,.7,.7],[.074,.491,0,1],[.058,.491,0,1],[.056,.489,-.7,.7],[.056,.470,-1,0]],2);
  lathe([[.050,.38,1,0],[.050,.40,1,0],[.044,.43,1,.2],[.040,.483,1,0],[.044,.487,1,0],[.044,.493,1,0],[.040,.496,0,1],[.0,.496,0,1]],3);
  lathe([[.053,.478,1,0],[.054,.500,1,0],[.052,.505,.7,.7],[.049,.506,0,1],[.036,.506,0,1],[.034,.502,0,1],[0,.502,0,1]],4);
  { const m=48,k=10; for(let i=0;i<=m;i++){ const a=i/m*Math.PI*2; for(let j=0;j<=k;j++){ const b=j/k*Math.PI*2,rr=.030+.0052*Math.cos(b); push([.125+rr*Math.cos(a),.5085+.0045*Math.sin(b),rr*Math.sin(a)],[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)],[0,0],5); } } grid(m+1,k+1); }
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
//          t   lat  lon  ln(dist) tilt
const FLY=[[0,38.2,31.5,Math.log(.36),44],[.16,37.6,31.5,Math.log(.42),40],[.5,8,28,Math.log(1.75),6],[.78,-24,29.5,Math.log(.85),22],[1,-30.6,32.2,Math.log(.045),4]];
const NIGHT=[[0,38.6,33,Math.log(.62),24],[.18,38,33,Math.log(.66),22],[.5,6,30,Math.log(2.3),0],[.82,-28.6,27.5,Math.log(.68),24],[1,-29,27,Math.log(.62),26]];

/* ---------- state ---------- */
let W=0,H=0,tall=false,scale=1,quality=small?.8:1, seaK=1; const cap=small?2:1.5;
const size=()=>{ W=innerWidth; H=cv.clientHeight||innerHeight; tall=W/H<.8; scale=Math.min(devicePixelRatio||1,cap)*quality*seaK; const w=Math.round(W*scale),h=Math.round(H*scale); if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;} dirty=true; };
addEventListener('resize',size); size();
const forced=Q.has('f')?+Q.get('f'):null;
let f=forced??0, playing=false, rush=1, land=0, tm=Q.has('f')?20:0, ready=false;
const hero=$('#hero'), origin=$('#origin'), slots=$$('.tin-slot').map(el=>({el,spin:0,vel:0,drag:false}));
const setLanded=()=>root.classList.add('landed');
const play=()=>{ f=0; land=0; rush=1; playing=true; root.classList.remove('landed'); };
$('#skip').onclick=()=>{ rush=7; };
$('#again').onclick=()=>{ scrollTo({top:0,behavior:calm.matches?'auto':'smooth'}); play(); };
if(forced!==null){ ready=true; if(f>=1){land=8;setLanded();} }

/* ---------- drops you can push around ---------- */
const NB=small?9:14, B=[...Array(NB)].map((_,i)=>{ const z=((i*37)%NB)/NB; return {x:0,y:(i*.618)%1.2-.1,vx:0,vy:0,r:(small?.017:.022)+Math.pow(z,2.2)*(small?.040:.074),o:((i*.754)%1),z}; });
const ptr={x:9,y:9,on:false}; addEventListener('pointermove',e=>{ptr.x=(e.clientX-W/2)/H;ptr.y=1-e.clientY/H;ptr.on=true}); addEventListener('pointerleave',()=>ptr.on=false); addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
let lane='edges', lastY=scrollY; const lanes=$$('[data-lane]'); const Sbuf=new Float32Array(56);
function drops(dt,dy){ const a=W/H/2; let best=1e9; for(const l of lanes){ const r=l.getBoundingClientRect(), d=r.top>H*.6?1e8+r.top:r.bottom<H*.4?1e8-r.bottom:0; if(d<best){best=d;lane=l.dataset.lane;} }
  B.forEach((b,i)=>{ let hx; if(tall) hx=(b.o<.5?-1:1)*(a-.004-b.o%.5*.05); else if(lane==='right') hx=mix(a*.16,a*.98,b.o); else if(lane==='left') hx=-mix(a*.16,a*.98,b.o); else hx=(b.o<.5?-1:1)*mix(a*.78,a*1.0,(b.o*2)%1);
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
function ocean(){ const k=ss(.60,.84,f), e=1-Math.pow(1-cl((f-.6)/.26),3), u=use(O), bob=Math.sin(tm*.5)*.03;
  const ro=[mix(-2.2,0,e),mix(10,1.22,e)+bob,mix(9,4.3,e)], to=[0,mix(-1.5,.92,e),0];
  const a=ss(.735,.885,f), t=mix(.25,1.90,a)+Math.sin(tm*.9)*.012, M=[mix(2.7,.60,ss(.70,.87,f)),mix(3.6,1.5,ss(.70,.87,f))+bob*.4,0], fall=cl((f-.875)/.035);
  gl.uniform3fv(u.ro,ro); gl.uniformMatrix3fv(u.B,false,look(ro,to,[0,1,0])); const up=W/H<1.15; gl.uniform1f(u.foc,up?.98:1.36); gl.uniform2f(u.shift,up?-.13:.18,up?.13:.02); gl.uniform1f(u.fog,1-ss(.60,.71,f));
  gl.uniform3fv(u.M,M); gl.uniform1f(u.tilt,f<.70?-1:t); gl.uniform1f(u.pour,ss(.875,.93,f)); gl.uniform1f(u.head,fall>=1?-1:M[1]*(1-fall*fall)); gl.uniform1f(u.oilR,f<.905?-.5:mix(0,.62,ss(.9,1,f))+.78*(1-Math.exp(-land*.11))); gl.uniform1i(u.Q,small||quality<.75?0:1); tri(); }
function deep(depth,line,glow){ const u=use(D); gl.uniform1f(u.depth,depth); gl.uniform1f(u.line,line??0); gl.uniform1f(u.lineOn,line==null?0:1); gl.uniform4fv(u.S,Sbuf); gl.uniform1i(u.N,NB); gl.uniform3f(u.glow,...glow); gl.uniform1f(u.sy,scrollY/H); tri(); }
function tins(vis){ if(!vis.length) return; gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); const u=use(K); gl.uniform1i(u.label,6); gl.uniform1f(u.alpha,1); gl.bindVertexArray(tinV);
  for(const s of vis){ const r=s.r, y=s.yaw+s.spin, x=s.pitch, cy=Math.cos(y),sy=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x);
    gl.uniformMatrix3fv(u.Rm,false,[cy,sx*sy,-cx*sy, 0,cx,sx, sy,-sx*cy,cx*cy]); gl.uniform4f(u.place,(r.left+r.width/2)/W*2-1,1-(r.top+r.height/2)/H*2+Math.sin(tm*.8)*.006,r.height/H*2*.86,0); gl.uniform1f(u.asp,W/H); gl.uniform3fv(u.cap,s.cap); gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_INT,0); }
  gl.disable(gl.DEPTH_TEST); }
const steps=$$('#open li');
function frame(dt){
  const y=scrollY, dy=y-lastY; lastY=y; const hr=hero.getBoundingClientRect(), s=cl(-hr.top/(hr.height-H)), line=mix(-.14,1.42,ss(.10,.98,s)), under=s>=.98||hr.bottom<=0;
  root.style.setProperty('--sink',ss(.02,.30,s)); root.dataset.stage=f<.27?'turkey':f<.42?'between':f<.62?'africa':f<.9?'sea':'pour';
  const k=!under&&f>=.60?(small?.8:.62):1; if(k!==seaK){ seaK=k; acc=cnt=0; size(); }
  root.classList.toggle('deep',under); drops(dt,dy); const max=root.scrollHeight-H, depth=cl((y-hero.offsetHeight+H)/(max-hero.offsetHeight+H)*1.05);
  gl.viewport(0,0,cv.width,cv.height); gl.disable(gl.BLEND);
  if(!under){ if(f<.60) globe(FLY,f/.60,{night:0,prog:ss(.12,.53,f),alpha:1,fog:ss(.50,.60,f),sx:0,sy:tall?.08:0}); else ocean(); }
  const vis=[]; let glow=[0,.5,0];
  for(const o of slots){ const r=o.el.getBoundingClientRect(); if(r.bottom<-80||r.top>H+80) continue; const c=(r.top+r.height/2)/H; o.r=r; o.cap=[0,0,0]; o.pitch=.16+(c-.5)*.30; o.yaw=-.42+(c-.5)*1.5;
    if(o.el.dataset.tin==='open'){ const b=$('#open').getBoundingClientRect(), p=cl(-b.top/(b.height-H)); o.cap=[ss(.06,.30,p),ss(.36,.60,p),ss(.68,.92,p)]; o.pitch=.62; o.yaw=-.35+p*.35; const n=p<.33?0:p<.66?1:2; steps.forEach((l,i)=>l.classList.toggle('on',i===n)); }
    const g=cl(1.25-Math.abs(c-.5)*1.7); if(g>glow[2]) glow=[(r.left+r.width/2-W/2)/H,1-c,g*(tall?.45:1)]; vis.push(o); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(s>.02||under) deep(depth,under?null:line,glow);
  const or=origin.getBoundingClientRect(), oa=ss(H*.75,H*.12,or.top)*ss(H*.30,H*.92,or.bottom);
  if(oa>0){ const p=cl(-or.top/(or.height-H)); globe(NIGHT,p,{night:1,prog:ss(.14,.80,p),alpha:oa,fog:0,sx:tall?0:W/H*.17,sy:tall?.20:0}); origin.dataset.at=p<.46?'a':'b'; }
  tins(vis);
}
/* ---------- loop: only as fast as this device can go ---------- */
let last=0,acc=0,cnt=0,idle=0;
function tick(now){ requestAnimationFrame(tick); const dt=Math.min(.05,(now-last)/1000||.016), raw=now-last; last=now; if(document.hidden) return;
  if(calm.matches){ if(scrollY===lastY&&!dirty) return; dirty=false; frame(0); return; }
  if(forced===null) tm+=dt; else if(Q.has('live')) tm+=dt;
  if(playing){ if(scrollY>60) rush=Math.max(rush,7); f+=dt/12.5*rush; if(f>=1){f=1;playing=false;} if(f>.90) setLanded(); } else if(f>=1) land+=dt;
  for(const o of slots){ if(!o.drag){ o.spin+=o.vel*dt; o.vel*=Math.exp(-1.6*dt); if(Math.abs(o.vel)<.15) o.spin-=Math.atan2(Math.sin(o.spin),Math.cos(o.spin))*Math.min(1,dt*.9); } }
  frame(dt); dirty=false;
  if(raw<200&&forced===null){ acc+=raw; if(++cnt===45){ const m=acc/cnt; acc=cnt=0; if(m>20.5&&quality>.45){quality*=.82;size();idle=0;} else if(m<17.5&&quality<1&&++idle>8){quality=Math.min(1,quality*1.1);size();idle=-20;} } } }
for(const o of slots){ let px=0,pt=0; const el=o.el; el.addEventListener('pointerdown',e=>{o.drag=true;px=e.clientX;pt=e.timeStamp;o.vel=0;el.setPointerCapture(e.pointerId)}); el.addEventListener('pointermove',e=>{ if(!o.drag)return; const d=(e.clientX-px)*.0095,t=Math.max(8,e.timeStamp-pt)/1000; o.spin+=d; dirty=true; if(calm.matches){px=e.clientX;return;} o.vel=mix(o.vel,d/t,.5); px=e.clientX;pt=e.timeStamp; }); const up=()=>o.drag=false; el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
  el.addEventListener('keydown',e=>{ const k={ArrowLeft:-1,ArrowRight:1}[e.key]; if(k){ if(calm.matches){o.spin+=k*.4;dirty=true;} else o.vel+=k*3.5; e.preventDefault(); } }); }
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.add('plain','landed')});
const go=()=>{ if(ready) return; ready=true; root.classList.add('ready'); if(calm.matches||scrollY>80){ f=1; land=9; setLanded(); } else play(); dirty=true; };
Promise.all([tex(0,`world${sfx}.jpg`,true),tex(1,`turkey${sfx}.jpg`),tex(2,`south${sfx}.jpg`),tex(3,'clouds.jpg',true)]).then(()=>{ if(forced===null) go(); root.classList.add('ready'); tex(4,`lights${sfx}.jpg`,true); tex(5,`southlights${sfx}.jpg`); });
setTimeout(()=>{ if(forced===null) go(); },6000);
tex(6,(()=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#141a28';x.fillRect(0,0,2,2);return c})());
Promise.race([Promise.all(['168px "Caveat Brush"','600 46px Figtree','72px "Young Serif"'].map(q=>document.fonts.load(q))),new Promise(r=>setTimeout(r,4000))]).catch(()=>{}).then(()=>tex(6,drawLabel()));
window.mesty={get s(){return {f,quality,w:cv.width,h:cv.height,playing,lane}},frame,set(v){f=v;land=8}};
requestAnimationFrame(tick);
}
/* WhatsApp button: only shows once a number is filled in */
{ const w=document.querySelector('#wa'), n=(w?.dataset.number||'').replace(/\D/g,''); if(n){ w.href='https://wa.me/'+n+'?text='+encodeURIComponent('Hi, I would like to know more about Mesty olive oil.'); w.hidden=false; } }
