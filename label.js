// Mesty's black tin label, traced from the client's own photos (source/label-v2). Wraps the whole tin:
// front in the middle, a narrow side at each quarter, and the front again on the back.
import { ART } from './label-art.js?v=6';
export const LABEL_W=2048, LABEL_H=1056;
export const labelFonts=['500 30px "Barlow Semi Condensed"','600 30px "Barlow Semi Condensed"','500 60px "Fira Sans Condensed"'];
const bits=(d,x0,y0,x1,y1)=>d.split('M').filter(s=>{ const [a,b]=s.split(/[ Q]/).map(Number); return s&&a>x0&&a<x1&&b>y0&&b<y1; }).map(s=>'M'+s).join('');
export function drawLabel(k=1){
  const w=LABEL_W,h=LABEL_H,c=document.createElement('canvas'); c.width=w*k; c.height=h*k; const x=c.getContext('2d'); x.scale(k,k);
  const P={}; for(const n in ART) if(typeof ART[n]==='string') P[n]=new Path2D(ART[n]);
  const WHITE='#f6f5f1',GREEN='#a9ab55',LEAF='#35363b',DOT='#5a4f47';
  x.fillStyle='#0c0c0d'; x.fillRect(0,0,w,h);
  const put=(p,fill)=>{ x.fillStyle=fill; x.fill(p,'evenodd'); };
  const at=(tx,ty,s,f,sy=s)=>{ x.save(); x.translate(tx,ty); x.scale(s,sy); f(); x.restore(); };
  const logo=()=>{ put(P.logo,WHITE); put(P.leaf,GREEN); x.fillStyle=GREEN; x.textAlign='left'; x.font=labelFonts[2]; const t='flavours that mesmerise',f=778/x.measureText(t).width; at(0,456,f,()=>x.fillText(t,0,0)); };
  const front=cx=>at(cx,0,1,()=>{
    put(P.branches,LEAF); put(P.dots,DOT);
    // a thin dark edge keeps the lettering clear of the branches
    x.strokeStyle='#0c0c0d'; x.lineJoin='round'; x.lineWidth=7; x.stroke(P.quote); x.stroke(P.arc);
    at(-130.1,111.7,.2675,()=>{ x.lineWidth=26; x.stroke(P.logo); logo(); });
    put(P.quote,WHITE); put(P.arc,WHITE); put(P.litre,WHITE);
    let g=x.createLinearGradient(-31,0,28,0); g.addColorStop(0,'#c9a21a'); g.addColorStop(.3,'#f3e27a'); g.addColorStop(.6,'#e8c81e'); g.addColorStop(1,'#b98d0c'); put(P.drop,g);
    x.save(); x.clip(P.drop); g=x.createRadialGradient(-13,798,1,-13,798,27); g.addColorStop(0,'rgba(255,253,232,.95)'); g.addColorStop(1,'rgba(255,250,210,0)'); x.fillStyle=g; x.fillRect(-40,740,80,120);
    g=x.createRadialGradient(17,812,1,17,812,13); g.addColorStop(0,'rgba(255,252,220,.8)'); g.addColorStop(1,'rgba(255,250,210,0)'); x.fillStyle=g; x.fillRect(-40,740,80,120);
    g=x.createLinearGradient(-6,0,4,0); g.addColorStop(0,'rgba(255,252,225,0)'); g.addColorStop(.45,'rgba(255,252,225,.75)'); g.addColorStop(1,'rgba(255,252,225,0)'); x.fillStyle=g; x.fillRect(-6,680,10,90); x.restore();
  });
  const sprig=(cx,cy,s,b)=>{ const mx=(b[0]+b[2])/2,my=(b[1]+b[3])/2; at(cx-mx*s,cy-my*s,s,()=>{ put(new Path2D(bits(ART.branches,...b)),LEAF); put(new Path2D(bits(ART.dots,...b)),DOT); }); };
  const side=cx=>{
    at(cx-70,100,.14,logo);
    sprig(cx,326,.72,[-270,848,-78,1030]);
    at(cx,427,.27,()=>put(P.extra,WHITE)); at(cx,469,.27,()=>put(P.virgin,WHITE)); at(cx,511,.29,()=>put(P.oliveoil,WHITE));
    sprig(cx,622,.66,[42,686,262,800]);
    for(let i=0;i<5;i++) at(cx,738+i*30,1,()=>put(P['q'+i],WHITE)); x.textAlign='center';
    // small marks: made in Türkiye, food safe, keep it tidy
    x.strokeStyle=x.fillStyle=WHITE; x.lineWidth=1.6; x.beginPath(); x.ellipse(cx-30,973,22,12,0,0,7); x.stroke(); x.beginPath(); x.ellipse(cx-30,973,19,9.4,0,0,7); x.fill();
    x.fillStyle='#0c0c0d'; x.font='600 9.5px "Barlow Semi Condensed"'; x.fillText('TÜRKİYE',cx-30,976.4); x.fillStyle=WHITE; x.font='600 6.6px "Barlow Semi Condensed"'; x.fillText('MADE IN TÜRKİYE',cx-30,993);
    x.lineWidth=1.3; for(const o of [2,28]){ x.beginPath(); x.roundRect(cx+o,961,22,28,3); x.stroke(); }
    x.beginPath(); x.moveTo(cx+5,966); x.lineTo(cx+13,966); x.lineTo(cx+12,974); x.quadraticCurveTo(cx+9,978,cx+6,974); x.closePath(); x.moveTo(cx+9,977); x.lineTo(cx+9,984); x.moveTo(cx+6,984.5); x.lineTo(cx+12,984.5); x.moveTo(cx+18,966); x.lineTo(cx+18,984.5); x.moveTo(cx+15.6,966); x.lineTo(cx+15.6,972); x.lineTo(cx+20.4,972); x.lineTo(cx+20.4,966); x.stroke();
    x.beginPath(); x.arc(cx+41,966,2,0,7); x.fill(); x.beginPath(); x.moveTo(cx+41,969); x.lineTo(cx+42,977); x.lineTo(cx+45,985); x.moveTo(cx+42,977); x.lineTo(cx+39.6,985); x.moveTo(cx+41,970); x.lineTo(cx+36,974); x.moveTo(cx+32,977); x.lineTo(cx+37.6,977); x.lineTo(cx+36.8,985); x.lineTo(cx+32.8,985); x.closePath(); x.stroke();
  };
  front(0); front(w); side(w/4); front(w/2); side(w*3/4);
  return c; }
