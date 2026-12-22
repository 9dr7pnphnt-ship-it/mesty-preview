// Mesty's black tin label, redrawn from the photo on almina.co.za. A stand-in until the real artwork arrives.
// drawLabel(sharpness): English on the front, Turkish on the back.
export const labelFonts=['186px "Caveat Brush"','700 51px Comfortaa','500 31px Figtree','700 47px "Libre Baskerville"'];
export function drawLabel(k=1){
  const w=2048,h=1322,c=document.createElement('canvas'); c.width=w*k; c.height=h*k; const x=c.getContext('2d'); x.scale(k,k);
  x.fillStyle='#0b0b0b'; x.fillRect(0,0,w,h);
  const panel=(cx,tr)=>{ const pw=452,L=cx-pw/2,T=52,H=1218; let s=7; const R=()=>(s=s*16807%2147483647)/2147483647;
  x.fillStyle='#121211'; x.beginPath(); x.roundRect(L-9,T-9,pw+18,H+18,24); x.fill(); x.strokeStyle='#e9e8e2'; x.lineWidth=2.6; x.beginPath(); x.roundRect(L,T,pw,H,17); x.stroke();
  x.textAlign='center'; x.lineJoin='round'; x.font=labelFonts[0]; x.fillStyle=x.strokeStyle='#fbfaf5'; x.lineWidth=7; x.fillText('mesty',cx+6,330); x.strokeText('mesty',cx+6,330);
  const lx=cx+6-x.measureText('mesty').width/2; x.save(); x.translate(lx-1,247); x.rotate(-.78); x.fillStyle='#8a9c3e'; x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(8,-26,40,-28,60,-3); x.bezierCurveTo(42,16,14,15,0,0); x.fill(); x.strokeStyle='#5d6c25'; x.lineWidth=2; x.beginPath(); x.moveTo(4,-1); x.lineTo(52,-4); x.stroke(); x.restore();
  x.textAlign='left'; x.fillStyle='#a3a95c'; x.font=tr?labelFonts[2]:'500 25px Figtree'; x.fillText(tr?'mest eden lezzetler':'flavours that mesmerise',lx+6,384);
  x.textAlign='center'; x.fillStyle='#f6f5ef'; x.font='700 51px Comfortaa';
  if(tr){ x.fillText('Naturel S\u0131zma',cx,640); x.fillText('Zeytinya\u011f\u0131',cx,694); x.font='700 27px Comfortaa'; x.fillText('EXTRA VIRGIN OLIVE OIL',cx,800); }
  else { x.fillText('Extra Virgin',cx,640); x.fillText('Olive Oil',cx,700); }
  x.fillStyle='rgba(225,224,216,.62)'; // small print is plain lines, not made-up words
  for(let i=0;i<22;i++){ if(i===15||i===16) continue; x.fillRect(L+22,1010+i*10.6,i%7===6?90:178+R()*34,3.4); } for(let i=0;i<9;i++) x.fillRect(L+252,1042+i*10.6,150+R()*26,3.4);
  x.fillStyle='#f6f5ef'; x.font=labelFonts[3]; x.fillText('1L',cx+116,1238); x.fillText('\u212e',cx+176,1238);
  }; panel(w/2,false); panel(0,true); panel(w,true);
  return c; }
