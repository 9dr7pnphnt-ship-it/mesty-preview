// Mesty's black tin label, redrawn from the photo on almina.co.za. A stand-in until the real artwork arrives.
// drawLabel(sharpness): English on the front, Turkish on the back.
import { LOGO } from './logo.js';
export const labelFonts=['700 27px Comfortaa','700 51px Comfortaa','500 30px Figtree','400 50px "Libre Baskerville"'];
export function drawLabel(k=1){
  const w=2048,h=1322,c=document.createElement('canvas'); c.width=w*k; c.height=h*k; const x=c.getContext('2d'); x.scale(k,k);
  x.fillStyle='#0b0b0b'; x.fillRect(0,0,w,h);
  const panel=(cx,tr)=>{ const pw=452,L=cx-pw/2,T=52,H=1218; let s=7; const R=()=>(s=s*16807%2147483647)/2147483647;
  x.fillStyle='#121211'; x.beginPath(); x.roundRect(L-9,T-9,pw+18,H+18,24); x.fill(); x.strokeStyle='#e9e8e2'; x.lineWidth=2.6; x.beginPath(); x.roundRect(L,T,pw,H,17); x.stroke();
  const LW=388,lx=cx-LW/2-2,q=LW/1000,ly=206; x.save(); x.translate(lx,ly); x.scale(q,q); x.lineJoin='round';
  const W=new Path2D(LOGO.w),F=new Path2D(LOGO.l); x.save(); x.translate(-9,13); x.fillStyle='#5b5a57'; x.fill(W,'evenodd'); x.restore(); // the soft grey edge behind the letters
  x.fillStyle='#fbfaf5'; x.fill(W,'evenodd'); x.fillStyle='#8a9c3e'; x.fill(F); x.strokeStyle='#5d6c25'; x.lineWidth=5; x.stroke(new Path2D(LOGO.v)); x.restore();
  x.textAlign='left'; x.fillStyle='#a3a95c'; x.font=tr?labelFonts[2]:'500 25px Figtree'; x.fillText(tr?'mest eden lezzetler':'flavours that mesmerise',lx+16,ly+LOGO.h*q+34);
  x.textAlign='center'; x.fillStyle='#f6f5ef'; x.font='700 51px Comfortaa';
  const say=(t,y,w)=>{ x.strokeStyle='#f6f5ef'; x.lineWidth=w; x.strokeText(t,cx,y); x.fillText(t,cx,y); };
  if(tr){ say('Naturel Sızma',606,2.6); say('Zeytinyağı',658,2.6); x.font='700 27px Comfortaa'; say('EXTRA VIRGIN OLIVE OIL',752,1.6); }
  else { say('Extra Virgin',610,2.6); say('Olive Oil',666,2.6); }
  // small print is plain lines, not made-up words
  x.fillStyle='rgba(225,224,216,.78)'; for(let i=0;i<24;i++){ if(i===16||i===17) continue; x.fillRect(L+20,1000+i*10,i%8===7?96:186+R()*36,4); }
  x.fillStyle='#e6cdc6'; x.fillRect(L+346,958,84,70); x.fillStyle='rgba(190,120,110,.5)'; for(let i=0;i<6;i++) x.fillRect(L+356+R()*8,968+i*9,40+R()*22,2.4);
  x.fillStyle='#b9b8b2'; x.fillRect(L+256,1034,174,92); x.fillStyle='rgba(20,20,18,.75)'; for(let i=0;i<8;i++) x.fillRect(L+262,1040+i*10.6,120+R()*40,4);
  x.fillStyle='#dddcd5'; for(const i of [0,1,2]){ x.beginPath(); x.roundRect(L+264+i*58,1140,42,20,i?4:10); x.fill(); }
  x.fillStyle='#f6f5ef'; x.font=labelFonts[3]; x.fillText('1L\u212e',cx+146,1232);
  }; panel(w/2,false); panel(0,true); panel(w,true);
  return c; }
