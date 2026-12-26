(()=>{"use strict";
const c=document.getElementById("game"),g=c.getContext("2d",{alpha:false}),$=id=>document.getElementById(id),W=360,F=520;
const bikes={red:{color:"#e95f45",price:0,speed:1,jump:1,detail:"標準性能"},blue:{color:"#4c9ee8",price:30,speed:1.04,jump:.98,detail:"速度+4%"},green:{color:"#59b86b",price:60,speed:.98,jump:1.05,detail:"ジャンプ力+5%"},mtb:{color:"#f0a83c",price:90,speed:.94,jump:1.12,detail:"速度-6%・ジャンプ力+12%"},road:{color:"#d9e5ef",price:120,speed:1.1,jump:.94,detail:"速度+10%・ジャンプ力-6%"}};
const btn={red:"bikeRed",blue:"bikeBlue",green:"bikeGreen",mtb:"bikeMtb",road:"bikeRoad"};
let state="title",last=0,rafId=0,t=0,dist=0,score=0,speed=190,spawn=1,coinSpawn=1.2,lastObstacleType=null,obs=[],coins=[],particles=[],got=0,jumpBuffer=0;
const storage={get(key,fallback=null){try{const value=window.localStorage.getItem(key);return value===null?fallback:value}catch(e){return fallback}},set(key,value){try{const text=String(value);window.localStorage.setItem(key,text);return window.localStorage.getItem(key)===text}catch(e){return false}},remove(key){try{window.localStorage.removeItem(key);return window.localStorage.getItem(key)===null}catch(e){return false}}};
let muted=storage.get("chappyRiderMuted")==="true",audioCtx=null,vibrationOn=storage.get("chappyRiderVibration")!=="false";
const savedNumber=(key,fallback=0)=>{const n=Number(storage.get(key,String(fallback))),value=Math.floor(n);return Number.isSafeInteger(value)&&value>=0?value:fallback};
let best=savedNumber("chappyRiderBest"),wallet=savedNumber("chappyRiderCoins"),unlocked;
try{unlocked=JSON.parse(storage.get("chappyRiderUnlocked",'["red"]'))}catch(e){unlocked=["red"]}
if(!Array.isArray(unlocked))unlocked=["red"];unlocked=[...new Set(unlocked.filter(k=>Object.prototype.hasOwnProperty.call(bikes,k)))];if(!unlocked.includes("red"))unlocked.unshift("red");
let bike=storage.get("chappyRiderBike","red")||"red";if(!Object.prototype.hasOwnProperty.call(bikes,bike)||!unlocked.includes(bike))bike="red";
let p={x:76,y:F-38,vy:0,on:true,frame:0};const rnd=(a,b)=>a+Math.random()*(b-a);
function sound(f=440,d=.08,type="sine",v=.045){if(muted)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioCtx)audioCtx=new AC();if(audioCtx.state==="suspended")audioCtx.resume();const o=audioCtx.createOscillator(),a=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(f,audioCtx.currentTime);a.gain.setValueAtTime(v,audioCtx.currentTime);a.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+d);o.connect(a);a.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d)}catch(e){}}
function vibrate(p){if(vibrationOn&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}}
function save(){const entries=[["chappyRiderCoins",wallet],["chappyRiderUnlocked",JSON.stringify(unlocked)],["chappyRiderBike",bike],["chappyRiderBest",best]].map(([key,value])=>({key,value:String(value),previous:storage.get(key,null)}));const attempted=[];for(const entry of entries){attempted.push(entry);if(!storage.set(entry.key,entry.value)){for(const item of attempted.reverse()){if(item.previous===null)storage.remove(item.key);else storage.set(item.key,item.previous)}garageUI();return false}}garageUI();return true}
function garageUI(){$("walletCoins").textContent=wallet;$("garageCoins").textContent=wallet;Object.keys(bikes).forEach(k=>{$(k+"Status").textContent=(unlocked.includes(k)?(bike===k?"✓ 使用中":"選択する"):"🔒 未解放")+" · "+bikes[k].detail;$(btn[k]).classList.toggle("selected",bike===k)})}
function hud(){$("distance").textContent=Math.floor(dist)+" m";$("score").textContent=Math.floor(score);$("walletCoins").textContent=wallet}
function reset(){t=dist=score=0;speed=190;spawn=1;coinSpawn=1.2;lastObstacleType=null;obs=[];coins=[];particles=[];got=0;jumpBuffer=0;p={x:76,y:F-38,vy:0,on:true,frame:0};hud()}
function start(){stopLoop();reset();state="play";["titleScreen","garageScreen","gameOverScreen","pauseScreen"].forEach(id=>$(id).classList.add("hidden"));$("pauseBtn").classList.remove("hidden");last=performance.now();scheduleLoop()}
function jump(){if(state==="play")jumpBuffer=.16}
function performJump(){p.vy=-485*bikes[bike].jump;p.on=false;jumpBuffer=0;sound(620,.07,"triangle");vibrate(18)}
function over(){if(state!=="play")return;state="over";sound(150,.22,"sawtooth",.06);vibrate([70,35,100]);$("pauseBtn").classList.add("hidden");const isNewRecord=Math.floor(score)>best;best=Math.max(best,Math.floor(score));const saved=save();$("saveWarning").classList.toggle("hidden",saved);$("newRecord").classList.toggle("hidden",!isNewRecord);if(isNewRecord){sound(880,.12,"sine",.035);sound(1175,.16,"sine",.025)}$("bestScore").textContent=best;$("finalScore").textContent=Math.floor(score);$("finalDistance").textContent=Math.floor(dist)+" m";$("finalBest").textContent=best;$("runCoins").textContent=got;$("finalCoins").textContent=wallet;$("gameOverScreen").classList.remove("hidden")}
function obstacle(){let r=Math.random(),type=r<.55?"cone":r<.78?"hole":"barrier";const conflictingPair=(lastObstacleType==="hole"&&type==="barrier")||(lastObstacleType==="barrier"&&type==="hole");if(conflictingPair||(type==="hole"&&lastObstacleType==="hole"))type="cone";lastObstacleType=type;let d=type==="cone"?[22,30]:type==="hole"?[42,12]:[34,38];obs.push({x:W+15,y:F-d[1],w:d[0],h:d[1],type,passed:false})}
function coinLine(){const n=Math.random()<.35?3:2,y=rnd(F-108,F-94),step=30;for(let i=0;i<n;i++)coins.push({x:W+12+i*step,y:y-(i===1?6:0),phase:rnd(0,6),taken:false})}
function update(dt){t+=dt;dist+=speed*dt/10;score+=dt*10;speed=Math.min(315,190+t*1.35)*bikes[bike].speed;jumpBuffer=Math.max(0,jumpBuffer-dt);const wasAirborne=!p.on;p.vy+=1180*dt;p.y+=p.vy*dt;if(p.y>=F-38){p.y=F-38;p.vy=0;p.on=true;if(wasAirborne){sound(185,.055,"triangle",.025);for(let i=0;i<6;i++){particles.push({x:p.x+25+rnd(-10,10),y:F-8+rnd(-2,2),vx:rnd(-48,48),vy:rnd(-65,-18),life:.28,maxLife:.28,dust:true})}}}if(jumpBuffer>0&&p.on)performJump();p.frame+=dt*12;spawn-=dt;if(spawn<=0){obstacle();let gap=Math.max(1.15,1.6-t*.004);spawn=rnd(gap,gap+.55)}coinSpawn-=dt;if(coinSpawn<=0){coinLine();coinSpawn=rnd(1.7,2.5)}
for(let o of obs){o.x-=speed*dt;const px=p.x+7,py=p.y+7,pw=34,ph=29;const overlapX=px<o.x+o.w-3&&px+pw>o.x+3;if(!o.passed&&o.x+o.w<p.x){o.passed=true;score+=50}if(o.type==="hole"){const holeX=px+pw>o.x+5&&px<o.x+o.w-5;if(holeX&&p.on&&p.y>=F-38){over();return}}else{const overlapY=py<o.y+o.h-2&&py+ph>o.y+4;let hit=overlapX&&overlapY;if(o.type==="cone"){const left=Math.max(px,o.x+2),right=Math.min(px+pw,o.x+20),nearestX=Math.max(left,Math.min(o.x+11,right)),surfaceY=o.y+2+Math.abs(nearestX-(o.x+11))*(24/9);hit=left<right&&py<o.y+26&&py+ph>surfaceY}if(hit){over();return}}}
obs=obs.filter(o=>o.x>-70);for(let q of coins){q.x-=speed*dt;q.phase+=dt*5;if(!q.taken){const coinX=q.x,coinY=q.y+Math.sin(q.phase)*3;const playerCenterX=p.x+25,playerCenterY=p.y+18;const dx=playerCenterX-coinX,dy=playerCenterY-coinY;if(dx*dx+dy*dy<24*24){q.taken=true;got++;wallet++;score+=25;if(!save()){q.taken=false;got--;wallet--;score-=25;continue}for(let i=0;i<8;i++){const a=Math.PI*2*i/8;particles.push({x:coinX,y:coinY,vx:Math.cos(a)*rnd(35,85),vy:Math.sin(a)*rnd(35,85),life:.38,maxLife:.38})}sound(920,.09,"sine",.05);vibrate(35)}}}coins=coins.filter(q=>q.x>-30&&!q.taken);for(const q of particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=150*dt;q.life-=dt}particles=particles.filter(q=>q.life>0);hud()}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function bg(){let z=t*speed*.12;rect(0,0,W,640,"#9bdcf3");for(let i=0;i<5;i++){let x=((i*105-z*.18)%(W+90)+W+90)%(W+90)-45;rect(x,105+i%2*28,34,8,"#e9f8ff");rect(x+8,97+i%2*28,20,8,"#e9f8ff")}for(let i=0;i<8;i++){let x=((i*65-z*.45)%(W+70)+W+70)%(W+70)-55,bw=34+i%3*12,bh=100+i*37%100;rect(x,F-42-bh,bw,bh,"#6ca7bf");rect(x+4,F-36-bh,bw-8,bh-8,"#82bbce");for(let y=F-30-bh;y<F-12;y+=19)for(let xx=x+8;xx<x+bw-5;xx+=14)rect(xx,y,6,8,"#f9dc8a")}rect(0,F-44,W,44,"#e2c28a");rect(0,F-40,W,5,"#f8e1ad");rect(0,F,W,120,"#45566a");rect(0,F,W,7,"#f6d47b");for(let x=-40;x<W+40;x+=78){let xx=((x-z)%(W+78)+W+78)%(W+78)-40;rect(xx,F+70,38,5,"#e8e4d3")}}
function player(){
let x=p.x,y=p.y,b=p.on?Math.sin(p.frame)*1.5:0,style=bikes[bike];
const rear=x+10,front=x+40,cy=y+30+b,mtb=bike==="mtb",road=bike==="road";
const tire=mtb?10:road?5:8;
// Ground shadow tracks jump height to make airtime easier to read.
const jumpHeight=Math.max(0,(F-38)-y);
const shadowScale=Math.max(.38,1-jumpHeight/150);
g.globalAlpha=Math.max(.12,.32-jumpHeight/420);
g.fillStyle="#26384b";g.beginPath();
g.ellipse(x+25,F-7,19*shadowScale,4*shadowScale,0,0,Math.PI*2);g.fill();
g.globalAlpha=1;
g.lineCap="round";g.lineJoin="round";
// Tires and rims
g.strokeStyle="#172b3e";g.lineWidth=mtb?5:road?2.5:3;
g.beginPath();g.arc(rear,cy,tire,0,Math.PI*2);g.arc(front,cy,tire,0,Math.PI*2);g.stroke();
g.strokeStyle=mtb?"#c8d2dc":"#dce8ef";g.lineWidth=mtb?1.5:1;
g.beginPath();g.arc(rear,cy,tire-3,0,Math.PI*2);g.arc(front,cy,tire-3,0,Math.PI*2);g.stroke();
// Rotating wheel spokes make forward motion visible.
g.strokeStyle="#dce8ef";g.lineWidth=1;
const wheelAngle=t*speed*.035;
for(const wx of [rear,front]){
  g.beginPath();
  for(let k=0;k<4;k++){
    const a=wheelAngle+k*Math.PI/2;
    g.moveTo(wx+Math.cos(a)*2,cy+Math.sin(a)*2);
    g.lineTo(wx+Math.cos(a)*(tire-2),cy+Math.sin(a)*(tire-2));
  }
  g.stroke();
}
// Frame geometry
const seat={x:x+19,y:y+17+b},crank={x:x+27,y:y+29+b},head={x:x+32,y:y+15+b};
g.strokeStyle=style.color;g.lineWidth=mtb?4:road?2.4:3.2;
g.beginPath();
g.moveTo(rear,cy);g.lineTo(seat.x,seat.y);g.lineTo(crank.x,crank.y);g.lineTo(rear,cy);
g.moveTo(seat.x,seat.y);g.lineTo(head.x,head.y);g.lineTo(crank.x,crank.y);
g.moveTo(head.x,head.y);g.lineTo(front,cy);g.stroke();
// Seat and handlebars
g.strokeStyle="#263e58";g.lineWidth=3;
g.beginPath();g.moveTo(seat.x-4,seat.y-2);g.lineTo(seat.x+5,seat.y-2);g.moveTo(head.x,head.y);g.lineTo(head.x+5,head.y-4);g.stroke();
if(road){
g.beginPath();g.moveTo(head.x+5,head.y-4);g.lineTo(head.x+10,head.y-2);g.lineTo(head.x+7,head.y+3);g.lineTo(head.x+4,head.y+1);g.stroke();
}else{
g.beginPath();g.moveTo(head.x+3,head.y-5);g.lineTo(head.x+9,head.y-5);g.stroke();
}
// MTB fork, suspension and knobby tire accents
if(mtb){
g.strokeStyle="#e7edf2";g.lineWidth=2;
g.beginPath();g.moveTo(head.x+1,head.y+1);g.lineTo(front-2,cy-1);g.stroke();
g.strokeStyle="#172b3e";g.lineWidth=1.5;
for(let a=0;a<8;a++){let ang=a*Math.PI/4;g.beginPath();g.moveTo(rear+Math.cos(ang)*8,cy+Math.sin(ang)*8);g.lineTo(rear+Math.cos(ang)*11,cy+Math.sin(ang)*11);g.moveTo(front+Math.cos(ang)*8,cy+Math.sin(ang)*8);g.lineTo(front+Math.cos(ang)*11,cy+Math.sin(ang)*11);g.stroke()}
}
// Rider: alternate the legs while pedaling on the ground.
const pedalPhase=p.on?Math.sin(p.frame*1.8):0;
const pedalLift=p.on?Math.cos(p.frame*1.8):0;
g.strokeStyle="#263e58";g.lineWidth=3;
g.beginPath();
g.moveTo(x+23,y+18+b);g.lineTo(x+20+pedalPhase*2,y+25+b+pedalLift*1.5);g.lineTo(crank.x+pedalPhase*2,crank.y+pedalLift*1.5);
g.moveTo(x+25,y+18+b);g.lineTo(x+28-pedalPhase*2,y+25+b-pedalLift*1.5);g.lineTo(crank.x-pedalPhase*2,crank.y-pedalLift*1.5);
g.stroke();
// Upper body tilts forward while riding and tucks slightly during a jump.
const airborne=p.on?0:Math.min(1,Math.abs(p.vy)/485);
const lean=airborne*2.2;
g.beginPath();
g.moveTo(x+24,y+11+b);
g.lineTo(x+20+lean,y+19+b);
g.lineTo(x+28+lean,y+23+b);
g.stroke();
g.fillStyle="#f2c29b";g.beginPath();g.arc(x+27,y+5+b,4,0,Math.PI*2);g.fill();
g.fillStyle="#34465a";g.beginPath();g.arc(x+27,y+3+b,4.5,Math.PI,Math.PI*2);g.fill();
g.strokeStyle="#2f78a5";g.lineWidth=4;g.beginPath();g.moveTo(x+22,y+13+b);g.lineTo(x+29,y+17+b);g.stroke();
}
function drawObstacle(o){
if(o.type==="cone"){
  // Reflective traffic cone with a clear triangular silhouette.
  g.fillStyle="#d96a27";g.beginPath();g.moveTo(o.x+11,o.y+2);g.lineTo(o.x+20,o.y+26);g.lineTo(o.x+2,o.y+26);g.closePath();g.fill();
  g.fillStyle="#fff0d1";g.beginPath();g.moveTo(o.x+7,o.y+16);g.lineTo(o.x+16,o.y+16);g.lineTo(o.x+18,o.y+21);g.lineTo(o.x+5,o.y+21);g.closePath();g.fill();
  rect(o.x,o.y+26,22,4,"#6d4a3a");
}else if(o.type==="barrier"){
  rect(o.x+3,o.y+5,28,7,"#f4e6c8");
  for(let k=0;k<4;k++){g.fillStyle=k%2?"#f4e6c8":"#e45b43";g.beginPath();g.moveTo(o.x+4+k*7,o.y+5);g.lineTo(o.x+10+k*7,o.y+5);g.lineTo(o.x+7+k*7,o.y+12);g.lineTo(o.x+1+k*7,o.y+12);g.closePath();g.fill()}
  rect(o.x+7,o.y+12,4,22,"#8c654b");rect(o.x+24,o.y+12,4,22,"#8c654b");
}else{
  // Dark recessed pit with a subtle inner edge.
  rect(o.x,o.y+4,o.w,o.h-4,"#26384b");rect(o.x+4,o.y+6,o.w-8,3,"#172638");
  rect(o.x+3,o.y+o.h-3,o.w-6,2,"#52667a");
}
}
function draw(){bg();for(let o of obs)drawObstacle(o);for(let q of coins){
  const y=q.y+Math.sin(q.phase)*3;
  const pulse=1+Math.sin(q.phase*1.7)*.08;
  const spin=Math.max(.22,Math.abs(Math.cos(q.phase*.8)));
  g.globalAlpha=.18+(.08*(1+Math.sin(q.phase*1.7)));
  g.fillStyle="#fff0a3";g.beginPath();g.arc(q.x,y,13*pulse,0,Math.PI*2);g.fill();
  g.globalAlpha=1;
  g.fillStyle="#a9651d";g.beginPath();g.ellipse(q.x,y,10*pulse*spin,10*pulse,0,0,Math.PI*2);g.fill();
  g.fillStyle="#ffd34e";g.beginPath();g.ellipse(q.x,y,8*pulse*spin,8*pulse,0,0,Math.PI*2);g.fill();
  if(spin>.55){g.fillStyle="#fff0a3";rect(q.x-1.5,y-5,3,10)}
}for(const q of particles){g.globalAlpha=Math.max(0,q.life/q.maxLife);g.fillStyle=q.dust?"#d9c6a2":"#fff0a3";g.beginPath();g.arc(q.x,q.y,q.dust?2.8:2.5,0,Math.PI*2);g.fill()}g.globalAlpha=1;player()}
function scheduleLoop(){if(state==="play"&&!rafId)rafId=requestAnimationFrame(loop)}
function stopLoop(){if(rafId){cancelAnimationFrame(rafId);rafId=0}}
function loop(now){rafId=0;if(state!=="play")return;let dt=Math.min((now-last)/1000,.035);last=now;update(dt);draw();scheduleLoop()}
function garage(from){state="garage";$("pauseBtn").classList.add("hidden");$("titleScreen").classList.add("hidden");$("gameOverScreen").classList.add("hidden");$("garageScreen").classList.remove("hidden");$("garageBackBtn").dataset.from=from;$("garageMessage").textContent="コインを集めて新しい自転車を解放しよう！";garageUI();draw()}
function pause(){if(state==="play"){state="paused";stopLoop();$("pauseScreen").classList.remove("hidden")}else if(state==="paused"){state="play";$("pauseScreen").classList.add("hidden");last=performance.now();scheduleLoop()}}
function choose(k){const d=bikes[k];const previous={wallet,unlocked:[...unlocked],bike};if(!unlocked.includes(k)){if(wallet<d.price){$("garageMessage").textContent="あと"+(d.price-wallet)+"コイン必要だよ！";return}wallet-=d.price;unlocked.push(k)}bike=k;if(!save()){wallet=previous.wallet;unlocked=previous.unlocked;bike=previous.bike;garageUI();$("garageMessage").textContent="保存できなかったため変更を取り消したよ。端末の空き容量やブラウザ設定を確認してね。"}else $("garageMessage").textContent=k.toUpperCase()+(previous.unlocked.includes(k)?"を選択したよ！":"を解放したよ！");draw()}
c.addEventListener("pointerdown",e=>{e.preventDefault();jump()},{passive:false});
// Restore saved audio and vibration preferences in the controls on startup.
$("soundBtn").textContent=muted?"🔇":"🔊";
$("soundBtn").setAttribute("aria-label",muted?"効果音をオンにする":"効果音をオフにする");
$("vibeBtn").textContent=vibrationOn?"📳":"📴";
$("vibeBtn").setAttribute("aria-label",vibrationOn?"振動をオフにする":"振動をオンにする");
$("soundBtn").onclick=()=>{const next=!muted;if(!storage.set("chappyRiderMuted",String(next))){$("soundBtn").setAttribute("aria-label","効果音設定を保存できませんでした");return}muted=next;$("soundBtn").textContent=muted?"🔇":"🔊";$("soundBtn").setAttribute("aria-label",muted?"効果音をオンにする":"効果音をオフにする");if(!muted)sound(700,.07)};
$("vibeBtn").onclick=()=>{const next=!vibrationOn;if(!storage.set("chappyRiderVibration",String(next))){$("vibeBtn").setAttribute("aria-label","振動設定を保存できませんでした");return}vibrationOn=next;$("vibeBtn").textContent=vibrationOn?"📳":"📴";$("vibeBtn").setAttribute("aria-label",vibrationOn?"振動をオフにする":"振動をオンにする");if(vibrationOn)vibrate(25)};
$("pauseBtn").onclick=pause;$("resumeBtn").onclick=pause;$("pauseTitleBtn").onclick=()=>{$("pauseScreen").classList.add("hidden");$("pauseBtn").classList.add("hidden");state="title";reset();$("titleScreen").classList.remove("hidden");draw()};
document.addEventListener("keydown",e=>{if(e.code==="Escape"){e.preventDefault();pause();return}if(e.code!=="Space"&&e.code!=="ArrowUp")return;const target=e.target;const nativeControl=target instanceof HTMLElement&&target.closest("button,input,select,textarea,a,[contenteditable=true]");if(nativeControl)return;if(state==="play"){e.preventDefault();jump()}else if(state==="title"){e.preventDefault();start()}else if(state==="paused"){e.preventDefault();pause()}});
$("startBtn").onclick=start;$("retryBtn").onclick=start;$("garageBtn").onclick=()=>garage("title");$("resultGarageBtn").onclick=()=>garage("result");
$("garageBackBtn").onclick=()=>{$("garageScreen").classList.add("hidden");if($("garageBackBtn").dataset.from==="result"){$("gameOverScreen").classList.remove("hidden");state="over"}else{$("titleScreen").classList.remove("hidden");state="title"}draw()};
Object.keys(bikes).forEach(k=>$(btn[k]).onclick=()=>choose(k));
$("titleBtn").onclick=()=>{$("gameOverScreen").classList.add("hidden");$("titleScreen").classList.remove("hidden");state="title";reset();draw()};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="play"){state="paused";stopLoop();$("pauseScreen").classList.remove("hidden")}});
reset();garageUI();$("bestScore").textContent=best;draw();
})();