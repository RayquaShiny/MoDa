// Dino Game — runner solo MoDa. Sprites pixel-art dessinés en canvas, contrôles clavier + tactile.
export function createDinoClient({canvas,score,overlay,exit}){
 const ctx=canvas.getContext("2d"),W=900,H=520,G=410;
 let raf=0,dead=false,started=false,last=0,time=0,distance=0,spawn=0,flash=0;
 let y=G-58,vy=0,jumps=0,slide=0,hp=5,shield=0,magnet=0,boost=0;
 let obstacles=[],drops=[],particles=[],clean=()=>{},best=+(localStorage.getItem("moda.dino.best")||0),xp=+(localStorage.getItem("moda.dino.xp")||0),points=0,inventory={heart:0,shield:0,xp:0};
 const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const themes=[["#d8f1ff","#f6c76c","#b4d2ad","#765d4b"],["#10172d","#d9e7ff","#283c5a","#7f92b0"],["#2b172d","#ff805c","#713e36","#b56d4e"],["#dff4e8","#ffffff","#92bfa5","#527b69"],["#182033","#ff5e7d","#343b55","#8994ad"]];
 const names=["Désert","Nuit","Volcan","Forêt","GLITCH"];
 function jump(){if(dead){reset();return}if(!started){start();return}if(jumps<2){vy=jumps===0?-690:-610;jumps++}}
 function start(){started=true;dead=false;time=distance=0;hp=5;shield=magnet=boost=0;y=G-58;vy=0;jumps=0;slide=0;obstacles=[];drops=[];particles=[];points=0;spawn=.8;last=performance.now();overlay.textContent="";cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
 function reset(){start()}
 function hit(){if(shield>0){shield=0;burst(95,y+25,"#73e8ff",12);return}if(flash>0)return;hp--;flash=.9;burst(95,y+25,"#ff6d8d",8);if(hp<=0){dead=true;best=Math.max(best,points);localStorage.setItem("moda.dino.best",String(best));xp+=Math.floor(points/80);localStorage.setItem("moda.dino.xp",String(xp));overlay.textContent="GAME OVER\n"+points+" points · record "+best+"\nAppuie pour recommencer"}}
 function burst(x,yy,color,n){for(let i=0;i<n;i++)particles.push({x,y:yy,vx:rand(-150,150),vy:rand(-180,80),life:rand(.25,.65),color})}
 function spawnObstacle(){const chaos=time>=10,r=Math.random(),type=chaos?(r<.28?"cactus":r<.5?"rock":r<.72?"bird":r<.86?"ufo":"meteor"):(r<.68?"cactus":"rock");const size=type==="cactus"?rand(34,58):type==="rock"?rand(30,48):type==="bird"?rand(34,44):type==="ufo"?48:40;obstacles.push({type,x:W+30,w:size,h:type==="bird"?24:size,y:type==="bird"?G-rand(90,145):G-size,phase:rand(0,8),hit:false})}
 function spawnDrop(){const type=Math.random()<.42?"heart":Math.random()<.55?"shield":"xp";drops.push({type,x:W+20,y:G-rand(90,180),phase:rand(0,7),w:25,h:25})}
 function rects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
 function update(dt){
  time+=dt;const chaos=time>=10,phase=Math.floor(Math.max(0,time-10)/13),speed=(chaos?310+Math.min(390,(time-10)*17):260)*(boost>0?1.35:1);
  distance+=speed*dt;if(flash>0)flash-=dt;if(shield>0)shield-=dt;if(magnet>0)magnet-=dt;if(boost>0)boost-=dt;if(slide>0)slide-=dt;
  vy+=1750*dt;y+=vy*dt;if(y>=G-58){y=G-58;vy=0;jumps=0}
  spawn-=dt;if(spawn<=0){spawnObstacle();spawn=Math.max(.48,(chaos?.92:1.35)-Math.min(.3,(time-10)*.008))*rand(.8,1.25)}
  if(time>7&&Math.random()<dt*.24)spawnDrop();
  obstacles.forEach(o=>{o.x-=speed*dt;if(o.type==="bird")o.y+=Math.sin(time*7+o.phase)*.7;if(o.type==="meteor")o.y=G-115+Math.sin(time*9+o.phase)*35});
  obstacles=obstacles.filter(o=>o.x>-100);
  drops.forEach(d=>{d.x-=speed*dt;if(magnet>0&&Math.abs(d.x-110)<190&&Math.abs(d.y-(y+25))<150)d.x-=speed*dt*2});
  drops=drops.filter(d=>d.x>-50);
  const player={x:76,y:y+(slide>0?28:0),w:49,h:slide>0?29:56};
  for(const o of obstacles){const box={x:o.x+4,y:o.y+4,w:o.w-8,h:o.h-7};if(!o.hit&&rects(player,box)){o.hit=true;hit()}}
  for(const d of drops){if(!d.taken&&rects({x:player.x-10,y:player.y-10,w:player.w+20,h:player.h+20},d)){d.taken=true;if(d.type==="heart"){hp=Math.min(5,hp+1);inventory.heart++}if(d.type==="shield"){shield=8;inventory.shield++}if(d.type==="xp"){xp+=20;inventory.xp+=20;localStorage.setItem("moda.dino.xp",String(xp))}burst(d.x,d.y,d.type==="heart"?"#ff688a":d.type==="shield"?"#65ddff":"#ffd45d",10)}}drops=drops.filter(d=>!d.taken);
  particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;p.life-=dt});particles=particles.filter(p=>p.life>0);
  points=Math.floor(distance/9);if(points>best)best=points;
 }
 function pixel(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function drawDino(t){
  const run=Math.floor(t*12)%2,duck=slide>0,blink=Math.floor(t*2.3)%13===0;
  ctx.save();ctx.translate(76,y);
  if(shield>0){ctx.strokeStyle="rgba(90,220,255,.8)";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(26,28,38,43,0,0,Math.PI*2);ctx.stroke()}
  const body="#8edc69",dark="#4d9d58",light="#c5f49a";
  pixel(12,duck?27:18,34,duck?22:30,body);pixel(30,duck?15:2,25,25,body);pixel(47,duck?22:14,10,8,body);pixel(2,duck?31:24,14,7,dark);
  pixel(42,duck?19:8,5,blink?2:5,"#17212b");pixel(44,duck?18:7,2,2,"#fff");
  if(duck){pixel(8,44,40,9,dark)}else{pixel(15,46,9,run?12:7,dark);pixel(34,46,9,run?7:12,dark);pixel(17,55,12,4,light);pixel(35,55,12,4,light)}
  ctx.restore();
 }
 function draw(){
  const chaos=time>=10,biome=chaos?Math.min(4,1+Math.floor((time-10)/15)):0,p=themes[biome],night=biome===1;
  ctx.fillStyle=p[0];ctx.fillRect(0,0,W,H);
  ctx.fillStyle=p[1];ctx.beginPath();ctx.arc(740,92,night?27:38,0,Math.PI*2);ctx.fill();
  for(let i=0;i<8;i++){const xx=((i*145-distance*.13)%(W+120)+W+120)%(W+120)-50;ctx.fillStyle=p[2];ctx.fillRect(xx,275,85,135);ctx.fillRect(xx+18,245,48,38)}
  ctx.fillStyle=p[3];ctx.fillRect(0,G,W,H-G);ctx.fillStyle=biome===4?"#fa4e9a":"rgba(255,255,255,.35)";ctx.fillRect(0,G,W,4);
  for(let i=0;i<30;i++){const xx=(i*41-distance*.9%41+41)%W;pixel(xx,G+18+(i%4)*19,18,3,biome===4?"#ff68c1":"rgba(30,30,30,.2)")}
  obstacles.forEach(o=>{const x=o.x,yy=o.y;if(o.type==="cactus"){pixel(x+o.w*.35,yy,o.w*.38,o.h,"#31965b");pixel(x,yy+o.h*.45,o.w*.4,8,"#31965b");pixel(x+o.w*.6,yy+o.h*.3,o.w*.4,8,"#31965b")}else if(o.type==="rock"){pixel(x,yy+8,o.w,o.h-8,"#777f91");pixel(x+6,yy,o.w-12,12,"#a4aaba")}else if(o.type==="bird"){pixel(x,yy+10,o.w,10,"#a84f9d");pixel(x+o.w*.4,yy,o.w*.5,8,"#d28ac7");pixel(x+o.w*.25,yy-9,6,9,"#d28ac7")}else if(o.type==="ufo"){pixel(x,yy+12,o.w,13,"#8b83df");pixel(x+12,yy,o.w-24,14,"#d2d7ff");pixel(x+o.w/2-3,yy+24,6,9,"#ff6fd0")}else{pixel(x,yy,o.w,12,"#ff795a");pixel(x+8,yy+12,o.w-16,o.h-12,"#e8b15e")}});
  drops.forEach(d=>{ctx.fillStyle=d.type==="heart"?"#ff688a":d.type==="shield"?"#65ddff":"#ffd45d";ctx.beginPath();ctx.arc(d.x+12,d.y+12,12+Math.sin(time*6+d.phase)*2,0,Math.PI*2);ctx.fill();ctx.fillStyle="#18202c";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.fillText(d.type==="heart"?"♥":d.type==="shield"?"◆":"✦",d.x+12,d.y+17)});
  drawDino(time);
  particles.forEach(p=>{ctx.globalAlpha=clamp(p.life*2,0,1);pixel(p.x,p.y,5,5,p.color)});ctx.globalAlpha=1;
  if(chaos){ctx.fillStyle="rgba(255,0,130,.08)";for(let i=0;i<4;i++)pixel(rand(0,W),rand(0,H),rand(35,130),2,"rgba(255,0,130,.35)");if(Math.random()<.08){ctx.fillStyle="rgba(255,255,255,.1)";ctx.fillRect(0,rand(0,H),W,rand(2,8))}}
  if(flash>0&&Math.floor(flash*16)%2===0){ctx.fillStyle="rgba(255,255,255,.25)";ctx.fillRect(0,0,W,H)}
  ctx.fillStyle="#15202b";ctx.font="bold 17px system-ui";ctx.textAlign="left";ctx.fillText("BIOME : "+names[biome],22,32);ctx.textAlign="right";ctx.fillText((chaos?"⚠ CHAOS · ":"")+"MEILLEUR "+best,W-22,32);
 }
 function hud(){score.replaceChildren();const b=document.createElement("b");b.textContent="⭐ "+points+"  ·  "+ "❤️".repeat(hp)+"  ·  "+(shield>0?"🛡️ actif":"🛡️ —")+"  ·  XP "+xp;score.append(b)}
 function loop(now){if(!started||dead)return;const dt=Math.min(.035,Math.max(.001,(now-last)/1000));last=now;update(dt);draw();hud();raf=requestAnimationFrame(loop)}
 function keydown(e){const k=e.key.toLowerCase();if([" ","arrowup","w"].includes(k)){e.preventDefault();if(!e.repeat)jump()}if(["arrowdown","s"].includes(k)){e.preventDefault();slide=.58}}
 function pointer(e){e.preventDefault();jump()}
 function stop(){started=false;cancelAnimationFrame(raf);canvas.removeEventListener("pointerdown",pointer);removeEventListener("keydown",keydown);exit.removeEventListener("click",stop);overlay.textContent="";score.replaceChildren();clean()}
 function enter(){canvas.width=W;canvas.height=H;canvas.style.touchAction="none";overlay.style.whiteSpace="pre-line";overlay.style.fontSize="min(34px,6vw)";overlay.textContent="🦖 DINO GAME\n10 secondes normales… puis le chaos.\nTape ou appuie sur ESPACE pour commencer";canvas.addEventListener("pointerdown",pointer);addEventListener("keydown",keydown);exit.addEventListener("click",stop);clean=()=>{};return stop}
 return enter();
}
