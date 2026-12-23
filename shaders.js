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
  vec3 air=mix(vec3(.30,.55,.95),vec3(.98,.44,.15),night);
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
    float dusk=smoothstep(-.25,.95,nl); vec3 ng=mix(d*mix(vec3(.10,.085,.10),vec3(.95,.52,.24),dusk*.62),mix(vec3(.004,.012,.016),vec3(.10,.048,.018),dusk*dusk*.42),sea)*(1.-sh*.4)+vec3(.85,.42,.18)*smoothstep(.3,.95,cl)*dusk*.20+vec3(1.,.50,.16)*sea*pow(max(dot(p,H),0.),28.)*.34+mix(vec3(1.,.42,.09),vec3(1.,.80,.45),L)*pow(L,1.45)*2.6;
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
    g+=air*fr*lit*mix(1.15,1.05,night);
    col=g;
  }
  col=fogged(gam(tone(col*1.15)),uv,fog);
  if(night>.5){ vec2 q=gl_FragCoord.xy/R; float k=R.x>R.y*.8?smoothstep(.55,.08,q.x):1.; col*=1.-.72*k*smoothstep(.72,.35,q.y); }
  outC=vec4(col*alpha,alpha);
}`;

/* ---------- the deep oil and its drops ---------- */
export const DEEP_FS = HEAD + `
uniform float depth,line,lineOn; uniform vec4 S[14]; uniform int N; uniform vec3 glow; uniform float sy;
float asp;
vec3 bg(vec2 p){ // p: x centred, y 0..1 up
  float d=clamp(depth+(1.-p.y)*.16,0.,1.);
  vec3 c=mix(vec3(.135,.205,.026),vec3(.070,.118,.018),smoothstep(0.,.35,d)); c*=.80; c=mix(c,vec3(.036,.064,.011),smoothstep(.25,.9,d));
  float up=1.-smoothstep(0.,.42,depth);
  float a=(p.x+.25)/(1.75-p.y); float ray=fbm(vec2(a*5.5+T*.05,T*.07))*fbm(vec2(a*13.-T*.04,3.));
  c+=vec3(.95,.68,.26)*pow(ray,1.6)*.62*up*smoothstep(-.1,1.2,p.y);
  vec2 q=mod((p+vec2(0.,-sy*.8))*vec2(5.2,6.6),6.2832)-250., i=q; float k=1.;
  for(int n=0;n<4;n++){ float t=T*.55*(1.-3.5/float(n+1)); i=q+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); k+=1./length(vec2(q.x/(sin(i.x+t)/.005),q.y/(cos(i.y+t)/.005))); }
  k=1.17-pow(k*.25,1.4); c+=vec3(.60,.72,.16)*min(pow(abs(k),8.),1.2)*mix(.012,.16,up*up);
  c+=vec3(.80,.47,.09)*exp(-dot(p-glow.xy,p-glow.xy)*5.5)*glow.z*.30;
  return c; }
float GL; // how much of this drop is clear liquid glass: every third one
float field(vec2 p,out float r){ float d=9.; r=.05; float W=0.,Z=0.,Y=0.;
  for(int i=0;i<N;i++){ vec4 s=S[i]; vec2 v=p-s.xy; v.y*=1.-.05*sin(T*1.3+float(i)*2.); float l=length(v)-s.z*(1.+.05*sin(atan(v.y,v.x)*2.+T+float(i)));
    float w=exp(-max(l,0.)*30.); W+=w; Z+=w*s.z; Y+=w*(i%3==1?1.:0.); float k=.075,h=max(k-abs(d-l),0.)/k; d=min(d,l)-h*h*k*.25; }
  r=max(Z/max(W,1e-4),.012); GL=Y/max(W,1e-4); return d; }
