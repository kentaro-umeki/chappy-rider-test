(()=>{"use strict";
const c=document.getElementById("game"),g=c.getContext("2d",{alpha:false}),$=id=>document.getElementById(id),W=360,F=520;
const bikes={red:{color:"#e95f45",price:0,type:"city"},blue:{color:"#4c9ee8",price:30,type:"city"},green:{color:"#59b86b",price:60,type:"city"},mtb:{color:"#f0a83c",price:90,type:"mtb"},road:{color:"#d9e5ef",price:120,type:"road"}};red:{color:"#e95f45",price:0},blue:{color:"#4c9ee8",price:30},green:{color:"#59b86b",price:60}};
let state="title",last=0,t=0,dist=0,score=0,speed=190,spawn=1,coinSpawn=1.2,obs=[],coins=[],fx=[],got=0;
let muted=localStorage.getItem("chappyRiderMuted")==="true",audioCtx=null;
let vibrationOn=localStorage.getItem("chappyRiderVibration")!=="false";
let best=+(localStorage.getItem("chappyRiderBest")||0),wallet=+(localStorage.getItem("chappyRiderCoins")||0),unlocked=JSON.parse(localStorage.getItem("chappyRiderUnlocked")||'["red"]'),bike=localStorage.getItem("chappyRiderBike")||"red";
if(!Array.isArray(unlocked)||!unlocked.includes("red"))unlocked=["red"];if(!unlocked.includes(bike))bike="red";
let p={x:76,y:F-38,vy:0,on:true,frame:0};const rnd=(a,b)=>a+Math.random()*(b-a);
function sound(freq=440,duration=.08,type="sine",volume=.045){
 if(muted)return;
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 if(!audioCtx)audioCtx=new AC();if(audioCtx.state==="suspended")audioCtx.resume();
 const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,audioCtx.currentTime);
 gain.gain.setValueAtTime(volume,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);
 osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);
 }catch(e){}
}
function setSoundButton(){$("soundBtn").textContent=muted?"🔇":"🔊";$("soundBtn").setAttribute("aria-label",muted?"サウンドON":"サウンドOFF")}
function vibrate(pattern){if(!vibrationOn||!navigator.vibrate)return;try{navigator.vibrate(pattern)}catch(e){}}
function setVibeButton(){$("vibeBtn").textContent=vibrationOn?"📳":"📴";$("vibeBtn").setAttribute("aria-label",vibrationOn?"振動ON":"振動OFF")}
function save(){localStorage.setItem("chappyRiderCoins",wallet);localStorage.setItem("chappyRiderUnlocked",JSON.stringify(unlocked));localStorage.setItem("chappyRiderBike",bike);localStorage.setItem("chappyRiderBest",best);updateGarage()}
function updateGarage(){$("walletCoins").textContent=wallet;$("garageCoins").textContent=wallet;for(let k of Object.keys(bikes)){$(k+"Status").textContent=unlocked.includes(k)?(bike===k?"✓ 使用中":"選択する"):"🔒 未解放";$(k==="red"?"bikeRed":k==="blue"?"bikeBlue":"bikeGreen").classList.toggle("selected",bike===k)}}
function hud(){$("distance").textContent=Math.floor(dist)+" m";$("score").textContent=Math.floor(score);$("walletCoins").textContent=wallet}
function reset(){t=dist=score=0;speed=190;spawn=1;coinSpawn=1.2;obs=[];coins=[];fx=[];got=0;p={x:76,y:F-38,vy:0,on:true,frame:0};hud()}
function start(){reset();state="play";$("titleScreen").classList.add("hidden");$("garageScreen").classList.add("hidden");$("gameOverScreen").classList.add("hidden");$("pauseScreen").classList.add("hidden");$("pauseBtn").classList.remove("hidden");last=performance.now();requestAnimationFrame(loop)}
function jump(){if(state==="play"&&p.on){p.vy=-485;p.on=false;sound(620,.07,"triangle");vibrate(18)}}
function over(){if(state!=="play")return;state="over";sound(150,.22,"sawtooth",.06);vibrate([70,35,100]);$("pauseBtn").classList.add("hidden");$("pauseScreen").classList.add("hidden");best=Math.max(best,Math.floor(score));save();$("bestScore").textContent=best;$("finalScore").textContent=Math.floor(score);$("finalDistance").textContent=Math.floor(dist)+" m";$("finalBest").textContent=best;$("runCoins").textContent=got;$("finalCoins").textContent=wallet;$("gameOverScreen").classList.remove("hidden")}
function obstacle(){let r=Math.random(),type=r<.55?"cone":r<.78?"hole":"barrier",d=type==="cone"?[22,30]:type==="hole"?[42,12]:[34,38];obs.push({x:W+15,y:F-d[1],w:d[0],h:d[1],type,passed:false})}
function coinLine(){let n=Math.random()<.35?3:2,y=rnd(F-120,F-82);for(let i=0;i<n;i++)coins.push({x:W+12+i*27,y:y-(i===1?12:0),phase:rnd(0,6),taken:false})}
function update(dt){t+=dt;dist+=speed*dt/10;score+=dt*10;speed=Math.min(315,190+t*1.35);p.vy+=1180*dt;p.y+=p.vy*dt;if(p.y>=F-38){p.y=F-38;p.vy=0;p.on=true}p.frame+=dt*12;
spawn-=dt;if(spawn<=0){obstacle();let gap=Math.max(.9,1.55-t*.004);spawn=rnd(gap,gap+.55)}coinSpawn-=dt;if(coinSpawn<=0){coinLine();coinSpawn=rnd(1.5,2.4)}
for(let o of obs){o.x-=speed*dt;if(!o.passed&&o.x+o.w<p.x){o.passed=true;score+=50}let px=p.x+7,py=p.y+7,pw=34,ph=29;if(o.type==="hole"){if(px+pw>o.x+5&&px<o.x+o.w-5&&p.on){over();return}}else if(px<o.x+o.w-3&&px+pw>o.x+3&&py<o.y+o.h-2&&py+ph>o.y+4){over();return}}
obs=obs.filter(o=>o.x>-70);for(let q of coins){q.x-=speed*dt;q.phase+=dt*5;if(!q.taken&&Math.hypot(p.x+25-q.x,p.y+18-q.y)<24){q.taken=true;got++;wallet++;score+=25;sound(920,.09,"sine",.05);vibrate(35);save()}}coins=coins.filter(q=>q.x>-30&&!q.taken);hud()}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function bg(){let z=t*speed*.12;rect(0,0,W,640,"#9bdcf3");for(let i=0;i<5;i++){let x=((i*105-z*.18)%(W+90)+W+90)%(W+90)-45;rect(x,105+i%2*28,34,8,"#e9f8ff");rect(x+8,97+i%2*28,20,8,"#e9f8ff")}for(let i=0;i<8;i++){let x=((i*65-z*.45)%(W+70)+W+70)%(W+70)-55,bw=34+i%3*12,bh=100+i*37%100;rect(x,F-42-bh,bw,bh,"#6ca7bf");rect(x+4,F-36-bh,bw-8,bh-8,"#82bbce");for(let y=F-30-bh;y<F-12;y+=19)for(let xx=x+8;xx<x+bw-5;xx+=14)rect(xx,y,6,8,"#f9dc8a")}rect(0,F-44,W,44,"#e2c28a");rect(0,F-40,W,5,"#f8e1ad");rect(0,F,W,120,"#45566a");rect(0,F,W,7,"#f6d47b");for(let x=-40;x<W+40;x+=78){let xx=((x-z)%(W+78)+W+78)%(W+78)-40;rect(xx,F+70,38,5,"#e8e4d3")}}
function player(){let x=p.x,y=p.y,b=p.on?Math.sin(p.frame)*1.5:0;g.strokeStyle="#172b3e";g.lineWidth=3;g.beginPath();g.arc(x+10,y+30+b,8,0,7);g.arc(x+39,y+30+b,8,0,7);g.stroke();g.strokeStyle=bikes[bike].color;g.beginPath();g.moveTo(x+10,y+30+b);g.lineTo(x+19,y+17+b);g.lineTo(x+31,y+17+b);g.lineTo(x+39,y+30+b);g.lineTo(x+10,y+30+b);g.stroke();rect(x+21,y+8+b,5,13,"#263e58");rect(x+17,y+18+b,13,4,"#f3b34c");rect(x+23,y+3+b,7,7,"#f2c29b");rect(x+21,y+1+b,10,4,"#34465a");rect(x+26,y+11+b,5,8,"#2f78a5")}
function draw(){bg();for(let o of obs){if(o.type==="cone"){rect(o.x+4,o.y+5,14,15,"#f28b35");rect(o.x,o.y+26,22,4,"#6d4a3a")}else if(o.type==="barrier"){rect(o.x+3,o.y+5,28,7,"#f4e6c8");rect(o.x+6,o.y+5,6,7,"#e45b43");rect(o.x+18,o.y+5,6,7,"#e45b43");rect(o.x+7,o.y+12,4,22,"#8c654b");rect(o.x+24,o.y+12,4,22,"#8c654b")}else rect(o.x,o.y+4,o.w,o.h-4,"#26384b")}
for(let q of coins){let y=q.y+Math.sin(q.phase)*3;g.fillStyle="#a9651d";g.beginPath();g.arc(q.x,y,10,0,7);g.fill();g.fillStyle="#ffd34e";g.beginPath();g.arc(q.x,y,8,0,7);g.fill();rect(q.x-2,y-5,4,10,"#fff0a3")}player()}
function loop(now){if(state!=="play")return;let dt=Math.min((now-last)/1000,.035);last=now;update(dt);draw();if(state==="play")requestAnimationFrame(loop)}
function garage(from){state="garage";$("pauseBtn").classList.add("hidden");$("titleScreen").classList.add("hidden");$("gameOverScreen").classList.add("hidden");$("garageScreen").classList.remove("hidden");$("garageBackBtn").dataset.from=from;$("garageMessage").textContent="コインを集めて新しい自転車を解放しよう！";updateGarage();draw()}
function togglePause(){if(state==="play"){state="paused";$("pauseScreen").classList.remove("hidden")}else if(state==="paused"){state="play";$("pauseScreen").classList.add("hidden");last=performance.now();requestAnimationFrame(loop)}}
function choose(k){let d=bikes[k];if(!unlocked.includes(k)){if(wallet<d.price){$("garageMessage").textContent="あと"+(d.price-wallet)+"コイン必要だよ！";return}wallet-=d.price;unlocked.push(k);$("garageMessage").textContent=k.toUpperCase()+"を解放したよ！"}else $("garageMessage").textContent=k.toUpperCase()+"を選択したよ！";bike=k;save();draw()}
c.addEventListener("pointerdown",e=>{e.preventDefault();jump()},{passive:false});
$("soundBtn").onclick=()=>{muted=!muted;localStorage.setItem("chappyRiderMuted",String(muted));setSoundButton();if(!muted)sound(700,.07)};
$("vibeBtn").onclick=()=>{vibrationOn=!vibrationOn;localStorage.setItem("chappyRiderVibration",String(vibrationOn));setVibeButton();if(vibrationOn)vibrate(25)};
$("pauseBtn").onclick=togglePause;$("resumeBtn").onclick=togglePause;$("pauseTitleBtn").onclick=()=>{$("pauseScreen").classList.add("hidden");$("pauseBtn").classList.add("hidden");state="title";reset();$("titleScreen").classList.remove("hidden");draw()};document.addEventListener("keydown",e=>{if(e.code==="Escape"){e.preventDefault();togglePause()}else if(e.code==="Space"||e.code==="ArrowUp"){if(state==="play"){e.preventDefault();jump()}else if(state==="title"){e.preventDefault();start()}else if(state==="paused"){e.preventDefault();togglePause()}}});$("startBtn").onclick=start;$("retryBtn").onclick=start;$("garageBtn").onclick=()=>garage("title");$("resultGarageBtn").onclick=()=>garage("result");
$("garageBackBtn").onclick=()=>{$("garageScreen").classList.add("hidden");if($("garageBackBtn").dataset.from==="result"){$("gameOverScreen").classList.remove("hidden");state="over"}else{$("titleScreen").classList.remove("hidden");state="title"}draw()};
$("bikeRed").onclick=()=>choose("red");$("bikeBlue").onclick=()=>choose("blue");$("bikeGreen").onclick=()=>choose("green");
$("titleBtn").onclick=()=>{$("gameOverScreen").classList.add("hidden");$("titleScreen").classList.remove("hidden");state="title";reset();draw()};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="play"){state="paused";$("pauseScreen").classList.remove("hidden")} });
reset();updateGarage();$("bestScore").textContent=best;setSoundButton();setVibeButton();draw();
})();
