// A playable, time-compressed web scene using the published Mosslume sprite sheets.
// Coordinates are in 288 x 216 world pixels. The browser draws at an integer scale.
function createIslandGame(box, onChange) {
  const scene = box.querySelector('.island-screen');
  const canvas = scene.querySelector('canvas');
  const layer = canvas.getContext('2d', {alpha:false});
  const atlas = new Image();
  const sprites = {"walkright":[0,0,256,64],"standright":[258,0,64,64],"workerright":[324,0,256,64],"restright":[582,0,64,64],"walkup":[0,66,256,64],"standup":[258,66,64,64],"workerup":[324,66,256,64],"restup":[582,66,64,64],"walkdown":[0,132,256,64],"standdown":[258,132,64,64],"workerdown":[324,132,256,64],"restdown":[582,132,64,64],"walkleft":[0,198,256,64],"standleft":[258,198,64,64],"workerleft":[324,198,256,64],"restleft":[582,198,64,64],"chop":[0,264,384,64],"mine":[0,330,384,64],"carry":[386,330,64,64],"work":[452,330,64,64],"willow":[518,330,64,80],"young-tree":[584,330,29,33],"stump":[615,330,18,10],"rock-intact":[635,330,26,17],"rock-damaged":[663,330,26,17],"rock-cracked":[691,330,26,17],"rock-depleted":[719,330,25,8],"berry-ripe":[0,412,28,19],"berry-empty":[30,412,28,19],"fallen-branch":[60,412,20,14],"seedling":[82,412,8,8],"sapling":[92,412,18,22],"plank-floor":[112,412,32,32],"chest-closed":[146,412,24,18],"chest-open":[172,412,24,27],"cottage-closed-dark":[198,412,96,112],"cottage-open-lit":[296,412,96,112],"cottage-closed-lit":[394,412,96,112],"bed":[492,412,32,44],"woven-rug":[526,412,52,36],"chair":[580,412,20,30],"potted-plant":[602,412,13,18],"table":[617,412,42,31],"wall-lamp":[661,412,9,19],"window-lit":[672,412,11,10],"noticeboard":[685,412,48,40],"axe":[735,412,32,32],"log":[0,526,32,32],"stone":[34,526,32,32],"pickaxe":[68,526,32,32],"hammer":[102,526,32,32],"wood-wall":[136,526,32,32],"campfire":[170,526,32,32],"lantern":[204,526,32,32],"workbench":[238,526,32,32],"mushroom":[272,526,32,32],"plank":[306,526,32,32],"berry":[340,526,32,32],"walls":[374,526,96,112],"roof":[472,526,96,112],"door-open":[570,526,96,112],"door-closed":[668,526,96,112],"windows-lit":[0,640,96,112],"windows-dark":[98,640,96,112]};
  const W=288, H=216, PI=Math.PI, tau=2*PI;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const floor=document.createElement('canvas');
  floor.width=W;floor.height=H;
  let pen=floor.getContext('2d'),rng=37;
  const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const rect=(x,y,w,h,c)=>{pen.fillStyle=c;pen.fillRect(Math.round(x),Math.round(y),w,h)};
  function ellipse(x,y,w,h,c){
    pen.fillStyle=c;pen.beginPath();pen.ellipse(x,y,w,h,0,0,tau);pen.fill();
  }
  function light(x,y,r,colour){
    const glow=pen.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,colour);glow.addColorStop(1,'rgba(255,173,40,0)');
    pen.fillStyle=glow;pen.fillRect(x-r,y-r,2*r,2*r);
  }
  // Sprite anchors are the bottom centre and each animation strip uses a 64px cell.
  function sprite(id,x,y,s=1,i=-1,flip=false,turn=0) {
    const [u,v,sw,h]=sprites[id], w=i<0 ? sw : 64;
    pen.save();pen.translate(Math.round(x),Math.round(y));
    if(turn)pen.rotate(turn);
    pen.scale(flip?-s:s,s);
    pen.drawImage(atlas,u+(i<0?0:i*w),v,w,h,-Math.round(w/2),i<0?-h:-52,w,h);
    pen.restore();
  }
  const shadow=(x,y,w=11,h=3)=>ellipse(x,y,w,h,'rgba(26,49,37,.35)');
  const coast=(x,y)=>{
    const a=(x-151)/141,b=(y-105)/107;
    return (1-Math.pow(a**4+b**4,.25))*110+3.5*Math.sin(x*.088+y*.097)+1.7*Math.sin(x*.181-y*.068)+3*Math.sin(y*.136);
  };
  const water=[],trees=[],flora=[];
  function terrain() {
    pen.imageSmoothingEnabled=false;
    for(let y=0;y<H;y+=3)for(let x=0;x<W;x+=3){
      const d=coast(x,y);
      const path=Math.min(Math.abs(y-149-6*Math.sin(x*.054))*.92+Math.max(0,54-x,x-226),
        Math.abs(x-153-3*Math.sin(y*.13))*.76+Math.max(0,112-y,y-188),
        Math.abs(x-221+4*Math.sin(y*.07))+Math.max(0,98-y,y-147));
      const sand=path<8+1.4*Math.sin(y*.2+x*.1)+rand()*2;
      const wave=Math.cos(x*.21+y*.14)+Math.cos(y*.32-x*.07);
      const colour=d<-12?(wave<-.8?'#0e7799':wave>.5?'#138fa9':'#1084a4'):
          d<-7?'#15acbb':d<-4?'#39c6c2':d<-1?'#a6e7cd':
          d<2?'#e1b26e':d<5?'#f9d790':d<8?'#ccae60':d<10?'#50743a':
          d<12?'#65883e':sand?(wave>.8?'#edc370':'#e6b868'):
          wave>.55?'#a8c95a':wave<-1?'#96bd50':'#a2c655';
      rect(x,y,3,3,colour);
      if(d<-3&&rand()<.082)water.push([x,y,rand()*tau]);
      if(d>13&&rand()<.46)rect(x+rand()*2,y+rand()*2,rand()>.8?2:1,1,sand?pick(['#d8a358','#fed287']):pick(['#84b547','#92bd47','#c5dc69','#89ae43']));
      if(d>15&&!sand&&rand()<.059){
        rect(x,y,1,2,'#638f39');rect(x+1,y+1,1,1,'#59823c');rect(x+2,y-1,1,2,'#7da13f');
        if(rand()<.43){const flower=pick(['#fff4b3','#f49760','#ffdb6a']);rect(x,y-1,2,1,flower);rect(x+2,y-2,1,1,flower);}
      }
    }
    for(const [x,y,s] of [[29,64,1.29],[45,42,1.35],[73,49,1.75],[102,35,1.4],[125,42,1.65],[151,34,1.22],[180,46,1.65],[212,40,1.8],[236,55,1.7],[258,66,1.58],[48,89,1.85],[22,131,1.48],[41,150,1.22],[47,187,1.4],[75,200,1.64],[111,194,1.1],[214,194,1.25],[248,177,1.8],[264,154,1.5],[259,99,1.18],[82,84,1.05]]){
      trees.push({x,y,s,kind:([48,212,248,102].includes(x)?'willow':'young-tree')});
      ellipse(x+3,y-1,14*s,5*s,'#39563444');
    }
    for(const [id,x,y,s] of [
      ['berry-ripe',71,101,.9],['berry-empty',44,119,.8],['berry-ripe',204,65,.84],
      ['berry-ripe',187,193,.98],['berry-empty',90,179,.65],['sapling',225,76,.8],
      ['rock-intact',55,120,.62],['rock-intact',224,168,.62],['rock-depleted',104,179,.72],
      ['mushroom',58,91,.38],['mushroom',65,94,.28],['mushroom',214,183,.37],
      ['fallen-branch',89,62,.72],['fallen-branch',251,129,.75],['seedling',202,83,.78],
      ['noticeboard',73,66,.73],['workbench',231,97,.94],['lantern',58,161,.53],['lantern',191,159,.54]
    ]){flora.push({id,x,y,s});shadow(x,y-1,8*s,2*s)}
    pen=layer;pen.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);pen.imageSmoothingEnabled=false;
  }
  const actor=(x,y,dir)=>({x,y,dir,moving:false,steps:0});
  let player,carpenter,t,cut,broken,build,opened,inside,night,auto,freeze,held,job,fx,after,started,worker,delay,keys,notice,ready=false,visible=false;
  let frame=0,last=0;
  const tree={x:124,y:110},rock={x:178,y:118};
  function init(demo){
    t=0;cut=broken=build=night=0;opened=inside=freeze=held=false;
    job=worker=notice=null;auto=demo;delay=.12;keys=new Set();fx=[];after=started=0;
    player=actor(68,157,'right');carpenter=actor(222,151,'left');
    if(ready){paint();updateUI();wake()}
  }
  function face(a,x,y){a.dir=Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up')}
  function walk(a,x,y,speed,dt){
    const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy),delta=dt*speed;
    if(d<delta+.01){a.x=x;a.y=y;a.moving=false;return true}
    face(a,dx,dy);a.x+=dx*delta/d;a.y+=dy*delta/d;a.moving=true;a.steps+=delta;
    return false;
  }
  function say(body,msg,time=1.25){notice={body,msg,until:t+time}}
  function burst(x,y,colours,n=12){
    for(let i=0;i<n;i++)fx.push({x,y,col:pick(colours),dx:rand()*52-26,dy:-rand()*43-11,life:.29+rand()*.36});
  }
  const chips=['#6c421b','#edb567','#f7e1a4','#fee776'],pebbles=['#dedcbd','#94949c','#515165'];
  function nextJob(){
    if(cut<2)return 'tree';
    if(broken<2)return 'rock';
    if(!opened)return 'chest';
    if(build<65)return 'pause';
    return inside?'out':'in';
  }
  function doJob(kind,x,y) {
    if(kind==='pause'){if(opened&&build<65)held=!held;return}
    if(kind==='move'){
      if(inside){x=clamp(x,125,184);y=clamp(y,105,131)}
      else {
        x=clamp(x,40,244);y=clamp(y,69,177);
        if(opened&&x>103&&x<202)y=Math.max(y,150);
      }
    }else if(kind==='tree'){if(cut===2)return;x=100;y=111}
    else if(kind==='rock'){if(broken===2)return;x=155;y=118}
    else if(kind==='chest'){
      if(opened)return;
      if(cut<2||broken<2){say(player,'先把地基清出来');return}
      x=207;y=120;
    }else if(kind==='in'){if(build<65||inside)return;x=154;y=144}
    else if(kind==='out'){if(!inside)return;x=154;y=136}
    else return;
    if(job?.kind===kind&&kind!=='move')return;
    job={kind,x,y,elapsed:0,here:false};
  }
  function play(dt){
    t+=dt;delay-=dt;
    player.moving=carpenter.moving=false;
    if(notice&&notice.until<t)notice=null;
    if(auto&&!job&&delay<=0&&(!opened||build===65)){
      if(inside){init(true);return}
      doJob(nextJob());
    }
    if(keys.size){
      const dx=Number(keys.has('right'))-Number(keys.has('left')),dy=Number(keys.has('down'))-Number(keys.has('up'));
      if(dx||dy)doJob('move',player.x+dx*7,player.y+dy*7);
    }
    if(job){
      const a=job;
      // Once work starts the player walks around the building footprint.
      const cross=opened&&!inside&&player.y<150&&((player.x>=202&&a.x<202)||(player.x<=103&&a.x>103));
      if(cross)walk(player,player.x,150,74,dt);
      else if(opened&&!inside&&a.kind==='move'&&a.y<147&&((a.x<=103&&player.x>103)||(a.x>=202&&player.x<202))){
        walk(player,a.x,150,74,dt);
      }
      else if(!a.here)a.here=walk(player,a.x,a.y,74,dt);
      if(a.here){
        const old=a.elapsed;a.elapsed+=dt;
        if(['tree','rock'].includes(a.kind)){
          player.dir='right';
          const isTree=a.kind==='tree',ob=isTree?tree:rock;
          for(const hit of [.36,.98]){
            if(old<hit&&a.elapsed>=hit){
              if(isTree)cut=Math.min(cut+1,2);else broken=Math.min(broken+1,2);
              burst(ob.x-4,ob.y-7,isTree?chips:pebbles);
              if((isTree?cut:broken)===2){
                if(isTree)after=t;else started=t;
              }
            }
          }
          if(a.elapsed>=1.4){job=null;delay=.38;player.dir='down'}
        }else if(a.kind==='chest'){
          player.dir='right';opened=true;worker={phase:'collect',elapsed:0};
          say(carpenter,'建材齐了，我来搭！',1.25);job=null;doJob('move',118,156);
        }else if(a.kind==='in'){
          player.dir='up';
          if(a.elapsed>.4){inside=true;player.x=154;player.y=129;job=null;delay=2.15;doJob('move',166,115);say(player,'我们的第一间木屋！',2.1)}
        }else if(a.kind==='out'){
          inside=false;player.dir='down';player.y=149;job=null;
        }else job=null;
      }
    }
    if(!worker&&!inside){
      const x=219+15*Math.cos(t*1.45),y=144+9*Math.sin(t*1.45);
      walk(carpenter,x,y,26,dt);
    }
    if(worker&&!held){
      worker.elapsed+=dt;
      if(worker.phase==='collect'){
        if(walk(carpenter,229,130,48,dt)&&worker.elapsed>=.87){worker.phase='carry';worker.elapsed=0}
      }else if(worker.phase==='carry'){
        if(walk(carpenter,110,89,78,dt)){worker.phase='build';worker.elapsed=0}
      }else if(worker.phase==='build'){
        const prev=build;build=Math.min(65,Math.floor(worker.elapsed*11.5));
        if(build<42){
          const row=Math.floor(build/7),n=build%7;
          walk(carpenter,118+12*(row%2?6-n:n),87+row*12,129,dt);
        }else if(build<55)walk(carpenter,192,124,68,dt);
        else walk(carpenter,185,149,52,dt);
        if(build!==prev)burst(carpenter.x-3,carpenter.y-3,chips,3);
        if(build===65){worker.phase='home';delay=1.35;say(carpenter,'门装好了，进屋吧！',1.47);burst(155,75,['#fffaac','#fff7e4','#f6bd4b'],24)}
      }else walk(carpenter,193,148,46,dt);
    }
    if(build>36&&!held)night=clamp(night+dt*.28,0,1);
    for(const d of fx){d.x+=d.dx*dt;d.y+=d.dy*dt;d.dy+=149*dt;d.life-=dt}
    fx=fx.filter(d=>d.life>0);
  }
  function figure(a,helper){
    shadow(a.x,a.y,10,3);
    const i=Math.floor(a.steps/6)%4;
    if(!helper&&job?.here&&['tree','rock'].includes(job.kind)){
      const phase=job.elapsed%0.62;
      sprite(job.kind==='tree'?'chop':'mine',a.x,a.y,1.06,Math.min(5,Math.floor(phase*9.65)));return;
    }
    const building=helper&&worker?.phase==='build'&&!held;
    const bob=a.moving?i%2:Math.round(Math.sin(t*3+(helper?1:0))*.65);
    if(building&&Math.floor(worker.elapsed*7)%3!==1)sprite('work',a.x,a.y+bob,1.08);
    else if(a.moving)sprite((helper?'worker':'walk')+a.dir,a.x,a.y-bob,1.08,i);
    else sprite((helper?'rest':'stand')+a.dir,a.x,a.y-bob,1.08,0);
    if(helper&&worker?.phase==='carry')sprite('plank',a.x-4,a.y-10-bob,.64);
    if(building)sprite('hammer',a.x-11,a.y-13,.62,-1,true,-.7+Math.sin(worker.elapsed*17)*.9);
  }
  function foundation(){
    if(!opened){
      for(const [x,y,dx,dy] of [[112,64,1,1],[196,64,-1,1],[112,136,1,-1],[196,136,-1,-1]]){
        rect(x,y,10*dx,2*dy,'#fff7bbbf');rect(x,y,2*dx,10*dy,'#fff7bbbf');
      }
    }
    for(let j=0;j<Math.min(42,build);j++){
      const r=Math.floor(j/7),c=r%2?6-j%7:j%7;
      sprite('plank-floor',118+12*c,76+12*r,12/32);
    }
    if(build>42)sprite('bed',139,116,.81);
    if(build>43&&build<65){
      for(let j=0;j<build-43;j++) {
        const c=j<7?j:j<15?(j%2?0:6):j-15+(j>=18?1:0);
        const r=j<7?0:j<15?1+Math.floor((j-7)/2):5;
        sprite('wood-wall',118+c*12,77+r*12,.56);
      }
    }
    if(inside){
      pen.strokeStyle='#613823';pen.lineWidth=4;pen.strokeRect(112,64,84,72);
      sprite('woven-rug',163,130,.59);sprite('table',171,95,.68);
      sprite('chair',181,115,.62);sprite('potted-plant',119,86,.9);
      sprite('wall-lamp',152,83,.92);light(152,84,45,'#ffdb6b88');
    }
  }
  function collect(point,id,when){
    const p=t-when;
    if(p>=0&&p<1.04){pen.save();pen.globalAlpha=clamp(3-p*3,0,1);sprite(id,point.x-17*p,point.y-8-29*Math.sin(p*2.7),.75);pen.restore()}
  }
  function paint(){
    const ctx=pen;
    ctx.drawImage(floor,0,0);
    for(const [x,y,z] of water){
      const k=Math.sin(z+t*2.65),h=Math.sin(t*1.8+z);
      if(k>-.3)rect(x+Math.round(h*3),y,Math.round(k*4+3),1,k>.88?'#deffff':'#75e6df');
    }
    const layers=[];
    const at=(z,f)=>layers.push([z,f]);
    for(const a of trees)at(a.y,()=>sprite(a.kind,a.x,a.y,a.kind==='willow'?a.s*.61:a.s,-1,false,.016*Math.sin(t*2+a.x)));
    for(const a of flora)at(a.y,()=>sprite(a.id,a.x,a.y,a.s));
    at(66,foundation);
    if(!opened){
      at(110,()=>{
        shadow(tree.x,tree.y,18,5);
        if(cut<2)sprite('young-tree',tree.x,tree.y,1.86,-1,false,(cut===1?.105:.024)*Math.sin(t*(cut===1?22:2)));
        else{
          sprite('stump',tree.x,tree.y,1.1);
          const a=(t-after)/.37;
          if(a<1){ctx.save();ctx.globalAlpha=1-a*a;sprite('young-tree',tree.x,tree.y,1.86,-1,false,a*a*1.2);ctx.restore()}
          collect(tree,'log',after);
        }
      });
      at(118,()=>{shadow(178,116,16,4);sprite(['rock-intact','rock-damaged','rock-depleted'][broken],178,118,1.36);if(broken===2)collect(rock,'stone',started)});
    }
    at(116,()=>{shadow(228,116,14,4);sprite(opened?'chest-open':'chest-closed',228,116,1.13)});
    at(149,()=>{shadow(77,149,11);sprite('campfire',77,149,.81+Math.sin(t*10)*.04);light(77,137,18,'#ffac4055')});
    if(build===65&&!inside){
      at(138,()=>{ellipse(160,137,47,8,'#49331c55');sprite(job?.kind==='in'&&job.here?'cottage-open-lit':'cottage-closed-lit',154,143,1.12)});
    }
    at(player.y,()=>figure(player,false));at(carpenter.y,()=>figure(carpenter,true));
    layers.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]());
    for(const d of fx)rect(d.x,d.y,2,2,d.col);
    if(night>0){
      ctx.save();ctx.globalAlpha=night;
      ctx.fillStyle='rgba(25,27,75,.55)';
      ctx.beginPath();ctx.rect(0,0,W,H);
      if(inside)ctx.rect(112,64,84,72);
      ctx.fill('evenodd');
      if(inside){light(154,99,60,'#ffca6230')}
      else if(build===65){
        for(const x of [123,185]){light(x,121,29,'#ffb231a8');rect(x-4,116,8,9,'#ffe180bb')}
        light(154,94,67,'#fd995136');
      }
      for(let j=0;j<18;j++){
        const f=t*.78+j;
        ctx.globalAlpha=night*clamp(.5+.5*Math.sin(f*2.6),0,1);
        const x=(j*77)%230+26+Math.cos(f)*6,y=(j*113)%135+43+Math.sin(f)*8;
        rect(x,y,1.5,1.5,'#fff493');light(x,y,4,'#ffff8877');
      }
      ctx.restore();
    }
    for(const [x,y] of [[77,136],[58,151],[191,150]]){
      light(x,y,14+(x===77?22:7)*night+Math.sin(t*7),x===77?'#ff9433ce':'#ffb63683');
      if(x!==77)rect(x-1,y,3,3,'#ffe69d');
    }
    for(let j=0;j<6;j++){
      const f=(t*1.28+j*.19)%1;
      rect(76+Math.sin(j+t*4)*4,137-f*19,1,1,j%2?'#ffe578':'#ff9a31');
    }
    if(job?.kind==='move'&&!keys.size){ctx.strokeStyle='#ffffb5';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(job.x,job.y,5,2.5,0,0,tau);ctx.stroke()}
    // The walking characters use four different directions, with a glow only on the next target.
    const target=nextJob();
    let point=target==='tree'?[124,50]:target==='rock'?[178,94]:target==='chest'?[228,89]:target==='in'?[154,112]:null;
    if(point){
      const [x,y]=point,dy=Math.round(Math.sin(t*5)*2);
      for(let i=0;i<5;i++){
        rect(x-6+i,y-7+i+dy,13-2*i,3,'#533517');rect(x-5+i,y-7+i+dy,11-2*i,2,'#fff596');
      }
    }
    const N=box.querySelector('.island-bubble');
    N.hidden=!notice;
    if(notice){if(N.textContent!==notice.msg)N.textContent=notice.msg;N.style.left=clamp(notice.body.x/W*100,26,74)+'%';N.style.top=(notice.body.y-41)/H*100+'%'}
  }
  const find=s=>box.querySelector(s);
  const primary=find('.island-act'),playMode=find('.island-mode'),pause=find('.island-pause');
  let signature='';
  function updateUI(){
    const next=nextJob();
    const step=next==='tree'||next==='rock'?1:next==='chest'||next==='pause'?2:3;
    const phase=worker?.phase==='build'&&!build?'铺设地板':build===65?'木屋落成':build>=64?'安装房门':build>=43?'搭建墙体':build===42?'放置床铺':build?'铺设地板':'搬运建材';
    const sig=[next,phase,held,auto,freeze,inside,cut===2,broken===2].join();
    const count=opened?build+' / 65':Number(cut===2)+Number(broken===2)+' / 2';
    if(find('.island-num').textContent!==count){
      find('.island-meter').style.setProperty('--done',(build/65*100)+'%');
      find('.island-num').textContent=count;
    }
    if(sig===signature)return;
    signature=sig;
    const titles={
      tree:['去砍树',broken===2?'点亮起的树，挥斧清理地基。':'点树或岩石，清出一块空地。','点亮起的树或岩石。角色会走到旁边，自动换上斧头或矿镐。点地面也能自由走动。'],
      rock:['去采石','点岩石，换上矿镐开采。','点岩石清出最后一块地。建房材料提前备在右侧箱子里，接下来交给木匠。'],
      chest:['请木匠开工','点右侧木箱，取出建材。','地基已经清好。点木箱让木匠来取建材，再看他走到地基旁开工。'],
      pause:[held?'继续施工':'暂停施工',held?'木匠停下了，进度已保留。':'木匠在施工。试试暂停再继续。','木匠按蓝图施工。点击暂停，会停在当前步骤，继续后从下一步接着做。'],
      in:['走进木屋','天黑了，点门进屋看看。','点门让角色走进房子，查看铺好的地板和床。屋内可以移动，也能出门回到营地。'],
      out:['回到屋外','第一间木屋落成，今晚有家了。','点击屋内地板走动，或回到屋外。想自己从头玩一次，可以点「重玩」。']
    };
    const [action,tip,help]=titles[next];
    find('.island-label').textContent=opened?(held?'施工暂停':phase):'清理地基';
    find('.island-meter').hidden=!opened;
    find('.island-tip').textContent=tip;
    find('.island-step').textContent=inside?'完成':step+' / 3';
    find('.island-key').textContent=auto?(freeze?'演示已暂停 · 点场景接手':'自动演示中 · 点场景接手'):'点地面移动 · 方向键移动 · 空格互动';
    primary.textContent=action;
    playMode.textContent=auto?'自己玩':'自动演示';
    pause.textContent=freeze?'继续演示':'暂停演示';
    pause.hidden=!auto;
    onChange(help);
  }
  function useManual(){
    auto=false;freeze=false;wake();
    updateUI();
  }
  function action(kind=nextJob()){useManual();doJob(kind);updateUI()}
  function targetAt(x,y){
    if(inside)return y>127&&Math.abs(x-154)<18?'out':'move';
    if(cut<2&&Math.abs(x-124)<23&&y>36&&y<120)return 'tree';
    if(broken<2&&Math.abs(x-178)<24&&y>77&&y<128)return 'rock';
    if(!opened&&Math.abs(x-228)<21&&y>77&&y<130)return 'chest';
    if(opened&&build<65&&Math.abs(x-carpenter.x)<15&&Math.abs(y-carpenter.y+17)<22)return 'pause';
    if(build===65&&x>104&&x<204&&y>30&&y<147)return 'in';
    return 'move';
  }
  canvas.addEventListener('click',e=>{
    if(!ready)return;
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    useManual();canvas.focus({preventScroll:true});
    doJob(targetAt(x,y),x,y);
    updateUI();
  });
  const direction={arrowright:'right',arrowleft:'left',arrowup:'up',arrowdown:'down',a:'left',d:'right',s:'down',w:'up'};
  canvas.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const key=e.key.toLowerCase(),dir=direction[key];
    if(!dir&&key!==' '&&key!=='enter')return;
    e.preventDefault();e.stopPropagation();
    if(e.repeat)return;
    if(dir){useManual();keys.add(dir)}else action();
  });
  canvas.addEventListener('keyup',e=>keys.delete(direction[e.key.toLowerCase()]));
  canvas.addEventListener('blur',()=>keys.clear());
  primary.addEventListener('click',()=>action());
  playMode.addEventListener('click',()=>{init(!auto);canvas.focus({preventScroll:true})});
  pause.addEventListener('click',()=>{freeze=!freeze;updateUI();wake()});
  find('.island-reset').addEventListener('click',()=>{init(false);canvas.focus({preventScroll:true})});
  function drawFrame(now){
    frame=0;
    if(!visible||!ready||document.hidden||freeze)return;
    let delta=Math.min(.15,Math.max(0,(now-last)/1000));last=now;
    while(delta>0){const step=Math.min(delta,1/60);play(step);delta-=step}
    paint();updateUI();
    frame=requestAnimationFrame(drawFrame);
  }
  function wake(){
    if(!frame&&ready&&visible&&!document.hidden){
      last=performance.now();frame=requestAnimationFrame(drawFrame);
    }
  }
  const obs=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible)keys.clear();
    wake();
  });
  obs.observe(canvas);
  document.addEventListener('visibilitychange',()=>{keys.clear();wake()});
  init(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  atlas.onload=()=>{terrain();ready=true;paint();updateUI();wake()};
  atlas.onerror=()=>{find('.island-tip').textContent='场景暂时未加载，请刷新后重试。'};
  atlas.src='assets/island/sprites.png';
  return {refresh(){signature='';updateUI();wake()}};
}
