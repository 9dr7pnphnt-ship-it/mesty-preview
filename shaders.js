// Every picture that moves on the page is drawn live by these.
export const FULL_VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp int;
out vec4 outC; uniform vec2 R; uniform float T;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 tone(vec3 c){ c*=.92; return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); }
vec3 gam(vec3 c){ return pow(c,vec3(1./2.2)); }
vec3 fogged(vec3 c, vec2 uv, float k){ if(k<=0.) return c;
  float n=fbm(uv*2.2+vec2(0.,T*.5+k*2.))*.75+fbm(uv*5.-T*.3)*.35;
  float a=smoothstep(1.-k*1.25,1.35-k*1.25,n+k*.12); a=mix(a,1.,smoothstep(.8,1.,k));
  return mix(c,mix(vec3(.80,.74,.68),vec3(1.,.95,.88),n),a); }
`;

/* ---------- the Earth ---------- */
export const GLOBE_FS = HEAD + `
uniform vec3 C; uniform mat3 B; uniform float foc,night,prog,alpha,fog; uniform vec2 shift; uniform vec3 sun,PA,PB;
uniform sampler2D world,turkey,south,clouds,lights,southlights;
const float PI=3.14159265;
float inbox(vec2 q){ vec2 e=min(q,1.-q)*12.; return clamp(min(e.x,e.y),0.,1.); }
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y-shift;
  vec3 rd=normalize(B*vec3(uv,foc));
  float b=dot(C,rd), c=dot(C,C)-1., h=b*b-c;
  vec3 col=vec3(0.);
  vec2 sp=vec2(atan(rd.z,rd.x),asin(clamp(rd.y,-1.,1.)))*90.; vec2 id=floor(sp);
  float st=hash(id); vec2 off=fract(sp)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.6;
  col+=vec3(.9,.93,1.)*smoothstep(.975,1.,st)*smoothstep(.09,.0,length(off))*.7;
  vec3 near=C-rd*min(b,0.); float alt=length(near)-1.;
  float lit=mix(clamp(dot(normalize(near),sun)*.8+.35,0.,1.),.35,night);
  vec3 air=mix(vec3(.30,.55,.95),vec3(.42,.36,.34),night);
  if(h<0.||b>0.) col+=air*lit*(exp(-max(alt,0.)*38.)*.85+exp(-max(alt,0.)*9.)*.13);
  else {
    float t=-b-sqrt(h); vec3 p=C+rd*t;
    float lon=atan(-p.z,p.x)*180./PI, lat=asin(clamp(p.y,-1.,1.))*180./PI;
    vec2 w=vec2((lon+180.)/360.,(90.-lat)/180.), q1=vec2((lon-18.)/32.,(46.-lat)/16.), q2=vec2((lon-8.)/48.,(-12.-lat)/30.);
    vec3 d=texture(world,w).rgb, d1=texture(turkey,q1).rgb, d2=texture(south,q2).rgb;
    float k1=inbox(q1),k2=inbox(q2); d=mix(d,d1,k1); d=mix(d,d2,k2);
    float sea=smoothstep(.0,.045,d.b-max(d.r,d.g))*(1.-smoothstep(.22,.4,d.g)); sea=max(sea,1.-smoothstep(.055,.115,max(d.r,d.g)));
    d=pow(d,vec3(2.0));
    float cl=texture(clouds,w).r, sh=texture(clouds,w+vec2(-.0018,.0012)).r;
    float nl=dot(p,sun), day=clamp(nl*1.25+.12,0.,1.);
    vec3 V=-rd, H=normalize(V+sun); float fr=pow(1.-max(dot(p,V),0.),4.);
    vec3 seaC=mix(vec3(.012,.045,.085),vec3(.03,.10,.15),fbm(w*70.)*.8);
    seaC+=vec3(1.,.78,.48)*pow(max(dot(p,H),0.),60.)*.55;
    vec3 g=mix(d*1.75,seaC,sea)*day*(1.-sh*.35);
    g=mix(g,vec3(.95)*day,smoothstep(.25,.95,cl)*.72);
    float L=pow(texture(lights,w).r,1.9)*.75; L=mix(L,texture(southlights,q2).r,k2);
    vec3 ng=mix(d*vec3(.13,.14,.18),vec3(.004,.010,.018),sea)+mix(vec3(1.,.42,.09),vec3(1.,.80,.45),L)*pow(L,1.45)*2.6;
    g=mix(g,ng,night);
    // the oil's road
    vec3 n=normalize(cross(PA,PB)); float full=acos(clamp(dot(PA,PB),-1.,1.));
    float dd=abs(dot(p,n)); float along=atan(dot(cross(PA,p),n),dot(PA,p))/full;
    float dist=length(C-p), px=mix(.0022,.0013,night)*dist;
    float seg=step(0.,along)*step(along,prog);
    float tail=mix(.45,1.,smoothstep(prog-.5,prog,along));
    float ln=smoothstep(px*2.,px*.8,dd)*seg*tail, gl=exp(-dd/(px*5.))*seg*tail*.4;
    vec3 gold=vec3(1.,.66,.10);
    g=mix(g,gold*1.15,ln*.95)+gold*gl;
    vec3 hp=normalize(PA*sin((1.-prog)*full)+PB*sin(prog*full)); float hd=length(p-hp);
    float onp=smoothstep(0.,.02,prog);
    g=mix(g,vec3(1.,.85,.42)*1.6,smoothstep(px*6.,px*4.5,hd)*onp)+gold*exp(-hd/(px*9.))*onp*.8;
    float pa=length(p-PA); g=mix(g,vec3(1.,.9,.6),smoothstep(px*4.4,px*3.2,pa));
    g+=air*fr*lit*mix(1.15,.55,night);
    col=g;
  }
  col=fogged(gam(tone(col*1.15)),uv,fog);
  if(night>.5){ vec2 q=gl_FragCoord.xy/R; float k=R.x>R.y*.8?smoothstep(.55,.08,q.x):1.; col*=1.-.72*k*smoothstep(.72,.35,q.y); }
  outC=vec4(col*alpha,alpha);
}`;

/* ---------- the sea, the bottle and the pour ---------- */
export const OCEAN_FS = HEAD + `
uniform vec3 ro; uniform mat3 B; uniform float foc,fog,oilR,pour,tilt,head; uniform vec2 shift; uniform vec3 M; uniform int Q;
const vec3 SUN=normalize(vec3(-.11,.17,-1.));
const float A=.24;
vec3 sky(vec3 d){ float y=max(d.y,0.); float s=max(dot(d,SUN),0.);
  vec3 c=mix(vec3(.98,.60,.30),vec3(.34,.38,.46),smoothstep(0.,.28,y)); c=mix(c,vec3(.075,.13,.22),smoothstep(.18,.85,y));
  float cl=fbm(d.xz/(d.y+.16)*.9+vec2(T*.012,2.)); c=mix(c,mix(vec3(.55,.44,.42),vec3(1.,.74,.48),s*s),smoothstep(.48,.85,cl)*smoothstep(.02,.22,y)*.6);
  c=pow(c,vec3(2.1))*.78; return c+vec3(1.,.42,.12)*pow(s,9.)*.38+vec3(1.,.74,.42)*pow(s,1900.)*7.; }