void main(){
  asp=R.x/R.y; vec2 p=vec2((gl_FragCoord.x-.5*R.x)/R.y,gl_FragCoord.y/R.y);
  vec3 c=bg(p); float r; float px=1.5/R.y; float d=field(p,r); float gls=smoothstep(.25,.75,GL);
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
    if(gls>.01){ // clear glass: bends what is behind it, splits the colour at the edge, light gathers at the bottom
      float e2=1.-in_, bend=r*(.35+2.1*e2*e2*e2); vec3 g1=bg(p-n.xy*bend), g2=bg(p-n.xy*bend*1.16-vec2(0.,.004)); vec3 lq=vec3(g2.r,g1.g,g1.b*.8+g2.b*.2)*1.55+vec3(.10,.085,.022);
      lq+=vec3(1.,.80,.30)*pow(low,2.5)*(.16+.30*e2); lq*=1.-.42*smoothstep(.55,.95,e2)*(1.-low);
      float rim=smoothstep(.86,.97,e2)*(1.-smoothstep(.985,1.,e2)); lq+=vec3(1.,.98,.86)*rim*(.22+.75*pow(abs(dot(normalize(n.xy+1e-4),normalize(vec2(-.6,.8)))),3.));
      lq+=vec3(1.,.99,.95)*smoothstep(.20,.10,abs(q.x))*smoothstep(.27,.15,abs(q.y))*.80+vec3(1.,.95,.8)*smoothstep(.12,.02,length(rf.xy-vec2(.62,-.60)))*.55;
      o=mix(o,lq,gls); }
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
void main(){ vec3 q=p, m=n; vec2 cc=vec2(.19,0.);
  if(part>2.5){ q.y+=cap.y*.105; }
  if(part>3.5){ q.y+=cap.z*.17; q.x+=cap.z*.10; float a=-cap.z*.7; vec2 o=vec2(cc.x+cap.z*.10,.54+cap.y*.105+cap.z*.17); vec2 v=q.xy-o; float c=cos(a),s=sin(a); q.xy=o+vec2(c*v.x-s*v.y,s*v.x+c*v.y); m.xy=vec2(c*m.x-s*m.y,s*m.x+c*m.y); }
  if(part>4.5){ vec2 o=vec2(cc.x-.048,.545); float a=cap.x*1.15; vec2 v=p.xy-o; float c=cos(a),s=sin(a); vec2 w=o+vec2(c*v.x-s*v.y,s*v.x+c*v.y); q.xy+=w-p.xy; }
  if(part>3.5) q=mix(q,vec3(cc.x+.12,.95,0.),place.w); // the cap goes away while pouring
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
  if(vpart<.5){ vec3 a=pow(texture(label,vuv).rgb,vec3(2.2)); 
    float d=max(dot(n,normalize(vec3(-.5,.45,.8))),0.)*.95+max(dot(n,normalize(vec3(.95,.1,.35))),0.)*.45+.22;
    c=a*d*1.55+env(r,.20)*(.016+.40*F); }
  else if(vpart<1.1){ c=env(r,.10)*vec3(.88,.89,.91)*.95+vec3(.055,.056,.06); }
  else if(vpart<1.5){ c=env(r,.32)*vec3(.80,.78,.68)*.8+vec3(.085,.083,.070); }
  else { vec3 a=vec3(.017,.062,.038); float d=max(dot(n,normalize(vec3(-.4,.8,.6))),0.)*1.1+.28; c=a*d*1.5+env(r,.12)*(.055+.5*F); if(vpart>2.5&&vpart<3.5) c*=.9; }
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*alpha,alpha); }`;

/* ---------- oil leaving the tin ---------- */
export const OIL_VS = `#version 300 es
in vec3 p; in vec2 n; uniform vec4 place; uniform float asp; out vec2 q2;
void main(){ q2=n; float w=1.-p.z/4.2; gl_Position=vec4(p.x*place.z/asp+place.x*w,p.y*place.z+place.y*w,-p.z*.2*w,w); }`;
export const OIL_FS = `#version 300 es
precision highp float; in vec2 q2; out vec4 o;
void main(){ float r=length(q2), a=1.-smoothstep(1.-fwidth(r)*1.6,1.,r); if(a<=.003) discard; r=min(r,1.);
  vec3 n=vec3(q2,sqrt(1.-r*r)); float thick=n.z;
  vec3 c=mix(vec3(.36,.22,.008),vec3(.93,.62,.05),smoothstep(-.75,.8,n.x*.8-n.y*.25)); // light bends through to the far side
  c=mix(c,vec3(.30,.19,.01),smoothstep(.72,1.,r)*.75); c+=vec3(.55,.42,.05)*smoothstep(.35,.95,thick)*.35;
  float fw=min(fwidth(q2.x)+fwidth(q2.y),1.2), dim=1./(1.+fw*3.); // thin oil: a softer, wider shine, so it never looks beaded
  float s1=smoothstep(.17+fw,.04,abs(n.x+.46))*smoothstep(-.7,.1,n.z)*dim, s2=smoothstep(.09+fw,.02,abs(n.x-.68))*dim;
  c+=vec3(1.,.96,.82)*s1*.95+vec3(1.,.90,.55)*s2*.45;
  o=vec4(pow(clamp(c,0.,1.),vec3(1./1.6))*a,a)*mix(.97,.80,smoothstep(.5,1.,thick)); }`;
