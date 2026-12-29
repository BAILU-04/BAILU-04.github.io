// The atlas is the same four original frames shown in the editing rail.
// Each shot is a pure function of timeline time. Dragging and playback use the same poses.
function createCoastReel(image, viewer, cover, modal) {
  const W=836,H=470, TAU=2*Math.PI;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const create=()=>{
    const el=document.createElement('canvas');
    el.width=W;el.height=H;el.className='coast-film';
    el.setAttribute('aria-hidden','true');
    return el.getContext('2d');
  };
  const edit=create(),tile=create(),mix=create();
  if(!edit||!tile||!mix) return;
  let ready=false, shown=0, running=0, tick=0, last=0, onscreen=false;
  const base=(g,shot)=>g.drawImage(image,(shot%2)*W,shot>1?471:0,W,H,0,0,W,H);
  function mask(g,d,draw) {
    g.save(); g.clip(d); draw(); g.restore();
  }
  function bloom(g,x,y,r,a) {
    const l=g.createRadialGradient(x,y,0,x,y,r);
    l.addColorStop(0,'rgba(255,235,170,'+a+')');
    l.addColorStop(1,'rgba(254,157,63,0)');
    g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2);
  }
  // Fixed wave positions with independent phases avoid noisy random flashes on each frame.
  const flecks=Array.from({length:108},(_,i)=>[Math.sin(i*3.71)*Math.sin(i*.42),i/108,i*5.231]);
  function water(g,x,y,w,h,t){
    g.fillStyle='#ffedba';
    for(const [dx,depth,p] of flecks){
      const q=Math.cos(t*7-p);
      if(q<.16) continue;
      g.globalAlpha=.68*q*q;
      g.fillRect(x+dx*w*(.4+depth)+4*Math.sin(t*2+p),y+depth*h+1.4*Math.sin(p+t*4),2+6*depth,q*1.65);
    }
    g.globalAlpha=1;
  }
  function birds(g,x,y,t) {
    g.strokeStyle='#563834b0';g.lineWidth=1.25;
    for(let i=0;i<3;i++){
      const bx=x+93*t-17*i,by=y+6*Math.sin(t*3+i)+8*(i%2);
      const d=3*Math.sin(12*t+i*.8)-1.5;
      g.beginPath();g.moveTo(bx-6,by+d);g.quadraticCurveTo(bx-2,by-1.5,bx,by+1);
      g.quadraticCurveTo(bx+2,by-1.5,bx+6,by+d);g.stroke();
    }
  }
  const train=new Path2D('M442 153 L446 136 Q452 111 507 109 L507 101 L562 99 L564 94 L622 95 L631 103 L643 111 L752 208 L758 248 L698 278 L642 321 L617 357 L514 357 L461 349 L459 309 L445 305 Z');
  const platform=new Path2D('M494 470 L671 302 Q724 245 771 246 L776 148 L693 125 L678 95 L836 52 L836 470 Z');
  function arrive(g,t) {
    // Project the carriage about the vanishing point. The platform stays in front.
    g.translate(-6*t,-6);g.scale(1.025,1.025);
    base(g,0);
    water(g,99,239,50,99,t);birds(g,125,108,t);
    const travel=1-Math.pow(1-t,1.65);
    const s=1/(1-.21*travel);
    g.save();g.translate(729,217);g.scale(s,s);g.translate(-729,-217);
    mask(g,train,()=>base(g,0));
    for(const x of [470,609])bloom(g,x,258,25,.42+travel*.21);
    g.restore();
    mask(g,platform,()=>base(g,0));
    bloom(g,98,189,104,.2+.07*Math.sin(5*t));
  }
  const entry=new Path2D('M326 0 H544 L543 445 L476 470 L326 470 Z');
  function board(g,t) {
    const pull=1.035+.109*t;
    g.translate(483+6*t,245);g.scale(pull,pull);g.translate(-483,-245);
    base(g,1);
    const opening=ease((t-.02)/.81);
    // A sliding leaf is projected behind the jamb. The bag does not move with it.
    mask(g,entry,()=>{
      const x=542-159*opening;
      g.save();g.translate(x-383,0);
      g.drawImage(image,836+341,0,42,H,341,0,42,H);
      g.drawImage(image,836+341,0,6,H,224,0,117,H);
      g.save();g.translate(224,0);g.scale(-1,1);
      g.drawImage(image,836+341,0,29,H,0,0,60,H);
      g.restore();
      g.restore();
      g.fillStyle='#352415';g.fillRect(x-2,0,4,H);
      const s=g.createLinearGradient(x,0,x+29,0);
      s.addColorStop(0,'#150a0288');s.addColorStop(1,'#13060000');
      g.fillStyle=s;g.fillRect(x,0,29,H);
    });
    water(g,192,140,9,98,t);
    bloom(g,178+28*t,100,175,.24+.16*Math.sin(4*t));
    bloom(g,451,295,90,opening*.12);
  }
  const glass=new Path2D('M250 116 L752 74 L752 337 Q751 364 724 362 L271 339 Q251 339 250 311 Z M0 133 L142 120 L142 250 L0 260Z');
  // Cache the soft, backlit branches once. Nothing wraps inside the window.
  function trackside(){
    const strip=document.createElement('canvas');
    strip.width=1860;strip.height=184;
    const g=strip.getContext('2d');
    const palette=['#372918','#8f6929','#d29b4b','#54411b','#434225','#322f1a','#8b7132'];
    let seed=176;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    for(let i=0;i<98;i++){
      const x=rand()*strip.width;
      const tip=42+54*Math.cos(x*.015)+26*Math.cos(x*.032)+68*rand();
      const y=Math.max(23,tip+22);
      g.fillStyle='#30271bba';
      g.beginPath();g.moveTo(x-4,184);g.lineTo(x+11,y);g.lineTo(x+5,184);g.fill();
      for(let j=0;j<130;j++){
        const depth=rand();
        const dx=(rand()-.5)*(22+depth*115);
        const dy=depth*(190-y)+rand()*15;
        g.fillStyle=palette[dy<16 && rand()<.63?2:Math.floor(rand()*palette.length)];
        g.globalAlpha=.36+rand()*.55;
        g.fillRect(x+dx,y+dy,rand()*13+4,rand()*5+.9);
      }
    }
    const soft=document.createElement('canvas');
    soft.width=strip.width;soft.height=strip.height;
    const ctx=soft.getContext('2d');
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=1/19;
    for(let i=-9;i<=9;i++)ctx.drawImage(strip,i*1.75,Math.sin(5*i));
    return soft;
  }
  function seascape() {
    const sky=document.createElement('canvas');
    sky.width=934;sky.height=319;
    const g=sky.getContext('2d');
    // Continue the same reflection pattern under the boat, fading into deeper water.
    g.drawImage(image,258,471+121,485,110,0,0,934,166);
    g.drawImage(image,258,471+231,485,4,0,166,934,8);
    g.save();g.translate(0,348);g.scale(1,-1);
    g.drawImage(image,258,471+232,485,3,0,125,934,49);g.restore();
    const sea=document.createElement('canvas');
    sea.width=934;sea.height=319;
    const water=sea.getContext('2d');
    water.drawImage(image,410,471+234,333,46,0,163,934,156);
    const fade=water.createLinearGradient(0,163,0,221);
    fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
    water.globalCompositeOperation='destination-in';
    water.fillStyle=fade;water.fillRect(0,0,934,319);
    g.drawImage(sea,0,0);
    return sky;
  }
  let foliage,shore;
  function ride(g,t) {
    const shake=.6*Math.sin(t*31)+.27*Math.sin(47*t);
    g.translate(-18+8*t,-6+shake);g.scale(1.034,1.034);
    base(g,2);
    mask(g,glass,()=>{
      // The shoreline, glints and trackside foliage move at different depths.
      g.save();
      g.translate(-22-76*t,-37);
      g.drawImage(shore,0,83);
      water(g,852,204,102,159,t);
      g.restore();
      g.fillStyle='#ffdf951a';g.fillRect(0,0,800,390);
      g.drawImage(foliage,-865*t,185);
      const pole=998-1364*t;
      const stripe=g.createLinearGradient(pole,0,pole+27,0);
      stripe.addColorStop(0,'#46382200');stripe.addColorStop(.24,'#5b4d3db8');stripe.addColorStop(.73,'#624f37bc');stripe.addColorStop(1,'#77604700');
      g.fillStyle=stripe;g.fillRect(pole,0,27,396);
    });
    g.fillStyle='rgba(29,17,10,'+(.17*Math.exp(-Math.pow((t-.66)/.07,2)))+')';
    g.fillRect(0,0,W,H);
    bloom(g,692-60*t,225,172,.17);
  }
  const distant=new Path2D('M502 204 L520 200 L548 205 L578 211 L601 219 L621 229 L626 250 L612 261 L572 242 L540 228 L505 218 Z');
  const horizon=new Path2D('M0 0 H835 L715 43 L605 70 L487 151 L394 220 L308 256 L202 306 L0 403 Z');
  function depart(g,t) {
    const p=1.108-.071*t;
    g.translate(470+9*t,220);g.scale(p,p);g.translate(-470,-220);
    base(g,3);
    mask(g,horizon,()=>{water(g,143,159,43,124,t);birds(g,238,58,t)});
    // Advance the cars along the curve with a gradual turn toward the camera.
    const s=1/(1-.237*t);
    g.save();g.translate(517+4*t,210);g.rotate(.095*t);g.scale(s,s);g.translate(-517,-210);
    mask(g,distant,()=>base(g,3));
    bloom(g,616,248,13,.75);
    g.restore();
    bloom(g,143,103,73,.22);
  }
  const scenes=[arrive,board,ride,depart];
  function paint(g,time){
    const shot=Math.min(3,Math.floor(time/2000)),t=(time-shot*2000)/2000;
    g.save();scenes[shot](g,t);g.restore();
    if(t>.91 && shot<3){
      mix.save();scenes[shot+1](mix,0);mix.restore();
      g.globalAlpha=ease((t-.91)/.09);g.drawImage(mix.canvas,0,0);g.globalAlpha=1;
    }
  }
  function draw(ms){
    shown=ms;
    if(ready)paint(edit,ms);
  }
  function preview(t){
    running=0;
    if(!onscreen||document.hidden||modal.open||motion.matches)return;
    if(last)tick=(tick+Math.min(80,t-last))%8000;
    last=t;paint(tile,tick);
    if(tick>7800){
      mix.save();arrive(mix,0);mix.restore();
      tile.globalAlpha=ease((tick-7800)/200);tile.drawImage(mix.canvas,0,0);tile.globalAlpha=1;
    }
    running=requestAnimationFrame(preview);
  }
  function wake(){
    cancelAnimationFrame(running);
    last=0;
    if(ready)running=requestAnimationFrame(preview);
  }
  function mount(){
    if(ready||!image.naturalWidth)return;
    shore=seascape();foliage=trackside();
    ready=true;
    draw(shown);paint(tile,0);
    viewer.append(edit.canvas);cover.prepend(tile.canvas);
    new IntersectionObserver(([e])=>{onscreen=e.isIntersecting;wake()}).observe(cover);
    document.addEventListener('visibilitychange',wake);
    motion.addEventListener('change',wake);
    new MutationObserver(wake).observe(modal,{attributes:true,attributeFilter:['open']});
  }
  if(image.complete)mount();else image.addEventListener('load',mount,{once:true});
  return {draw};
}