float waves(vec2 p,int it){ float s=0.,w=1.,sw=0.,f=1.05,sp=1.1,a=.4; p+=3.;
  for(int i=0;i<it;i++){ vec2 d=vec2(sin(a),cos(a)); float x=dot(d,p)*f+T*sp; float e=exp(sin(x)-1.);
    p-=d*e*cos(x)*w*.30; s+=e*w; sw+=w; w*=.80; f*=1.19; sp*=1.07; a+=2.399; } return s/sw; }
float oilM(vec2 p){ float r=length(p), a=atan(p.y,p.x);
  float n=.13*sin(a*3.+1.+T*.12)+.08*sin(a*5.-2.-T*.1)+.22*(noise(p*2.1+T*.05)-.5); return oilR-r*(1.+n); }
float surf(vec2 p,int it,float o){ float w=(waves(p*.95,it)-.42)*A; float r=length(p);
  w*=mix(1.,.42,o); return w+pour*sin(r*21.-T*8.)*exp(-r*2.4)*.022; }
/* bottle */
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float rb(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float bottle(vec3 p){ p-=M; p.xy=rot(tilt)*p.xy; p.y+=1.46; vec2 q=vec2(length(p.xz),p.y);
  float b=rb(q-vec2(0.,.45),vec2(.245,.45),.06), n=rb(q-vec2(0.,1.13),vec2(.070,.34),.02);
  return min(smin(b,n,.34),rb(q-vec2(0.,1.42),vec2(.092,.04),.018)); }
float localY(vec3 p){ p-=M; p.xy=rot(tilt)*p.xy; return p.y+1.46; }
float liquid(vec3 p){ if(pour<=0.) return 9.;
  float s=sqrt(max(M.y-p.y,0.)), cx=M.x*(1.-s/sqrt(M.y));
  float r=mix(.055,.021,smoothstep(0.,1.1,s))*(1.+.13*sin(p.y*13.+T*13.)*smoothstep(.2,1.,s));
  float d=max((length(vec2(p.x-cx,p.z))-r)*.7,max(p.y-M.y-.01,head-p.y));
  if(head<=.02) for(int i=0;i<5;i++){ float f=float(i), ph=fract(T*1.15+f*.37), a=f*2.4+floor(T*1.15+f*.37)*1.7;
    vec3 c=vec3(cos(a)*ph*.42,(ph-ph*ph)*1.25,sin(a)*ph*.42); d=min(d,length(p-c)-.030*(1.-ph*.6)); }
  return d; }
vec3 oilC(float th){ return mix(vec3(.98,.52,.030),vec3(.40,.135,.003),clamp(th,0.,1.)); }
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y; vec2 v=uv-shift;
  vec3 rd=normalize(B*vec3(v,foc)); vec3 col=sky(rd); float tw=1e5;
  if(rd.y<-.002){
    float t0=(A*.62-ro.y)/rd.y, t1=(-A*.45-ro.y)/rd.y, t=max(t0,0.); int n=Q>0?26:15;
    for(int i=0;i<n;i++){ vec3 p=ro+rd*t; float o=smoothstep(0.,.12,oilM(p.xz)); float d=p.y-surf(p.xz,8,o); if(d<.003*t*.4) break; t+=max(d*.75,.004); if(t>t1){t=t1;break;} }
    tw=t; vec3 p=ro+rd*t; float om=oilM(p.xz), o=smoothstep(-.01,.05,om), oo=smoothstep(0.,.12,om);
    float e=max(.004,.0016*t); int k=Q>0?24:14;
    float h0=surf(p.xz,k,oo),hx=surf(p.xz+vec2(e,0.),k,oo),hz=surf(p.xz+vec2(0.,e),k,oo);
    vec3 N=normalize(vec3(h0-hx,e,h0-hz)); N=normalize(mix(N,vec3(0.,1.,0.),clamp(t*.018,0.,.85)));
    vec3 No=normalize(mix(N,vec3(0.,1.,0.),.55)+vec3(-p.x,0.,-p.z)*.16*smoothstep(.16,.0,om)/max(length(p.xz),.2));
    float F=.03+.97*pow(1.-max(dot(N,-rd),0.),5.);
    vec3 rf=reflect(rd,N); rf.y=abs(rf.y);
    vec3 sea=vec3(.010,.050,.066)+vec3(.02,.12,.12)*smoothstep(-.12,.14,p.y)*.55+vec3(.25,.15,.05)*pow(max(dot(rd,SUN),0.),4.)*.12;
    sea+=sky(rf)*F;
    // light spilling off the oil on to the water round it
    sea+=vec3(.9,.5,.06)*exp(-max(-om,0.)*3.2)*.07*step(.01,oilR);
    float Fo=.045+.95*pow(1.-max(dot(No,-rd),0.),5.); vec3 ro2=reflect(rd,No); ro2.y=abs(ro2.y);
    float th=smoothstep(0.,1.1,om)*.75+noise(p.xz*3.+T*.1)*.22;
    vec3 oil=oilC(th)*(.40+.55*pow(max(dot(refract(rd,No,.68),normalize(vec3(-.3,-.6,-.8))),0.),2.))+sky(ro2)*Fo*.95;
    oil+=vec3(1.,.60,.15)*smoothstep(.09,.02,om)*.22;
    vec3 film=.5+.5*cos(6.283*(om*3.4+vec3(0.,.33,.67))); sea+=film*exp(-max(-om,0.)*14.)*.06*step(.01,oilR);
    col=mix(sea,oil,o);
    col=mix(col,sky(normalize(vec3(rd.x,.015,rd.z))),1.-exp(-max(t-6.,0.)*.035));
  }
  // bottle and stream, only near where they are
  vec3 cc=vec3(M.x*.5+.5,1.25,0.); float bb=dot(cc-ro,rd); float cl=length(cc-ro-rd*bb);
  if(cl<2.1 && tilt>-.5){
    float t=max(bb-2.1,.05), tm=min(bb+2.1,tw); float hit=0.; float db,dl;
    for(int i=0;i<(Q>0?88:60);i++){ vec3 p=ro+rd*t; db=bottle(p); dl=liquid(p); float d=min(db,dl); if(d<.0012*t){hit=db<dl?1.:2.;break;} t+=d*.92; if(t>tm)break; }
    if(hit>0.){
      vec3 p=ro+rd*t; vec2 e=vec2(.0025,0.);
      vec3 N= hit<1.5 ? normalize(vec3(bottle(p+e.xyy)-bottle(p-e.xyy),bottle(p+e.yxy)-bottle(p-e.yxy),bottle(p+e.yyx)-bottle(p-e.yyx)))
                      : normalize(vec3(liquid(p+e.xyy)-liquid(p-e.xyy),liquid(p+e.yxy)-liquid(p-e.yxy),liquid(p+e.yyx)-liquid(p-e.yyx)));
      float F=.04+.96*pow(1.-max(dot(N,-rd),0.),5.); vec3 rf=reflect(rd,N); vec3 spec=sky(vec3(rf.x,abs(rf.y),rf.z))*F;
      spec+=vec3(1.,.93,.82)*pow(max(dot(rf,normalize(vec3(.55,.75,.6))),0.),90.)*1.6;
      if(hit<1.5){
        float lv=M.y+mix(-.62,.40,smoothstep(.9,1.75,tilt)); vec3 rr=refract(rd,N,.75); float s=.03, inside=0.;
        for(int i=0;i<18;i++){ vec3 q=p+rr*s; float d=-bottle(q); if(d<.002)break; float st=max(d*.9,.012); if(q.y<lv) inside+=st; s+=st; }
        vec3 q=p+rr*s; vec3 bd=normalize(mix(rd,rr,.6)); vec3 back=bd.y>0.?sky(bd):mix(vec3(.05,.10,.11),sky(vec3(bd.x,-bd.y,bd.z))*.6,.5);
        vec3 ab=exp(-inside*vec3(.30,1.55,9.)); vec3 gl=back*vec3(.90,.95,.93)*.92;
        col=gl*ab+step(.01,inside)*vec3(.62,.27,.008)*(1.-exp(-inside*3.))*.60;
        float line=smoothstep(.012,.0,abs(p.y-lv))*step(.01,inside); col+=line*vec3(.9,.7,.3)*.5;
        float ly=localY(p); if(ly>1.375) col=mix(col,vec3(.02,.10,.055)+spec*.6,.92);
        col=mix(col,col*.35,pow(1.-abs(dot(N,-rd)),3.)*.75); col+=spec;
      } else {
        float f=max(dot(N,-rd),0.); vec3 rr=refract(rd,N,.68); vec3 bk=sky(vec3(rr.x,abs(rr.y),rr.z));
        col=mix(oilC(.85),oilC(.0)*1.25,smoothstep(.1,.95,f))*(.42+bk*.75)+spec;
      }
    }
  }
  col=fogged(gam(tone(col*1.12)),uv,fog);
  outC=vec4(col,1.);
}`;

/* ---------- under the surface: the page's background, and the oil line you sink through ---------- */
export const DEEP_FS = HEAD + `
uniform float depth,line,lineOn; uniform vec4 S[14]; uniform int N; uniform vec3 glow; uniform float sy;
float asp;
vec3 bg(vec2 p){ // p: x centred, y 0..1 up
  float d=clamp(depth+(1.-p.y)*.16,0.,1.);
  vec3 c=mix(vec3(.028,.115,.125),vec3(.016,.044,.066),smoothstep(0.,.35,d)); c*=.80; c=mix(c,vec3(.0095,.0145,.024),smoothstep(.25,.9,d));
  float up=1.-smoothstep(0.,.42,depth);
  float a=(p.x+.25)/(1.75-p.y); float ray=fbm(vec2(a*5.5+T*.05,T*.07))*fbm(vec2(a*13.-T*.04,3.));
  c+=vec3(.95,.68,.26)*pow(ray,1.6)*.62*up*smoothstep(-.1,1.2,p.y);
  vec2 q=mod((p+vec2(0.,-sy*.8))*vec2(5.2,6.6),6.2832)-250., i=q; float k=1.;
  for(int n=0;n<4;n++){ float t=T*.55*(1.-3.5/float(n+1)); i=q+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); k+=1./length(vec2(q.x/(sin(i.x+t)/.005),q.y/(cos(i.y+t)/.005))); }
  k=1.17-pow(k*.25,1.4); c+=vec3(.42,.62,.50)*min(pow(abs(k),8.),1.2)*mix(.012,.16,up*up);
  c+=vec3(.80,.47,.09)*exp(-dot(p-glow.xy,p-glow.xy)*5.5)*glow.z*.30;
  return c; }
