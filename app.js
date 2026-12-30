"use strict";
const $ = id => document.getElementById(id);
const ns = "http://www.w3.org/2000/svg";
function svg(tag, attrs, parent) {
  const el = document.createElementNS(ns, tag);
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
  parent.appendChild(el);
  return el;
}
const rad = a => a * Math.PI / 180;
for (let i=0;i<60;i++) {
  const a=rad(i*6), r=i%5===0?142:147;
  svg("line",{x1:718+Math.sin(a)*r,y1:307-Math.cos(a)*r,
    x2:718+Math.sin(a)*151,y2:307-Math.cos(a)*151,
    stroke:"#827a69","stroke-width":i%5===0?2.8:1.4},$("ticks"));
}
for(let i=1;i<=12;i++){
  const a=rad(i*30);
  const el=svg("text",{x:718+Math.sin(a)*122,y:307-Math.cos(a)*122},$("numbers"));
  el.textContent=i;
}
for(let i=0;i<18;i++){
  const a=rad(i*20), x=470+Math.sin(a)*391,y=1268-Math.cos(a)*252;
  const g=svg("g",{transform:"translate("+x+" "+y+")"},$("flowers"));
  for(let j=0;j<4;j++){
    svg("ellipse",{cx:0,cy:-8,rx:5,ry:7,transform:"rotate("+j*90+")"},g);
  }
}
const positions=[
 [440,1085,65,71],[566,1107,69,68],[344,1129,67,72],
 [655,1179,71,76],[240,1191,69,70],[466,1195,76,77],
 [345,1256,75,74],[572,1287,74,79],[698,1322,68,70],
 [252,1324,71,73],[388,1381,75,74],[520,1390,74,73]
];

const berries=positions.map(([x,y,rx,ry],i)=>{
  const g=svg("g",{},$("grapes"));
  const palette=["#a8c95c","#b9d777","#9fbe50","#bed77a","#a9c65e"];
  function blob(scale,dx,dy){
    const pts=[];
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6, wob=1+.035*Math.sin(j*2.3+i*1.7);
      pts.push([x+dx+Math.cos(a)*rx*scale*wob,y+dy+Math.sin(a)*ry*scale*wob]);
    }
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    let d="M"+mid(pts[11],pts[0]).join(" ");
    for(let j=0;j<12;j++) d+=" Q"+pts[j].join(" ")+" "+mid(pts[j],pts[(j+1)%12]).join(" ");
    return d+"Z";
  }
  svg("path",{d:blob(1,0,0),fill:palette[i%5],opacity:".85",stroke:"#829d42","stroke-width":1.5,"stroke-opacity":".45"},g);
  svg("path",{d:blob(.72,rx*.18,ry*.16),fill:"#759b38",opacity:".19"},g);
  svg("path",{d:blob(.62,-rx*.19,-ry*.2),fill:"#dbe99d",opacity:".45"},g);
  svg("path",{d:blob(.16,-rx*.36,-ry*.38),fill:"#f0f1be",opacity:".72"},g);
  return g;
});
const beijing = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const dateFmt = new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit",weekday:"short"});
const startTime=Date.UTC(2026,11,31,15,59,40);
const midnight=20;
const eatingStart=24;
const duration=3.8;
const finish=eatingStart+12*duration;
let simulation=false, started=0, ended=false, endAt=0, soundOn=true, audioCtx=null;
let sounded=new Set();

let language="zh", statusKey="live", statusCount=0;
const words={
 zh:{live:"实时同步 · 等待新年",waiting:"模拟中 · 准备迎接新年",bell:"新年钟声 · ",ready:"可以开始吃葡萄了~",eating:"正在吃葡萄 · ",start:"点击模拟吃葡萄",stop:"退出模拟",on:"声音开启",off:"声音关闭",time:"北京时间",intro:"跟着新年的钟声，吃下12分的好运⭐。",months:"12 颗葡萄 / 12 个月",note:"12.31 · 23:59:40 进入模拟<br>01.01 · 00:00:00 敲响四声",label:"选择语言",language:"中文 ▾"},
 es:{live:"Hora de Pekín · En directo",waiting:"Simulación · Preparando el Año Nuevo",bell:"Campanadas · ",ready:"¡Ya puedes comer las uvas!",eating:"Comiendo uvas · ",start:"Simular las doce uvas",stop:"Salir de la simulación",on:"Sonido activado",off:"Sonido desactivado",time:"Hora de Pekín",intro:"Sigue las campanadas de Año Nuevo y disfruta de 12 uvas de suerte ⭐.",months:"12 uvas / 12 meses",note:"31.12 · 23:59:40 Inicio de la simulación<br>01.01 · 00:00:00 Cuatro campanadas",label:"Elegir idioma",language:"Español ▾"}
};
function setStatus(key,count=0){
  statusKey=key;statusCount=count;
  const w=words[language];
  $("status").textContent=w[key]+(key==="bell"?count+" / 4":key==="eating"?count+" / 12":"");
}
function applyLanguage(lang){
  language=lang;
  const w=words[lang];
  document.documentElement.lang=lang==="zh"?"zh-CN":"es";
  $("lang").textContent=w.language;
  $("lang").setAttribute("aria-label",w.label);
  $("start").innerHTML=w.start+' <span>↗</span>';
  $("stop").textContent=w.stop;
  $("sound").textContent=soundOn?w.on:w.off;
  document.querySelector(".intro").textContent=w.intro;
  document.querySelector(".label").innerHTML=w.time+' <span>BEIJING TIME</span>';
  document.querySelector(".controls span:last-child").textContent=w.months;
  document.querySelector(".note").innerHTML=w.note;
  $("languages").hidden=true;
  $("lang").setAttribute("aria-expanded","false");
  setStatus(statusKey,statusCount);
}
$("lang").addEventListener("click",()=>{
  $("languages").hidden=!$("languages").hidden;
  $("lang").setAttribute("aria-expanded",String(!$("languages").hidden));
});
document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>applyLanguage(b.dataset.lang)));
document.addEventListener("click",e=>{
  if(!e.target.closest(".language")){
    $("languages").hidden=true;$("lang").setAttribute("aria-expanded","false");
  }
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){$("languages").hidden=true;$("lang").setAttribute("aria-expanded","false");}
});

