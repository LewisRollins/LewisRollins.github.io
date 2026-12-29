// A drawn gait study. Each leg solves a two-segment chain from hip to ankle.
(() => {
  const study = document.querySelector('.study');
  const canvas = study.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  study.hidden = false;
  const slider = study.querySelector('input');
  const play = study.querySelector('button');
  const frame = study.querySelector('output');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  let phase = .05, playing = !reduce.matches, visible = false, id, last;
  function line(x,y,X,Y) {
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(X,Y); ctx.stroke();
  }
  // Revolve a radius profile along the bone. Cross-sections and longitudinal
  // contours give the figure its engraved appearance.
  function form(x,y,X,Y,radii,tilt=.3) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(Y-y,X-x)-Math.PI/2);
    const length = Math.hypot(X-x,Y-y);
    const n = Math.ceil(length/3);
    const rings = [];
    for (let i=0;i<=n;i++) {
      const q = i/n*(radii.length-1), j=Math.floor(q);
      const r = radii[j]+((radii[j+1]??radii[j])-radii[j])*(q-j);
      rings.push([r,length*i/n]);
    }
    ctx.beginPath();
    for (const [r,h] of rings) ctx.lineTo(r,h);
    for (let i=n;i>=0;i--) ctx.lineTo(-rings[i][0],rings[i][1]);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for(const [r,h] of rings) {
      ctx.moveTo(r,h);ctx.ellipse(0,h,r,r*tilt,0,0,tau);
    }
    for(let a=1;a<12;a++) {
      const angle=a*Math.PI/12;
      ctx.moveTo(rings[0][0]*Math.cos(angle),0);
      for(const [r,h] of rings) ctx.lineTo(r*Math.cos(angle),h+tilt*r*Math.sin(angle));
    }
    ctx.stroke();ctx.restore();
  }
  function pose(x,t,ink,alpha,solid) {
    ctx.save();ctx.translate(x,0);
    ctx.globalAlpha=alpha;ctx.strokeStyle=ink;ctx.lineWidth=solid ? .83 : .53;
    ctx.fillStyle=solid?'#f5efde':'transparent';
    const hipY=238+5*Math.cos(2*t), shoulderY=hipY-111;
    function leg(side) {
      const u=((t/tau+side*.5)%1+1)%1;
      const swing=Math.max(0,(u-.55)/.45);
      const ax=u<.55?77-154*u/.55:-77*Math.cos(swing*Math.PI);
      const ay=419-48*Math.sin(swing*Math.PI);
      const hx=side?7:-7, dx=ax-hx,dy=ay-hipY;
      const d=Math.hypot(dx,dy), bend=Math.sqrt(Math.max(0,101*101-d*d/4));
      const kx=hx+dx/2+dy/d*bend,ky=hipY+dy/2-dx/d*bend;
      form(hx,hipY-8,kx,ky,[17,26,24,20,16,12,12],.23);
      form(kx,ky,ax,ay,[11,14,16,13,10,7,7],.33);
      form(ax-8,ay+5,ax+37,ay+9+19*Math.sin(swing*tau)*Math.sin(swing*Math.PI),[5,12,10,7,6,3],.28);
    }
    function arm(side) {
      const a=(side ? -1 : 1)*Math.cos(t);
      const sx=17+(side?10:-10),ex=sx-12-42*a,ey=shoulderY+Math.sqrt(76**2-(ex-sx)**2);
      const wx=ex+24-32*a,wy=ey+Math.sqrt(68**2-(wx-ex)**2);
      form(sx,shoulderY-8,ex,ey,[10,16,15,13,11,9],.26);
      form(ex,ey,wx,wy,[8,12,11,9,6,5],.3);
      form(wx,wy,wx+6-6*a,wy+26,[5,8,7,4,1],.3);
    }
    leg(1);arm(1);
    form(16,shoulderY+4,25,shoulderY-30,[15,13,12,13]);
    form(18,shoulderY-10,-1,hipY+13,[15,30,36,34,30,26,25,28,31,27,16],.24);
    form(24,shoulderY-71,31,shoulderY-15,[3,16,21,23,22,20,17,14,8],.25);
    leg(0);arm(0);
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0,0,720,500);
    ctx.strokeStyle='#89642c55';ctx.lineWidth=.75;
    line(35,435,702,435);
    for(let x=55;x<700;x+=10) line(x,435,x,435+(x%50===5?9:3));
    ctx.setLineDash([3,6]);line(60,240,690,240);line(495,16,495,457);ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(405,239,211,0,tau);ctx.stroke();
    const t=phase*tau;
    for(let j=5;j>0;j--) pose(495-70*j,t-j*.86,'#96621d',.055+.042*(5-j),false);
    pose(495,t,'#2c2a21',1,true);
    slider.value=Math.floor(phase*100);
    frame.value=slider.value.padStart(2,'0');
  }
  function tick(now) {
    if(last) phase=(phase+Math.min(now-last,80)/2400)%1;
    last=now;draw();id=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(id);last=0;
    play.textContent=playing?'Pause':'Play';
    play.setAttribute('aria-label',play.textContent+' walk cycle');
    if(visible && playing && !document.hidden) id=requestAnimationFrame(tick);
    else draw();
  }
  play.onclick=()=>{playing=!playing;sync()};
  slider.oninput=()=>{phase=Number(slider.value)/100;playing=false;sync()};
  reduce.addEventListener('change',()=>{if(reduce.matches){playing=false;sync()}});
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(study);
  new ResizeObserver(()=>{
    const scale=Math.min(2,Math.max(1,canvas.clientWidth*devicePixelRatio/720));
    canvas.width=Math.round(720*scale);canvas.height=Math.round(500*scale);
    ctx.setTransform(scale,0,0,scale,0,0);draw();
  }).observe(study);
  sync();
})();