float field(vec2 p,out float r){ float d=9.; r=.05; float W=0.,Z=0.;
  for(int i=0;i<N;i++){ vec4 s=S[i]; vec2 v=p-s.xy; v.y*=1.-.05*sin(T*1.3+float(i)*2.); float l=length(v)-s.z*(1.+.05*sin(atan(v.y,v.x)*2.+T+float(i)));
    float w=exp(-max(l,0.)*30.); W+=w; Z+=w*s.z; float k=.075,h=max(k-abs(d-l),0.)/k; d=min(d,l)-h*h*k*.25; }
  r=max(Z/max(W,1e-4),.012); return d; }
void main(){
  asp=R.x/R.y; vec2 p=vec2((gl_FragCoord.x-.5*R.x)/R.y,gl_FragCoord.y/R.y);
  vec3 c=bg(p); float r; float px=1.5/R.y; float d=field(p,r);
  if(d<px){
    vec2 e=vec2(.003,0.); float r2; vec2 g=vec2(field(p+e.xy,r2)-d,field(p+e.yx,r2)-d)/e.x;
    float in_=clamp(-d/r,0.,1.), z=sqrt(max(1.-(1.-in_)*(1.-in_),0.)); vec3 n=normalize(vec3(g*(1.-in_),z+.02));
    vec3 b=bg(p-n.xy*r*1.5); float low=smoothstep(-.35,.95,dot(n.xy,normalize(vec2(.45,-.9))));
    vec3 o=mix(vec3(.27,.095,.003),vec3(1.,.50,.03),low*.85+.10)*(.52+.45*low)+b*vec3(1.4,.9,.2);
    o+=vec3(1.,.82,.35)*pow(low,3.)*.38;
    float fr=pow(1.-n.z,3.); o=mix(o,o*.32,fr*.75); o+=vec3(1.,.78,.4)*pow(fr,3.)*.45;
    vec3 rf=reflect(vec3(0.,0.,-1.),n); vec2 q=(rf.xy-vec2(-.55,.62))*mat2(.9,.42,-.42,.9);
    o+=vec3(1.,.97,.9)*smoothstep(.20,.13,abs(q.x))*smoothstep(.27,.19,abs(q.y))*.85;
    o+=vec3(1.,.9,.7)*smoothstep(.10,.03,length(rf.xy-vec2(.62,-.60)))*.5;
    c=mix(c,o,smoothstep(px,-px,d));
  }
  c=gam(tone(c*1.1)); float al=1.;
  if(lineOn>.5){
    float x=p.x; float L=line+.030*sin(x*3.1+T*1.1)+.016*sin(x*7.3-T*1.7)+.010*sin(x*15.+T*2.3);
    float th=.17+.07*noise(vec2(x*2.4+3.,T*.25))+.10*pow(noise(vec2(x*5.+9.,T*.18)),3.);
    float y=L-p.y; al=smoothstep(0.,px*1.5,y);
    float u=y/th;
    if(u<1.03){
      vec2 q=vec2(x*2.6+.5*sin(u*3.+T),u*1.4-T*.12); float m=fbm(q*1.6), m2=fbm(q*4.+m*2.);
      vec3 o=mix(vec3(.98,.50,.035),vec3(.36,.115,.003),smoothstep(0.,1.,u*.75+m*.4))*(.45+.75*m2);
      o+=vec3(1.,.93,.7)*smoothstep(.055,.0,abs(u-.045))*.7+vec3(1.,.70,.22)*pow(m2,6.)*1.6;
      o*=1.-.55*smoothstep(.82,1.,u); o+=vec3(1.,.7,.2)*smoothstep(.05,.0,abs(u-.94))*.35;
      c=mix(c,gam(tone(o*1.1)),smoothstep(1.02,.99,u));
    } else c+=vec3(.55,.33,.05)*exp(-(u-1.)*2.2)*.5;
  }
  c+=(hash(gl_FragCoord.xy+T)-.5)*.012;
  outC=vec4(c*al,al);
}`;

/* ---------- the tin ---------- */
export const TIN_VS = `#version 300 es
in vec3 p; in vec3 n; in vec2 uv; in float part;
uniform mat3 Rm; uniform vec4 place; uniform float asp; uniform vec3 cap; // place: ndc x,y, height in ndc, unused
out vec3 vn,vp; out vec2 vuv; flat out float vpart;
void main(){ vec3 q=p, m=n; vec2 cc=vec2(.125,0.);
  if(part>2.5){ q.y+=cap.y*.105; }
  if(part>3.5){ q.y+=cap.z*.17; q.x+=cap.z*.10; float a=-cap.z*.7; vec2 o=vec2(cc.x+cap.z*.10,.54+cap.y*.105+cap.z*.17); vec2 v=q.xy-o; float c=cos(a),s=sin(a); q.xy=o+vec2(c*v.x-s*v.y,s*v.x+c*v.y); m.xy=vec2(c*m.x-s*m.y,s*m.x+c*m.y); }
  if(part>4.5){ vec2 o=vec2(cc.x-.034,.545); float a=cap.x*1.15; vec2 v=p.xy-o; float c=cos(a),s=sin(a); vec2 w=o+vec2(c*v.x-s*v.y,s*v.x+c*v.y); q.xy+=w-p.xy; }
  q=Rm*q; vn=Rm*m; vp=q; vuv=uv; vpart=part; float D=4.2, w=1.-q.z/D;
  gl_Position=vec4(q.x*place.z/asp+place.x*w,q.y*place.z+place.y*w,-q.z*.2*w,w); }`;
export const TIN_FS = `#version 300 es
precision highp float; in vec3 vn,vp; in vec2 vuv; flat in float vpart; out vec4 o; uniform sampler2D label; uniform float T,alpha;
float box(float v,float a,float b,float s){ return smoothstep(a-s,a+s,v)*smoothstep(b+s,b-s,v); }
vec3 env(vec3 d,float s){ vec3 c=mix(vec3(.018,.022,.030),vec3(.10,.115,.14),smoothstep(-.6,1.,d.y));
  c+=vec3(1.,.97,.92)*box(d.x,-.86,-.52,s)*box(d.y,-.75,.85,s+.1)*1.9*step(-.4,d.z);
  c+=vec3(.80,.90,1.)*box(d.x,.70,.90,s)*box(d.y,-.5,.9,s+.1)*1.5;
  c+=vec3(1.,.95,.88)*smoothstep(.62-s,.95+s,d.y)*1.25;
  c+=vec3(1.,.58,.10)*smoothstep(-.35+s,-1.,d.y)*.75; return c; }
void main(){ vec3 n=normalize(vn), v=normalize(vec3(0.,0.,4.2)-vp); if(dot(n,v)<0.) n=-n; vec3 r=reflect(-v,n);
  float F=pow(1.-max(dot(n,v),0.),5.); vec3 c;
  if(vpart<.5){ vec3 a=pow(texture(label,vuv).rgb,vec3(2.2)); a*=mix(.62,1.,smoothstep(.02,.3,a.g));
    float d=max(dot(n,normalize(vec3(-.5,.45,.8))),0.)*.95+max(dot(n,normalize(vec3(.95,.1,.35))),0.)*.45+.22;
    c=a*d*1.55+env(r,.20)*(.016+.40*F); }
  else if(vpart<1.5){ c=env(r,.08)*vec3(.80,.79,.75)*.85+.03; }
  else { vec3 a=vec3(.012,.115,.060); float d=max(dot(n,normalize(vec3(-.4,.8,.6))),0.)*1.1+.28; c=a*d*1.5+env(r,.12)*(.055+.5*F); if(vpart>2.5&&vpart<3.5) c*=.9; }
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*alpha,alpha); }`;