function ensureAudio(){
  if(!audioCtx) {
    const AC=window.AudioContext||window.webkitAudioContext;
    if(AC) audioCtx=new AC();
  }
  if(audioCtx && audioCtx.state==="suspended") audioCtx.resume().catch(()=>{});
}
function bell(){
  if(!soundOn || !audioCtx || audioCtx.state!=="running") return;
  const t=audioCtx.currentTime;
  const master=audioCtx.createGain();
  master.gain.value=.19;
  master.connect(audioCtx.destination);
  for(const [ratio,volume,decay] of [[1,1,2.1],[2.01,.45,1.5],[2.98,.28,1.1],[4.16,.15,.7],[5.4,.08,.45]]){
    const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
    osc.type="sine";osc.frequency.value=330*ratio;
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,t+decay);
    osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+decay+.03);
  }
  setTimeout(()=>master.disconnect(),2300);
}
function reset(){
  simulation=false;ended=false;sounded.clear();
  berries.forEach(g=>{g.removeAttribute("transform");g.style.visibility="visible"});
  $("hand").setAttribute("visibility","hidden");
  $("ending").hidden=true;$("start").hidden=false;$("stop").hidden=true;
  setStatus("live");
}
$("start").addEventListener("click",()=>{
  ensureAudio();
  simulation=true;ended=false;started=performance.now();sounded.clear();
  $("start").hidden=true;$("stop").hidden=false;
});
$("stop").addEventListener("click",reset);
$("sound").addEventListener("click",()=>{
  soundOn=!soundOn;
  if(soundOn) ensureAudio();
  $("sound").textContent=soundOn?words[language].on:words[language].off;
  $("sound").setAttribute("aria-pressed",String(soundOn));
});
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function render(){
  const elapsed=simulation?(performance.now()-started)/1000:0;
  const now=new Date(simulation?startTime+elapsed*1000:Date.now());
  const parts=beijing.format(now).split(":").map(Number);
  const [h,m,s]=parts;
  $("time").textContent=beijing.format(now);
  $("date").textContent=new Intl.DateTimeFormat(language==="zh"?"zh-CN":"es-ES",{timeZone:"Asia/Shanghai",year:"numeric",month:"long",day:"numeric",weekday:"short"}).format(now);
  const fraction=now.getMilliseconds()/1000;
  $("hour").setAttribute("transform","rotate("+((h%12)*30+m*.5+(s+fraction)/120)+")");
  $("minute").setAttribute("transform","rotate("+(m*6+(s+fraction)*.1)+")");
  $("second").setAttribute("transform","rotate("+((s+fraction)*6)+")");
  if(simulation){
    for(let i=0;i<4;i++){
      const at=midnight+i;
      if(elapsed>=at && !sounded.has(i)){
        sounded.add(i);
        if(elapsed-at<1.2) bell();
      }
    }
    if(elapsed<midnight) setStatus("waiting");
    else if(elapsed<eatingStart) setStatus("bell",Math.min(4,Math.floor(elapsed-midnight)+1));
    else if(elapsed<finish){
      const t=elapsed-eatingStart, index=Math.min(11,Math.floor(t/duration)), p=(t-index*duration)/duration;
      setStatus(index===0 && p<.24?"ready":"eating",index+1);
      berries.forEach((g,i)=>{
        g.style.visibility=i<index?"hidden":"visible";
        g.removeAttribute("transform");
      });
      const [x,y]=positions[index];
      const reach=smooth(p/.27), withdraw=smooth((p-.38)/.56);
      const hx=1100+(x-1100)*reach+(1100-x)*withdraw;
      const hy=640+(y-640)*reach+(640-y)*withdraw;
      $("hand").setAttribute("visibility","visible");
      $("hand").setAttribute("transform","translate("+(hx-80)+" "+(hy+45)+")");
      if(p>=.27){
        berries[index].setAttribute("transform","translate("+((1100-x)*withdraw)+" "+((640-y)*withdraw)+")");
        if(p>.91) berries[index].style.visibility="hidden";
      }
    } else {
      if(!ended){
        ended=true;endAt=performance.now();
        berries.forEach(g=>g.style.visibility="hidden");
        $("hand").setAttribute("visibility","hidden");
        $("ending").hidden=false;
      }
      if(performance.now()-endAt>5500) reset();
    }
  }
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
