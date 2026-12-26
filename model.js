// The shapes encode the demo stages. No telemetry or live neural activity.
const TAU=Math.PI*2, {cos,sin,sqrt,abs,min,max}=Math;
function seeded(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function brain(){
  const rand=seeded(71),dots=[], folds=[];
  for(let i=0;i<55;i++){
    const t=i*2.39996,y=(i+.5)/55*2-1,w=sqrt(1-y*y);
    folds.push([w*cos(t),y,w*sin(t)]);
  }
  // Warped ridges on two separate hemispheres.
  for(let i=0;i<20800;i++){
    let a=rand()*TAU,b=2*rand()-1,r=sqrt(1-b*b),x=cos(a)*r,z=sin(a)*r;
    const u=x+.09*sin(7*b+3*z)+.045*sin(14*z-4*b);
    const v=b+.08*cos(8*x-4*z)+.04*sin(15*x+6*b);
    const w=z+.105*sin(7*b-4*x);
    let first=-9,second=-9;
    for(const f of folds){
      const d=u*f[0]+v*f[1]+w*f[2];
      if(d>first){second=first;first=d}else if(d>second)second=d;
    }
    const ridge=min(1,(first-second)*16);
    const fold=.86+.15*Math.pow(ridge,.65)+.016*sin(18*x+3*sin(7*b));
    const side=z<0?-1:1;
    const px=x*1.14*fold+.055*b;
    const py=b*.73*fold-.21+.12*x+.12*max(0,b)*cos(4*x-1.6);
    const pz=side*(.037+.71*Math.pow(abs(z),.72)*fold);
    dots.push([px,py,pz,ridge*.8+.2,rand()]);
  }
  for(let i=0;i<3000;i++){
    const a=rand()*TAU,b=rand()*2-1,r=sqrt(1-b*b);
    const f=.94+.055*sin(39*b+1.9*sin(a*4));
    dots.push([.52+.45*cos(a)*r*f,.4+.29*b*f,.48*sin(a)*r*f,.67+.33*sin(b*42),rand()]);
  }
  for(let i=0;i<900;i++){
    const a=rand()*TAU,b=rand(),r=.20-.123*b;
    dots.push([.015+b*.19+r*cos(a),.28+b*.68,r*sin(a),.77,rand()]);
  }
  return dots;
}
function sphere(n,r){
  const pts=[];
  for(let i=0;i<n;i++){
    const a=i*2.39996,y=(i+.5)*2/n-1,s=sqrt(1-y*y);
    pts.push([cos(a)*s*r,y*r,sin(a)*s*r]);
  }
  return pts;
}
function topology(nodes,degree){
  const edges=[];
  nodes.forEach((v,i)=>{
    const dist=w=>w.reduce((s,x,j)=>s+(x-v[j])**2,0);
    nodes.map((p,j)=>[j,dist(p)]).sort((a,b)=>a[1]-b[1]).slice(1,degree+1)
      .forEach(([j])=>{if(!edges.some(([a,b])=>a===j&&b===i))edges.push([i,j])});
  });
  return edges;
}
const anchors=[[-.78,-.31,.45],[-.27,-.63,.45],[.42,-.45,.56],[.46,.375,.48],[-.34,.14,.62],[.02,-.26,.72],[.79,.02,.43],[-.62,-.51,-.47],[.35,-.67,-.38],[.32,.08,-.63],[.64,-.33,-.55],[-.47,-.15,-.58],[-.12,-.6,-.46],[-.72,.05,.47],[.17,-.7,.35],[.88,-.21,.34]];
const peers=sphere(38,.98);
const wires=[topology(anchors,3),topology(peers,5)];
export function model(canvas){
  const ctx=canvas.getContext('2d'),motion=document.querySelector('#motion');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let net=false,active=0,show=false,playing=!reduced.matches,frame=0,last=0,time=0;
  let yaw=0,pitch=0,drag=null,cloud,globe;
  const halo=[];
  for(const color of ['#66ffde','#ff664c']){
    const tex=document.createElement('canvas');tex.width=tex.height=96;
    const c=tex.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,color);g.addColorStop(.21,color+'65');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(0,0,96,96);halo.push(tex);
  }
  function draw(){
    if(!show)return;
    const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;
    const dpr=min(devicePixelRatio,2);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
      canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const s=min(W/(net?2.45:2.72),(H-30)/2.17);
    const cx=W/2,cy=H/2-12;
    const a=yaw+(net ? 0.4+time*.088:-.34+sin(time*.36)*.24);
    const b=pitch+(net?-.14:.23+sin(time*.49)*.045);
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    const project=p=>{
      const x=p[0]*ca+p[2]*sa,z=p[2]*ca-p[0]*sa;
      return [cx+s*x,cy+s*(p[1]*cb+z*sb),z*cb-p[1]*sb];
    };
    function line(p,q,alpha,col,width=1){
      ctx.strokeStyle=col;ctx.lineWidth=width;ctx.globalAlpha=alpha;
      ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
    }
    function circle(x,y,r,co,alpha,fill=true){
      ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,TAU);
      if(fill){ctx.fillStyle=co;ctx.fill()}else{ctx.strokeStyle=co;ctx.lineWidth=1;ctx.stroke()}
    }
    const sea='#68ebd8',hot='#ff674f';
    for(let i=0;i<120;i++){
      const t=i*TAU/120,r=1.095*s,dr=i%10?3:8;
      line([cx+r*cos(t),cy+r*sin(t)],[cx+(r+dr)*cos(t),cy+(r+dr)*sin(t)],i%10 ? 0.15:.52,sea,.85);
    }
    if(net){
      globe??=sphere(2600,.953);
      ctx.fillStyle=sea;
      for(const dot of globe){const [x,y,z]=project(dot);ctx.globalAlpha=.16+.18*(z+1);ctx.fillRect(x,y,1.3,1.3)}
      circle(cx,cy,s*.983,sea,.3,false);
    }else{
      cloud??=brain();
      const skip=W<460?2:1;
      for(let i=0;i<cloud.length;i+=skip){
        const p=cloud[i],[x,y,z]=project(p),v=p[4],front=z>0;
        const r=(.35+.85*v+.39*abs(z))*max(.84,s/192);
        ctx.fillStyle=v>.969?hot:v>.83?'#c2fff5':sea;
        ctx.globalAlpha=min(1,(front ? 0.61+.5*z:.145)*p[3]*(.55+v*.65));
        ctx.fillRect(x,y,r,r);
      }
    }
    const nodes=(net?peers:anchors).map(project);
    const route=net?[13,18,26,21]:[0,1,2,3],at=route[active];
    for(const [i,j] of wires[+net]){
      const p=nodes[i],q=nodes[j],lit=i===at||j===at;
      line(p,q,lit ? 0.82:(net ? 0.35:.26)+.14*(p[2]+q[2]),lit?hot:sea,lit?1.4:.85);
      if(lit){
        const t=(time*.48+.26*i+.12*j)%1,u=i===at?t:1-t;
        circle(p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,2,'#fff6da',1);
      }
    }
    nodes.forEach(([x,y,z],i)=>{
      const lit=i===at,red=lit||(net?route.slice(0,active).includes(i):i%5===3);
      const r=lit?7:2.7+z*1.2,glow=lit?46:17;
      ctx.globalAlpha=lit?1:.63;ctx.drawImage(halo[+red],x-glow,y-glow,glow*2,glow*2);
      circle(x,y,r,red?hot:sea,lit?1:.77+.19*z);
      if(lit){circle(x,y,3,'#fff',1);circle(x,y,15+2*sin(time*3),hot,.95,false);circle(x,y,23+3*sin(time*3),hot,.39,false)}
    });
  }
  function tick(now){
    if(!show||!playing||document.hidden)return;
    if(now-last>32){time+=min((now-last)/1000,.06);last=now;draw()}
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    motion.innerHTML=playing?'<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1" width="3" height="12" rx="1"/><rect x="9" y="1" width="3" height="12" rx="1"/></svg>':'<svg width="14" height="14" viewBox="0 0 14 14"><path fill="currentColor" d="M3 1L13 7 3 13Z"/></svg>';
    motion.title=playing?'Pause animation':'Play animation';motion.setAttribute('aria-label',motion.title);
    draw();if(playing&&show&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  motion.onclick=()=>{playing=!playing;sync()};
  document.querySelector('#resetView').onclick=()=>{yaw=pitch=time=0;draw()};
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.009;pitch=drag[3]+(e.clientY-drag[1])*.009;draw()}};
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();yaw+=e.key==='ArrowRight' ? 0.2:e.key==='ArrowLeft'?-.2:0;pitch+=e.key==='ArrowDown' ? 0.2:e.key==='ArrowUp'?-.2:0;draw();
  };
  new ResizeObserver(draw).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  reduced.onchange=()=>{playing=!reduced.matches;sync()};
  return (mode,stage)=>{
    if(net!==(mode==='network'))yaw=pitch=time=0;
    net=mode==='network';show=mode==='brain'||net;active=stage;
    sync();
  };
}
