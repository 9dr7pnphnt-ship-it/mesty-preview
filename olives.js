// Real rendered olives (24 turns in one picture) that float and turn as the page moves.
const Q=new URLSearchParams(location.search), calm=Q.has('calm')?{matches:true}:matchMedia('(prefers-reduced-motion: reduce)');
const all=[...document.querySelectorAll('.fl')].map((el,i)=>({el,box:el.parentElement,d:+el.dataset.d||0,f:+el.dataset.f||0,dir:i%2?-1:1,ph:i*2.1,n:-1}));
const face=(o,v)=>{ const n=((Math.round(v)%24)+24)%24; if(n===o.n) return; o.n=n; o.el.style.backgroundPosition=`${n%6*20}% ${Math.floor(n/6)*100/3}%`; };
all.forEach(o=>face(o,o.f));
function tick(now){ requestAnimationFrame(tick); if(document.hidden||calm.matches) return; const H=innerHeight, t=now/1000;
  const seen=all.map(o=>o.box.getBoundingClientRect());
  all.forEach((o,i)=>{ const r=seen[i]; if(r.top>H*1.3||r.bottom<-H*.3) return;
    const p=(r.top+r.height/2-H/2)/H; face(o,o.f+o.dir*(p*13+t*1.1));
    o.el.style.transform=`translate3d(0,${(p*o.d*H+Math.sin(t*.7+o.ph)*9).toFixed(1)}px,0) rotate(${(Math.sin(t*.45+o.ph)*5+p*9*o.dir).toFixed(2)}deg)`; }); }
requestAnimationFrame(tick);
