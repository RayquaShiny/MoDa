// Dino Game — runner solo de MoDa. Le jeu reste fermé et son nom masqué par défaut dans stats/maintenance.
export function createDinoClient({canvas,score,overlay,exit}){
 const ctx=canvas.getContext("2d");let raf=0,dead=false,paused=false,last=0,elapsed=0,dist=0,spawn=0,shake=0;
 let hp=5,inv=0,jump=0,vy=0,slide=0,items=[],dust=[],best=+(localStorage.getItem("moda.dino.best")||0),xp=+(localStorage.getItem("moda.dino.xp")||0),scoreNow=0;
 const down=new Set();let clean=()=>{};
 const W=800,H=560,ground=430;
 function key(e,on){const k=e.key.toLowerCase();if([" ","arrowup","w"].includes(k)){e.preventDefault();if(on)jumpNow()}if(["arrowdown","s"].includes(k)){if(on)slide=0.55;}}
 function jumpNow(){if(dead){reset();return}if(jump===0){vy=-650;jump=1}else if(jump===1){vy=-590;jump=2}}
 function reset(){dead=false;elapsed=dist=spawn=0;hp=5;inv=0;jump=0;vy=slide=0;items=[];scoreNow=0;last=performance.now();overlay.textContent="";raf=requestAnimationFrame(loop)}
 const addScore=()=>{scoreNow=Math.floor(dist/8);score.replaceChildren();const a=document.createElement("b");a.textContent="⭐ "+scoreNow+" · ❤️ "+hp+" · XP "+xp;score.append(a)};
 function hit(){if(inv>0)return;hp--;inv=1.15;shake=9;if(hp<=0){dead=true;best=Math.max(best,scoreNow);localStorage.setItem("moda.dino.best",best);overlay.textContent="GAME OVER\n"+scoreNow+" points · appuie pour recommencer";}}
 function spawnItem(){const chaos=elapsed>=10;const r=Math.random();items.push({x:830,y:ground-48,w:r<.55?24: r<.85?42:52,h:r<.55?48: r<.85?65:38,type:r<.55?"cactus":r<.85?"rock":"bird",phase:Math.random()*6})}
 function drawDino(x,y,t){ctx.save();ctx.translate(x,y);ctx.fillStyle="#a6e66e";ctx.fillRect(0,12,42,30);ctx.fillRect(25,0,25,24);ctx.fillRect(42,5,7,5);ctx.fillStyle="#101820";ctx.fillRect(43,7,4,4);ctx.fillStyle="#8ad45a";if(slide>0)ctx.fillRect(3,30,40,12);else{ctx.fillRect(7,40,9,12+(Math.sin(t*14)>0?4:0));ctx.fillRect(29,40,9,12+(Math.sin(t*14)<0?4:0));}ctx.fillRect(0,20,10,7);ctx.restore()}
 function frame(t){if(dead||paused)return;const dt=Math.min(.04,(t-last)/1000||.016);last=t;elapsed+=dt;dist+=dt*(elapsed<10?220:220+Math.min(500,(elapsed-10)*18));if(inv>0)inv-=dt;if(slide>0)slide-=dt;
  vy+=1500*dt;let py=ground-52+(jump?0:0);if(jump){py+=0; if(window.__dinoY==null)window.__dinoY=ground-52;window.__dinoY+=vy*dt;if(window.__dinoY>=ground-52){window.__dinoY=ground-52;vy=0;jump=0}}else window.__dinoY=ground-52;
  spawn-=dt;if(spawn<=0){spawnItem();spawn=Math.max(.48,1.35-(elapsed>10?(elapsed-10)*.012:0))* (.7+Math.random()*.7)}
  const speed=elapsed<10?260:260+Math.min(520,(elapsed-10)*20);
  items.forEach(o=>o.x-=speed*dt);items=items.filter(o=>o.x>-80);
  const playerH=slide>0?27:48,playerY=window.__dinoY+(slide>0?22:0);
  for(const o of items){const h=o.type==="bird"?o.h: o.h;if(o.x<100+42&&o.x+o.w>65&&playerY+playerH>ground-h&&playerY<ground){if(!o.hit){o.hit=true;hit()}}}
  ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.82}
  const night=(Math.floor(elapsed/18)%2)===1;ctx.fillStyle=night?"#10162b":"#d9f3ff";ctx.fillRect(0,0,W,H);
  ctx.fillStyle=night?"#e9efff":"#ffcf68";ctx.beginPath();ctx.arc(690,100,night?30:42,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=night?"#202943":"#c0d8c6";for(let i=0;i<8;i++){const x=((i*150-dist*.12)%1000+1000)%1000;ctx.fillRect(x,300,90,130)}
  ctx.fillStyle=night?"#b9c9dc":"#574f42";ctx.fillRect(0,ground,W,130);ctx.fillStyle=night?"#7186a1":"#b9a17c";ctx.fillRect(0,ground,W,5);
  for(let i=0;i<22;i++){let x=(i*49-dist*.7%49+49)%800;ctx.fillRect(x,ground+25+(i%3)*22,24,3)}
  drawDino(65,window.__dinoY,elapsed);
  for(const o of items){ctx.fillStyle=o.type==="cactus"?"#378b52":o.type==="rock"?"#747b8b":"#a54b7d";if(o.type==="bird"){ctx.fillRect(o.x,o.y-((Math.sin(elapsed*8+o.phase))*14),o.w,13);ctx.fillRect(o.x+8,o.y-20,o.w-16,12)}else{ctx.fillRect(o.x,ground-o.h,o.w,o.h);if(o.type==="cactus"){ctx.fillRect(o.x-10,ground-o.h+16,12,8);ctx.fillRect(o.x+o.w-2,ground-o.h+25,12,8)}}}
  if(elapsed>=10){ctx.fillStyle="rgba(255,0,120,.08)";for(let i=0;i<5;i++)ctx.fillRect(Math.random()*W,Math.random()*H,Math.random()*160+20,2)}
  ctx.restore();
  if(!dead){addScore();if(scoreNow>best&&scoreNow%100===0){xp+=2;localStorage.setItem("moda.dino.xp",xp)}}raf=requestAnimationFrame(frame)}
 const kd=e=>key(e,true),ku=e=>key(e,false),click=()=>jumpNow();
 function enter(){canvas.width=800;canvas.height=560;overlay.style.whiteSpace="pre-line";overlay.style.fontSize="min(38px,7vw)";overlay.textContent="DINO GAME\nAppuie pour commencer";const start=()=>{if(dead||!raf)reset();else jumpNow()};canvas.addEventListener("pointerdown",start);addEventListener("keydown",kd);addEventListener("keyup",ku);exit.addEventListener("click",stop);clean=()=>{canvas.removeEventListener("pointerdown",start);removeEventListener("keydown",kd);removeEventListener("keyup",ku);exit.removeEventListener("click",stop)};return stop}
 function stop(){cancelAnimationFrame(raf);raf=0;clean();overlay.textContent="";score.replaceChildren();window.__dinoY=undefined}
 return enter();
}
