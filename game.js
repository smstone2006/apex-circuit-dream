"use strict";

const dreamStars=typeof Image==="function" ? new Image() : null;
if(dreamStars) dreamStars.src="dream-stars.png";
const sound=typeof raceSound==="undefined" ? null : raceSound;

const el = id => document.getElementById(id);
const canvas = el("scene");
const ctx = canvas.getContext("2d");
let depthRenderer;
try {
  if(typeof createDepthRenderer==="function") depthRenderer=createDepthRenderer();
} catch(error) {
  console.warn("WebGL renderer could not be initialized",error);
}
const map = el("map").getContext("2d");
const keys = new Set();
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const mix = (a,b,t) => a + (b-a)*t;
const angleDelta = (from,to) => Math.atan2(Math.sin(to-from),Math.cos(to-from));
const time = n => `${Math.floor(n/60)}:${(n%60).toFixed(2).padStart(5,"0")}`;
const roadHalfWidth = 15;
const curbWidth = .9;
const curbHeight = .22;
const carHalfWidth = 1.13;
const carHalfLength = 2.20;

const driftWindow = .52;
const topSpeedLimit=113;
const errorWorld=8;
const errorSpeedLimit=75;
const errorMusicDuration=101.193;
const errorEntryDuration=22;
const errorRevealDuration=2.2;
const errorRecoveryDuration=8.24;
const fortressIntroDuration=10;
const fortressRoadReveal=7;
const rivalOpeningDuration=18;
const baseClimbLength=1060;
const sceneryCellSize = 32;
const turns = [
  null,
  {name:"硬拐弯", length:60, angle:54, drift:false},
  {name:"直角弯", length:50, angle:90, drift:true},
  {name:"U 型弯", length:103, angle:180, drift:true},
  {name:"收紧弯", length:57, angle:105, drift:true},
  {name:"发夹弯", length:77, angle:145, drift:true},
  {name:"缓弯", length:120, angle:31, drift:false},
  {name:"缓直角弯", length:127, angle:90, drift:false}
];
const themes = [
  {name:"霓虹都会", area:"城市", tint:"#414064", sky:"#292746", horizon:"#eb886d", ground:"#202633", road:"#333742", edge:"#cf4d65", decor:"#42435e",
   relief:2, route:[540,1,210,-1,620,2,270,-2,575,-6,155,6,210,6,165,-6,
     590,-2,290,2,615,1,240,-1,570,2,310,-2,530,-1,200,1,720]},
  {name:"风车原野", area:"乡村", tint:"#31523d", sky:"#4d9ac2", horizon:"#eaddac", ground:"#547543", road:"#3d413b", edge:"#c47753", decor:"#2d5439",
   relief:6, route:[465,-1,300,2,350,1,330,-1,300,-2,480,1,650]},
  {name:"深海断层", area:"海底", tint:"#155364", sky:"#061a37", horizon:"#2b9da5", ground:"#17515a", road:"#233b50", edge:"#28cfbf", decor:"#286e7a",
   relief:4, route:[510,1,345,2,325,-4,325,1,420,-2,355,3,370,-4,480,-2,680]},
  {name:"极光冰川", area:"冰川", tint:"#31546e", sky:"#42648b", horizon:"#c3ecf6", ground:"#94b9cb", road:"#3d5168", edge:"#96ebff", decor:"#719eb6",
   relief:8, route:[530,2,345,-4,215,2,370,5,350,-1,145,4,365,-3,370,4,165,-2,410,5,720]},
  {name:"千星城", area:"室内基地", tint:"#322965", sky:"#0b0b2c", horizon:"#55397a", ground:"#15132c", road:"#2d3150", edge:"#a990ff", decor:"#534784",
   relief:5, route:[420,6,260,-6,430,-7,310,7,385,-6,220,6,410,1,
     295,-1,410,7,280,-7,400,-6,230,6,370,-1,315,1,
     420,6,205,-6,405,-7,330,7,365,1,255,-1,400,-6,
     270,6,420,7,330,-7,415,6,235,-6,450]},
  {name:"穹顶圣城", area:"云端", tint:"#526996", sky:"#17294e", horizon:"#c2a8cf", ground:"#323e68", road:"#424965", edge:"#85e6f5", decor:"#66759b",
   relief:2.5, halls:[[4,7]], route:[455,-4,229,5,224,-2,277,4,631,-3,286,4,259,-5,662,2,165,-5,127,4,394,4,173,-3,187,5,729,-2,197,4,273,-5,620,
    1,660,-1,740,-1,650,1,825,
    2,610,-2,790,-2,630,2,860,
    -1,660,1,760,1,675,-1,840]},
  {name:"航天基地", area:"升空", tint:"#59567c", sky:"#85596b", horizon:"#ecc0a0", ground:"#855947", road:"#383d4f", edge:"#e6ab71", decor:"#706b78",
   relief:1.5, ascentLength:1420, route:[445,-1,270,-2,190,-4,325,5,180,-2,305,-4,145,4,310,-3,165,2,265,5,170,-1,295,-4,1420]},
  {name:"梦幻梦境", area:"梦境", tint:"#7548a0", sky:"#281c5b", horizon:"#f4a3cf", ground:"#4d426d", road:"#454460", edge:"#ffbce8", decor:"#745182",
   relief:2, route:[700,6,780,-6,810,2,300,-6,130,6,180,6,880,-6,840,-3,300,6,130,6,220,6,880,6,1050,-6,460,-7,420,6,460,6,420,7,700]},
  {name:"错误世界", area:"失真都会", tint:"#481820", sky:"#100508", horizon:"#5b131f",
   ground:"#221017", road:"#2a1a21", edge:"#e84a59", decor:"#602532",
   relief:2, route:[1035,6,155,-6,675,-1,200,1,775,7,240,-7,
     855,-6,130,6,170,6,140,-6,835,1,185,-1,
     815,-7,265,7,875,6,125,-6,170,-6,150,6,
     855,-1,190,1,875,7,270,-7,895]},
  {name:"上海",area:"浦江夜景",tint:"#345268",sky:"#0c1734",horizon:"#5c526d",
   ground:"#304953",road:"#364452",edge:"#78d8f7",decor:"#688294",relief:2.5,
   route:[525,6,320,-6,380,-2,345,7,470,1,310,-1,400,6,280,-6,520,2,350,-7,470]},
  {name:"北京",area:"中轴晨光",tint:"#6b4c42",sky:"#5c7295",horizon:"#e5ba93",
   ground:"#615449",road:"#44434b",edge:"#e5b36f",decor:"#8b705e",relief:4,
   route:[560,-6,300,6,400,2,340,-7,420,-1,280,1,460,-6,260,6,510,-2,335,7,490]}
];

function makeTrack(theme, index, targetLength, preserveRoute=false) {
  const points = [];
  const bends = [];
  const features = [];
  const halls = [];
  let longStraights = 0;
  let featureIndex=0;
  let elevationFeature;
  let distance = 0, x = 0, z = 0, heading = 0;
  function extend(length, angle) {
    const start = heading;
    for (let step = 0; step < length; step++) {
      let elevation=0;
      while(index===7 && featureIndex<features.length && distance>=features[featureIndex].start+features[featureIndex].span) featureIndex++;
      if(index===7) elevationFeature=features[featureIndex];
      if(elevationFeature) {
        const {start,span,rise,kind,lip}=elevationFeature;
        const progress=clamp((distance-start)/span,0,1);
        if(progress>0 && progress<1) {
          if(kind==="hill") elevation=rise*Math.sin(Math.PI*progress)**2;
          else if(distance<=lip) elevation=rise*((distance-start)/(lip-start))**2;
          else elevation=rise*(1-(distance-lip)/(start+span-lip))**2;
        }
      }
      if(!preserveRoute && index===3) elevation+=7*Math.sin(distance/260)+4*Math.sin(distance/97);
      points.push({x,z,h:heading,y:elevation+theme.relief*(Math.sin(distance/115)+.3*Math.sin(distance/48))});
      const t = (step+.5)/length;
      heading = start + angle*t*t*(3-2*t);
      x += Math.sin(heading);
      z += Math.cos(heading);
      const next = (step+1)/length;
      heading = start + angle*next*next*(3-2*next);
      distance++;
    }
  }
  const target=targetLength ?? [18000,17120,11900,15850,15350,14600,13700,11627,7480,12670,12670][index];
  const courseSegments=theme.route.map((segment,i)=>{
    if(preserveRoute || i%2===0) return segment;
    const angle=turns[Math.abs(segment)].angle;
    if(index===5 && angle>90 && angle<180) return Math.sign(segment)*7;
    if(index<=2 && i%4===3 && Math.abs(segment)===1) return Math.sign(segment)*2;
    return segment;
  });
  const straightTotal=courseSegments.reduce((sum,value,i)=>sum+(i%2===0 ? value : 0),0);
  const bendTotal=courseSegments.reduce((sum,value,i)=>sum+(i%2 ? turns[Math.abs(value)].length : 0),0);
  const fixed=theme.ascentLength ?? 0;
  const scale=(target-bendTotal-fixed-(index===4 ? baseClimbLength : 0))/(straightTotal-fixed);
  const splitLimit={0:560,1:540,2:470,3:450,4:460,6:460,7:480,9:480,10:480}[index];
  const routeSegments=courseSegments.flatMap((segment,i)=>{
    if(i%2) return [segment];
    const ending=i===theme.route.length-1;
    if(fixed && ending) return [segment];
    const length=Math.round(segment*scale);
    if(preserveRoute || !splitLimit || length<=splitLimit || (ending && index===4)) return [length];
    const bendType=index<=2 && (i/2)%3===1 ? 1 : 6;
    const bendLength=turns[bendType].length;
    const pairs=Math.ceil((length-splitLimit)/(2*(splitLimit+bendLength)));
    const straightLength=length-pairs*2*bendLength;
    const parts=pairs*2+1;
    const direction=(i/2)%2===0 ? 1 : -1;
    const segments=[];
    for(let part=0;part<parts;part++) {
      segments.push(Math.floor(straightLength*(part+1)/parts)-Math.floor(straightLength*part/parts));
      if(part<parts-1) segments.push((part%2===0 ? direction : -direction)*bendType);
    }
    return segments;
  });
  routeSegments.forEach((value,i)=>{
    if (i % 2 === 0) {
      const hall=theme.halls?.find(([first,last])=>i/2>=first && i/2<=last);
      if(hall) {
        const [first,last]=hall;
        if(i/2===first) halls.push({start:distance+72,end:0});
        if(i/2===last) halls[halls.length-1].end=distance+value-70;
      } else if(index===7) {
        for(let offset=400;offset<value-540;offset+=690) {
          const hill=longStraights++%2===0;
          const start=distance+offset;
          features.push({start,span:hill ? 350 : 145,kind:hill ? "hill" : "jump",
            rise:hill ? 17+longStraights%4*3 : 3.4,lip:start+36});
        }
      } else if(value>=350 && !((index===2 || theme.ascentLength) && i===routeSegments.length-1)) {
        const hill=longStraights++%2===1;
        const span=hill ? Math.min(value-115,390) : 145;
        const start=distance+Math.floor((value-span)*(hill ? .53 : .25));
        elevationFeature={start,span,kind:hill ? "hill" : "jump",
          rise:hill ? [29,44,32,58,38,30,18,30,21,12,19][index] : [3,3.5,3,3.6,3.2,3.4,3,3.5,3,2.7,3.1][index],lip:start+36};
        features.push(elevationFeature);
      }
      extend(value, 0);
      elevationFeature=undefined;
      return;
    }
    const type = Math.abs(value);
    const turn = turns[type];
    const length = turn.length;
    const direction = Math.sign(value);
    bends.push({...turn,start:distance,end:distance+length,direction,type});
    extend(length,direction*turn.angle*Math.PI/180);
  });
  const cloudClimb=index===4 ? distance : null;
  if(cloudClimb!==null) extend(baseClimbLength,0);
  const length = distance;
  extend(index===errorWorld ? 2800 : index===5 ? 1200 : 240,0);
  if(index===errorWorld) {
    for(let i=length+1;i<points.length;i++) points[i].y=points[length].y;
  }
  if(cloudClimb!==null) {
    const entrance=points[cloudClimb].y;
    for(let i=cloudClimb;i<points.length;i++) {
      const t=clamp((i-cloudClimb)/baseClimbLength,0,1);
      points[i].y=entrance+310*t*t*(3-2*t);
    }
  }
  if(index===1 && !preserveRoute) {
    const lip=length-48;
    for(let i=lip-640;i<length;i++) {
      const ramp=clamp((i-lip+640)/640,0,1);
      const drop=clamp((i-lip)/48,0,1);
      points[i].y+=58*ramp*ramp*(3-2*ramp)*(1-drop*drop*(3-2*drop));
    }
  }
  if(index===2) {
    const start=length-345;
    const entrance=points[start].y;
    for(let i=start;i<points.length;i++) {
      const t=clamp((i-start)/300,0,1);
      points[i].y=mix(entrance,31,t*t*(3-2*t));
    }
  }
  const ascentStart=theme.ascentLength ? length-theme.ascentLength : null;
  if(ascentStart!==null) {
    const entrance=points[ascentStart].y;
    for(let i=ascentStart;i<points.length;i++) {
      const t=clamp((i-ascentStart)/theme.ascentLength,0,1);
      points[i].y=entrance+660*(t*t*(3-2*t));
    }
  }
  if(index===1) {
    const water=points[length-50].y-7;
    for(let i=length-44;i<points.length;i++) points[i].y=water;
  }
  const route = points.filter((_,i) => i<=length && i%8===0).concat(points[length]);
  const bounds = {
    minX:Math.min(...route.map(p=>p.x)), maxX:Math.max(...route.map(p=>p.x)),
    minZ:Math.min(...route.map(p=>p.z)), maxZ:Math.max(...route.map(p=>p.z))
  };
  const roadCells = new Map();
  for(let distance=0;distance<points.length-1;distance+=3) {
    const a=points[distance], b=points[Math.min(distance+3,points.length-1)];
    const key=Math.floor(a.x/sceneryCellSize)+","+Math.floor(a.z/sceneryCellSize);
    if(!roadCells.has(key)) roadCells.set(key,[]);
    const dx=b.x-a.x, dz=b.z-a.z;
    roadCells.get(key).push({a,dx,dz,lengthSquared:dx*dx+dz*dz,distance});
  }
  return {...theme,points,bends,features,halls,ascentStart,cloudClimb,length,route,bounds,index,roadCells,sceneryClearance:new Map()};
}

const tracks = themes.map((theme,index)=>makeTrack(theme,index));
const memoryTracks=tracks.slice();
memoryTracks[0]=makeTrack({...themes[0],route:[485,1,440,-1,480,1,510,-2,735]},0,8350,true);
for(const index of [1,2,3,5,6,7]) memoryTracks[index]=makeTrack(themes[index],index,index===2 ? 7350 : undefined,true);
const memoryCareerOrder=[0,1,2,3,6,4,5,7];
const careerOrder=[0,1,2,3,6,4,errorWorld,5,7];
const selectableMaps=careerOrder.filter(index=>index!==errorWorld && index!==7);
const transitionRange=620;
const arrivals=[
  {distance:105, side:-1, lift:10, caption:"驶出都会 · 风车与原野", light:"#e8dbb4"},
  {distance:98, side:1, lift:5, caption:"穿过海面 · 深海断层", light:"#46a7bb"},
  {distance:108, side:-1, lift:13, caption:"浮出水面 · 极光冰川", light:"#f0b587"},
  {distance:108, side:1, lift:12, caption:"驶出冰川 · 抵达航天基地", light:"#f5cda7"},
  {distance:185, side:-1, lift:22, caption:"穿过云海 · 抵达穹顶圣城", light:"#d4e4fd"},
  {distance:103, side:1, lift:12, caption:"离开云端 · 驶入梦境", light:"#c098c6"},
  {distance:136, side:-1, lift:17, caption:"离开发射轨道 · 进入千星城", light:"#aeb6ee"},
  {distance:96, side:1, lift:10, caption:"走出梦境 · 回到霓虹都会", light:"#efb5d8"},
  {distance:18,side:1,lift:0,caption:"离开错误世界",light:"#ff9a9e"}
];
function nextTrack(course) {
  const order=run?.memory ? memoryCareerOrder : careerOrder;
  return (run?.memory ? memoryTracks : tracks)[order[(order.indexOf(course.index)+1)%order.length]];
}
let saved = {};
try { saved = JSON.parse(localStorage.getItem("apex-circuit-dream-v1")) || {}; } catch {}
const best = Array.isArray(saved.rebalancedBest) ? [...saved.rebalancedBest] : [];
const shortDreamBest=saved.shortDreamBest ?? best[7] ?? null;
const longDreamBest=saved.longDreamBest ?? null;
const memoryDreamBest=saved.memoryDreamBest ?? null;
best[7]=saved.clockDreamBest ?? null;
const previousSpaceBest=saved.previousSpaceBest ?? saved.driftCourseBest?.[4] ?? null;
const legacyBest = saved.legacyBest || saved.best || [];
let track = tracks[0], state = "menu", run, warning = "", notice = "", noticeTime = 0;
let width, height, focal, camera, sceneTime = 0, cameraLean = 0;

const storyPages=[
  'Pale auroras tear open the sky as the "Aurora Sanctum Project" of the Dome Fortress is unleashed.',
  'This steel stronghold hovering above the earth launches extreme ecological modification machinery under the guise of remaking the world.',
  'Strange aurora energy sweeps across the city, poisoning the air, corroding the land, throwing day and night into chaos, and unraveling the environment.',
  'Once thriving, the metropolis has turned into a desolate wasteland unfit for life.',
  'The elite huddle safely inside the dome, enjoying a pure haven while turning the whole land into their test site, casting ordinary people aside.',
  'Despair and blight blanket the world.',
  'Countless souls are driven from their homes, struggling to survive amid the broken ruins.',
  'But you are the racer standing against this ruin.',
  'The roar of your engine is your cry of defiance; your spinning wheels, your blade of resistance.',
  'The city holds no place for you now — to retreat is to perish.',
  'You will pilot your ride through crumbling streets and barren badlands, racing onward straight to the forbidden heart of the Dome Fortress.',
  'Break through every blockade, shatter the tyrannical ecological core, end the cruel Aurora Sanctum Project.',
  'Break the cage with speed, and reclaim life for this wasted world!'
];
let opening=null;

function startStory() {
  sound?.setMenuMusic?.(null);
  sound?.unlock();
  opening={elapsed:0,page:0,typed:0,lastKeystroke:-Infinity};
  state="story";
  track=tracks[0];
  el("menu").hidden=true;
  el("hud").hidden=true;
  el("story").hidden=false;
  el("story-text").textContent="";
  el("story-hint").hidden=true;
  el("story").focus();
}

function advanceStory() {
  if(state!=="story" || opening.elapsed<5) return;
  const line=storyPages[opening.page];
  if(opening.typed<line.length) {
    opening.typed=line.length;
    el("story-text").textContent=line;
    return;
  }
  opening.page++;
  if(opening.page===storyPages.length) {
    opening=null;
    el("story").hidden=true;
    start(0);
    return;
  }
  opening.typed=0;
  el("story-text").textContent="";
}

function drawStory(dt) {
  const previousTime=opening.elapsed;
  opening.elapsed+=dt;
  sceneTime+=dt;
  const seconds=opening.elapsed;
  const scroll=Math.min(seconds,9);
  camera={x:-72+scroll*6,y:188-scroll*2.8,z:-215+scroll*9,
    sin:.14,cos:Math.sqrt(1-.14**2),pitchSin:-.06,pitchCos:Math.sqrt(1-.06**2),rollSin:0,rollCos:1};
  focal=height*.87;
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,"#141b37");
  sky.addColorStop(1,"#ab7184");
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  if(previousTime<3 && seconds>=3) sound?.play("storyShockwave");
  const pulse=Math.max(0,seconds-3);
  if(pulse>0) paintFortressSky(.14,.055,smoothMemory(pulse/2));
  const citadel={x:245,y:235,z:870};
  cloudKeep(1,citadel);
  if(pulse>0 && pulse<2.8) {
    const flash=ctx.createRadialGradient(width*.57,height*.37,0,width*.57,height*.37,height*.72);
    flash.addColorStop(0,"#efffff");
    flash.addColorStop(.28,"#99dfff80");
    flash.addColorStop(1,"#a389ff00");
    ctx.save();
    ctx.globalAlpha=.72*Math.exp(-pulse*3.8);
    ctx.fillStyle=flash;
    ctx.fillRect(0,0,width,height);
    ctx.restore();
    for(const [delay,thickness,color,opacity] of [[0,22,"#f0ffff",.95],[.08,110,"#7cbfff",.44],[.29,36,"#dab0ff",.74]]) {
      const age=pulse-delay;
      if(age<=0 || age>=2.45) continue;
      const radius=48+age*820;
      const edge=(step,offset)=>{
        const angle=step*Math.PI*2/72;
        return {x:citadel.x+Math.cos(angle)*(radius+offset),y:citadel.y-63-age*43,
          z:citadel.z+Math.sin(angle)*(radius+offset)};
      };
      for(let i=0;i<72;i++) {
        polygon([edge(i,0),edge(i+1,0),edge(i+1,thickness),edge(i,thickness)],color,
          opacity*(1-age/2.45),"light");
      }
    }
  }
  if(depthRenderer) {
    depthRenderer.setVehicleVisible(false);
    depthRenderer.draw(ctx,canvas.width,canvas.height,width,height,focal,track,{x:-.39,y:.72,z:.57});
    depthRenderer.setVehicleVisible(true);
  }
  if(seconds>=5) {
    const line=storyPages[opening.page];
    const previousLength=Math.floor(opening.typed);
    opening.typed=Math.min(line.length,opening.typed+dt*38);
    const visibleLength=Math.floor(opening.typed);
    if(visibleLength>previousLength) {
      el("story-text").textContent=line.slice(0,visibleLength);
      if(seconds-opening.lastKeystroke>=.045 && line.slice(previousLength,visibleLength).trim()) {
        opening.lastKeystroke=seconds;
        sound?.play("storyKeystroke");
      }
    }
    el("story-hint").hidden=false;
  }
}

el("story").onclick=advanceStory;
el("story-start").onclick=()=>{
  if(!mainlineSelection) sound?.playMainlineSelect?.();
  showMapSelection(true);
};
el("map-selection-back").onclick=()=>showMapSelection(false);

function showMenu() {
  poemEnding?.audio.pause?.();
  poemEnding=null;
  el("ending").hidden=true;
  el("ending-poem").hidden=false;
  raceDrawToken++;
  el("story").hidden=true;
  el("race-draw").hidden=true;
  state = "menu";
  track = tracks[0];
  el("menu").hidden = false;
  el("hud").hidden = el("overlay").hidden = true;
  document.body.classList.remove("play");
  showMapSelection(false);
}

let mainlineSelection=false;
let mainlineUnlocked=0;
try {
  const progress=Number(localStorage.getItem("apex-mainline-progress"));
  if(Number.isInteger(progress)) mainlineUnlocked=clamp(progress,0,careerOrder.length-1);
} catch {}

function saveMainlineProgress(unlocked) {
  mainlineUnlocked=unlocked;
  try { localStorage.setItem("apex-mainline-progress",String(unlocked)); } catch {}
}

el("mainline-reset").onclick=()=>{
  if(!window.confirm("要重置主线解锁进度吗？关卡会恢复到仅第一关开放。")) return;
  if(!window.confirm("最后确认：确定重新锁定后续主线关卡？")) return;
  saveMainlineProgress(0);
  track=tracks[0];
  showMapSelection(mainlineSelection);
};
let assistDriving=false;
try { assistDriving=localStorage.getItem("apex-assist-driving")==="true"; } catch {}
let turboMode=false;
try { turboMode=localStorage.getItem("apex-turbo-mode")==="true"; } catch {}
const turboButton=el("turbo-mode");
function updateTurboMode() {
  turboButton.textContent=turboMode ? "极速模式 · 开" : "极速模式 · 关";
  turboButton.ariaPressed=String(turboMode);
}
turboButton.onclick=()=>{
  turboMode=!turboMode;
  try { localStorage.setItem("apex-turbo-mode",String(turboMode)); } catch {}
  updateTurboMode();
};
updateTurboMode();

const drivingModeButton=el("driving-mode");
function updateDrivingMode() {
  drivingModeButton.textContent=assistDriving ? "驾驶方式 · 辅助驾驶" : "驾驶方式 · 原版";
  drivingModeButton.ariaPressed=String(assistDriving);
}
drivingModeButton.onclick=()=>{
  assistDriving=!assistDriving;
  try { localStorage.setItem("apex-assist-driving",String(assistDriving)); } catch {}
  updateDrivingMode();
};
updateDrivingMode();

const mainlineNodeOffsets=[18,-65,53,-20,68,-53,29,-74,11];
let mainlineLoading=false;

function launchMainline(index,button) {
  if(mainlineLoading || state!=="menu") return;
  mainlineLoading=true;
  sound?.setMenuMusic?.(null);
  const menu=el("menu");
  const flash=el("mainline-load");
  const bounds=button.getBoundingClientRect();
  flash.style.setProperty("--launch-x",(bounds.left+bounds.width/2)+"px");
  flash.style.setProperty("--launch-y",(bounds.top+bounds.height/2)+"px");
  el("mainline-load-label").textContent="正在载入 · "+tracks[index].name;
  menu.inert=true;
  flash.hidden=false;
  sound?.unlock();
  sound?.play("storyShockwave",.34);
  setTimeout(()=>{
    if(index===0 && !developerMode) startStory();
    else start(index);
  },2050);
  setTimeout(()=>{
    flash.hidden=true;
    menu.inert=false;
    mainlineLoading=false;
  },3200);
}

function showMapSelection(mainline) {
  sound?.setMenuMusic?.(mainline ? "mainline" : "home");
  mainlineSelection=mainline;
  el("menu").classList.toggle("mainline-selection",mainline);
  el("tracks").classList.toggle("mainline-route",mainline);
  el("map-selection-title").textContent=mainline ? "主线选关" : "自由竞速";
  el("map-selection-back").hidden=!mainline;
  el("tracks").replaceChildren(...(mainline || developerMode ? careerOrder : selectableMaps).map((i,position) => {
    const item=tracks[i];
    const button = document.createElement("button");
    button.className = "card";
    button.type = "button";
    if(mainline) {
      const offset=mainlineNodeOffsets[position];
      const rise=(mainlineNodeOffsets[position+1] ?? offset)-offset;
      button.style.setProperty("--node-offset",offset+"px");
      button.style.setProperty("--link-width",Math.hypot(44,rise)+"px");
      button.style.setProperty("--link-angle",Math.atan2(rise,44)+"rad");
    }
    if(mainline && !developerMode && position>mainlineUnlocked) {
      button.disabled=true;
      button.classList.add("locked-stage");
      button.innerHTML="<strong>密钥缺失</strong><small>未破译数据</small>";
      return button;
    }
    button.style.setProperty("--tint",item.tint);
    button.innerHTML = `<small>${item.area} · ${item.bends.length} 弯 · ${(item.length/1000).toFixed(1)} km</small><strong>${item.name}</strong><span>${mainline && best[i] ? "最佳 " + time(best[i]) + "　↗" : "开始比赛　↗"}</span>`;
    button.onclick = () => {
      if(mainline) launchMainline(i,button);
      else start(i,null,null,!mainline && selectableMaps.includes(i));
    };
    button.onpointerenter = () => { track = item; };
    button.onfocus = () => { track = item; };
    return button;
  }));
}

let developerMode=false;

function toggleDeveloperMode() {
  if(state!=="menu") return;
  developerMode=!developerMode;
  const button=el("developer-mode");
  button.setAttribute("aria-pressed",String(developerMode));
  button.textContent=developerMode ? "开发者模式已开启 · ⌘Q" : "开发者模式 · ⌘Q";
  if(!developerMode && !selectableMaps.includes(track.index)) track=tracks[0];
  showMapSelection(mainlineSelection);
}

el("developer-mode").onclick=toggleDeveloperMode;

function jumpToFinalStretch() {
  if(!developerMode) return;
  run.s=run.core ? run.core.start+5 : track.length-150;
  const road=point(run.s);
  run.lateral=run.steering=run.impact=run.driftBlend=0;
  run.driftArmed=run.driftGrace=run.curbSide=0;
  run.verticalSpeed=0;
  run.airborne=run.drift=false;
  run.uAssist=run.uEntry=run.cruise=null;
  run.heading=run.velocityHeading=run.cameraHeading=road.h;
  run.pitch=Math.atan2(point(run.s+2).y-point(run.s-2).y,4);
  run.height=roadContact(run.s,road.h,run.pitch).floor;
  run.previous=null;
  if(run.rival) run.rival=makeRival(run.s-18);
}

const raceDrivers=[
  {name:"赤影",speed:96,lane:-10,color:"#d26b83"},
  {name:"银翼",speed:93,lane:10,color:"#b5c5e3"},
  {name:"星火",speed:90,lane:-6,color:"#edac6c"},
  {name:"极光",speed:87,lane:6,color:"#72ceda"},
  {name:"流光",speed:84,lane:-3,color:"#aa8ee8"},
  {name:"夜航",speed:81,lane:3,color:"#6692c8"}
];

const raceMapPool=[...selectableMaps,9,10];
let raceDrawToken=0;

function startRace(route) {
  sound?.setMenuMusic?.(null);
  if(route?.length===3 && new Set(route).size===3 && route.every(index=>raceMapPool.includes(index))) {
    raceDrawToken++;
    el("race-draw").hidden=true;
    start(route[0],{route,stage:0,times:[],clock:0,opponents:raceDrivers.map(driver=>({
      ...driver,stage:0,s:0,pace:0,finishTime:null
    }))});
    return;
  }
  sound?.unlock();
  const available=raceMapPool.slice();
  const picks=Array.from({length:3},()=>available.splice(Math.floor(Math.random()*available.length),1)[0]);
  const ticket=++raceDrawToken;
  const picker=el("race-draw");
  picker.hidden=false;
  if(state==="raceResult") el("overlay").hidden=true;
  let locked=0;
  for(let slot=0;slot<picks.length;slot++) {
    const reel=el("race-reel-"+slot);
    reel.classList.remove("locked");
    const stop=16+slot*7;
    function spin(tick) {
      if(ticket!==raceDrawToken) return;
      reel.textContent=tracks[tick===stop ? picks[slot] : raceMapPool[(tick+slot*3)%raceMapPool.length]].name;
      if(tick===stop) {
        reel.classList.add("locked");
        locked++;
        if(locked===picks.length) {
          setTimeout(()=>{if(ticket===raceDrawToken) startRace(picks);},650);
        }
        return;
      }
      if(!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
        reel.animate?.([{transform:"translateY(9px)",opacity:.62},{transform:"translateY(0)",opacity:1}],
          {duration:100,easing:"ease-out"});
      }
      setTimeout(()=>spin(tick+1),55+Math.max(0,tick-stop+6)*16);
    }
    spin(0);
  }
}

el("race-draw-cancel").onclick=showMenu;

function raceFinishDistance(course=track) {
  return course.length-(course.index===1 ? 48 : 0);
}

function advanceRaceOpponents(dt) {
  const race=run.competition;
  race.clock+=dt;
  for(const opponent of race.opponents) {
    if(opponent.finishTime!==null) continue;
    const course=tracks[race.route[opponent.stage]];
    const goal=raceFinishDistance(course);
    const limit=course.index===errorWorld ? errorSpeedLimit : topSpeedLimit;
    const finalLeg=opponent.stage===race.route.length-1;
    const finalStretch=finalLeg ? clamp(opponent.s/goal,0,1) : 0;
    const target=Math.min(limit,opponent.speed);
    const pace=target*run.speedScale*(finalLeg ? mix(.72,.45,smoothMemory(finalStretch/.63)) : .79);
    opponent.pace=mix(opponent.pace,pace,1-Math.exp(-1.7*dt));
    const distance=opponent.pace*dt;
    if(finalLeg) {
      // Keep the finishing lane open for the player's pass, even after a long stop.
      const finishHold=goal-28-Math.abs(opponent.lane)*3;
      opponent.s=Math.min(finishHold,opponent.s+distance);
    } else if(opponent.s+distance<goal) {
      opponent.s+=distance;
    } else {
      opponent.stage++;
      opponent.s=opponent.s+distance-goal;
    }
  }
}

function racePositions() {
  const race=run.competition;
  return [...race.opponents,{player:true,s:run.s,stage:race.stage,finishTime:race.finishTime??null}]
    .sort((a,b)=>(a.finishTime??Infinity)-(b.finishTime??Infinity) ||
      b.stage-a.stage || b.s-a.s);
}

function finishRaceStage() {
  const race=run.competition;
  race.times.push(run.elapsed);
  if(race.stage<race.route.length-1) {
    run.transition={kind:"racePortal",time:0,duration:1.8,switched:false};
    keys.clear();
    return;
  }
  const total=race.times.reduce((sum,seconds)=>sum+seconds,0);
  race.finishTime=race.clock;
  const rank=racePositions().findIndex(driver=>driver.player)+1;
  const splits=race.route.map((index,leg)=>tracks[index].name+" "+time(race.times[leg]));
  race.rank=rank;
  state="raceResult";
  run.speed=0;
  overlay("竞速模式 · 第 "+rank+" / 7 名","总用时 "+time(total)+"　｜　"+splits.join("　·　"),[
    ["再抽三张",()=>startRace()],["原路线重赛",()=>startRace(race.route)],["返回主界面",showMenu]
  ]);
}

function drawRacePortal(progress) {
  const opacity=Math.sin(Math.PI*progress)**2;
  const glow=ctx.createRadialGradient(width*.5,height*.48,0,width*.5,height*.48,Math.hypot(width,height)*.65);
  glow.addColorStop(0,"#f5fbff");
  glow.addColorStop(.45,"#acccff");
  glow.addColorStop(1,"#535185");
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,width,height);
  ctx.restore();
}

const coreFallVisible=2.6;
const coreFallCaptionStart=coreFallVisible+3;
const coreFallCaptionEnd=coreFallCaptionStart+2;
const coreFallDuration=coreFallCaptionEnd+3;
const dreamFadeDuration=1.5;

function makeFortressCore() {
  // Keep the approach and all five pillars inside the final straight.
  const start=Math.max(track.bends.at(-1).end+12,track.length-790);
  return {start,end:track.length,pillars:[0,-4,4,-3,3].map((lane,i)=>({lane,s:start+45+i*61,broken:false})),
    nextBlocker:10+Math.random()*10,blocker:null,fallAt:null,shot:null};
}

function fireCoreMissile() {
  const core=run.core;
  if(!core?.blocker || core.blocker.s<=run.s+4 || core.shot) return;
  core.shot={start:run.elapsed,from:point(run.s,run.lateral,.75)};
  sound?.play("breakable",.45);
}

function stepFortressCore(previousS,dt=1/120) {
  const core=run.core;
  if(!core) return;
  if(run.elapsed>=core.nextBlocker && !core.blocker && core.fallAt===null) {
    core.blocker={offset:-54,s:Math.max(0,run.s-54),lane:run.lateral<0 ? 6 : -6,color:"#bc485e"};
    core.nextBlocker=run.elapsed+10+Math.random()*10;
  }
  if(core.blocker) {
    const car=core.blocker;
    car.offset=mix(car.offset,26,1-Math.exp(-2.1*dt));
    car.s=clamp(run.s+car.offset,0,track.length+22);
    if(car.offset>5) car.lane=mix(car.lane,run.lateral,1-Math.exp(-4*dt));
    if(car.offset>17 && (run.autopilot || run.assistDriving || run.speedScale>1)) fireCoreMissile();
    if(core.shot && run.elapsed-core.shot.start>=.27) {
      shatterCoreObject(car,"traffic");
      core.blocker=core.shot=null;
      core.nextBlocker=Math.max(core.nextBlocker,run.elapsed+2);
    } else if(!core.shot && car.offset>5 && car.offset<26) {
      run.speed=Math.min(run.speed,26*run.speedScale);
    }
  }
  for(const pillar of core.pillars) {
    if(pillar.broken || previousS>pillar.s+3 || run.s<pillar.s-2.3) continue;
    if(Math.abs(run.lateral-pillar.lane)>2.35 || run.airborne) continue;
    pillar.broken=true;
    shatterCoreObject(pillar,"barrel");
  }
  const remaining=core.pillars.filter(p=>!p.broken).length;
  if(!remaining && core.fallAt===null) {
    core.fallAt=run.elapsed+5;
    core.blocker=core.shot=null;
  }
  if(remaining && run.s>=core.end) {
    // Return to the chamber entrance so a missed column can be attempted again.
    run.s=core.start+8;
    const road=point(run.s);
    run.height=road.y;
    run.heading=run.velocityHeading=run.cameraHeading=road.h;
    run.airborne=false;
    run.verticalSpeed=0;
  }
  if(core.fallAt!==null) {
    warning="核心已摧毁 · "+Math.max(0,core.fallAt-run.elapsed).toFixed(1)+" s";
    if(run.elapsed>=core.fallAt) {
      run.transition={kind:"coreFall",time:0,duration:coreFallDuration,start:run.s,speed:run.speed,profile:{distance:24}};
      sound?.play("abyss");
    }
  } else {
    if(run.s>=core.start-140) notice="红色核心机关 "+(5-remaining)+" / 5";
    if(core.blocker) warning=core.blocker.offset<=5 ? "拦截车辆从后方接近" : "拦截车辆 · 按 E 发射导弹";
    if(run.s>=core.start-140) noticeTime=.2;
  }
}

function shatterCoreObject(item,kind) {
  run.breakables.debris.push({kind,center:point(item.s,item.lane,.45),
    time:run.breakables.time,seed:item.s,momentum:kind==="traffic" ? Math.max(76,run.speed+48) : 28});
  sound?.play(kind==="traffic" ? "interceptorExplosion" : "breakable",1);
}

function drawFortressCore(distance) {
  const core=run.core;
  const red=landmarkPalette("#bb2647");
  const pulse=landmarkPalette("#ff6178");
  for(const pillar of core.pillars) {
    if(pillar.broken || Math.abs(distance-pillar.s)>360) continue;
    const p=point(pillar.s,pillar.lane);
    solid(p,3.9,3.9,10.6,red,0,"metal");
    for(const y of [.35,4,8,10.2]) solid(p,4.05,4.05,.38,pulse,y,"light");
  }
  if(!core.blocker) return;
  drawRival(distance,core.blocker);
  if(core.shot) {
    const finish=point(core.blocker.s,core.blocker.lane,.8);
    const t=clamp((run.elapsed-core.shot.start)/.27,0,1);
    const from=core.shot.from;
    const projectile={x:mix(from.x,finish.x,t),y:mix(from.y,finish.y,t),z:mix(from.z,finish.z,t),h:finish.h};
    solid(projectile,.26,1.55,.27,pulse,0,"light");
  }
}

function start(index,competition=null,portal=null,freeRace=false) {
  sound?.setMenuMusic?.(null);
  sound?.unlock();
  window.dreamMusic?.rewind?.();
  if(!portal) sound?.resetCourseMusic();
  track = tracks[index];
  run = {previous:null,dreamArrival:0,memoryCue:null,memory:null,autopilot:index===7 && !freeRace,titleTime:0,rival:index===5 && !freeRace ? makeRival() : null,cruise:null,s:0, speed:0, elapsed:0, countdown:3, lateral:0, heading:0, velocityHeading:0, cameraHeading:0, height:track.points[0].y, verticalSpeed:0, airborne:false, pitch:0, impact:0, steering:0, driftArmed:0, driftGrace:0, driftBlend:0, uAssist:null, uEntry:null, transition:null, drift:false, curbSide:0};
  run.breakables={time:0,broken:new Set(),debris:[]};
  run.competition=competition;
  run.freeRace=freeRace;
  run.assistDriving=assistDriving;
  run.speedScale=turboMode ? 2 : 1;
  run.confirmedBend=null;
  run.core=index===5 && !competition && !freeRace ? makeFortressCore() : null;
  el("eyebrow").textContent=competition ? "竞速模式" : freeRace ? "自由竞速" : "主线模式";
  if(competition) {
    run.autopilot=false;
    run.rival=null;
    if(portal) {
      run.transition=portal;
      run.countdown=0;
      run.speed=52*run.speedScale;
      run.titleTime=3;
    }
  } else if(!freeRace) jumpToFinalStretch();
  notice = warning = "";
  noticeTime = 0;
  keys.clear();
  state = "race";
  el("menu").hidden = el("overlay").hidden = true;
  el("hud").hidden = false;
  document.body.classList.add("play");
  el("track").textContent = track.name;
  el("progress").max = track.length;
}

el("race-mode").onclick=()=>startRace();

function overlay(title, detail, actions) {
  keys.clear();
  run.driftArmed = run.driftGrace = 0;
  el("overlay").classList.toggle("race-champion",state==="raceResult");
  el("overlay").hidden = false;
  el("result").textContent = title;
  el("detail").textContent = detail;
  el("actions").replaceChildren(...actions.map(([label,action]) => {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = action;
    return button;
  }));
  el("actions").firstElementChild.focus();
}

function pause() {
  state = "pause";
  window.dreamMusic?.pause?.();
  sound?.pauseCourseMusic();
  overlay("比赛暂停","继续驾驶，或返回主界面。",[
    ["继续",resume],["重新开始",()=>run.competition ? startRace(run.competition.route) : start(track.index,null,null,run.freeRace)],["返回主界面",showMenu]
  ]);
}
function resume() {
  sound?.unlock();
  state = "race";
  el("overlay").hidden = true;
}
function finish() {
  const previous=track;
  const terminal=point(previous.length);
  const next=nextTrack(previous);
  const occurred=run.transition;

  const result=run.elapsed;
  if(!developerMode && !run.competition && !run.freeRace) {
    const stage=careerOrder.indexOf(previous.index);
    if(stage===mainlineUnlocked && stage<careerOrder.length-1) saveMainlineProgress(stage+1);
  }
  if(!developerMode && run.speedScale===1) {
    best[previous.index] = Math.min(best[previous.index] || Infinity,result);
    try { localStorage.setItem("apex-circuit-dream-v1",JSON.stringify({...saved,rebalancedBest:best,clockDreamBest:best[7],memoryDreamBest,longDreamBest,shortDreamBest,previousSpaceBest,legacyBest})); } catch {}
  }

  if(previous.index===7) {
    run.speed=0;
    run.victoryTime=3;
    state="victory";
    if(!developerMode) {
      beginPoemEnding();
      return;
    }
    sound?.play("finish");
    overlay("你赢了","梦幻梦境 · "+time(result),[["返回主界面",showMenu]]);
    return;
  }

  const roadClearance=occurred ? 0 : Math.max(0,run.height-terminal.y);
  run.previous=previous;
  run.transition=null;
  if(occurred) {
    run.airborne=false;
    run.verticalSpeed=0;
  }
  run.heading=angleDelta(terminal.h,run.heading);
  run.velocityHeading=angleDelta(terminal.h,run.velocityHeading);
  run.cameraHeading=angleDelta(terminal.h,run.cameraHeading);
  run.elapsed=0;
  run.confirmedBend=null;
  run.s=occurred?.profile?.distance ?? 0;
  run.uAssist=run.uEntry=null;
  track=next;
  run.core=track.index===5 ? makeFortressCore() : null;
  run.breakables={time:0,broken:new Set(),debris:[]};
  run.cruise=null;
  run.autopilot=track.index===7 || run.autopilot;
  run.titleTime=occurred?.kind==="fortressExit" ? 0 : 3;
  run.rival=track.index===5 ? makeRival(Math.max(0,run.s-7)) : null;
  if(occurred?.kind==="fortressExit" || occurred?.kind==="lostTime") {
    run.lateral=run.pitch=run.impact=run.steering=run.driftBlend=0;
    run.drift=false;
    run.uAssist=run.uEntry=null;
    run.curbSide=0;
    run.heading=run.velocityHeading=run.cameraHeading=point(run.s).h;
    run.speed=Math.min(run.speed,60*run.speedScale);
    run.previous=null;
    run.driftArmed=run.driftGrace=0;
    if(occurred.kind==="fortressExit") {
      run.transition={kind:"fortressIntro",time:2,duration:fortressIntroDuration,start:run.s};
      run.rival.opening=true;
    } else {
      run.transition={kind:"errorReveal",time:0,duration:errorRevealDuration};
    }
    keys.clear();
  }
  if(occurred?.kind==="coreFall") {
    run.dreamArrival=dreamFadeDuration;
    run.pitch=run.lateral=run.heading=run.velocityHeading=run.cameraHeading=0;
  }
  const entry=roadContact(run.s,run.heading,run.pitch);
  run.height=Math.max(point(run.s).y+roadClearance,entry.floor);
  run.lateral=clamp(run.lateral,-entry.edge,entry.edge);
  if(!run.transition && !run.dreamArrival) jumpToFinalStretch();
  el("track").textContent=track.name;
  el("progress").max=track.length;
  warning="";
  notice=(occurred?.wasDive ? "入水 · " : "")+previous.name+"完成"+" · "+time(result)+" · 进入"+track.name;
  noticeTime=4;
}

function roadContact(distance, heading, pitch) {
  const center = point(distance);
  const direction = angleDelta(center.h,heading);
  const across = Math.sin(direction);
  const along = Math.cos(direction);
  const halfLength = carHalfLength*Math.cos(pitch);
  const extent = Math.abs(along)*carHalfWidth+Math.abs(across)*halfLength;
  const curvature = angleDelta(point(distance-2).h,point(distance+2).h)/4;
  const edge = roadHalfWidth-curbWidth-extent-Math.abs(curvature)*.45;
  let floor = center.y;
  for(const end of [-1,1]) {
    for(const side of [-1,1]) {
      const under = distance+end*halfLength*along-side*carHalfWidth*across;
      floor = Math.max(floor,point(under).y-end*carHalfLength*Math.sin(pitch));
    }
  }
  return {edge,floor};
}

function beginArrival(diveDuration=0) {
  run.s=track.length;
  run.airborne=false;
  run.verticalSpeed=0;
  if(track.index===4) {
    run.transition={kind:"lostTime",time:0,duration:errorEntryDuration,profile:{distance:0}};
    keys.clear();
    return;
  }
  if(track.index===errorWorld) {
    run.transition={kind:"fortressExit",time:0,duration:errorRecoveryDuration,profile:{distance:18}};
    keys.clear();
    return;
  }
  run.transition={kind:"arrival",time:0,duration:3-diveDuration,
    profile:arrivals[track.index],wasDive:diveDuration>0};
  sound?.play("arrival");
}

function advanceTransition(dt) {
  const sequence=run.transition;
  sequence.time+=dt;
  const progress=clamp(sequence.time/sequence.duration,0,1);
  if(sequence.kind==="racePortal") {
    advanceRaceOpponents(dt);
    if(progress>=.5 && !sequence.switched) {
      sequence.switched=true;
      run.competition.stage++;
      start(run.competition.route[run.competition.stage],run.competition,sequence);
    }
    if(progress>=1) run.transition=null;
    return;
  }
  if(sequence.kind==="errorReveal") {
    if(progress>=1) {
      run.transition=null;
      jumpToFinalStretch();
    }
    return;
  }
  if(sequence.kind==="lostTime" || sequence.kind==="fortressExit") {
    if(progress>=1) finish();
    return;
  }
  if(sequence.kind==="fortressIntro") {
    const cinematicTime=sequence.time-(sequence.whiteExtension || 0);
    const slowTime=clamp(cinematicTime-fortressRoadReveal,0,3);
    run.s=sequence.start+slowTime*run.speed*.22;
    const road=point(run.s);
    run.height=road.y;
    run.heading=run.velocityHeading=run.cameraHeading=road.h;
    run.rival.s=Math.max(0,run.s-mix(23,7,smoothMemory(slowTime/3)));
    if(progress>=1) {
      run.transition=null;
      jumpToFinalStretch();
      keys.clear();
    }
    return;
  }
  if(sequence.kind==="coreFall") {
    const fallTime=Math.min(sequence.time,coreFallVisible);
    run.s=Math.min(track.points.length-3,sequence.start+fallTime*sequence.speed*.39);
    run.height=point(run.s).y-fallTime*fallTime*7.3;
    run.pitch=-Math.min(.68,fallTime*.27);
    run.airborne=true;
    warning="";
    if(progress>=1) finish();
    return;
  }
  if(sequence.kind==="dive") {
    run.elapsed+=dt;
    run.s=mix(sequence.start,track.length,progress);
    run.height=mix(sequence.height,point(track.length).y,progress*progress);
    run.pitch=-.28*progress;
    if(progress>.84) run.impact=Math.max(run.impact,.22);
    warning="坠入深海 · "+Math.max(0,Math.round(run.height-point(track.length).y))+" m";
    if(progress>=1) {
      sound?.play("splash");
      beginArrival(sequence.duration);
    }
    return;
  }
  const terminal=point(track.length);
  const following=nextTrack(track);
  const entry=following.points[0];
  const distance=sequence.profile.distance*progress;
  const sample=Math.floor(distance);
  const next=following.points[sample], later=following.points[sample+1];
  run.s=track.length+distance;
  run.height=terminal.y+mix(next.y,later.y,distance-sample)-entry.y;
  run.pitch=mix(run.pitch,Math.atan2(later.y-next.y,1),1-Math.exp(-7*dt));
  warning=sequence.profile.caption;
  if(progress>=1) finish();
}

const dreamFinishTime=195;
const memoryMusicTime=82;

function cruiseStep(dt) {
  if(!run.cruise) {
    const duration=Math.max(1, dreamFinishTime/run.speedScale-(run.elapsed-dt));
    const ramp=Math.min(2/run.speedScale,duration/3);
    const remaining=track.length-run.s;
    const initial=Math.min(run.speed,remaining/duration);
    const speed=(remaining-initial*ramp/2)/(duration-ramp/2);
    run.cruise={start:run.s,time:0,duration,ramp,initial,speed};
  }
  const cruise=run.cruise;
  cruise.time=Math.min(cruise.duration,cruise.time+dt);
  const easing=Math.min(cruise.time,cruise.ramp);
  run.speed=mix(cruise.initial,cruise.speed,easing/cruise.ramp);
  const distance=cruise.initial*easing+(cruise.speed-cruise.initial)*easing**2/(2*cruise.ramp)
    +cruise.speed*Math.max(0,cruise.time-cruise.ramp);
  if(cruise.duration-cruise.time<1e-7) return track.length;
  return Math.min(track.length,cruise.start+distance);
}

function drive(dt) {
  if(run.transition) {
    advanceTransition(dt);
    return;
  }
  if (run.countdown > 0) {
    run.countdown -= dt;
    warning = "准备出发";
    return;
  }
  const previousS=run.s, previousLane=run.lateral;
  run.elapsed += dt;
  noticeTime -= dt;
  run.impact *= Math.exp(-8*dt);
  const turbo=run.speedScale>1;
  const guided=run.assistDriving && !run.autopilot;
  const nextBend=guided || turbo ? track.bends.find(bend=>bend.end>run.s) : null;
  const bendConfirmed=nextBend && run.confirmedBend===nextBend;
  const guidedDrift=Boolean((bendConfirmed || turbo && !guided && nextBend) && nextBend.drift && run.s>=nextBend.start-9 && !run.airborne);
  const steer = run.autopilot || guided ? 0 : Number(keys.has("KeyD"))-Number(keys.has("KeyA"));
  if(run.driftArmed>0 && steer && run.speed>8 && !run.airborne) {
    run.driftGrace=driftWindow;
    run.driftArmed=0;
  }
  run.driftArmed = Math.max(0,run.driftArmed-dt);
  if(run.speed<=8) run.driftGrace=0;
  else if(run.driftGrace>0) run.driftGrace = steer ? driftWindow : Math.max(0,run.driftGrace-dt);
  const sliding = guidedDrift || run.driftGrace>0 && !run.airborne;
  run.driftBlend = mix(run.driftBlend,Number(sliding),1-Math.exp(-(sliding ? 14 : 19)*dt));
  const braking = !run.autopilot && keys.has("KeyS");
  run.steering = mix(run.steering,steer,1-Math.exp(-mix(steer ? 32 : 39,17,run.driftBlend)*dt));


  const topSpeed = mix(108,79,run.driftBlend)*run.speedScale;
  const grade = point(run.s+1).y-point(run.s).y;
  const slopeForce = run.airborne ? 0 : -8.5*grade*Math.cos(angleDelta(point(run.s).h,run.heading));
  const launch = 68*(1-clamp(run.speed/(54*run.speedScale),0,1))**1.25;
  const engine = 34*(1-run.speed/topSpeed)+launch;
  const acceleration = run.airborne ? 0 : (braking ? -61 : engine)+slopeForce;
  run.speed = clamp(run.speed+acceleration*dt*run.speedScale,0,(track.index===errorWorld ? errorSpeedLimit : topSpeedLimit)*run.speedScale);
  const stopAt=nextBend && !bendConfirmed ? Math.max(0,nextBend.start-8) : Infinity;
  if(guided && stopAt<Infinity) run.speed=Math.min(run.speed,Math.sqrt(115*Math.max(0,stopAt-run.s)));
  const highSpeed = clamp(run.speed/75,0,1);
  const turnRate = run.airborne ? .36 : mix(Math.min(1.04,run.speed*.0195),mix(2.82,2.24,highSpeed),run.driftBlend);
  run.heading += run.steering*turnRate*clamp(run.speed/4,0,1)*dt;

  // The tires pull the velocity toward the car's heading. The road applies force only at contact.
  const slipDirection=angleDelta(run.velocityHeading,run.heading);
  const countersteering=steer*slipDirection<0;
  const grip = run.airborne ? 0 : mix(30,countersteering ? 12.5 : 5.9,run.driftBlend);
  run.velocityHeading += angleDelta(run.velocityHeading,run.heading)*(1-Math.exp(-grip*dt));
  const slip = angleDelta(run.velocityHeading,run.heading);
  run.drift = Math.abs(slip)>.11 && run.speed>9 && run.driftBlend>.2 && !run.airborne;

  const tightBend = track.bends.find(bend=>bend.type===3 && run.s>=bend.start && run.s<bend.end);
  if(!run.autopilot && !run.uAssist && tightBend && steer===tightBend.direction && sliding && run.drift &&
    Math.cos(angleDelta(point(run.s).h,run.velocityHeading))>.2) {
    const entry = run.uEntry?.bend===tightBend ? run.uEntry.offset : run.lateral;
    run.uAssist={name:tightBend.name,end:tightBend.end, lane:clamp(entry,-8.55,8.55), start:run.s,direction:tightBend.direction};
    notice=tightBend.name+" · 漂移辅助";
    noticeTime=1.2;
  }
  const assisted = Boolean(run.uAssist);
  if(!assisted && !run.airborne && !run.curbSide) {
    const road=point(run.s);
    const side=Math.sign(run.lateral);
    const relative=angleDelta(road.h,run.velocityHeading);
    const outward=Math.sin(relative)*side*run.speed;
    const room=roadContact(run.s,run.heading,run.pitch).edge-Math.abs(run.lateral);
    if(outward>1 && room>0 && room<Math.min(1.1,outward*.18)) {
      const nudge=side*Math.min(.19,outward*.015)*dt;
      run.heading-=nudge;
      run.velocityHeading-=nudge;
    }
  }
  const car = point(run.s,run.lateral);
  const travel = run.speed*dt;
  const x = car.x+Math.sin(run.velocityHeading)*travel;
  const z = car.z+Math.cos(run.velocityHeading)*travel;
  const openFinalStretch=track.index===errorWorld && !run.competition;
  const drivingLimit=openFinalStretch ? track.points.length-1300 : track.length;
  let nextS = run.s;
  // Follow the nearby projection only, so a hairpin cannot snap the car to the other lane.
  for(let i=0;i<3;i++) {
    const center = point(nextS);
    const along = (x-center.x)*Math.sin(center.h)+(z-center.z)*Math.cos(center.h);
    nextS = clamp(nextS+along,Math.max(0,run.s-travel*3),Math.min(drivingLimit,run.s+travel*3));
  }
  let assistStrength=0;
  if(assisted) {
    const bend=run.uAssist;
    const entry=clamp((run.s-bend.start+2)/15,0,1);
    const exit=clamp((bend.end-run.s)/10,0,1);
    assistStrength=entry*entry*(3-2*entry)*exit*exit*(3-2*exit);
    const curvature=angleDelta(point(run.s-1).h,point(run.s+1).h)/2;
    const laneScale=clamp(1-run.lateral*curvature,.62,1.45);
    nextS=mix(nextS,run.s+travel/laneScale,assistStrength);
  }
  if(turbo && !guided) nextS=Math.min(drivingLimit,run.s+travel);
  if(guided) nextS=Math.min(drivingLimit,Math.max(run.s,stopAt),run.s+run.speed*dt);
  if(run.autopilot) nextS=track.index===7 && !run.competition && !run.freeRace && !developerMode ? cruiseStep(dt) : Math.min(drivingLimit,run.s+run.speed*dt);
  if(track.index===7 && !run.competition && !run.freeRace && !developerMode) nextS=Math.min(nextS,track.length-1);
  if(track.index===errorWorld && !developerMode) {
    nextS=Math.min(nextS,run.s+errorSpeedLimit*run.speedScale*dt);

  }
  if(track.index===1 || track.index===5) nextS=Math.min(nextS,run.s+topSpeedLimit*run.speedScale*dt,track.length);
  const center = point(nextS);
  let offset = (x-center.x)*Math.cos(center.h)-(z-center.z)*Math.sin(center.h);
  if(assisted) {
    const bend=run.uAssist;
    const exit=nextS>=bend.end;
    offset=mix(offset,mix(run.lateral,bend.lane,1-Math.exp(-3.6*dt)),assistStrength);
    const targetYaw=center.h+bend.direction*.19*assistStrength;
    run.heading+=angleDelta(run.heading,targetYaw)*(1-Math.exp(-11*assistStrength*dt));
    run.velocityHeading+=angleDelta(run.velocityHeading,center.h)*(1-Math.exp(-15*assistStrength*dt));
    run.drift=!exit || run.drift;
    if(exit) {
      run.uAssist=null;
      run.uEntry=null;
      run.driftGrace=run.driftArmed=0;
    }
  }
  if(!assisted) {
    const entered=track.bends.find(bend=>bend.type===3 && run.s<bend.start && nextS>=bend.start);
    if(entered) run.uEntry={bend:entered,offset:mix(run.lateral,offset,(entered.start-run.s)/(nextS-run.s))};
    else if(run.uEntry && (nextS<run.uEntry.bend.start || nextS>=run.uEntry.bend.end)) run.uEntry=null;
  }
  if(run.autopilot || guided || turbo) {
    const pillar=run.core?.pillars.find(p=>!p.broken && p.s>=run.s-3 && p.s-run.s<(turbo ? 165 : 100));
    let targetLane=pillar?.lane ?? 0;
    if(turbo && !pillar) {
      targetLane=steer*4.2;
      const obstacle=run.competition?.opponents.find(driver=>driver.stage===run.competition.stage &&
        driver.s>=run.s-7 && driver.s-run.s<55 && Math.abs(driver.lane-targetLane)<3.2);
      if(obstacle) targetLane=obstacle.lane<=0 ? 4.2 : -4.2;
    }
    offset=mix(run.lateral,targetLane,1-Math.exp(-(turbo ? 9 : 5)*dt));
    const driftYaw=guidedDrift ? nextBend.direction*.26*run.driftBlend : 0;
    run.heading+=angleDelta(run.heading,center.h+driftYaw)*(1-Math.exp(-10*dt));
    run.velocityHeading=center.h;
    if(guided || turbo && !run.autopilot) run.drift=guidedDrift && run.speed>9 && run.driftBlend>.2;
  }
  const side = Math.sign(offset);
  const relativeMotion = angleDelta(center.h,run.velocityHeading);
  const contact = roadContact(nextS,run.heading,run.pitch);
  if(turbo) offset=clamp(offset,-contact.edge*.72,contact.edge*.72);
  const scraping = Math.abs(offset)>contact.edge;
  const outward = Math.sin(relativeMotion)*side>0;
  if(scraping) {
    const tangent = center.h+(Math.cos(relativeMotion)<0 ? Math.PI : 0);
    if(run.curbSide!==side && outward) {
      run.speed *= .98-.24*Math.abs(Math.sin(relativeMotion));
      run.impact=Math.max(run.impact,.4*Math.abs(Math.sin(relativeMotion)));
      sound?.play("scrape",.4+.6*Math.abs(Math.sin(relativeMotion)));
      notice = "路缘擦碰";
      noticeTime = 1.2;
    }
    if(outward) {
      run.speed *= Math.exp(-.33*dt);
      run.velocityHeading = tangent;
    }
    // A glancing impact turns the car along the curb. Steering away breaks contact.
    const headingToWall = Math.sin(angleDelta(center.h,run.heading))*side;
    if(headingToWall>0) run.heading += angleDelta(run.heading,tangent)*(1-Math.exp(-7*dt));
  }
  run.curbSide = scraping ? side : 0;
  const ramp = track.features.find(feature=>feature.kind==="jump" && feature.lip<(run.core?.start ?? Infinity) && run.s<feature.lip && nextS>=feature.lip);
  if(ramp && !run.airborne && run.speed>22) {
    run.airborne=true;
    const uphill=point(ramp.lip).y-point(ramp.lip-1).y;
    const forwardSpeed=(nextS-run.s)/Math.max(dt,.001);
    run.height=point(ramp.lip).y+.06;
    run.verticalSpeed=Math.min(8,uphill*forwardSpeed);
  }
  if(run.airborne) {
    const gravity=track.index===4 ? 13.25 : 16;
    run.height+=run.verticalSpeed*dt-gravity*.5*dt*dt;
    run.verticalSpeed-=gravity*dt;
  }
  const roadPitch = Math.atan2(point(nextS+2).y-point(Math.max(0,nextS-2)).y,4)
    *Math.cos(angleDelta(center.h,run.heading));
  const pitch = run.airborne ? Math.atan2(run.verticalSpeed,Math.max(run.speed,1))*.68 : roadPitch;
  run.pitch=mix(run.pitch,pitch,1-Math.exp(-10*dt));
  const support = roadContact(nextS,run.heading,run.pitch);
  if(run.airborne && run.height<=support.floor && (run.verticalSpeed<=0 || !ramp)) {
    run.airborne=false;
    run.impact=Math.max(run.impact,clamp(-run.verticalSpeed/30,.12,.65));
    run.verticalSpeed=0;
    sound?.play("land",run.impact);
    notice="飞跃落地";
    noticeTime=1.3;
  }
  run.height=run.airborne ? Math.max(run.height,support.floor) : support.floor;
  run.s=nextS;
  if(run.rival) advanceRival(dt);
  run.lateral=clamp(offset,-support.edge,support.edge);
  updateDestruction(dt,previousS,previousLane);
  run.cameraHeading += angleDelta(run.cameraHeading,run.heading-(assisted ? angleDelta(run.velocityHeading,run.heading) : slip)*.72)*(1-Math.exp(-7*dt));

  const bendIndex = track.bends.findIndex(bend=>bend.end>run.s);
  const upcoming = track.bends[bendIndex];
  warning = "";
  if (upcoming && upcoming.start-run.s <= 145) {
    const direction = upcoming.direction < 0 ? "←" : "→";
    const key = upcoming.direction < 0 ? "A" : "D";
    const next = track.bends[bendIndex+1];
    const type = upcoming.name + (next && next.start-upcoming.end<130 ? " · 连续弯" : "");
    const remaining = Math.max(0,Math.ceil(upcoming.start-run.s));
    warning = `${direction} ${type}　${upcoming.drift ? "点 W · "+key : key}　${remaining ? remaining+" m" : "弯道中"}`;
  }
  const jump = track.features.find(feature=>feature.kind==="jump" && feature.lip<(run.core?.start ?? Infinity) && feature.lip>=run.s && feature.lip-run.s<100);
  if(run.uAssist) warning=run.uAssist.name+" · 沿入弯路线漂移";
  if(track.ascentStart!==null && run.s>=track.ascentStart) {
    warning=(run.height>485 ? "轨道终点" : "升空坡道")+" · 海拔 "+Math.round(run.height)+" m";
  }
  if(track.cloudClimb!==null && run.s>=track.cloudClimb) warning="基地上行隧道 · "+Math.ceil(track.length-run.s)+" m";
  if(!warning && track.index===5) {
    const hall=track.halls.find(hall=>run.s>=hall.start && run.s<hall.end);
    if(hall) warning=castleRoom(hall,run.s).name;
  }
  if(jump) warning="飞跃台　"+Math.ceil(jump.lip-run.s)+" m";
  if(!warning && !run.freeRace && !openFinalStretch && track.index!==7 && track.length-run.s<transitionRange) {
    warning="前方 · "+nextTrack(track).name+"　"+Math.ceil(track.length-run.s)+" m";
  }
  if(run.core) stepFortressCore(previousS,dt);
  if(run.transition?.kind==="coreFall") return;
  if(openFinalStretch && run.s>=track.bends.at(-1).end) warning="沿直道前进";
  if(run.competition) {
    advanceRaceOpponents(dt);
    const goal=raceFinishDistance();
    if(run.s>=goal) {
      run.s=goal;
      finishRaceStage();
    } else if(goal-run.s<transitionRange) {
      warning=run.competition.stage<2 ? (track.index===errorWorld ? "前方 · 下一段" : "前方 · 传送门") : "前方 · 终点";
    }
    return;
  }
  if(run.freeRace) {
    const goal=freeRaceFinishDistance();
    if(run.s>=goal) {
      run.s=goal;
      run.speed=0;
      state="freeRaceResult";
      sound?.play("finish");
      overlay("你赢了",track.name+" · "+time(run.elapsed),[
        ["重新开始",()=>start(track.index,null,null,true)],["返回主界面",showMenu]
      ]);
    } else if(goal-run.s<transitionRange && !warning) {
      warning="前方 · 终点 "+Math.ceil(goal-run.s)+" m";
    }
    return;
  }
  if(track.index===1 && run.s>=track.length-48) {
    const water=point(track.length).y;
    run.transition={kind:"dive",time:0,start:run.s,height:run.height,
      duration:clamp(Math.sqrt(Math.max(.5,run.height-water)*2/18),2,2.7)};
    run.airborne=true;
  } else if(run.s>=track.length && !openFinalStretch) {
    run.s=track.length;
    if(track.index===7) finish();
    else if(track.index===5 && run.core) {
      run.speed=0;
    } else beginArrival();
  }
}

function point(s, offset=0, up=0) {
  const sample = clamp(s,0,track.points.length-2);
  const i = Math.floor(sample), t = sample-i;
  const a = track.points[i], b = track.points[i+1];
  const h = mix(a.h,b.h,t);
  return {x:mix(a.x,b.x,t)+Math.cos(h)*offset, y:mix(a.y,b.y,t)+up,
    z:mix(a.z,b.z,t)-Math.sin(h)*offset,h};
}
function view(p) {
  const x = p.x-camera.x, y = p.y-camera.y, z = p.z-camera.z;
  const forward = x*camera.sin+z*camera.cos;
  const horizontal=x*camera.cos-z*camera.sin;
  const vertical=y*camera.pitchCos+forward*camera.pitchSin;
  return {x:horizontal*camera.rollCos-vertical*camera.rollSin,
    y:vertical*camera.rollCos+horizontal*camera.rollSin,z:forward*camera.pitchCos-y*camera.pitchSin};
}
function polygon(points,color,opacity=1,material="stone",normals,projected=points.map(view)) {
  if(depthRenderer) {
    if(projected.some(point=>point.z>=1)) {
      const localNormals=normals?.map((normal,index)=>{
        const p=points[index], q=projected[index];
        const tip=view({x:p.x+normal.x,y:p.y+normal.y,z:p.z+normal.z});
        return {x:tip.x-q.x,y:tip.y-q.y,z:tip.z-q.z};
      });
      depthRenderer.polygon(projected,color,opacity,points,material,localNormals);
    }
    return;
  }
  const clipped = [];
  for (let i=0;i<projected.length;i++) {
    const a = projected[i], b = projected[(i+1)%projected.length];
    if(a.z>=1) clipped.push(a);
    if((a.z>=1)!==(b.z>=1)) {
      const t=(1-a.z)/(b.z-a.z);
      clipped.push({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:1});
    }
  }
  if(clipped.length<3) return;
  ctx.beginPath();
  for(const p of clipped) ctx.lineTo(width/2+focal*p.x/p.z,height*.55-focal*p.y/p.z);
  ctx.closePath();
  ctx.globalAlpha=opacity;
  ctx.fillStyle=color;
  ctx.fill();
  ctx.globalAlpha=1;
}
function strip(a,b,left,right,color,height=0,material="light") {
  polygon([point(a,left,height),point(a,right,height),point(b,right,height),point(b,left,height)],color,1,material);
}
const solidFaces=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]];

function solid(p,w,l,h,colors,base=0,material="stone") {
  const cos=Math.cos(p.h), sin=Math.sin(p.h);
  const corner = (x,y,z) => ({x:p.x+x*cos+z*sin,
    y:p.y+y+base+z*(p.slope||0),z:p.z+z*cos-x*sin});
  const a=corner(-w/2,0,-l/2),b=corner(w/2,0,-l/2),c=corner(w/2,0,l/2),d=corner(-w/2,0,l/2);
  const top = p => ({...p,y:p.y+h});
  const vertices=[a,b,c,d,top(a),top(b),top(c),top(d)];
  const projected=vertices.map(view);
  if(!projected.some(vertex=>vertex.z>=1)) return;
  const faces=solidFaces.map(([a,b,c,d],index)=>({
    index,depth:((0+projected[a].z)+projected[b].z)+projected[c].z+projected[d].z
  }));
  faces.sort((a,b)=>b.depth-a.depth);
  for(const {index} of faces) {
    const indices=solidFaces[index];
    polygon(indices.map(i=>vertices[i]),colors[index],1,material,undefined,indices.map(i=>projected[i]));
  }
}
const hash = n => (Math.sin(n*91.927+33.14)*43758.5453)%1+1;
function clearOfRoad(p,radius,overpassDistance) {
  const margin=roadHalfWidth+radius+.75;
  const reach=margin+3;
  const key=[p.x,p.z,radius,overpassDistance].join(",");
  if(track.sceneryClearance.has(key)) return track.sceneryClearance.get(key);
  const withinRoad=segment=>{
    if(overpassDistance!==undefined && Math.abs(segment.distance-overpassDistance)<22) return false;
    const {a,dx,dz,lengthSquared}=segment;
    const fraction=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/lengthSquared,0,1);
    return (p.x-a.x-dx*fraction)**2+(p.z-a.z-dz*fraction)**2<margin*margin;
  };
  let clear=true;
  for(let x=Math.floor((p.x-reach)/sceneryCellSize);clear && x<=Math.floor((p.x+reach)/sceneryCellSize);x++) {
    for(let z=Math.floor((p.z-reach)/sceneryCellSize);z<=Math.floor((p.z+reach)/sceneryCellSize);z++) {
      if(track.roadCells.get(x+","+z)?.some(withinRoad)) {
        clear=false;
        break;
      }
    }
  }
  track.sceneryClearance.set(key,clear);
  return clear;
}

function roadsideSolid(p,w,l,h,colors,base=0) {
  if(clearOfRoad(p,Math.hypot(w,l)/2)) solid(p,w,l,h,colors,base);
}

const shoulderEdge=roadHalfWidth+5;
const terrainWidth=58;
const landSurface=-24;
const terrainDepth=[10,13,8,15,7,12,13,9,10,8,9];
const bankColors=["#333941","#526d43","#21535d","#a7cbdb","#332749","#414b74","#9d6b56","#6c5990","#34171e","#3d515a","#6d5b50"];
const outerColors=["#242c36","#425d39","#19424e","#8db4ca","#251e3a","#545b83","#754c42","#564670","#261217","#30424e","#575044"];

function terrainPoint(s,offset) {
  const out=Math.max(0,Math.abs(offset)-shoulderEdge);
  const fall=terrainDepth[track.index]*clamp(out/(terrainWidth-shoulderEdge),0,1);
  return point(s,offset,-fall);
}

function sceneryPlots() {
  if(track.plots) return track.plots;
  track.plots=new Map();
  const occupied=[];
  for(let s=0;s<track.length+150;s+=24) {
    for(const side of [-1,1]) {
      const seed=s*13+side*729+track.index*59;
      const r=hash(seed)%1, q=hash(seed+4)%1;
      const offset=side*(24+r*31);
      const p=terrainPoint(s,offset);
      const landmark=s%96===48 && side===(s%192===48 ? 1 : -1);
      const radius=landmark ? 7.4 : [
        Math.hypot(8+r*12,11+r*13)/2,
        s%144===0 ? 6.2 : (5+r*4)*.72,
        9+r*5,
        (17+r*18)*.63,
        11,14
      ][track.index];
      if(!clearOfRoad(p,radius) || occupied.some(other=>Math.hypot(p.x-other.x,p.z-other.z)<radius+other.radius+2)) continue;
      occupied.push({...p,radius});
      track.plots.set(s+":"+side,{p,offset,r,q,landmark,radius});
    }
  }
  return track.plots;
}

function foundation(p,w,l,rise=.35) {
  const colors=[["#59616c","#3c4653","#38404f","#4c5360","#77818c"],
    ["#72745a","#55543c","#514d3a","#676349","#919576"],
    ["#345d6b","#264454","#24414c","#345463","#4a7583"],
    ["#7698ad","#4a6985","#4c6f8c","#6189a3","#a6cada"],
    ["#534a70","#423a60","#3b3553","#4c4468","#6e5e96"],
    ["#657699","#3d4f70","#424c6a","#576685","#9baac1"],
    ["#777894","#4f4f68","#565872","#63647f","#a3a0b4"],
    ["#746783","#48445b","#524a65","#665d75","#9487a1"]][track.index];
  solid({...p,y:p.y-15},w,l,15+rise,colors);
}

function landscapeLandmark(p,index,phase) {
  const local=(x,y,z)=>({x:p.x+x*Math.cos(p.h)+z*Math.sin(p.h),
    y:p.y+y,z:p.z-x*Math.sin(p.h)+z*Math.cos(p.h)});
  const paint=(front,side,top)=>[front,side,side,front,top];
  const foot={...p,h:p.h};
  foundation(foot,10,10);
  if(index===0) {
    solid(foot,9.6,9.6,1.2,paint("#516071","#394957","#a2aab4"),.32);
    solid(foot,7.6,7.6,6.2,paint("#355365","#253c51","#648998"),1.5);
    solid(foot,8.8,8.8,.38,paint("#53bbbe","#395c71","#aef8ed"),7.7);
    solid(foot,6.4,6.4,5.7,paint("#486578","#32475f","#7293a4"),8.08);
    for(const side of [-1,1]) for(const column of [-2.2,0,2.2]) {
      polygon([local(column-.58,2,side*3.83),local(column+.58,2,side*3.83),
        local(column+.58,6.7,side*3.83),local(column-.58,6.7,side*3.83)],"#e7c793");
    }
  } else if(index===1) {
    solid(foot,8.8,9,3.8,paint("#cfaa7f","#846c56","#ddb992"),.33);
    for(const side of [-1,1]) {
      polygon([local(side*4.7,4.08,-4.8),local(side*4.7,4.08,4.8),
        local(0,7,4.8),local(0,7,-4.8)],side===1 ? "#5c8073" : "#3f655a");
      polygon([local(-4.4,4.1,side*4.5),local(4.4,4.1,side*4.5),local(0,6.8,side*4.5)],"#b89168");
      solid({...local(side*2.35,0,0),h:p.h},.9,.9,6.4,paint("#a29283","#766559","#c2ad95"),.35);
    }
  } else if(index===2) {
    solid(foot,7,8,1.25,paint("#3b747b","#274958","#74b9ad"),.33);
    for(const side of [-1,1]) {
      const strut={...local(side*2.8,0,0),h:p.h};
      solid(strut,.85,1.2,3.1,paint("#577381","#304858","#9fc5c7"),1.5);
    }
    solid(foot,7.3,7.6,2.85,paint("#507a89","#314e66","#9ac4c2"),4.55);
    for(const side of [-1,1]) for(const x of [-2.15,0,2.15]) {
      polygon([local(x-.68,5.2,side*3.84),local(x+.68,5.2,side*3.84),
        local(x+.68,6.38,side*3.84),local(x-.68,6.38,side*3.84)],"#a3fff0");
    }
  } else if(index===3) {
    solid(foot,9.8,9.8,1,paint("#a4d0e2","#6585a2","#e9f8ff"),.32);
    for(const side of [-1,1]) {
      const pillar={...local(side*3.6,0,0),h:p.h};
      solid(pillar,1.55,2,7,paint("#8cb5ce","#5c829e","#d9f3fb"),1.3);
      solid(pillar,2,2.5,.52,paint("#e3a57d","#aa7159","#f4ba90"),7.78);
    }
    solid(foot,8.6,2.3,.9,paint("#b8dcec","#6f9bb4","#e2f6fd"),8.2);
  } else {
    solid(foot,8.8,8.8,2,paint("#71658e","#494360","#aca0c9"),.32);
    solid(foot,1.4,1.4,5.3,paint("#9a96bc","#585675","#c6bfd7"),2.3);
    const ring=[];
    const tilt=.47+Math.sin(phase)*.13;
    for(let i=0;i<16;i++) {
      const angle=i*Math.PI/8;
      const x=Math.cos(angle)*4.1, z=Math.sin(angle)*4.1;
      ring.push(local(x,8.36+z*tilt,z));
    }
    const center=local(0,7.37,0);
    for(let i=0;i<ring.length;i++) polygon([center,ring[i],ring[(i+1)%ring.length]],i%2 ? "#aca9d5" : "#8383b6");
    solid(foot,.36,.36,2.1,paint("#a7d8ec","#7296b2","#e1ffff"),7.35);
  }
}

function terracedHouse(p,seed) {
  const local=(x,y,z)=>({x:p.x+x*Math.cos(p.h)+z*Math.sin(p.h),
    y:p.y+y,z:p.z-x*Math.sin(p.h)+z*Math.cos(p.h),h:p.h});
  const wall=seed%3===0 ? ["#a18478","#755651","#806968","#907568","#cba89b"] :
    ["#bbb5a4","#827f79","#807a75","#a69d8f","#d1c5ad"];
  const trim=["#d8cdb6","#999789","#a9a295","#c2b6a1","#ebe0ca"];
  const roof=["#454353","#302e39","#343541","#4d4653","#615461"];
  const height=9.6+(hash(seed)%1)*5.5;
  foundation(p,10.2,11.8);
  solid(p,9.6,11,height,wall);
  solid(p,10.1,11.5,.30,trim,height-.25);
  solid(p,9.0,10.6,.53,roof,height+.06);
  const ridge=height+2.3;
  for(const side of [-1,1]) {
    polygon([local(side*4.8,height,-5.5),local(side*4.8,height,5.5),
      local(0,ridge,5.5),local(0,ridge,-5.5)],roof[side===1?0:1]);
    polygon([local(-4.8,height,side*5.5),local(4.8,height,side*5.5),
      local(0,ridge,side*5.5)],wall[0]);
    for(let y=2.1;y<height-1.2;y+=3) {
      for(const z of [-2.7,0,2.7]) {
        const bay=local(side*4.74,y,z);
        solid(bay,.5,1.56,1.96,trim);
        solid(local(side*5.011,y+.23,z),.025,1.14,1.39,
          Array(5).fill((Math.round(y+z+seed)%3===0) ? "#c8a577" : "#496476"),0,"metal");
        solid(local(side*5.06,y+.12,z),.19,1.82,.16,trim);
      }
      solid(local(side*4.82,y-.36,0),.25,11.12,.14,trim);
    }
  }
}

function boulevardDetails(s,side) {
  const curb=roadHalfWidth+3.2;
  const tree=point(s+9,side*(curb-1.35));
  if(!clearOfRoad(tree,2.4)) return;
  solid(tree,.36,.39,4,["#745741","#51413b","#574439","#765b42","#a18361"]);
  for(const [shift,lift,radius] of [[-1.08,3.8,1.52],[1.04,4.3,1.43],[0,5.3,1.68]]) {
    const leaves=point(s+9+shift,side*(curb-1.35),lift);
    worldSphere(leaves,[radius,radius*.83,radius],8,(x,y,z)=>{
      const light=x*.22+y*.55-z*.23;
      return light>.38 ? "#87935c" : light>.02 ? "#576b48" : "#3a5040";
    });
  }
  const bench=point(s+14,side*(curb+.1));
  if(clearOfRoad(bench,1.6)) {
    const steel=Array(5).fill("#555d64");
    const seat=["#af8c6a","#765b46","#876951","#9a765a","#c8aa85"];
    for(const dz of [-.75,.75]) solid(point(s+14+dz,side*(curb+.1)),.45,.20,.54,steel,0,"metal");
    solid(bench,.57,2.15,.12,seat,.52);
    solid(point(s+14,side*(curb+.34)),.10,2.15,.36,seat,.72);
  }
}

function distantBridge() {
  const base=point(430,112,-7);
  const at=(x,z,y=0)=>({x:base.x+x,z:base.z+z,y:base.y+y,h:0});
  if(view(base).z < -160 || !clearOfRoad(base,76)) return;
  const red=["#9d624e","#684643","#754d42","#a97153","#c38b6c"];
  const steel=["#b7987c","#68646a","#665868","#92796d","#c4ab96"];
  solid(at(0,0),22,122,2.2,steel,12,"metal");
  for(const z of [-38,38]) {
    for(const side of [-1,1]) {
      solid(at(side*10,z),3.5,4.75,54,red,-3);
      solid(at(side*10,z),5.0,5.9,1.35,steel,49,"metal");
    }
    for(const y of [25,43]) solid(at(0,z),23,3.1,2.1,red,y,"metal");
  }
  const cable=z=>23+27*(Math.abs(z)/38)**1.75;
  for(const side of [-1,1]) for(let z=-38;z<38;z+=4) {
    polygon([at(side*10,z,cable(z)),at(side*10,z+4,cable(z+4)),
      at(side*10,z+4,cable(z+4)+.32),at(side*10,z,cable(z)+.32)],"#b0745f",1,"metal");
    solid(at(side*10,z),.21,.21,cable(z)-14,steel,14,"metal");
  }
}

function scenery(s, side) {
  if(track.index===5 || track.index===7) return;
  const plot=sceneryPlots().get(s+":"+side);
  if(!plot) return;
  const {p,r,q,offset,landmark}=plot;
  if(track.index===0 && plot.radius>=7.7 && s%144<=48) {
    terracedHouse(p,s);
    return;
  }
  if(landmark) {
    landscapeLandmark(p,track.index,s);
    return;
  }
  const color = track.decor;
  if (track.index === 0) {
    const h=11+q*65, w=7+r*12, depth=10+r*13;
    foundation(p,w+.6,depth+.6);
    const walls=[["#4a556b","#334153","#29344a","#505c74","#75859a"],
      ["#4e4054","#48374b","#332a40","#62516b","#806782"],
      ["#384e57","#2c3e47","#26333f","#4d6267","#708b8e"]][Math.floor(r*3)];
    solid(p,w,depth,h,walls);
    solid(p,w+.18,depth+.18,.45,["#59677a","#3b4a5c","#354154","#637389","#8596a3"],h-.2);
    if(s%72===0) {
      solid(p,w*.48,depth*.26,2.35,["#606b78","#454f5a","#3b4452","#62727d","#8d9ba4"],h);
      solid(p,.17,.17,4.4,Array(5).fill("#b6bac4"),h+2.3);
    }
    const near=view(p).z<145;
    const facing=Math.sign((camera.x-p.x)*Math.cos(p.h)-(camera.z-p.z)*Math.sin(p.h));
    const sideWall=(facing||1)*(w/2+.055);
    const front=(Math.sign((camera.x-p.x)*Math.sin(p.h)+(camera.z-p.z)*Math.cos(p.h))||1)*(depth/2+.055);
    const facade=(right,up,forward)=>({x:p.x+right*Math.cos(p.h)+forward*Math.sin(p.h),
      y:p.y+up,z:p.z-right*Math.sin(p.h)+forward*Math.cos(p.h)});
    for(let y=3;y<h-1;y+=3.6) {
      polygon([facade(sideWall,y-.36,-depth*.47),facade(sideWall,y-.36,depth*.47),
        facade(sideWall,y+1.43,depth*.47),facade(sideWall,y+1.43,-depth*.47)],"#223142");
      const panes=near ? 4 : 2;
      for(let pane=0;pane<panes;pane++) {
        const low=depth*(pane/panes-.43), high=low+depth*.57/panes;
        const glow=["#6784a0","#4f6881","#fac783","#9dc0cb"][(Math.floor(y+s+pane*11))%4];
        polygon([facade(sideWall+(facing||1)*.03,y,low),facade(sideWall+(facing||1)*.03,y,high),
          facade(sideWall+(facing||1)*.03,y+1.05,high),facade(sideWall+(facing||1)*.03,y+1.05,low)],glow);
        const left=w*(pane/panes-.42), right=left+w*.52/panes;
        polygon([facade(left,y,front),facade(right,y,front),facade(right,y+1.05,front),
          facade(left,y+1.05,front)],glow);
      }
    }
  } else if (track.index === 1) {
    if (s%144===0) {
      foundation(p,7.2,8.2);
      roadsideSolid(p,7,8,5,["#ae7052","#8c543f","#a4714f","#df966b","#994639"]);
      const roof=(x,y,z)=>({x:p.x+x*Math.cos(p.h)+z*Math.sin(p.h),y:p.y+y,z:p.z-x*Math.sin(p.h)+z*Math.cos(p.h)});
      for(const side of [-1,1]) {
        polygon([roof(side*4.2,4.9,-4.7),roof(side*4.2,4.9,4.7),roof(0,7.15,4.7),roof(0,7.15,-4.7)],side===1 ? "#a85446" : "#803c39");
        polygon([roof(-3.5,5,side*4),roof(3.5,5,side*4),roof(0,7.1,side*4)],"#b97c5c");
        const face=side*4.025;
        polygon([roof(-1.13,.28,face),roof(1.13,.28,face),roof(1.13,2.85,face),roof(-1.13,2.85,face)],"#644437");
      }
    } else {
      // The tree sits on the same bank profile as the rendered road shoulder.
      solid(p,.85,.85,6.75,Array(5).fill("#514134"),-1.4);
      const width=5+r*4;
      const height=6+q*6;
      for(let tier=0;tier<3;tier++) {
        const size=width*(1-tier*.22);
        roadsideSolid({...p,h:p.h+tier*.39},size,size,height*.46,
          ["#375d40","#274635","#244634",color,["#729455","#608752","#537948"][tier]],3+tier*height*.24);
      }
    }
  } else if(track.index===2) {
    for(let i=0;i<(run?.memory ? 3 : s%120===0 ? 3 : 0);i++) {
      const coral=terrainPoint(s+i*2,offset+side*i*1.45);
      coral.h+=i*.42;
      roadsideSolid(coral,1.2+r,2,(run?.memory ? 3+q*10 : 1.7+q*2.2)-i*.65,["#b66480","#693c73","#50416d","#bc7199","#e295aa"]);
    }
    roadsideSolid({...p,y:p.y-1.4},8+r*8,8,5.4+q*7,["#234b62",color,"#244456","#36677b","#458a92"]);
  } else if(track.index===3) {
    const layers=["#719fbd","#8abbd4","#b4deed","#e1f7ff"];
    foundation(p,(17+r*18)*.88,(17+r*18)*.66);
    for(let tier=0;tier<4;tier++) {
      const span=(17+r*18)*(1-tier*.18);
      const elevation=3+q*9;
      roadsideSolid(p,span,span*.74,elevation,[layers[tier],"#507b9a","#6697b7","#c5eafa","#f1fcff"],tier*elevation);
    }
  } else {
    const metal=["#735cb9","#3a3960","#252640","#544882","#a994e4"];
    foundation(p,11.5,16.5);
    roadsideSolid(p,11,16,2,metal);
    roadsideSolid(p,4,5,9+q*14,metal,2);
    roadsideSolid(p,8,.5,.55,Array(5).fill("#9cf5ff"),8+q*14);

  }
}

function roadside(s, side) {
  const p=point(s,side*(roadHalfWidth+3.4));
  const palette=(front,shadow,top)=>[front,shadow,shadow,front,top];
  switch(track.index) {
    case 0: {
      boulevardDetails(s,side);
      roadsideSolid(p,.28,.28,8,palette("#707d91","#3a465a","#bac6d3"));
      const lamp=point(s,side*(roadHalfWidth+3.4));
      roadsideSolid(lamp,3.8,.45,.24,palette("#f2cb81","#817784","#fff2bc"),7.8);
      if(s%144===0) {
        roadsideSolid(p,3.8,.75,2.6,palette("#2a606d","#243549","#59919e"),.4);
        roadsideSolid(p,4.6,1.2,.16,palette("#6ea6af","#315662","#99d2da"),3);
      }
      break;
    }
    case 1: {
      if(s%144!==0) {
        roadsideSolid(p,.23,.28,.92,palette("#bb9b70","#725c45","#dec296"));
        roadsideSolid(p,.11,8,.13,palette("#c7a87b","#80644a","#e0bd90"),.63);
        break;
      }
      const tower=terrainPoint(s,side*34);
      if(!clearOfRoad(tower,7.4) || [...sceneryPlots().values()].some(plot=>Math.hypot(plot.p.x-tower.x,plot.p.z-tower.z)<15)) break;
      foundation(tower,3.8,4.3);
      roadsideSolid(tower,3.5,4,12,palette("#dbd0ad","#8f7861","#f2e4cd"));
      roadsideSolid(tower,4.3,4.5,1.2,palette("#a66b4e","#77462f","#b67c59"),12);
      const hub=tower.y-point(s-2.08).y+10.7, face=s-2.08;
      for(let blade=0;blade<4;blade++) {
        const angle=sceneTime*.8+s+blade*Math.PI/2;
        const tipX=Math.cos(angle)*6.8, tipY=Math.sin(angle)*6.8;
        const crossX=Math.sin(angle)*.55, crossY=-Math.cos(angle)*.55;
        polygon([point(face,side*34,hub),point(face,side*34+tipX,hub+tipY),
          point(face,side*34+tipX+crossX,hub+tipY+crossY)],"#f8e9ca");
      }
      break;
    }
    case 2: {
      roadsideSolid(p,1.2,1.6,2.6,palette("#226782","#1d434f","#5193a0"));
      roadsideSolid(p,1.35,1.7,.28,palette("#a0fff0","#449fc0","#ccfff2"),2.56);
      if(s%144===0) {
        const sub=terrainPoint(s,side*30);
        if(!clearOfRoad(sub,7) || [...sceneryPlots().values()].some(plot=>Math.hypot(plot.p.x-sub.x,plot.p.z-sub.z)<16)) break;
        foundation(sub,4,6);
        solid(sub,1.1,1.4,5,palette("#426875","#254957","#69909c"));
        roadsideSolid(sub,5,11,3,palette("#cea95a","#7d733f","#f4d58e"),5);
        roadsideSolid(sub,3.1,4,1.35,palette("#64b9ba","#3c7488","#a0e7d4"),8);
      }
      break;
    }
    case 3: {
      roadsideSolid(p,.55,.6,3.6,palette("#7d8951","#56613c","#a1a96a"));
      const arm=point(s,side*(roadHalfWidth+3.8));
      roadsideSolid(arm,1,.48,.43,palette("#7d8951","#56613c","#a1a96a"),1.8);
      roadsideSolid(arm,.42,.45,1.18,palette("#7d8951","#56613c","#a1a96a"),2);
      break;
    }
    case 4: {
      roadsideSolid(p,1.05,1.5,2.2,palette("#6b6a9c","#39395e","#a9a7dc"));
      roadsideSolid(p,1.15,1.6,.22,palette("#9bf1ff","#4eadd3","#d0fdff"),2.1);
      if(s%144===0) {
        const array=terrainPoint(s,side*32);
        if(!clearOfRoad(array,9) || [...sceneryPlots().values()].some(plot=>Math.hypot(plot.p.x-array.x,plot.p.z-array.z)<18)) break;
        foundation(array,2,3);
        roadsideSolid(array,.65,.65,8,palette("#8b81bb","#59547e","#cec8eb"));
        for(const dx of [-1,1]) {
          const panel=point(s,side*32+dx*4,array.y-point(s).y);
          roadsideSolid(panel,6.6,9,.24,palette("#4e55a0","#34365e","#777ddb"),7.35);
        }
      }
      break;
    }
  }
}

function bendMarkers(bend, start, end) {
  const side=-bend.direction;
  const offset=side*(roadHalfWidth+2.8);
  for(const distance of [bend.start-26,bend.start+7,bend.start+bend.length*.48]) {
    if(distance<start || distance>end) continue;
    const sign=point(distance,offset);
    if(!clearOfRoad(sign,1.4)) continue;
    solid(sign,.14,.2,2.9,["#849597","#34454d","#405963","#596b72","#acb5b6"]);
    solid(sign,2.65,.31,1.17,["#161f2a","#283238","#283238","#283238","#465c65"],2.24);
    const face=distance-.17;
    for(const shift of [-.52,.52]) {
      const x=offset+shift, tip=bend.direction*.34;
      polygon([point(face,x-tip,2.46),point(face,x+tip,2.83),point(face,x-tip,3.2),
        point(face,x-tip,2.98),point(face,x+tip*.29,2.83),point(face,x-tip,2.68)],"#fff18e");
    }
  }
}

function gate(s) {
  const color = ["#bbeb42","#89ae37","#68852c","#b1d349","#e7ff8f"];
  const halfSpan=roadHalfWidth+1.45;
  for(const side of [-1,1]) roadsideSolid(point(s,side*halfSpan),.75,.9,7,color);
  if(clearOfRoad(point(s),halfSpan+.4,s)) solid(point(s),2*halfSpan+.8,1,1.35,color,6);
  for(let i=0;i<15;i++) {
    strip(s-2.4,s-1.2,-roadHalfWidth+i*2,-roadHalfWidth+(i+1)*2,i%2 ? "#f3fff5" : "#131923",.05);
    strip(s-1.2,s,-roadHalfWidth+i*2,-roadHalfWidth+(i+1)*2,i%2 ? "#131923" : "#f3fff5",.05);
  }
}

function worldSphere(center,radii,resolution,shade,tilt=0,material="matte") {
  const [rx,ry,rz]=radii;
  const rows=Math.max(4,Math.floor(resolution/2));
  const rings=[];
  for(let row=0;row<=rows;row++) {
    const latitude=(row/rows-.5)*Math.PI;
    const radial=Math.cos(latitude), y=Math.sin(latitude);
    const ring=[];
    for(let segment=0;segment<resolution;segment++) {
      const angle=segment/resolution*Math.PI*2+tilt;
      const nx=radial*Math.cos(angle), nz=radial*Math.sin(angle);
      ring.push({x:center.x+rx*nx,y:center.y+ry*y,z:center.z+rz*nz,
        normal:{x:nx/rx,y:y/ry,z:nz/rz}});
    }
    rings.push(ring);
  }
  for(let row=0;row<rows;row++) for(let segment=0;segment<resolution;segment++) {
    const next=(segment+1)%resolution;
    const a=rings[row][segment], b=rings[row][next], c=rings[row+1][next], d=rings[row+1][segment];
    polygon([a,b,c,d],shade((a.x+c.x-2*center.x)/(2*rx),(a.y+c.y-2*center.y)/(2*ry),
      (a.z+c.z-2*center.z)/(2*rz),row,segment),1,material,[a.normal,b.normal,c.normal,d.normal]);
  }
}

function backdropGeometry() {
  if(track.background) return track.background;
  const mountains=[], clouds=[];
  for(let distance=0;distance<track.length;distance+=242) {
    for(const side of [-1,1]) {
      const noise=hash(distance+side*81)%1;
      const ridge=point(distance,side*(205+noise*102));
      ridge.y=landSurface-2;
      const radius=52+noise*43;
      if(clearOfRoad(ridge,radius)) mountains.push({ridge,radius,seed:distance+side});
      clouds.push({center:point(distance,side*(90+noise*115),-28-noise*38),seed:distance+side});
      clouds.push({center:point(distance,side*(235+noise*102),46+noise*34),seed:distance+side+40});
    }
  }
  track.background={mountains,clouds};
  return track.background;
}

function windFarm() {
  for(const [side,distance,offset] of [[-1,165,82],[1,225,105],[-1,288,120]]) {
    const center=point(distance,side*offset);
    center.y=landSurface;
    if(!clearOfRoad(center,17) || view(center).z<-30) continue;
    const place=(x,z,y)=>({x:center.x+Math.cos(center.h)*x+Math.sin(center.h)*z,
      z:center.z-Math.sin(center.h)*x+Math.cos(center.h)*z,y:center.y+y});
    solid(center,22,21,7,["#697b56","#526749","#566c4a","#687e53","#87915d"],-7);
    solid(center,7,7.6,24,["#d9c79f","#a69881","#afa185","#c8b896","#e8d8b2"]);
    solid(center,8.5,8.6,1.45,["#89604f","#65483c","#735245","#9a6857","#a87a61"],23.4);
    for(let blade=0;blade<4;blade++) {
      const angle=sceneTime*.81+distance+blade*Math.PI/2;
      const x=Math.cos(angle), y=Math.sin(angle);
      polygon([place(0,-3.93,20),place(x*15-y*.85,-3.93,20+y*15+x*.85),
        place(x*16+y*1.85,-3.93,20+y*16-x*1.85)],"#fff2d0");
    }
  }
}

function distantDistricts() {
  if(!track.districts) {
    track.districts=[];
    for(let distance=125;distance<track.length;distance+=410) {
      for(const side of [-1,1]) {
        const seed=distance+side*31;
        const ridge=point(distance,side*(155+(hash(seed)%1)*180));
        if(clearOfRoad(ridge,64)) track.districts.push({ridge,seed});
      }
    }
  }
  const palettes=[
    ["#575577","#3c405d","#a193ab"],["#a47e61","#676953","#cdb68d"],
    ["#35657b","#1d4359","#76c7c5"],["#90b7cf","#506f91","#d7f5ff"],
    ["#5a5793","#343252","#ad9bcf"],["#7a91b5","#506688","#c0cde2"],
    ["#a097a1","#615b6c","#c7babb"]
  ];
  const [main,shade,light]=palettes[track.index];
  const material=[main,shade,shade,main,light];
  for(const {ridge,seed} of track.districts) {
    const depth=view(ridge).z;
    if(depth<15 || depth>1480 || Math.hypot(ridge.x-camera.x,ridge.z-camera.z)>1500) continue;
    const local=(right,forward,up)=>({x:ridge.x+Math.cos(ridge.h)*right+Math.sin(ridge.h)*forward,
      z:ridge.z-Math.sin(ridge.h)*right+Math.cos(ridge.h)*forward,y:ridge.y+up,h:ridge.h});
    const suspended=track.index===4 || track.index===5;
    const base=suspended ? 12 : landSurface-ridge.y-3;
    if(suspended) floatingIsland(local(0,0,base),59,seed);
    else solid(local(0,0,base),97,60,4,material);
    for(let block=0;block<8;block++) {
      const x=(block%4-1.5)*23;
      const z=block<4 ? -14 : 14;
      const scale=hash(seed+block*11)%1;
      const height=[83,13,35,31,33,39,24][track.index]*(.49+scale);
      const p=local(x,z,base+(suspended ? 0 : 3.8));
      const width=12+scale*6, length=13+scale*4;
      solid(p,width,length,height,material);
      solid(p,width*1.04,length*1.04,.85,material,height-.58);
      if(height>19) solid(p,width*.52,length*.56,2.6+scale*4,material,height);
      const dark=Array(5).fill(track.index===2 ? "#214d59" : "#344653");
      const glass=Array(5).fill(track.index===2 ? "#6bada9" : "#b29c81");
      const floors=Math.min(7,Math.floor(height/4.6));
      for(let floor=1;floor<=floors;floor++) {
        const y=floor*height/(floors+1);
        for(const side of [-1,1]) {
          const band=local(x,z+side*(length/2+.08),p.y-ridge.y);
          solid(band,width*.84,.18,1.49,dark,y);
          for(let column=-1;column<=1;column++) {
            const window=local(x+column*width*.25,z+side*(length/2+.205),p.y-ridge.y);
            solid(window,width*.11,.11,1.05,(floor+column+block)%4===0 ? glass : dark,y+.22);
          }
          const sideBand=local(x+side*(width/2+.11),z,p.y-ridge.y);
          solid(sideBand,.21,length*.76,1.12,dark,y+.17);
          solid(sideBand,.24,length*.82,.23,material,y-.1);
        }
      }
    }
    if(track.index===2) {
      for(const side of [-1,1]) {
        const dome=local(side*44,16,-16);
        worldSphere(dome,[15,12,15],10,(_x,y)=>y>0 ? "#478b9b" : "#274a67");
      }
      solid(local(0,-14,-9),81,2.4,2.6,material);
      solid(local(0,-15.4,-8),77,.18,.25,Array(5).fill("#7deddc"));
    }
  }
}

const dreamClouds=typeof Image==="function" ? [0,1,2].map(index=>{
  const texture=new Image();
  texture.src="dream-cloud-"+index+".png";
  return texture;
}) : [];



// Use the original courses, including the launch ramp and the fortress interior.
const memoryRoutes=[
  [0,235,1070],
  [1,memoryTracks[1].length-915,memoryTracks[1].length-110],
  [2,815,1650],
  [3,660,1500],
  [6,memoryTracks[6].ascentStart+90,memoryTracks[6].ascentStart+1040],
  [4,tracks[4].cloudClimb-700,tracks[4].cloudClimb+130],
  [5,memoryTracks[5].halls[0].start-125,memoryTracks[5].halls[0].start+710]
];
const memoryDuration=dreamFinishTime-memoryMusicTime;
const memoryReturnDuration=2;
const memoryClipDuration=(memoryDuration-memoryReturnDuration)/memoryRoutes.length;
const smoothMemory=value=>{
  const t=clamp(value,0,1);
  return t*t*(3-2*t);
};

function advanceMemory(dt) {
  const music=window.dreamMusic;
  const position=music?.position() ?? null;
  if(!run.memory) {
    if((position ?? run.elapsed*run.speedScale)<memoryMusicTime) return;
    const duration=music?.duration?.();
    const rate=duration>memoryMusicTime ? (duration-memoryMusicTime)/memoryDuration : 1;
    run.memory={elapsed:0,rate,usesRecording:duration>memoryMusicTime,start:run.s};
    run.memoryCue=0;
    keys.clear();
  }

  const memory=run.memory;
  const synced=memory.usesRecording && position!==null;
  memory.elapsed=clamp(
    synced ? Math.max(memory.elapsed,(position-memoryMusicTime)/memory.rate) : memory.elapsed+dt*run.speedScale,
    0,memoryDuration
  );
  run.elapsed=(memoryMusicTime+memory.elapsed)/run.speedScale;
  run.memoryCue=Math.min(3.6,memory.elapsed);
  run.s=mix(memory.start,track.length,memory.elapsed/memoryDuration);
  if(memory.elapsed>=memoryDuration-1e-5) {
    run.elapsed=dreamFinishTime/run.speedScale;
    run.s=track.length;
    const road=point(run.s);
    run.height=road.y;
    run.heading=run.cameraHeading=road.h;
    run.lateral=run.pitch=0;
    finish();
  }
}

function memoryView() {
  const memory=run.memory;
  const elapsed=memory.elapsed;
  const index=Math.floor(elapsed/memoryClipDuration);
  const route=memoryRoutes[index];
  const progress=route ? elapsed/memoryClipDuration-index :
    clamp((elapsed-memoryClipDuration*memoryRoutes.length)/memoryReturnDuration,0,1);
  const course=memoryTracks[route?.[0] ?? 7];
  const start=route ? route[1] : course.length-100;
  const end=route ? route[2] : course.length;
  const s=mix(start,end,progress);
  const sample=Math.floor(s);
  const road=course.points[sample];
  const next=course.points[sample+1];
  const slope=Math.atan2(next.y-road.y,1);
  const heading=mix(road.h,next.h,s-sample);
  const speed=(end-start)*run.speedScale/(route ? memoryClipDuration : memoryReturnDuration);
  const entry=smoothMemory(1-progress*(route ? 17 : 3.5));
  const exit=route ? smoothMemory((progress-.94)/.06) : 0;
  return {course,s,speed,veil:Math.max(entry,exit),pose:{
    ...run,rival:null,s,speed,lateral:0,height:mix(road.y,next.y,s-sample),heading,velocityHeading:heading,
    cameraHeading:heading,pitch:slope,
    previous:null,transition:null,airborne:false,impact:0,steering:0,
    drift:false,driftBlend:0,curbSide:0
  }};
}

function drawMemoryView() {
  const originalTrack=track;
  const originalRun=run;
  const view=memoryView();
  try {
    track=view.course;
    run=view.pose;
    draw(view.s);
  } finally {
    track=originalTrack;
    run=originalRun;
  }

  if(view.veil>0) {
    const portal=ctx.createRadialGradient(width*.5,height*.48,0,width*.5,height*.48,width*.65);
    portal.addColorStop(0,"#f5e7ff");
    portal.addColorStop(.5,"#bdb4f4");
    portal.addColorStop(1,"#4d4979");
    ctx.globalAlpha=view.veil;
    ctx.fillStyle=portal;
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha=1;
  }
}

function paintAurora() {
  for(let ribbon=0;ribbon<3;ribbon++) {
    const top=height*(.14+ribbon*.092);
    const path=x=>top+Math.sin(x*5.8+sceneTime*.18+ribbon)*height*.052+
      Math.sin(x*12.4-sceneTime*.12+ribbon)*height*.025;
    const light=ctx.createLinearGradient(0,top-height*.14,0,top+height*.16);
    light.addColorStop(0,"#7c9eff00");
    light.addColorStop(.50,ribbon===1 ? "#d08ad233" : "#83b5e838");
    light.addColorStop(.70,ribbon===1 ? "#bda3ff45" : "#83ded445");
    light.addColorStop(1,"#798dcb00");
    ctx.beginPath();
    for(let step=0;step<=38;step++) {
      const x=step/38;
      ctx.lineTo(x*width,path(x)-height*.09);
    }
    for(let step=38;step>=0;step--) {
      const x=step/38;
      ctx.lineTo(x*width,path(x)+height*.08);
    }
    ctx.closePath();
    ctx.fillStyle=light;
    ctx.fill();
  }
}

const fortressStars=Array.from({length:152},(_,i)=>({
  longitude:hash(i+113)%1,
  height:.018+(hash(i+59)%1)*.52,
  phase:i*2.1,
  size:i%17===0 ? 1.45 : .54+(hash(i+81)%1)*.74,
  color:i%3===0 ? "#ffdaef" : "#d6ecff"
}));

function paintFortressSky(heading,curtainOffset=0,opacity=1,drawSky=true) {
  ctx.save();
  ctx.globalAlpha=opacity;
  if(drawSky) {
    const sky=ctx.createLinearGradient(0,0,width*.28,height);
    sky.addColorStop(0,"#08132e");
    sky.addColorStop(.29,"#1b3560");
    sky.addColorStop(.56,"#485b91");
    sky.addColorStop(.81,"#a678ab");
    sky.addColorStop(1,"#e8b4d3");
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,width,height);
  }

  const turn=heading/(Math.PI*2);
  for(const star of fortressStars) {
    const longitude=star.longitude-turn;
    const x=((longitude%1+1)%1)*width*1.8-width*.4;
    if(x>=width || x+star.size<=0) continue;
    const y=star.height*height;
    const light=.45+.3*Math.sin(sceneTime*.65+star.phase);
    ctx.globalAlpha=opacity*light*(1-.78*y/height);
    ctx.fillStyle=star.color;
    ctx.fillRect(x,y,star.size,star.size);
  }
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation="screen";
  const curtains=[
    {base:.23,depth:.27,color:"#57caff",edge:"#a9f0ff",phase:0},
    {base:.34,depth:.24,color:"#a583ff",edge:"#f9aee5",phase:1.9},
    {base:.46,depth:.20,color:"#da76d5",edge:"#ffc5e9",phase:3.6}
  ];
  for(const {base,depth,color,edge,phase} of curtains) {
    const drift=sceneTime*.16+phase+Math.sin(heading)*.82;
    const folds=Array.from({length:36},(_,index)=>{
      const u=index/35;
      const sweep=Math.sin(u*7.8+drift)*.094+Math.sin(u*17-drift*.64)*.031;
      return {x:(u*1.12-.06)*width,lower:(base+sweep+curtainOffset)*height,
        length:height*depth*(.8+.20*Math.cos(u*9+drift)+.13*Math.sin(u*20-drift))};
    });
    const trace=(offset,reverse)=>{
      for(let step=0;step<folds.length;step++) {
        const i=reverse ? folds.length-1-step : step;
        const p=folds[i];
        const y=p.lower-p.length*offset;
        if(step===0) {
          ctx.lineTo(p.x,y);
        } else {
          const previous=folds[reverse ? i+1 : i-1];
          ctx.quadraticCurveTo(previous.x,previous.lower-previous.length*offset,(previous.x+p.x)*.5,
            (previous.lower-previous.length*offset+y)*.5);
          if(step===folds.length-1) ctx.lineTo(p.x,y);
        }
      }
    };
    // Overlapping translucent contours soften the curtain in the direction of its folds.
    for(let layer=0;layer<32;layer++) {
      const level=layer/31;
      const top=1.1-.81*level;
      const bottom=-.23+.37*level;
      ctx.beginPath();
      trace(top,false);
      trace(bottom,true);
      ctx.closePath();
      ctx.fillStyle=level>.65 ? edge : color;
      ctx.globalAlpha=opacity*(.009+.020*Math.sin(level*Math.PI*.79));
      ctx.fill();
    }
  }
  ctx.restore();
}

function paintDreamClouds(distance) {
  const layers=[];
  const first=Math.max(0,Math.floor((distance-210)/145)*145);
  for(let station=first;station<Math.min(track.length+260,distance+1120);station+=145) {
    for(const side of [-1,1]) {
      const seed=station+side*29;
      const drift=Math.sin(sceneTime*.065+seed)*13;
      const offset=side*(75+(hash(seed)%1)*155)+drift;
      const high=point(station+160,offset,36+(hash(seed+25)%1)*54);
      const low=point(station+220,side*(64+(hash(seed+81)%1)*103),-16-(hash(seed+18)%1)*27);
      layers.push({p:view(high),size:126+(hash(seed+63)%1)*92,seed,alpha:.94});
      layers.push({p:view(low),size:175+(hash(seed+99)%1)*110,seed:seed+14,alpha:.72});
    }
  }
  layers.sort((a,b)=>b.p.z-a.p.z);
  for(const {p,size,seed,alpha} of layers) {
    if(p.z<45) continue;
    const sprite=dreamClouds[Math.abs(seed)%3];
    if(!sprite?.complete || !sprite.naturalWidth) continue;
    const w=Math.min(width*1.4,focal*size/p.z), h=w*.493;
    const x=width/2+focal*p.x/p.z-w/2;
    const y=height*.55-focal*p.y/p.z-h/2;
    if(x+w<0 || x>width || y+h<0 || y>height) continue;
    ctx.globalAlpha=alpha*clamp((1100-p.z)/550,.28,1)*clamp((p.z-45)/42,0,1);
    ctx.drawImage(sprite,x,y,w,h);
  }
  ctx.globalAlpha=1;
}

function farLandscape() {
  const city=track.index===0;
  const village=track.index===1;
  if(!track.farLandscape) {
    const objects=[];
    for(let s=205;s<track.length;s+=city ? 205 : 545) for(const side of [-1,1]) {
      for(let row=0;row<(city ? 3 : 2);row++) {
        const anchor=point(s+row*75,side*(260+row*193));
        const count=city ? 9 : village ? 7 : 1;
        for(let i=0;i<count;i++) {
          const seed=s+side*31+row*911+i*37;
          const random=hash(seed)%1;
          const span=(i-(count-1)/2)*(city ? 28 : 16);
          const offset=22*(hash(seed+9)%1-.5);
          const p={x:anchor.x+span*Math.sin(anchor.h)+offset*Math.cos(anchor.h),
            z:anchor.z+span*Math.cos(anchor.h)-offset*Math.sin(anchor.h),y:landSurface-1,h:village ? 0 : anchor.h};
          const size=city ? 14+random*11 : village ? 7+random*6 : 64+random*72;
          if(clearOfRoad(p,size*.79)) objects.push({p,size,random,seed});
        }
      }
    }
    track.farLandscape=objects;
  }
  for(const {p,size,random,seed} of track.farLandscape) {
    const distance=view(p);
    if(distance.z<10 || distance.z>1510 || Math.abs(distance.x)>distance.z*1.35+size) continue;
    const x=p.x, y=p.y, z=p.z;
    if(city) {
      const tall=40+random**1.8*157;
      const tone=blendHex("#384258","#77718c",random*.73);
      const colors=[tone,"#424962","#4c536a",tone,"#9392a2"];
      solid(p,size,size*.93,tall,colors);
      if(random>.69) {
        solid(p,size*.73,size*.67,15,colors,tall);
        solid(p,.76,.76,12,colors,tall+15);
      }
      for(let level=9;level<tall-3;level+=11) {
        const lit=blendHex("#62728c","#d6b497",hash(seed+level)%1);
        solid(p,size*1.008,size*.94,1.5,Array(5).fill(lit),level);
      }
    } else if(village) {
      const walls=blendHex("#938475","#dfc7a2",random);
      const roof=blendHex("#664d4b","#9a6853",random);
      const h=4+random*5;
      solid(p,size,size*.87,h,[walls,"#a8917a","#a8917a",walls,"#bba485"]);
      for(const side of [-1,1]) {
        polygon([{x:x+side*size*.55,y:y+h,z:z-size*.48},{x:x+side*size*.55,y:y+h,z:z+size*.48},
          {x,y:y+h+3.3,z:z+size*.48},{x,y:y+h+3.3,z:z-size*.48}],roof);
        polygon([{x:x-size*.5,y:y+h,z:z+side*size*.435},{x:x+size*.5,y:y+h,z:z+side*size*.435},
          {x,y:y+h+3.25,z:z+side*size*.435}],walls);
      }
      const light=blendHex("#626657","#f0d39b",.55+.45*Math.sin(sceneTime*.9+seed));
      solid({...p,h:0},size*.52,size*.872,.82,Array(5).fill(light),h*.54);
    } else {
      const top={x,y:y+size*.65,z};
      const corners=[{x:x-size/2,y,z:z-size/2},{x:x+size/2,y,z:z-size/2},
        {x:x+size/2,y,z:z+size/2},{x:x-size/2,y,z:z+size/2}];
      const limestone=["#b88c69","#a4785f","#cda57e","#d8b58f"];
      for(let side=0;side<4;side++) polygon([corners[side],corners[(side+1)%4],top],limestone[side],1,"stone");
    }
  }
}

const landmarkMaterials=[
  ["#566781","#b8a6a0","#ffe1a2"], ["#9a8068","#7c9a87","#ffe4ac"],
  ["#426f87","#538c99","#83efd9"], ["#6389a7","#d2e9f8","#8edfff"],
  ["#455675","#a0b4d6","#9fe5ff"], ["#847c92","#c3a6b5","#e8c9a1"],
  ["#65748a","#b8a699","#efbc83"], ["#7a6f9b","#c6b7df","#ecc6fb"], ["#35212c","#67323d","#e35a62"]
];

const landmarkPalettes=new Map();
function landmarkPalette(color) {
  let palette=landmarkPalettes.get(color);
  if(!palette) {
    palette=[color,blendHex(color,"#152b45",.38),blendHex(color,"#152b45",.24),
      color,blendHex(color,"#e4d7e0",.25)];
    landmarkPalettes.set(color,palette);
  }
  return palette;
}

function detailedLandmark(anchor,index,scale,seed) {
  const [base,trim,light]=landmarkMaterials[index];
  const local=(x,y,z)=>({
    x:anchor.x+(x*Math.cos(anchor.h)+z*Math.sin(anchor.h))*scale,
    z:anchor.z+(z*Math.cos(anchor.h)-x*Math.sin(anchor.h))*scale,
    y:anchor.y+y*scale,h:anchor.h
  });
  const block=(x,y,z,w,h,l,color,material="stone")=>
    solid(local(x,y,z),w*scale,l*scale,h*scale,landmarkPalette(color),0,material);
  const face=(coordinates,color,material="stone")=>
    polygon(coordinates.map(([x,y,z])=>local(x,y,z)),color,1,material);
  if(index!==4 && index!==5 && index!==7) block(0,-2,0,24,2,22,base);
  if(index===0 || index===errorWorld) {
    for(const [x,z,h] of [[-6,-3,33],[4,1,24],[0,4,17]]) {
      const prominence=index===errorWorld ? hash(seed*3+x+17)%1 : 0;
      const rise=h+(hash(seed+x)%1)*13+prominence**3*22;
      block(x,0,z,8,rise,8,base);
      block(x,rise,z,7,3,7,trim,"metal");
      block(x,rise+3,z,.28,4,.28,trim,"metal");
      const distant=index===errorWorld && view(anchor).z>680;
      for(let y=2;y<rise-1;y+=distant ? 6 : 3) for(const column of distant ? [-1.6,1.6] : [-2,0,2]) {
        const tint=(y+column+seed)%5<2 ? light : index===errorWorld ? "#38212b" : "#354458";
        if(distant) {
          const front=z-4.11,left=x-4.11;
          face([[x+column-.41,y,front],[x+column+.41,y,front],
            [x+column+.41,y+1.28,front],[x+column-.41,y+1.28,front]],tint,"light");
          face([[left,y,z+column-.41],[left,y,z+column+.41],
            [left,y+1.28,z+column+.41],[left,y+1.28,z+column-.41]],tint,"light");
        } else {
          block(x+column,y,z-4.05,.82,1.28,.12,tint,"light");
          block(x-4.05,y,z+column,.12,1.28,.82,tint,"light");
        }
      }
    }
  } else if(index===1) {
    for(const [x,z] of [[-7,0],[3,-5],[7,5]]) {
      block(x,0,z,8,4,7,base);
      for(const side of [-1,1]) {
        face([[x+side*4.5,4,z-4],[x+side*4.5,4,z+4],[x,7,z+4],[x,7,z-4]],trim);
        face([[x-4,4,z+side*3.5],[x+4,4,z+side*3.5],[x,6.8,z+side*3.5]],base);
      }
      block(x+2,4.8,z,.83,3.5,.8,base);
      block(x,1.4,z-3.59,2.15,1.25,.18,light,"light");
    }
  } else if(index===2 || index===7) {
    if(index===7) floatingIsland(anchor,18*scale,seed);
    block(0,0,0,21,1.6,14,base);
    for(const x of [-6,6]) {
      const center=local(x,1.7,0);
      worldSphere(center,[5.2*scale,5.8*scale,5.2*scale],12,
        (_x,y)=>blendHex(base,trim,Math.max(0,(y+.55)*.62)));
      for(let i=0;i<12;i++) {
        const angle=i*Math.PI/6;
        const next=angle+Math.PI/6;
        face([[x+5.4*Math.cos(angle),2.8,5.4*Math.sin(angle)],
          [x+5.4*Math.cos(next),2.8,5.4*Math.sin(next)],
          [x+5.4*Math.cos(next),3.13,5.4*Math.sin(next)],
          [x+5.4*Math.cos(angle),3.13,5.4*Math.sin(angle)]],light,"light");
      }
    }
  } else if(index===3) {
    for(const [x,z,h] of [[-7,1,10],[0,-3,18],[6,4,13]]) {
      const a=[x-4,0,z-4], b=[x+4,0,z-4], c=[x+3,0,z+4], d=[x-4,0,z+3];
      const shoulder=[x+1,h*.69,z-.7], peak=[x-1.5,h,z+1];
      face([a,b,shoulder,peak],trim);
      face([b,c,peak,shoulder],base);
      face([c,d,peak],blendHex(base,trim,.42));
      face([d,a,peak],light);
    }
  } else if(index===5) {
    floatingIsland(anchor,16*scale,seed);
    const side=local(-5,0,1);
    castleTower(side,4.1*scale,12*scale,8*scale,false);
    castleTower(local(6,0,-3),5.1*scale,16*scale,10*scale,false);
    block(0,0,0,15,7,9,base);
    castleLancet({...local(0,1,-4.51)},Math.PI+anchor.h,2.75*scale,4.4*scale,true);
  } else {
    block(0,0,0,16,1,14,trim,"metal");
    for(const x of [-5,5]) {
      block(x,0,0,1.35,19,1.35,base,"metal");
      for(let y=3;y<17;y+=4) {
        face([[x-.68,y,-.72],[x+.68,y+3,-.72],[x+.68,y+3.45,-.72],[x-.68,y+.45,-.72]],trim,"metal");
      }
    }
    for(let y=5;y<20;y+=6) block(0,y,0,12,.58,3.7,trim,"metal");
    block(0,19,0,3,.55,3,light,"light");
  }
}

function drawCollapsingDistrict(anchor,scale,seed,collapse) {
  const side=hash(seed+11)%1>.5 ? 1 : -1;
  const stone=landmarkPalette("#472a38");
  const local=(x,y,z)=>({x:anchor.x+(Math.cos(anchor.h)*x+Math.sin(anchor.h)*z)*scale,
    z:anchor.z+(Math.cos(anchor.h)*z-Math.sin(anchor.h)*x)*scale,
    y:anchor.y+y*scale,h:anchor.h});
  for(const [x,z,height] of [[-6,-3,40],[4,1,31],[0,4,24]]) {
    const baseHeight=height*(1-collapse*.78);
    solid(local(x,0,z),8*scale,8*scale,baseHeight*scale,stone);
    const seam=side*4.05+x;
    const crack=[local(seam,baseHeight*.85,z-3.7),local(seam,baseHeight*.6,z+.4),
      local(seam,baseHeight*.38,z-1.8),local(seam,baseHeight*.18,z+2.8)];
    for(let i=1;i<crack.length;i++) {
      const a=crack[i-1], b=crack[i];
      polygon([a,b,{...b,y:b.y-scale*.28},{...a,y:a.y-scale*.28}],"#ef6975",.76,"light");
    }
    const angle=side*collapse*1.55;
    const fallen=collapse*collapse*height*.84;
    const topPoint=(dx,dy,dz)=>local(x+dx*Math.cos(angle)+dy*Math.sin(angle),
      height*.48-fallen+dy*Math.cos(angle)-dx*Math.sin(angle),z+dz);
    for(const direction of [-1,1]) {
      polygon([topPoint(-3.8,0,direction*3.7),topPoint(3.8,0,direction*3.7),
        topPoint(3.8,height*.52,direction*3.7),topPoint(-3.8,height*.52,direction*3.7)],stone[direction===1 ? 0 : 1]);
      polygon([topPoint(direction*3.8,0,-3.7),topPoint(direction*3.8,0,3.7),
        topPoint(direction*3.8,height*.52,3.7),topPoint(direction*3.8,height*.52,-3.7)],stone[2]);
    }
    polygon([topPoint(-3.8,height*.52,-3.7),topPoint(3.8,height*.52,-3.7),
      topPoint(3.8,height*.52,3.7),topPoint(-3.8,height*.52,3.7)],stone[4]);
  }
  for(let i=0;i<14;i++) {
    const progress=clamp(collapse*1.45-i*.036,0,1);
    const reach=4+progress*(9+(hash(seed+i*23)%1)*12);
    const height=Math.max(0,(10+(hash(seed+i*9)%1)*24)*(1-progress*progress));
    const p=local(side*reach,height,(hash(seed+i*31)%1-.5)*15);
    p.h+=progress*3+i;
    const size=scale*(.9+(hash(seed+i*47)%1)*2.1);
    solid(p,size,size*.74,size*.61,stone);
  }
}

function renderLandmarkLayer() {
  const course=track;
  if(!course.detailPlots) {
    const plots=[];
    const rows=course.index===errorWorld ?
      [[58,58,.92],[86,97,1.14],[112,151,1.55],[146,225,2.2],
        [179,328,2.85],[229,463,3.65],[291,635,4.55],[367,842,5.25],[452,1085,6.1]] :
      [[112,64,.67],[410,210,2.55],[660,435,3.9]];
    for(const [step,offset,scale] of rows) {
      for(let s=step*.5;s<course.length-260;s+=step) for(const side of [-1,1]) {
        const seed=Math.floor(s)+side*29;
        if(course.index===6 && s>=course.ascentStart-120 && step===112) continue;
        if(course.index===5 && step===112 && course.halls.some(hall=>s>=hall.start && s<=hall.end)) continue;
        const p=point(s,side*(offset+(hash(seed)%1)*13));
        if(course.index===5 || course.index===7) p.y-=step===112 ? 9 : 47;
        else if(course.index===6 && s>=course.ascentStart) p.y=-24;
        else p.y=-25;
        if(clearOfRoad(p,Math.hypot(12,11)*scale+3)) plots.push({p,scale,seed});
      }
    }
    course.detailPlots=plots;
  }
  for(const {p,scale,seed} of course.detailPlots) {
    const depth=view(p);
    const range=course.index===errorWorld ? (scale>=3 ? 2110 : scale<1 ? 520 : 1510) : scale<1 ? 350 : 1510;
    if(depth.z<8 || depth.z>range || Math.abs(depth.x)>depth.z*1.27+52) continue;
    if(course.index===errorWorld && !run?.competition && state!=="menu") {
      const progress=errorProgress();
      const onset=.08+(hash(seed+19)%1)*.56;
      const collapse=smoothMemory((progress-onset)/.29);
      if(collapse>=.99) {
        const rubble={...p,y:p.y-.4};
        solid(rubble,21*scale,14*scale,3.3*scale,landmarkPalette("#40232f"));
      } else if(collapse>0) drawCollapsingDistrict(p,scale,seed,collapse);
      else detailedLandmark(p,course.index,scale,seed);
    } else detailedLandmark(p,course.index,scale,seed);
  }
}

function drawOceanFish(distance) {
  const spacing=230;
  const first=Math.max(115,Math.floor((distance-140)/spacing)*spacing+115);
  for(let station=first;station<Math.min(track.length-440,distance+470);station+=spacing) {
    const side=Math.floor(station/spacing)%2 ? -1 : 1;
    const center=point(station,side*46,13);
    const depth=view(center);
    if(depth.z<-26 || depth.z>530) continue;
    for(let i=0;i<46;i++) {
      const time=sceneTime*.64;
      const phase=i*2.39996+time;
      const radius=4+i*.29;
      const right=Math.cos(phase)*radius;
      const forward=Math.sin(phase)*radius;
      const p={x:center.x+right,z:center.z+forward,
        y:center.y+(i-23)*.43+Math.sin(phase)*2.4};
      oceanFish(p,-Math.sin(phase),Math.cos(phase),.6+(hash(i)%1)*.48,i%5===0);
    }
    for(let i=0;i<6;i++) {
      const phase=sceneTime*.47+i*1.05+station*.04;
      const p=point(station+i*5+Math.sin(phase)*12,side*(29+i*3+Math.cos(phase)*4),
        4+i*.8+Math.sin(phase)*1.2);
      oceanFish(p,Math.sin(p.h)*Math.cos(phase)+.24,Math.cos(p.h)*Math.cos(phase),
        1.28,i%3===0);
    }
  }
}

function oceanFish(p,dx,dz,size,pearl) {
  const length=Math.hypot(dx,dz)||1;
  dx/=length;
  dz/=length;
  const tail=Math.sin(sceneTime*7+p.x*.17)*.32;
  const at=(along,up,side=0)=>({x:p.x+(dx*along+dz*side)*size,
    y:p.y+up*size,z:p.z+(dz*along-dx*side)*size});
  const color=pearl ? "#ffd0fa" : "#a5f8ed";
  polygon([at(.72,0),at(.04,.31),at(-.59,0),at(.04,-.26)],color,.82,"light");
  polygon([at(-.47,0),at(-.93,.26,tail),at(-.89,-.24,tail)],color,.69,"light");
  polygon([at(.69,0),at(.07,.32),at(-.24,.05,.29)],"#e3fff6",.73,"light");
}

function drawOrbitalCity(distance) {
  if(distance<-100 || distance>=track.cloudClimb-24) return;
  const spacing=218;
  const first=Math.max(440,440+Math.floor((distance-660-440)/spacing)*spacing);
  const structure=["#3c496d","#28354d","#34435e","#50617f","#7583a1"];
  const roof=["#6b7797","#45516f","#576583","#7183a5","#93a8c2"];
  for(let station=first;station<Math.min(track.cloudClimb-370,distance+1460);station+=spacing) {
    for(const bank of [-1,1]) for(const [row,offset] of [295,475,675,910,1160].entries()) {
      const p=point(station+row*53,bank*offset,-32-row*12);
      const depth=view(p);
      if(depth.z<25 || depth.z>1710 || Math.abs(depth.x)>depth.z*1.9+190 || !clearOfRoad(p,146)) continue;
      const districtPoint=(right,forward,up=0)=>({...p,
        x:p.x+Math.cos(p.h)*right+Math.sin(p.h)*forward,
        z:p.z-Math.sin(p.h)*right+Math.cos(p.h)*forward,y:p.y+up});
      solid(p,160,210,18,structure,-18,"metal");
      solid(p,126,190,54,structure,-72,"metal");
      for(let block=0;block<12;block++) {
        const seed=station+row*71+block*17+bank*19;
        const side=(block%4-1.5)*32;
        const forward=(Math.floor(block/4)-1)*52;
        const tower=districtPoint(side,forward);
        const tall=38+Math.pow(hash(seed)%1,1.5)*(row>=2 ? 176 : 132);
        const width=15+(hash(seed+4)%1)*6;
        solid(tower,width,25,tall,structure,0,"metal");
        solid(tower,width+1,26,3,roof,tall-1,"metal");
        solid(tower,width*.55,12,11,roof,tall+2,"metal");
        const faceX=tower.x-bank*Math.cos(tower.h)*(width/2+.06);
        const faceZ=tower.z+bank*Math.sin(tower.h)*(width/2+.06);
        for(let level=6;level<tall-2;level+=depth.z>850 ? 17 : 9) {
          const light=(level+block)%3===0 ? "#bfd3ff" : "#dcb6e4";
          const window={...tower,x:faceX,z:faceZ};
          solid(window,.14,18,.58,Array(5).fill(light),level,"light");
        }
      }
      if(row>=2) {
        const crossing=Math.floor((station-440)/spacing)%2===0;
        const viaduct=districtPoint(bank*58,0,19+row*8);
        const span=crossing ? 208 : 184;
        if(clearOfRoad(viaduct,span*.59)) {
          solid(viaduct,15,span,3,structure,0,"metal");
          for(const shoulder of [-1,1]) {
            solid(districtPoint(bank*58+shoulder*6.9,0,viaduct.y-p.y),.55,span,1.4,roof,3,"metal");
            solid(districtPoint(bank*58+shoulder*6.55,0,viaduct.y-p.y),.21,span,.16,
              Array(5).fill("#b1c7eb"),3.95,"light");
          }
          for(const support of [-66,0,66]) {
            solid(districtPoint(bank*58,support),5,8,viaduct.y-p.y,structure,0,"metal");
          }
          if(!crossing) {
            const tunnelHeight=viaduct.y-p.y+3;
            solid(districtPoint(bank*58,21,tunnelHeight),16,96,1.1,roof,8.2,"metal");
            for(const shoulder of [-1,1]) {
              const wall=districtPoint(bank*58+shoulder*7.8,21,tunnelHeight);
              solid(wall,.66,96,8.2,structure,0,"metal");
              for(const rib of [-44,-19,6,31]) {
                solid(districtPoint(bank*58+shoulder*7.65,21+rib,tunnelHeight),1.1,1.6,8.2,roof,0,"metal");
              }
            }
          }
        }
      }
    }
  }
}

function drawChineseStreet(station) {
  const shanghai=track.index===9;
  const wall=landmarkPalette(shanghai ? "#626477" : "#928177");
  const trim=landmarkPalette(shanghai ? "#aaa097" : "#77594b");
  const roof=landmarkPalette(shanghai ? "#393f56" : "#535b61");
  const window=Array(5).fill(shanghai ? "#ffc68e" : "#a6b1b0");
  for(const side of [-1,1]) {
    const anchor=terrainPoint(station,side*33);
    if(!clearOfRoad(anchor,16)) continue;
    const at=(x,z)=>({...anchor,x:anchor.x+x*Math.cos(anchor.h)+z*Math.sin(anchor.h),
      z:anchor.z-x*Math.sin(anchor.h)+z*Math.cos(anchor.h)});
    const tall=shanghai ? 13+(hash(station+side*11)%1)*14 : 6.5;
    solid(anchor,15,22,6,wall,-6);
    solid(anchor,13,20,tall,wall);
    solid(anchor,14,21,.65,trim,tall-.4);
    if(shanghai) {
      solid(anchor,10,16,2.1,roof,tall);
      solid(anchor,4.5,7,2.3,trim,tall+2.1);
    } else {
      const eave=(x,z,y)=>({...at(x,z),y:anchor.y+y});
      for(const edge of [-1,1]) {
        polygon([eave(edge*7.6,-11.2,tall),eave(edge*7.6,11.2,tall),
          eave(0,9,tall+3.2),eave(0,-9,tall+3.2)],edge<0 ? "#535967" : "#686e77");
      }
      solid(anchor,14.5,22.4,.27,roof,tall-.06);
    }
    for(const bay of [-8,-4,0,4,8]) {
      const front=at(-side*6.56,bay);
      solid(front,.28,.61,tall-.6,trim);
      for(let floor=2.5;floor<tall-1;floor+=3.3) {
        const opening=at(-side*6.65,bay+1.45);
        solid(opening,.14,1.45,1.32,window,floor,"light");
      }
    }
    const sidewalk=at(-side*9.7,0);
    solid(sidewalk,4.8,23,.32,trim,-.08);
    for(const z of [-8,8]) {
      const lamp=at(-side*11,z);
      solid(lamp,.22,.22,4.4,roof,0,"metal");
      solid(lamp,.67,.61,.24,window,4.22,"light");
    }
  }
}

function drawChineseCity(distance) {
  const shanghai=track.index===9;
  const masonry=landmarkPalette(shanghai ? "#74899b" : "#ad8c70");
  const glass=landmarkPalette("#4d6b85");
  const roof=landmarkPalette(shanghai ? "#40566b" : "#bd8644");
  const lamps=Array(5).fill(shanghai ? "#c2edff" : "#ffe3ad");
  const interval=175;
  const first=Math.max(110,110+Math.floor((distance-260-110)/interval)*interval);
  for(let station=first;station<Math.min(track.length,distance+950);station+=interval) {
    for(const side of [-1,1]) {
      const river=shanghai && side===1;
      const anchor=point(station,side*(river ? 160 : 67));
      anchor.y=landSurface;
      const depth=view(anchor);
      if(depth.z<-50 || depth.z>1150 || !clearOfRoad(anchor,48)) continue;
      const at=(right,forward,up=0)=>({...anchor,
        x:anchor.x+Math.cos(anchor.h)*right+Math.sin(anchor.h)*forward,
        z:anchor.z-Math.sin(anchor.h)*right+Math.cos(anchor.h)*forward,y:anchor.y+up});
      solid(anchor,88,81,3,masonry,-2);
      if(river) {
        solid(at(-54,0),36,185,.32,landmarkPalette("#46768a"),.7);
        for(let block=-1;block<=1;block++) {
          const tower=at(block*23,block%2*14);
          const tall=34+72*(hash(station+block*29)%1);
          solid(tower,15,19,tall,glass,1,"metal");
          solid(tower,16,20,2,masonry,tall,"metal");
          for(let floor=10;floor<tall-2;floor+=7) {
            solid(at(block*23-7.56,block%2*14),.11,15,.65,lamps,floor,"light");
          }
        }
        if(station%660===110) {
          const spire=at(7,-22);
          solid(spire,3.2,3.2,105,masonry,1,"metal");
          for(const [lift,radius] of [[36,13],[67,9]]) {
            worldSphere(at(7,-22,lift),[radius,radius*.75,radius],16,
              (x,y)=>blendHex("#82485f","#e1a5bb",clamp(.48+y*.42-x*.3,0,1)));
          }
        }
      } else {
        for(const block of [-1,0,1]) {
          const center=at(block*23,block===0 ? 0 : -12);
          const level=shanghai ? 13+block*2 : 5;
          solid(center,20,19,level,masonry,1);
          solid(center,23,22,.9,roof,level+1);
          if(!shanghai) {
            const tile=(x,y,z)=>at(block*23+x,(block===0 ? 0 : -12)+z,y);
            for(const wing of [-1,1]) {
              polygon([tile(wing*12,6,-11),tile(wing*12,6,11),tile(0,11,8),tile(0,11,-8)],"#ab7446");
            }
            polygon([tile(-12,6,-11),tile(12,6,-11),tile(0,11,-8)],"#bd8853");
          }
          for(const window of [-6,0,6]) {
            solid({...center,x:center.x+Math.cos(center.h)*window-Math.sin(center.h)*9.55,
              z:center.z-Math.sin(center.h)*window-Math.cos(center.h)*9.55},
              2,.12,2.8,lamps,shanghai ? 7 : 2,"light");
          }
        }
        if(!shanghai && station%660===110) {
          const gate=at(0,24);
          solid(gate,28,17,8,landmarkPalette("#965252"));
          solid(gate,31,20,1.2,roof,8.1);
          solid(gate,23,13,4,masonry,9.3);
          solid(gate,28,17,2,roof,13.3);
          solid(gate,20,11,1,roof,15.3);
        }
      }
    }
  }
}

function drawCityHighRises(distance) {
  const shanghai=track.index===9;
  const spacing=235;
  const first=Math.max(220,220+Math.floor((distance-180-220)/spacing)*spacing);
  const shells=shanghai ? ["#273f5e","#394a67","#4e5370"] : ["#786f67","#637782","#9a8c7e"];
  const highlights=shanghai ? ["#b9e4ff","#e6c38e"] : ["#adc3c8","#d3b999"];
  for(let station=first;station<Math.min(track.length-100,distance+1050);station+=spacing) {
    for(const side of [-1,1]) {
      const offset=side*(shanghai && side===1 ? 236 : 146);
      const center=point(station,offset);
      const depth=view(center);
      if(depth.z<35 || depth.z>1170 || Math.abs(depth.x)>depth.z*1.40+100 || !clearOfRoad(center,68)) continue;
      center.y=landSurface;
      const at=(x,z)=>({...center,x:center.x+Math.cos(center.h)*x+Math.sin(center.h)*z,
        z:center.z-Math.sin(center.h)*x+Math.cos(center.h)*z});
      solid(center,102,72,2.8,landmarkPalette(shells[0]),-2);
      for(let block=0;block<6;block++) {
        const x=(block%3-1)*30;
        const z=block<3 ? -18 : 18;
        const tower=at(x,z);
        const height=(shanghai ? 28 : 20)+(hash(station+side*73+block*19)%1)*(shanghai ? 103 : 75);
        const palette=landmarkPalette(shells[block%3]);
        const width=14+block%3*2;
        solid(tower,width,20,height,palette,.8,"metal");
        solid(tower,width*.73,16,4.5,palette,height+.8,"metal");
        const facade=at(x-side*(width*.5+.07),z);
        const glow=landmarkPalette(highlights[block%2]);
        for(let floor=5;floor<height-3;floor+=depth.z>650 ? 11 : 6) {
          solid(facade,.10,16,.4,glow,floor,"light");
        }
      }
    }
  }
}

function drawTieredSkyline(distance) {
  const spacing=360;
  const first=Math.max(140,140+Math.floor((distance-420-140)/spacing)*spacing);
  const limit=track.cloudClimb-120;
  const stone=landmarkPalette("#536684");
  const glass=landmarkPalette("#9cb8e0");
  const trim=landmarkPalette("#a3b7d3");
  const lamp=landmarkPalette("#b6dfff");
  for(let station=first;station<Math.min(limit,distance+1280);station+=spacing) {
    for(const tier of [-1,1]) for(const side of [-1,1]) {
      const seed=station+side*19+tier*41;
      const anchor=point(station+(tier===1 ? 70 : 0),
        side*(174+(hash(seed)%1)*85),tier===1 ? 75 : -135);
      const depth=view(anchor);
      if(depth.z<40 || depth.z>1370 || Math.abs(depth.x)>depth.z*1.25+95 ||
        !clearOfRoad(anchor,83)) continue;
      solid(anchor,104,116,6,stone,-6,"metal");
      solid(anchor,73,91,15,stone,-19,"metal");
      solid(anchor,104,116,.75,lamp,-6,"light");
      for(let block=0;block<6;block++) {
        const across=(block%3-1)*30;
        const along=block<3 ? -28 : 28;
        const tower={...anchor,x:anchor.x+Math.cos(anchor.h)*across+Math.sin(anchor.h)*along,
          z:anchor.z-Math.sin(anchor.h)*across+Math.cos(anchor.h)*along};
        const rise=24+(hash(seed+block*27)%1)*(tier===1 ? 63 : 78);
        const span=14+(hash(seed+block*37+1)%1)*8;
        solid(tower,span+3,span+5,5,stone,0,"metal");
        solid(tower,span,span+2,rise,glass,5,"facade");
        solid(tower,span+1,span+3,2,trim,rise+4,"metal");
        solid(tower,span*.64,span*.7,7,stone,rise+6,"metal");
        solid(tower,span*.58,span*.64,.65,lamp,rise+12,"light");
        solid(tower,.65,.65,5+block,trim,rise+12.5,"metal");
      }
    }
  }
}

function worldBackdrop(distance=0) {
  if(track.index>=9) {
    drawChineseCity(distance);
    drawCityHighRises(distance);
    return;
  }
  if(track.index!==4) renderLandmarkLayer();
  if(track.index===4) drawOrbitalCity(distance);
  if(track.index===4) drawTieredSkyline(distance);
  if(track.index===2 && !run?.memory) drawOceanFish(distance);
  if(track.index===0 && distance<670) distantBridge();
  if(track.index===0 || track.index===1) farLandscape();
  if(track.index!==7 && track.index!==4 && track.index!==5 && track.index!==errorWorld) distantDistricts();
  if(track.index===5) fortressSkyline(distance);

  if(track.index===1 && distance<640) windFarm();
  if(track.index===1 || track.index===3) {
    const palette=track.index===1 ? ["#728968","#617c61","#90a47c","#829a71"] : ["#9bcee5","#648ba8","#e2f9ff","#acd8eb"];
    for(const {ridge,radius,seed} of backdropGeometry().mountains) {
      const depth=view(ridge).z;
      if(depth<-radius || depth>940 || Math.hypot(ridge.x-camera.x,ridge.z-camera.z)>930) continue;
      const peak={x:ridge.x+radius*.17,y:ridge.y+radius*.83,z:ridge.z-radius*.2};
      for(let i=0;i<9;i++) {
        const vertex=index=>{
          const angle=index*Math.PI*2/9;
          const r=radius*(.83+(hash(seed+index)%1)*.17);
          return {x:ridge.x+Math.cos(angle)*r,y:ridge.y,z:ridge.z+Math.sin(angle)*r};
        };
        const a=vertex(i), b=vertex((i+1)%9);
        const shoulder=mix(.44,.78,hash(seed+i+25)%1);
        const mid={x:mix((a.x+b.x)/2,peak.x,.36),y:mix(ridge.y,peak.y,shoulder),z:mix((a.z+b.z)/2,peak.z,.36)};
        polygon([a,b,mid],palette[i%4]);
        polygon([a,mid,peak],palette[(i+1)%4]);
        polygon([mid,b,peak],palette[(i+2)%4]);
      }
    }
  }
  if(track.index===0 || track.index===1 || track.index===5) {
    const palette=track.index===5 ? ["#becceb","#dce5f7","#f4eff6"] : ["#a9adbd","#d0cbd4","#ece0db"];
    for(const {center,seed} of backdropGeometry().clouds) {
      if(track.index!==5 && center.y<20) continue;
      const depth=view(center).z;
      if(depth<35 || depth>740 || Math.hypot(center.x-camera.x,center.z-camera.z)>780) continue;
      for(let part=-1;part<=1;part++) {
        const fluff={x:center.x+part*24+Math.sin(sceneTime*.07+seed)*9,
          y:center.y+(hash(seed+part+11)%1)*6-(track.index===5 ? 82 : 0),z:center.z+part*12+Math.sin(sceneTime*.08+seed*.01)*21};
        worldSphere(fluff,[31+part*4,8.7,21],14,(_x,y)=>blendHex(palette[0],palette[2],clamp((y+.66)*.67,0,1)));
      }
    }
  }
  if(track.index===2) {
    const station=Math.floor(Math.max(0,distance)/180);
    for(let i=-1;i<=3;i++) for(let bubble=0;bubble<7;bubble++) {
      const origin=(station+i)*180+35+bubble*19;
      if(origin<0 || origin>track.length) continue;
      const side=bubble%2 ? -1 : 1;
      const p=point(origin,side*(16+(hash(origin)%1)*36),((sceneTime*.4+bubble*.64)%1)*25);
      worldSphere(p,[.36,.5,.36],6,(_x,y)=>y>0 ? "#a3fff0" : "#488894");
    }
  }

}

const castleRooms=[
  {name:"迎宾大厅",wall:"#4b5575",roof:"#303954",trim:"#ddbd83",height:20},
  {name:"螺旋回廊",wall:"#333954",roof:"#252b46",trim:"#afa6e8",height:13},
  {name:"王座大厅",wall:"#463c61",roof:"#302843",trim:"#efd09a",height:21}
];

function castleRoom(hall,distance) {
  const fraction=(distance-hall.start)/(hall.end-hall.start);
  return castleRooms[fraction<.24 ? 0 : fraction<.67 ? 1 : 2];
}

function fortressDeck(a,b) {
  const hall=track.halls.find(hall=>a<hall.end && b>hall.start);
  const room=hall && castleRoom(hall,(a+b)*.5);
  const ceiling=room ? room.height : 15;
  const edge=hall ? 20 : roadHalfWidth+3.6;
  strip(a,b,-edge,edge,hall ? "#444961" : "#5b6a8d",.005);
  for(const side of [-1,1]) {
    const wall=side*edge;
    polygon([point(a,wall),point(b,wall),point(b,wall,-3.8),point(a,wall,-3.8)],"#344365");
    const rail=side*(roadHalfWidth+2.05);
    polygon([point(a,rail,.65),point(b,rail,.65),point(b,rail,.87),point(a,rail,.87)],"#92b7c9");
    if(Math.floor(a/4)%2===0) {
      polygon([point(a,rail),point(a+.22,rail),point(a+.22,rail,.88),point(a,rail,.88)],"#b4c8d8");
    }
    if(hall) {
      const first=Math.max(a,hall.start), last=Math.min(b,hall.end);
      const inner=side*18.1;
      polygon([point(first,inner),point(last,inner),point(last,inner,ceiling),point(first,inner,ceiling)],room.wall);
      polygon([point(first,inner,ceiling),point(last,inner,ceiling),point(last,wall,ceiling),point(first,wall,ceiling)],"#6e7b9c");
      polygon([point(first,wall),point(last,wall),point(last,wall,ceiling),point(first,wall,ceiling)],"#607196");
      strip(first,last,side*10.2-.65,side*10.2+.65,"#889ab7",ceiling-.15);
      strip(first,last,side*17-.19,side*17+.19,"#9cf0ff",ceiling-.2);
      const dado=side*18.04;
      polygon([point(first,dado,1.1),point(last,dado,1.1),point(last,dado,1.34),
        point(first,dado,1.34)],room.trim);
      if(Math.floor(a/4)%6===2) {
        polygon([point(first,dado,10.4),point(last,dado,10.4),point(last,dado,4.4),
          point((first+last)/2,dado,3.1),point(first,dado,4.4)],"#74609d");
      }
    }
  }
  if(hall) {
    const first=Math.max(a,hall.start), last=Math.min(b,hall.end);
    strip(first,last,-20,20,room.roof,ceiling);
    strip(first,last,-20,20,"#596482",ceiling+2.2);
    for(const side of [-1,1]) {
      const edge=side*20;
      polygon([point(first,edge,ceiling),point(last,edge,ceiling),
        point(last,edge,ceiling+2.2),point(first,edge,ceiling+2.2)],"#687697");
    }
  }
}

function floatingIsland(center,radius,seed) {
  const ring=[];
  for(let i=0;i<9;i++) {
    const angle=i*Math.PI*2/9;
    const roughness=.83+(hash(seed+i)%1)*.17;
    ring.push({x:Math.cos(angle)*radius*roughness,z:Math.sin(angle)*radius*roughness});
  }
  const vertex=(edge,scale,y)=>({x:center.x+edge.x*scale,y:center.y+y,z:center.z+edge.z*scale});
  for(let i=0;i<ring.length;i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    polygon([center,vertex(a,1,0),vertex(b,1,0)],i%2 ? "#668b91" : "#739995");
    polygon([vertex(a,1,0),vertex(b,1,0),vertex(b,.76,-6),vertex(a,.76,-6)],i%2 ? "#7182a0" : "#5a6e91");
    polygon([vertex(a,.76,-6),vertex(b,.76,-6),vertex(b,.32,-17),vertex(a,.32,-17)],i%2 ? "#4b5d81" : "#5b6688");
    polygon([vertex(a,.32,-17),vertex(b,.32,-17),{...center,y:center.y-22}],"#414b70");
  }
}

function fortressIslandGroup(s,side) {
  const near=point(s,side*52,-4);
  const far=point(s,side*105,-1);
  if(!clearOfRoad(near,18) || !clearOfRoad(far,22)) return;
  const gap=point(s,side*78,-2.6);
  if(!clearOfRoad(gap,16)) return;
  floatingIsland(near,18,s+side);
  floatingIsland(far,22,s+side+60);
  const stone=["#8498b4","#526587","#5b6d8f","#7486a7","#b2c0d0"];
  const trim=["#d5b38b","#89756a","#9a806c","#b89b7b","#efd8ae"];
  const light=Array(5).fill("#9eebff");
  const bridge={...gap,h:gap.h+Math.PI/2,slope:side*.057};
  solid(bridge,4.1,30,.75,stone);
  for(const edge of [-1,1]) {
    const railing={...bridge,x:bridge.x+Math.cos(bridge.h)*edge*1.8,z:bridge.z-Math.sin(bridge.h)*edge*1.8};
    solid(railing,.18,30,.16,trim,1.88);
  }
  for(let column=-12;column<=12;column+=6) {
    const pier={...bridge,x:bridge.x+Math.sin(bridge.h)*column,
      y:bridge.y+bridge.slope*column,z:bridge.z+Math.cos(bridge.h)*column,slope:0};
    solid(pier,3.9,1.25,1.2,stone,.72);
    solid(pier,2.15,1.4,1.3,stone,-1.3);
  }
  solid(near,9.4,10.2,.55,stone);
  for(const offset of [-3.6,3.6]) {
    const column=point(s,side*52+offset,-4);
    solid(column,.7,6.9,4.5,stone,.53);
  }
  solid(near,10.1,8.8,.55,trim,5);
  solid(near,8.7,7.6,.24,stone,5.54);
  solid(far,10,11,1.05,stone);
  solid(far,7.5,7.3,5.8,stone,1.02);
  solid(far,8.4,8.1,.36,trim,6.74);
  solid(far,5,5.1,5.35,stone,7.07);
  solid(far,5.2,5.3,.25,light,12.18);
  for(const offset of [-11,11]) {
    const beacon=point(s,side*105+offset,-1);
    solid(beacon,2.5,2.5,1.65,stone);
    solid(beacon,.46,.46,5.1,stone,1.62);
    solid(beacon,1.1,1.1,.42,light,6.6);
  }
}

function castleGate(distance) {
  const stone=["#7385a7","#485976","#53647f","#8b9bbb","#a6b7d0"];
  const gilt=["#bb9a68","#826447","#977953","#e2c59a","#ffe3b3"];
  const aperture=roadHalfWidth+1.4;
  const crown=13.35;
  for(const side of [-1,1]) {
    const turret=point(distance,side*(aperture+5.1));
    solid(turret,10,10.5,31,stone,-1.1);
    solid(turret,11,11.5,1.25,gilt,25);
    for(const lip of [-3.7,0,3.7]) {
      solid(point(distance+lip,side*(aperture+5.1)),10,1.7,2.8,stone,29.9);
    }
    const flag=side*(aperture+5.1);
    polygon([point(distance-5.32,flag-1.7,23),point(distance-5.32,flag+1.7,23),
      point(distance-5.32,flag+1.7,16),point(distance-5.32,flag,14.7),
      point(distance-5.32,flag-1.7,16)],"#62539a");
  }
  solid(point(distance),2*aperture+5,5.6,9.3,stone,crown);
  solid(point(distance),2*aperture+8,6.4,.85,gilt,crown+8.85);
  for(let i=0;i<10;i++) {
    const left=-aperture+i*aperture/5;
    const right=left+aperture/5;
    const arch=x=>8+5.36*Math.sqrt(Math.max(0,1-(x/aperture)**2));
    for(const face of [-1,1]) {
      const front=distance+face*2.81;
      polygon([point(front,left,arch(left)),point(front,right,arch(right)),
        point(front,right,crown+.22),point(front,left,crown+.22)],i%2 ? "#a9957c" : "#c7ae8b");
    }
  }
}

function castleInnerArch(distance) {
  const trim=["#b4a491","#6d6374","#7c6f7a","#9d8e83","#dac5a5"];
  const room=castleRoom(track.halls[0],distance);
  for(const side of [-1,1]) {
    const pillar=point(distance,side*17.1);
    solid(pillar,1.9,3.1,10.5,trim);
    solid(pillar,2.55,3.65,.5,trim,9.9);
  }
  solid(point(distance),36.1,3.1,2.4,trim,10.5);
  solid(point(distance),34.4,.35,.26,Array(5).fill(room.trim),10.46);
}

function fortressSkyline(s) {
  const interval=280;
  const first=Math.max(80,Math.floor((s-540)/interval)*interval+80);
  for(let station=first;station<Math.min(track.length,s+1650);station+=interval) {
    for(const side of [-1,1]) {
      const seed=station+side*23;
      const anchor=point(station,side*(245+hash(seed)%1*275),-38+hash(seed+3)%1*32);
      const depth=view(anchor);
      if(depth.z<35 || depth.z>1480 || Math.abs(depth.x)>depth.z*1.55+145 || !clearOfRoad(anchor,82)) continue;
      floatingIsland(anchor,68,seed);
      const offset=(right,forward=0)=>({...anchor,h:0,x:anchor.x+right,z:anchor.z+forward});
      castleHall(offset(-11,3),48,40,22,14);
      castleTower(offset(20,-13),8.7,32+hash(seed)%1*17,19,false);
      castleTower(offset(-33,10),8.2,39,24,false);
    }
  }
}

function fortressArchitecture(s) {
  const wall=["#7285a9","#465b7f","#586986","#5b7195","#98a9bd"];
  const gold=["#d4b687","#967a63","#8c765e","#b79975","#f4dfb8"];
  const glow=Array(5).fill("#9aeaff");
  const hall=track.halls.find(hall=>s>=hall.start && s<=hall.end);
  const room=hall && castleRoom(hall,s);
  for(const side of [-1,1]) {
    if(hall) {
      const column=point(s,side*17.65);
      solid(column,1.55,2.7,room.height-.6,wall);
      solid(column,2.5,3.4,.58,gold,.22);
      solid(column,2.2,3.1,.47,gold,room.height-2.7);
      solid(point(s,side*16.75),.35,.65,2.5,Array(5).fill(room.trim),6);
      const frame=point(s+8,side*17.85);
      solid(frame,.31,4.8,6.1,gold,3.35);
      solid(point(s+8,side*17.63),.19,4.2,5.5,wall,3.63);
      for(const delta of [-1.55,0,1.55]) {
        solid(point(s+8+delta,side*17.49),.16,.24,4.6,gold,4);
        solid(point(s+8+delta,side*17.45),.11,1.04,.16,glow,7.96,"light");
      }
      solid(point(s+8,side*17.65),.4,5.4,.23,gold,3.29);
      continue;
    }
    roadsideSolid(point(s,side*(roadHalfWidth+2.5)),.43,.43,5.4,wall);
    roadsideSolid(point(s,side*(roadHalfWidth+2.5)),.9,.85,.29,glow,5.1);
    if(s%144===72) fortressIslandGroup(s,side);
    if(s%72===0) {
      const tower=point(s,side*24);
      if(!clearOfRoad(tower,8.5)) continue;
      solid(tower,11,12,4.8,wall,-3);
      solid(tower,7.5,8.6,18,wall,1.8);
      solid(tower,8.8,10,.58,gold,15.6);
      castleTower({...tower,y:tower.y+19.2},3.6,8.7,8.5,false);
      for(const edge of [-1,1]) {
        const mullion=point(s,side*24+edge*3.8);
        solid(mullion,.7,8.85,16.1,wall,2);
        solid(mullion,.92,9.03,.43,gold,13.5);
      }
      const window=point(s-4.38,side*24);
      solid(window,2.3,.22,5.3,Array(5).fill("#413f58"),8.4);
      solid(window,1.42,.25,3.85,Array(5).fill(side<0 ? "#85c5f5" : "#cd9bc6"),9.04,"light");
      solid(tower,6.25,6.85,.45,glow,24);
      solid(tower,3,3,6.3,wall,-8.8);
      solid(tower,3.4,3.4,.68,glow,-8.95);
      const join=point(s,side*18.75);
      roadsideSolid(join,8.35,5,1.45,wall,-1.8);
    }
  }
  if(hall) solid(point(s),36.2,1.65,.65,wall,room.height-1.45);
  else if(s%48===0 && clearOfRoad(point(s),15.6,s)) {
    solid(point(s),31.2,3.4,1.2,wall,-4);
    solid(point(s),12,1.2,.45,glow,-4.35);
  }
}

function sceneryAccent(s,side) {
  if(track.index===5 || track.index===7 || s%48!==24) return;
  const offset=side*19.5;
  const p=terrainPoint(s,offset);
  if(!clearOfRoad(p,2.9) || [...sceneryPlots().values()].some(plot=>
    Math.hypot(p.x-plot.p.x,p.z-plot.p.z)<plot.radius+3.3)) return;
  const colors=[
    ["#64777e","#384d58","#3b4c5a","#56737a","#95b7b4"],
    ["#937359","#5a5944","#69604c","#807256","#c7ac76"],
    ["#596d7e","#365c68","#435c6a","#5b7d7d","#a5e6d4"],
    ["#b78261","#774c43","#77453d","#ab7656","#dca582"],
    ["#7b72a6","#443f6d","#45406b","#625d90","#a0bcdb"]
  ][track.index];
  solid(p,4.6,2.45,1.35,colors,-1);
  const bright=["#72c9b7","#f7d678","#ff9da0","#e6b576","#8edcff"][track.index];
  for(let i=0;i<3;i++) {
    const marker={...terrainPoint(s+(i-1)*.66,offset+(i-1)*1.29),h:p.h};
    const height=track.index===2 ? 1.65+i*.63 : track.index===4 ? 1.35+i*.34 : .8+i*.36;
    solid(marker,.31,.4,height+.35,colors,-.35);
    solid(marker,.62,.7,.33,Array(5).fill(bright),height-.08);
  }
}

function launchFacility(sight,paint) {
    const concrete=paint("#727a87","#495563","#abb0b4");
    const rocket=paint("#e9e8e1","#a1abae","#ffffff");
    const launchpad=sight(42,68,-3);
    solid(launchpad,38,38,31,concrete,-28);
    solid(launchpad,9.5,9.5,43,rocket,3);
    solid(launchpad,6.8,6.8,10,rocket,46);
    const tip=sight(42,68,67);
    for(let i=0;i<4;i++) {
      const corners=[[-3.4,-3.4],[3.4,-3.4],[3.4,3.4],[-3.4,3.4]];
      const [x,z]=corners[i], [nx,nz]=corners[(i+1)%4];
      polygon([sight(42+x,68+z,53),sight(42+nx,68+nz,53),tip],rocket[i]);
    }
    for(const side of [-1,1]) {
      const booster=sight(42+side*7,68,-3);
      solid(booster,3.3,3.7,23,paint("#d58c53","#9a6351","#ffc99b"),3);
      solid(booster,2.5,2.5,6,rocket,26);
    }
    const tower=sight(62,68,-3);
    solid(tower,5,6,51,paint("#b27d62","#795953","#d6a080"));
    for(let deck=11;deck<=43;deck+=8) {
      solid(tower,8.3,9,.75,concrete,deck);
      solid(sight(54,68,-3),12.5,2.7,.85,concrete,deck+.2);
    }
    for(const [x,z] of [[-38,55],[-54,83],[28,122]]) {
      solid(sight(x,z,-3),17,19,36,concrete,-28);
      solid(sight(x,z,-3),18,20,.9,paint("#876654","#574e47","#b28666"),8);
    }
}

function launchBackdrop(s,orbit) {
  const origin=point(55);
  if(s<650) {
    const sight=(right,forward,y)=>({x:origin.x+right,z:origin.z+forward,y:origin.y+y,h:0});
    launchFacility(sight,(front,shade,top)=>[front,shade,shade,front,top]);
  }
  if(s<track.ascentStart-210) return;
  const top=point(track.length);
  const r=Math.cos(top.h), f=Math.sin(top.h);
  const position=(right,forward,y)=>({x:top.x+r*right+f*forward,z:top.z-f*right+r*forward,y});
  for(let row=0;row<4;row++) for(let side=-1;side<=1;side+=2) {
    const offset=side*(113+row*56);
    const cloud=position(offset,-620+row*160,86+row*41);
    for(let i=-1;i<=1;i++) {
      worldSphere({...cloud,x:cloud.x+i*32+Math.sin(sceneTime*.14+row)*13,z:cloud.z+i*35},
        [66,14+i*2,46],10,(_x,y)=>y>.35 ? "#f1e6e8" : y>-.4 ? "#cdd7e8" : "#a0b5db");
    }
  }
  if(orbit<.16) return;
  for(let i=0;i<138;i++) {
    const right=((hash(i+517)%1)-.5)*2750;
    const p=position(right,950+(hash(i+632)%1)*800,390+(hash(i+930)%1)*1060);
    const radius=i%9===0 ? 2.7 : 1.25;
    polygon([{...p,x:p.x-radius},{...p,y:p.y+radius},{...p,x:p.x+radius},{...p,y:p.y-radius}],
      i%7===0 ? "#f6e4ff" : "#c8d9ff",clamp((orbit-.16)*1.35,0,1));
  }
  const planet=position(534,1320,665);
  worldSphere(planet,[290,275,290],24,(x,y,z,row,segment)=>{
    const shade=clamp(.45+(-x*.58+y*.41-z*.24)*.61,0,1);
    const land=Math.sin(segment*1.27+row*.67)+Math.sin(row*1.42-segment*.39)>1.15;
    const colors=land ? ["#3d646e","#528987","#78aba4","#a9cdba"] : ["#273e80","#365fa0","#529ac9","#9ccbea"];
    return colors[Math.min(3,Math.floor(shade*4))];
  },sceneTime*.035);
}

function spaceportDistricts(distance) {
  const interval=240;
  const first=Math.max(78,Math.floor((distance-145)/interval)*interval+78);
  const steel=["#546b87","#35475e","#43546c","#617895","#91a8b9"];
  const panels=["#23374b","#1d2939","#26344b","#31475c","#4e657b"];
  const blue=Array(5).fill("#84ddfb");
  for (let station=first;station<Math.min(distance+590,track.ascentStart-115);station+=interval) {
    const slot=Math.round((station-78)/interval);
    const side=slot%2===0 ? 1 : -1;
    const anchor=point(station,side*77);
    anchor.y=landSurface;
    if(view(anchor).z<0 || !clearOfRoad(anchor,35)) continue;
    solid(anchor,54,38,3.1,steel);
    solid(anchor,49,33,15,panels,3.1,"metal");
    solid(anchor,54,39,2.4,steel,17.5,"metal");
    const at=(x,z)=>({...anchor,x:anchor.x+Math.cos(anchor.h)*x+Math.sin(anchor.h)*z,
      z:anchor.z-Math.sin(anchor.h)*x+Math.cos(anchor.h)*z});
    const facade=at(-side*24.58,0);
    solid(facade,.24,27,1,blue,13.2,"light");
    for(const bay of [-10,0,10]) {
      const door=at(-side*24.7,bay);
      solid(door,.36,8,7.7,steel,3.1,"metal");
      solid(door,.43,6.3,.37,blue,9.4,"light");
    }
    const mast=at(side*12,9);
    solid(mast,3,3,12,steel,19.8,"metal");
    const dish={...mast,y:mast.y+33};
    const heading=sceneTime*.49+slot;
    const rim=(step,radius)=> {
      const angle=step/16*Math.PI*2;
      return {x:dish.x+Math.cos(heading)*Math.cos(angle)*radius,
        z:dish.z-Math.sin(heading)*Math.cos(angle)*radius,
        y:dish.y+Math.sin(angle)*radius*.65};
    };
    const bowl={x:dish.x-Math.sin(heading)*3.1,y:dish.y,z:dish.z-Math.cos(heading)*3.1};
    for(let segment=0;segment<16;segment++) {
      const a=rim(segment,8), b=rim(segment+1,8);
      polygon([bowl,a,b],steel[segment%4],1,"metal");
      polygon([a,b,rim(segment+1,7.6),rim(segment,7.6)],"#b0edff",.85,"light");
    }
  }
}

function launchTrackside(s) {
  const metal=["#798ba2","#465472","#526583","#637795","#a9bbc8"];
  const stripe=["#e1b477","#9a755c","#806858","#b38d65","#ffe3a5"];
  const glow=Array(5).fill("#b0ecff");
  for(const side of [-1,1]) {
    if(s<track.ascentStart) {
      const p=point(s,side*20);
      roadsideSolid(p,1,1.2,5,metal,-1.8);
      roadsideSolid(p,1.75,1.4,.3,stripe,3.14);
      if(!run?.memory) {
        const lane=side*(roadHalfWidth-.55);
        strip(s,s+4,lane-.10,lane+.10,"#82deff",.05);
      }
      if(s%96===0) {
        const tank=terrainPoint(s,side*37);
        if(clearOfRoad(tank,10)) {
          solid(tank,15,12,25,metal,-15);
          solid(tank,14,10,.8,stripe,9.8);
          solid(tank,9,7,2.8,metal,10.55);
        }
      }
    } else {
      const p=point(s,side*(roadHalfWidth+2.3));
      roadsideSolid(p,.35,.38,4.8,metal,-1.5);
      roadsideSolid(p,1.1,.55,.26,glow,3.12);
      if(s%48===0) {
        const bottom=point(s,side*12,-5);
        solid(bottom,2.7,3.2,5.2,metal,-3);
        solid(bottom,3.2,3.7,.55,glow,-3.36);
      }
    }
  }
  if(s>=track.ascentStart && s%48===0) solid(point(s),30,3.3,1.35,metal,-5.5);
}

function fortressCenter() {
  const entrance=point(0);
  return {x:entrance.x+170,y:entrance.y+122,z:entrance.z+970};
}

const keepStone=["#b4aca3","#777785","#898794","#a29ba0","#c1b7ae"];
const keepTrim=["#c5b9a9","#8d8591","#9c93a0","#b1a5a1","#d2c4ad"];
const keepSlate=["#424d65","#29394f","#37445f","#505974","#626882"];

function castleRound(center,levels,colors,sides=12) {
  const vertex=(i,[radius,height])=>({
    x:center.x+Math.cos(i*2*Math.PI/sides)*radius,
    z:center.z+Math.sin(i*2*Math.PI/sides)*radius,y:center.y+height
  });
  for(let ring=1;ring<levels.length;ring++) for(let i=0;i<sides;i++) {
    polygon([vertex(i,levels[ring-1]),vertex(i+1,levels[ring-1]),vertex(i+1,levels[ring]),
      vertex(i,levels[ring])],colors[Math.floor(i*colors.length/sides)]);
  }
}

function castleLancet(center,facing,width,height,lit) {
  const at=(x,y,out)=>({x:center.x+Math.cos(facing)*x+Math.sin(facing)*out,
    z:center.z-Math.sin(facing)*x+Math.cos(facing)*out,y:center.y+y});
  const outline=(w,h,out)=>[at(-w/2,0,out),at(w/2,0,out),at(w/2,h*.66,out),
    at(w*.29,h*.86,out),at(0,h,out),at(-w*.29,h*.86,out),at(-w/2,h*.66,out)];
  const frame=outline(width*1.34,height*1.09,.16);
  const opening=outline(width,height,.42);
  for(let i=0;i<frame.length;i++) {
    const j=(i+1)%frame.length;
    polygon([frame[i],frame[j],opening[j],opening[i]],keepTrim[i%keepTrim.length]);
  }
  polygon(opening,"#252d43");
  if(lit) {
    for(const side of [-1,1]) polygon([at(side*width*.06,height*.1,.48),at(side*width*.39,height*.1,.48),
      at(side*width*.39,height*.59,.48),at(side*width*.07,height*.84,.48)],
      side===1 ? "#ebbd83" : "#a7889c",1,"light");
  }
}

function castleTower(center,radius,height,spire,detail=true) {
  castleRound(center,[[radius*1.14,0],[radius*1.14,4],[radius,8],[radius*.92,height-5],
    [radius*1.08,height-3],[radius*1.08,height],[radius*.91,height+2]],keepStone);
  castleRound(center,[[radius*1.04,height+1],[radius*.92,height+spire*.23],
    [radius*.51,height+spire*.67],[radius*.15,height+spire*.94],[0,height+spire]],keepSlate,12);
  const finial={...center,h:0};
  solid(finial,.7,.7,4.5,keepTrim,height+spire-1,"metal");
  if(!detail) return;
  for(let side=0;side<4;side++) {
    const angle=side*Math.PI/2;
    for(let floor=height-16;floor>9;floor-=17) {
      const reach=radius*(1-.08*floor/height);
      castleLancet({x:center.x+Math.sin(angle)*reach,z:center.z+Math.cos(angle)*reach,
        y:center.y+floor},angle,radius*.31,8.2,(side+floor)%3!==0);
    }
  }
}

function castleHall(center,width,length,height,rise) {
  solid(center,width,length,height,keepStone);
  solid(center,width+3,length+3,2.1,keepTrim,height-1);
  const roof=(x,y,z)=>({x:center.x+x,y:center.y+y,z:center.z+z});
  const ridgeA=roof(0,height+rise,-length*.43);
  const ridgeB=roof(0,height+rise,length*.43);
  for(const side of [-1,1]) {
    polygon([roof(side*(width/2+2),height,-length/2),roof(side*(width/2+2),height,length/2),
      ridgeB,ridgeA],keepSlate[side<0 ? 1 : 3]);
    const wallZ=side*(length/2+.08);
    polygon([roof(-width/2,height,wallZ),roof(width/2,height,wallZ),roof(0,height+rise,wallZ)],keepStone[2]);
    const count=Math.max(2,Math.floor(width/21));
    for(let bay=0;bay<count;bay++) {
      const x=(bay-(count-1)/2)*width/count;
      castleLancet(roof(x,height*.3,wallZ),side<0 ? Math.PI : 0,Math.min(width/count*.48,8),height*.49,bay%4!==1);
      solid({...roof(x+width/count*.43,0,wallZ),h:0},2,3.6,height*.88,keepStone);
    }
    const longBays=Math.max(2,Math.floor(length/23));
    for(let bay=0;bay<longBays;bay++) {
      const z=(bay-(longBays-1)/2)*length/longBays;
      const wallX=side*(width/2+.08);
      castleLancet(roof(wallX,height*.3,z),side*Math.PI/2,6.3,height*.47,bay%3!==1);
      solid({...roof(wallX,0,z+length/longBays*.4),h:0},4.8,2.1,height*.96,keepStone);
    }
  }
}

function cloudKeep(reveal=1,center=fortressCenter()) {
  const at=(x,z,y=0)=>({x:center.x+x,z:center.z+z-(1-reveal)*360,
    y:center.y+y+(1-reveal)*700,h:0});
  const island=at(0,0);
  if(view(island).z < -280) return;
  const cliff=["#51596c","#4e5268","#626577","#545b6c","#777588"];
  castleRound(island,[[0,-132],[74,-113],[135,-96],[155,-68],[208,-58],[198,-38],
    [239,-25],[225,-7],[211,2],[0,2]],cliff,15);
  solid(at(0,0,1),258,188,12,keepStone);
  solid(at(0,0,11),264,192,4,keepTrim);

  castleHall(at(-40,15,15),114,130,53,36);
  castleHall(at(54,35,15),61,103,65,34);
  castleHall(at(0,-57,15),127,50,31,23);
  castleTower(at(-10,42,67),23,81,64);
  castleTower(at(63,28,74),14,49,47);
  castleTower(at(-63,40,63),13,43,51);
  for(const [x,z,r,h,spire] of [[-112,-75,19,85,46],[112,-74,17,73,42],
    [-118,74,18,76,36],[103,80,21,94,48],[-47,-84,10,54,32],[47,-84,10,58,39]]) {
    castleTower(at(x,z,12),r,h,spire);
  }
  castleLancet(at(0,-82.1,16),Math.PI,17,26,false);
  for(const side of [-1,1]) {
    const wing=at(side*285,22,-12);
    floatingIsland(wing,58,6931+side);
    castleHall(wing,45,61,30,19);
    castleTower(at(side*307,37,-12),10,46,28);
    const bridge=at(side*203,22,9);
    solid(bridge,117,14,4,keepStone);
    for(const rail of [-1,1]) solid({...bridge,z:bridge.z+rail*6.5},117,1.4,3,keepTrim,3.9);
    for(const x of [161,190,220,248]) {
      solid(at(side*x,22,-25),3.7,9,34,keepStone);
      solid(at(side*x,22,4),8.3,11,3,keepTrim);
    }
  }
}

function drawFortressArrival(time) {
  if(time>=fortressRoadReveal) {
    draw(run.s);
    const mist=1-smoothMemory((time-fortressRoadReveal)/.62);
    ctx.fillStyle="rgba(214,221,246,"+mist+")";
    ctx.fillRect(0,0,width,height);
    return;
  }
  if(time<2) {
    ctx.fillStyle="#fff";
    ctx.fillRect(0,0,width,height);
    return;
  }
  const previous=track;
  track=tracks[5];
  try {
    const flight=smoothMemory((time-2)/(fortressRoadReveal-2));
    const center=fortressCenter();
    const angle=-2.52+flight*2.15;
    const radius=mix(855,520,flight);
    const dx=Math.sin(angle)*radius, dz=Math.cos(angle)*radius;
    const dy=mix(365,665,flight);
    const heading=Math.atan2(-dx,-dz);
    const pitch=Math.atan2(dy-105,Math.hypot(dx,dz));
    camera={x:center.x+dx,y:center.y+dy,z:center.z+dz,sin:Math.sin(heading),cos:Math.cos(heading),
      pitchSin:Math.sin(pitch),pitchCos:Math.cos(pitch),rollSin:0,rollCos:1};
    focal=Math.min(height*.98,width*.75);
    paintFortressSky(heading);
    drawPanorama(heading,smoothMemory((time-2)/3.8));
    for(let i=0;i<22;i++) {
      const angle=i*2.39996;
      const spread=260+i*18;
      const p={x:center.x+Math.cos(angle)*spread+Math.sin(sceneTime*.13+i)*19,
        y:center.y-99+i%4*11,z:center.z+Math.sin(angle)*spread};
      worldSphere(p,[86+i%3*20,18+i%4*4,50+i%5*9],12,(_x,y)=>blendHex("#8d9fc6","#f3e6ea",(y+1)/2));
    }
    cloudKeep();
    fortressSkyline(650);
    if(depthRenderer) {
      depthRenderer.setVehicleVisible(false);
      depthRenderer.draw(ctx,canvas.width,canvas.height,width,height,focal,track,{x:-.39,y:.72,z:.57});
    }
    const mist=Math.max(1-smoothMemory((time-2)/.62),smoothMemory((time-6.35)/.65));
    if(mist>0) {
      const tint=time<3 ? "255,255,255" : "214,221,246";
      ctx.fillStyle="rgba("+tint+","+mist+")";
      ctx.fillRect(0,0,width,height);
    }
  } finally {
    track=previous;
    depthRenderer?.setVehicleVisible(true);
  }
}


function endingScene(s) {
  const finish=track.length;
  if((track.index!==1 && track.index!==2) || s<finish-600) return;
  const terminal=point(finish);
  const sight=(right,forward,up=0)=>({
    x:terminal.x+Math.cos(terminal.h)*right+Math.sin(terminal.h)*forward,
    z:terminal.z-Math.sin(terminal.h)*right+Math.cos(terminal.h)*forward,
    y:terminal.y+up,h:terminal.h
  });
  const paint=(front,shade,top)=>[front,shade,shade,front,top];
  if(track.index===1 || track.index===2) {
    const seaY=(track.index===1 ? terminal.y : 15)-terminal.y;
    const sea=track.index===1 ? "#358aa4" : "#389eb8";
    const begins=track.index===1 ? -92 : -470;
    if(track.index===1) {
      polygon([sight(-21,-48,seaY),sight(21,-48,seaY),sight(21,950,seaY),sight(-21,950,seaY)],sea,.95);
      for(const side of [-1,1]) for(let i=0;i<14;i++) {
        const lateral=side*(23+i*9);
        const cliffTop=point(finish-48,lateral,-(hash(i+31)%1)*19);
        const nextTop=point(finish-48,lateral+side*9,-(hash(i+32)%1)*19);
        const foot=sight(lateral,-41+(hash(i+57)%1)*18,seaY-2);
        const nextFoot=sight(lateral+side*9,-41+(hash(i+58)%1)*18,seaY-2);
        const shade=i%2===0 ? "#697d87" : "#819692";
        polygon([cliffTop,nextTop,nextFoot,foot],shade);
        const grass=point(finish-96,lateral+side*4,-(hash(i+53)%1)*12);
        polygon([cliffTop,nextTop,grass],"#728d70");
      }
    }
    for(const side of [-1,1]) {
      polygon([sight(side*21,begins,seaY),sight(side*850,begins,seaY),
        sight(side*850,950,seaY),sight(side*21,950,seaY)],sea,.87);
      for(let i=0;i<48;i++) {
        const offset=side*(20+(hash(i+144)%1)*500);
        const z=begins+((hash(i+47)%1+sceneTime*.009)%1)*760;
        const y=seaY+.06+Math.sin(i+sceneTime*1.7)*.04;
        const width=3+(hash(i+71)%1)*20;
        polygon([sight(offset,z,y),sight(offset+width,z+1,y),sight(offset+width*.8,z+2.2,y),
          sight(offset,z+.9,y)],"#b4eeef",.35);
      }
    }

    if(track.index===2) {
      for(const side of [-1,1]) for(let i=0;i<12;i++) {
        const size=19+hash(i+205)%1*43;
        const lateral=side*(99+(hash(i+17)%1)*350);
        const distance=85+i*46;
        const peak=sight(lateral-size*.18,distance+6,seaY+size*.86);
        const a=sight(lateral-size,distance-size*.4,seaY-.8);
        const b=sight(lateral+size*.65,distance-size*.32,seaY-.8);
        const c=sight(lateral+size*.47,distance+size*.68,seaY-.8);
        polygon([a,b,peak],"#accfe5");
        polygon([b,c,peak],"#77a7c6");
        polygon([c,a,peak],"#d9edf8");
      }
    }
    const lighthouse=sight(-51,105,seaY);
    solid(lighthouse,15,17,3,paint("#a7a18b","#6c726e","#c6bda1"));
    solid(lighthouse,5.6,5.6,19,paint("#e4ded4","#9fa9ae","#f9e7ca"),3);
    solid(lighthouse,6.7,6.7,2.8,paint("#b0594c","#873f37","#d7785b"),18);
    solid(lighthouse,4.3,4.3,3.5,paint("#fff3b4","#a8cdd8","#fff4c1"),21);
    for(const [x,z] of [[-105,210],[75,160]]) {
      const ship=sight(x+Math.sin(sceneTime*.24+z)*7,z,seaY-.65);
      solid(ship,13,34,3,paint("#dde0d6","#526a84","#b5d3d3"));
      solid(ship,8,18,3.7,paint("#a3c7d1","#657c8e","#e4eeee"),3);
      solid(ship,3,4,4,paint("#dfab7d","#bf795f","#f9c49d"),6.5);
    }
  }

}

function blendHex(a,b,t) {
  if(!t) return a;
  return "#"+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),
    parseInt(b.slice(i,i+2),16),t)).toString(16).padStart(2,"0")).join("");
}

function depthForLamp(distance) { return view(point(distance)).z<230; }

function courseLighting(distance, side) {
  const edge=side*(roadHalfWidth+2.65);
  const at=point(distance,edge);
  if(!clearOfRoad(at,1.55)) return;
  const enclosure=["#48556d","#4f5947","#305b70","#5a575e","#484669","#53668a","#596276","#63557d","#4e2732","#4a5b72","#625048"];
  const material=Array(5).fill(enclosure[track.index]);
  const hue=["#fbd594","#e0cea6","#87f7e8","#ffc18b","#c9bcff","#b0f7ff","#ffd791","#f3bcff","#f75a6f","#9bebff","#ffe3a5"][track.index];
  solid(at,.52,.8,1.25,material);
  solid(at,.67,.83,.22,Array(5).fill(hue),1.14);
  const rim=side*(roadHalfWidth-1.15);
  strip(distance-2.2,distance+1.6,rim-.075,rim+.075,hue,curbHeight+.055);
  const beam=side*(roadHalfWidth-2.2);
  polygon([point(distance-2.4,beam,.046),point(distance+3,beam,.046),
    point(distance+4,edge,.046),point(distance-4,edge,.046)],hue,.10);
}

function freeRaceFinishDistance() {
  return track.index===1 ? track.length-48 : track.length;
}

function renderCourse(start,end) {
  const extended=track.index===errorWorld && !run?.competition;
  const roadLimit=track.index===1 ? track.length-48 : extended ? track.points.length-2 : track.length;
  const sections=[];
  for(let a=start;a<=end;a+=4) {
    const depth=view(point(a+2)).z;
    if(depth>(track.index===4 ? -85 : -22) && depth<1300 && a<roadLimit) sections.push({a,depth});
  }
  sections.sort((a,b)=>b.depth-a.depth);
  for(const {a,depth} of sections) {
    const b=Math.min(a+4,roadLimit);
    const section=Math.floor(a/4);
    const pier=(track.index===1 && a>=track.length-94) || (track.index===2 && a>=track.length-300);
    const climbStart=track.ascentStart ?? track.cloudClimb;
    const ascent=climbStart!==null && a>=climbStart;
    if(track.index!==4 && track.index!==5 && !pier && !ascent) for(const side of [-1,1]) {
      const inner=side*shoulderEdge;
      const terrace=side*34;
      const outer=side*terrainWidth;
      polygon([terrainPoint(a,inner),terrainPoint(b,inner),terrainPoint(b,terrace),terrainPoint(a,terrace)],bankColors[track.index],1,"terrain");
      const bankA=terrainPoint(a,outer), bankB=terrainPoint(b,outer);
      polygon([terrainPoint(a,terrace),terrainPoint(b,terrace),bankB,bankA],outerColors[track.index],1,"terrain");
      if(track.index<4 || track.index===6 || track.index>=9) {
        const footA=point(a,side*(terrainWidth+27));
        const footB=point(b,side*(terrainWidth+27));
        footA.y=footB.y=landSurface-.1;
        polygon([bankA,bankB,footB,footA],outerColors[track.index],1,"terrain");
      }
      if(depth<390 && (track.index===3 || track.index===5 || track.index===7)) {
        const phase=(hash(section*7+side*17)%1);
        const edge=side*(shoulderEdge+2.8+phase*9);
        const dust=track.index===3 ? "#d2eafa" : track.index===5 ? "#66788d" : "#8e779b";
        const a0=terrainPoint(a,edge), b0=terrainPoint(b,edge);
        const a1=terrainPoint(a,edge+side*.65), b1=terrainPoint(b,edge+side*.77);
        polygon([a0,b0,b1,a1].map(p=>({...p,y:p.y+.027})),dust,1,"terrain");
      }
      if(track.index===0) {
        const paving=side*(roadHalfWidth+3.6);
        strip(a,b,Math.min(side*(roadHalfWidth+.4),paving),Math.max(side*(roadHalfWidth+.4),paving),"#626673",.18);
        const join=a+.08;
        strip(a,join,Math.min(side*(roadHalfWidth+.5),paving),Math.max(side*(roadHalfWidth+.5),paving),"#353a46",.193);
      }
      if(track.index===3 && section%3===0) {
        const left=side*(20+(hash(section)%1)*11), right=left+side*3.6;
        polygon([terrainPoint(a,left),terrainPoint(b,left),terrainPoint(b,right),terrainPoint(a,right)],"#ba846d");
      }
    }
    if(track.index===4) baseSection(a,b);
    else if(track.index===5 || ascent) fortressDeck(a,b);
    else strip(a,b,-shoulderEdge,shoulderEdge,pier ? "#657785" : track.ground,.004,"terrain");
    if(pier) for(const side of [-1,1]) {
      const edge=side*(roadHalfWidth+3.3);
      polygon([point(a,edge,1.1),point(b,edge,1.1),point(b,edge,1.37),point(a,edge,1.37)],"#b7d6db");
      if(section%3===0) solid(point(a,edge),.16,.25,1.38,Array(5).fill("#778f9b"));
    }
    const ramp=track.features.find(feature=>feature.kind==="jump" && feature.lip<(run?.core?.start ?? Infinity) && b>=feature.start && a<feature.lip);
    strip(a,b,-roadHalfWidth,roadHalfWidth,ramp ? "#374755" : track.road,.012,"asphalt");
    if(ramp) {
      const stripe=Math.min(b,ramp.lip);
      if(stripe>a) for(const side of [-1,1]) {
        strip(a,stripe,side*5-.32,side*5+.32,"#3bd9ed",.038);
        if(section%2===0) polygon([point(a,side*3-.8,.045),point(a,side*3+.8,.045),
          point(stripe,side*3,.045)],"#d3fffb");
      }
    }
    if(depth<145) {
      for(let grain=0;grain<12;grain++) {
        const seed=section*17+grain*73;
        const offset=(hash(seed)%1-.5)*21.4;
        const length=.3+(hash(seed+9)%1)*1.55;
        strip(a+.2,a+.2+length,offset,offset+.07,grain%3 ? "#ffffff13" : "#0b15272e",.018);
      }
    }
    for(const side of [-1,1]) {
      const inner=side*(roadHalfWidth-curbWidth);
      const outer=side*roadHalfWidth;
      const line=inner-side*.35;
      const shoulder=inner-side*1.05;
      strip(a,b,Math.min(inner,shoulder),Math.max(inner,shoulder),track.edge+"35",.019);
      strip(a,b,side*3.63-.08,side*3.63+.08,"#0a14272b",.019);
      strip(a,b,side*4.17-.06,side*4.17+.06,"#0a14271e",.019);
      strip(a,b,line-.061,line+.061,"#dce4e8",.028);
      if(section%2===0 && depth<140) {
        strip(a+.13,a+.68,line-side*.255,line-side*.16,track.edge,.032);
      }
      const face=section%2 ? track.edge : "#d2d8cf";
      polygon([point(a,inner),point(b,inner),point(b,inner,curbHeight),point(a,inner,curbHeight)],"#4b4e55");
      strip(a,b,Math.min(inner,outer),Math.max(inner,outer),face,curbHeight);
      strip(a,a+.11,Math.min(inner,outer),Math.max(inner,outer),"#353d4b",curbHeight+.013);
      if(section%3===0) {
        const reflector=side*(roadHalfWidth-.42);
        strip(a+.45,a+1.05,reflector-.2,reflector+.2,"#efffff",curbHeight+.02);
      }
      if(depth<90 && section%9===0) {
        const drain=side*(roadHalfWidth-curbWidth-.62);
        strip(a+.9,a+2.02,drain-.29,drain+.29,"#131b24",.024);
        for(let bar=0;bar<6;bar++) strip(a+1+bar*.17,a+1.065+bar*.17,drain-.24,drain+.24,"#66717a",.03);
      }
    }
    if(section%3===0) strip(a,b,-.09,.09,"#c1c6bc",.025);
    if(track.index===errorWorld && state!=="menu") drawErrorRoadTraces(a,b);
  }
  const roadsideSections=sections.filter(({a})=>a%24===0);
  for(const {a} of roadsideSections) {
    if(track.index===5) fortressArchitecture(a);
    if(track.index>=9 && a%48===0) drawChineseStreet(a);
    if(track.ascentStart!==null) launchTrackside(a);
    for(const side of [-1,1]) {
      const quietEnding=track.index<5 && a>track.length-(track.index===0 ? 155 : 230);
      if(!quietEnding && track.index!==4 && track.index!==errorWorld && track.index<9 && track.ascentStart===null) {
        scenery(a,side);
        sceneryAccent(a,side);
        if(a%48===0) roadside(a,side);
      }
      if(track.index===2 && !quietEnding) {
        const frame=track.index===2 ? ["#43a8ad","#2c6879","#31606e","#3d8690","#9ef9db"]
          : ["#675d98","#38375a","#353c59","#655885","#9f8bcd"];
        roadsideSolid(point(a,side*(roadHalfWidth+1.7)),.24,.4,9,frame);
        const launchZone=track.features.some(feature=>feature.kind==="jump" && a>=feature.lip-5 && a<feature.lip+360);
        const wide=roadHalfWidth+1.85;
        const canSpan=!launchZone && clearOfRoad(point(a),wide,a);
        if(side===1 && canSpan) solid(point(a),wide*2,.38,.23,frame,8.9);
        const lamp=point(a,side*(canSpan ? 8.8 : roadHalfWidth+2));
        const glow=Array(5).fill(track.index===2 ? "#b5fff1" : "#c2b6ff");
        if(canSpan) solid(lamp,1.6,.52,.125,glow,8.75);
        else roadsideSolid(lamp,1.2,.52,.125,glow,8.75);
      }
      if(track.index!==4 && a%48===24 && !quietEnding && depthForLamp(a)) courseLighting(a,side);
      if(track.index===3) {
        const shoulder=point(a,side*(roadHalfWidth+5.8));
        roadsideSolid(shoulder,1.7+(hash(a)%1)*2.3,2,.6,["#97bfd1","#537a99","#6d98b2","#9bc4d9","#d2edf5"]);
      }
    }
  }
  if(track.index===5) for(const hall of track.halls) {
    for(const fraction of [.24,.67]) {
      const doorway=mix(hall.start,hall.end,fraction);
      if(doorway>=start && doorway<=end+4) castleInnerArch(doorway);
    }
    for(const boundary of [hall.start,hall.end]) {
      if(boundary>=start && boundary<=end+4) castleGate(boundary);
    }
  }
  for(const bend of track.bends) if(bend.end>=start && bend.start-26<=end) bendMarkers(bend,start,end);
  if(run?.freeRace && state!=="menu") {
    const goal=freeRaceFinishDistance();
    if(goal>=start && goal<=end+4) {
      for(let lane=0;lane<12;lane++) for(let row=0;row<2;row++) {
        const left=-roadHalfWidth+lane*roadHalfWidth/6;
        const right=left+roadHalfWidth/6;
        const a=goal-2+row;
        strip(a,a+1,left,right,(lane+row)%2 ? "#151924" : "#edf5fa",.028);
      }
    }
  } else if(track.index!==1 && track.length>=start && track.length<=end+4) {
    if(track.index!==5 || run?.competition) gate(track.length);
  }

}

function arrivalDetails() {
  const order=run?.memory ? memoryCareerOrder : careerOrder;
  const source=order[(order.indexOf(track.index)-1+order.length)%order.length];
  const color=arrivals[source].light;
  const frame=["#6f8195","#3b4962","#485772","#607086","#a2b3c4"];
  const lamps=Array(5).fill(color);
  for(const side of [-1,1]) {
    for(let s=24;s<=216;s+=36) {
      const edge=side*(roadHalfWidth+2.35);
      const beacon=point(s,edge);
      if(!clearOfRoad(beacon,1.4)) continue;
      solid(beacon,.64,.74,2.4,frame,-.46);
      solid(beacon,1.14,.97,.24,lamps,1.87);
      strip(s-3,s+3,side*(roadHalfWidth-.85)-.08,side*(roadHalfWidth-.85)+.08,color,curbHeight+.035);
    }
  }
}

function renderJoinedCourse(neighbor,ahead,distance,reveal=1) {
  const active=track;
  const activeCamera=camera;
  const endpoint=ahead ? point(active.length) : neighbor.points[neighbor.length];
  const turn=Math.atan2(camera.sin,camera.cos);
  const cos=Math.cos(endpoint.h), sin=Math.sin(endpoint.h);
  const heightDelta=endpoint.y-(ahead ? neighbor.points[0].y : active.points[0].y);
  const dx=camera.x-endpoint.x, dz=camera.z-endpoint.z;
  if(ahead) {
    camera={...camera,x:dx*cos-dz*sin,z:dx*sin+dz*cos,y:camera.y-heightDelta,
      sin:Math.sin(turn-endpoint.h),cos:Math.cos(turn-endpoint.h)};
  } else {
    camera={...camera,x:endpoint.x+camera.x*cos+camera.z*sin,
      z:endpoint.z-camera.x*sin+camera.z*cos,y:camera.y+heightDelta,
      sin:Math.sin(turn+endpoint.h),cos:Math.cos(turn+endpoint.h)};
  }
  track=neighbor;
  try {
    const at=ahead ? 0 : neighbor.length;
    if(reveal>.32) worldBackdrop(at);
    if(ahead && track.index===5 && reveal>.16) cloudKeep(reveal);
    if(ahead && track.ascentStart!==null) launchBackdrop(0,0);
    if(!ahead) endingScene(neighbor.length);
    if(ahead) {
      renderCourse(0,Math.min(neighbor.length,1250));
      if(reveal>.25 && track.index!==4) arrivalDetails();
    }
    else renderCourse(Math.max(0,Math.floor((neighbor.length-310-distance)/4)*4),neighbor.length);
  } finally {
    track=active;
    camera=activeCamera;
  }
}

function abyssRoad(s,sequence) {
  const breakAt=sequence.start;
  const fall=Math.max(0,sequence.time);
  const first=Math.max(0,Math.floor((s-68)/5)*5);
  const last=Math.min(track.points.length-10,s+230);
  for(let a=first;a<last;a+=5) {
    if(!fall || a<breakAt-22) {
      strip(a,a+5,-roadHalfWidth-3,roadHalfWidth+3,"#535e83");
      strip(a,a+5,-roadHalfWidth,roadHalfWidth,track.road,.026);
      if(Math.floor((a-track.length)/5)%3!==1) strip(a,a+3,-.075,.075,"#e1e6f4",.037);
      for(const side of [-1,1]) strip(a,a+5,side*15-.23,side*15+.23,"#88e6f3",.18);
      continue;
    }
    for(let lane=-3;lane<3;lane++) {
      const seed=a*17+lane*31;
      const wait=clamp(Math.abs(a-breakAt)*.006+(hash(seed)%1)*.49,0,2.1);
      const time=Math.max(0,fall-wait);
      const drop=-time*time*(4+hash(seed+1)%1*3);
      const shift=time*(hash(seed+2)%1-.5)*11;
      const left=lane*5+shift;
      const tip=time*(hash(seed+3)%1-.5)*3;
      polygon([point(a,left,drop+tip),point(a,left+4.9,drop-tip),
        point(a+4.9,left+4.9,drop-tip-1.2*time),point(a+4.9,left,drop+tip-1.2*time)],
        lane%2 ? "#5d638a" : "#444b72");
    }
  }
}

function drawFortressStars(carPoint,intensity) {
  const colors=["#73d9ff","#ad91ff","#ff88cf","#ffd575"];
  for(const [index,color] of colors.entries()) {
    const angle=sceneTime*1.65+index*Math.PI/2;
    const project=phase=>{
      const p=view(carPoint(Math.cos(phase)*3.4,Math.sin(phase)*3.35,1.5+Math.sin(phase*2)*.46));
      const depth=Math.max(1,p.z);
      return {x:width*.5+focal*p.x/depth,y:height*.55-focal*p.y/depth,size:clamp(focal*.29/depth,4,16)};
    };
    const star=project(angle);
    ctx.save();
    ctx.strokeStyle=color;
    ctx.shadowColor=color;
    ctx.shadowBlur=12;
    ctx.lineWidth=1.8;
    ctx.globalAlpha=.53*intensity+.18;
    ctx.beginPath();
    for(let i=0;i<=9;i++) {
      const p=project(angle-i*.063);
      if(i===0) ctx.moveTo(p.x,p.y);
      else ctx.lineTo(p.x,p.y);
    }
    ctx.stroke();
    ctx.globalAlpha=1;
    ctx.fillStyle=color;
    ctx.beginPath();
    for(let i=0;i<8;i++) {
      const direction=i*Math.PI/4;
      const radius=star.size*(i%2===0 ? 1 : .29);
      ctx.lineTo(star.x+Math.sin(direction)*radius,star.y-Math.cos(direction)*radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function makeRival(distance=0) {
  return {s:distance,speed:0,lane:5.5,contact:false};
}

function advanceRival(dt) {
  const rival=run.rival;
  if(rival.opening && run.elapsed<rivalOpeningDuration) {
    const time=run.elapsed;
    const lead=time<4 ? mix(-7,26,smoothMemory(time/4)) :
      mix(26,-28,smoothMemory((time-4)/(rivalOpeningDuration-4)));
    rival.s=clamp(run.s+lead,0,track.length-6);
    rival.lane=5.5;
    rival.speed=run.speed;
    return;
  }
  const remaining=track.length-run.s;
  const finishRush=smoothMemory(1-remaining/290);
  const gap=run.s-rival.s;
  const targetGap=mix(95,7,finishRush);
  const pace=clamp(run.speed-18+(gap-targetGap)*mix(.62,2.3,finishRush)+finishRush*18,0,
    mix(topSpeedLimit,topSpeedLimit+95,Math.sqrt(finishRush))*run.speedScale);
  rival.speed=mix(rival.speed,pace,1-Math.exp(-5*dt));
  rival.lane=mix(rival.lane,5.5+Math.sin(rival.s*.007)*1.8,1-Math.exp(-2*dt));

  const passingLimit=Math.max(0,run.s-mix(4.8,6,finishRush));
  const next=Math.min(passingLimit,rival.s+rival.speed*dt);
  const touching=run.speedScale===1 && Math.abs(rival.s-run.s)<4.4 && Math.abs(rival.lane-run.lateral)<2.05 && !run.airborne;
  if(touching && !rival.contact) {
    run.speed*=.96;
    run.impact=Math.max(run.impact,.22);
    sound?.play("scrape",.26);
  }
  rival.contact=touching;
  rival.s=next;
}

function drawRival(distance,rival=run.rival) {
  if(!rival || Math.abs(rival.s-distance)>310) return;
  const car=point(rival.s,rival.lane,.11);
  if(rival.color && depthRenderer?.rivalVehicle) {
    const right=point(rival.s,rival.lane+1,.11);
    const up={...car,y:car.y+1};
    const slope=(point(rival.s+1).y-point(rival.s-1).y)/2;
    const back={x:car.x-Math.sin(car.h),y:car.y-slope,
      z:car.z-Math.cos(car.h)};
    depthRenderer.rivalVehicle(view(car),view(right),view(up),view(back),rival.color);
    return;
  }
  const paint=["#75497d","#3e2a58","#452858","#8f5897","#b783ba"];
  if(rival.color) paint[0]=paint[3]=paint[4]=rival.color;
  solid(car,rival.color ? 2.08 : 2.05,rival.color ? 4.35 : 4.5,.65,paint,.18,"metal");
  solid(car,1.64,2.1,.55,["#67829d","#372f52","#372f52","#67829d","#8499ad"],.77,"metal");
  for(const side of [-1,1]) {
    const lamp=point(rival.s-2.27,rival.lane+side*.65,.52);
    solid(lamp,.51,.14,.15,Array(5).fill("#ff89df"),0,"light");
  }
}

const baseHalfWidth=18.3;

function basePoint(distance,offset,up) {
  if(distance>=0) return point(distance,offset,up);
  const entrance=point(0,offset,up);
  return {...entrance,x:entrance.x+Math.sin(entrance.h)*distance,
    z:entrance.z+Math.cos(entrance.h)*distance};
}

function baseSection(a,b) {
  const climb=clamp(((a+b)*.5-track.cloudClimb+24)/24,0,1);
  const ceilingAt=distance=>mix(17,13,smoothMemory((distance-track.cloudClimb+24)/24));
  const shell=(left,low,right,high,color,material="metal",opacity=1)=>
    polygon([basePoint(a,left,low(a)),basePoint(b,left,low(b)),basePoint(b,right,high(b)),
      basePoint(a,right,high(a))],color,opacity,material);
  const level=value=>()=>value;
  const edge=baseHalfWidth;
  const slab=Math.floor(a/12)%2 ? "#526079" : "#47536c";
  shell(-edge,level(-.14),edge,level(-.14),"#4e6077");
  shell(-edge,ceilingAt,edge,ceilingAt,"#35435b");
  const windowTop=14.1;
  for(const side of [-1,1]) {
    const wall=side*edge;
    const window=climb===0 && a>=160 && b<track.cloudClimb-24;
    if(window) {
      shell(wall,level(-.15),wall,level(3.35),slab);
      shell(wall,level(windowTop),wall,ceilingAt,slab);
      const clarity=smoothMemory((a-160)/145)*smoothMemory((track.cloudClimb-24-b)/160);
      shell(wall,level(3.35),wall,level(windowTop),"#95bcf5","light",mix(.97,.095,clarity));
      if(side===1 && clarity>0) {
        shell(wall-.025,level(5.4),wall-.025,level(windowTop-.2),"#ffbe8b","light",.12*clarity);
        const station=Math.floor(a/12)*12;
        if(a%12===0 && b-a>=3.9) {
          // Project each illuminated window bay diagonally across the road.
          for(const [inset,opacity] of [[0,.045],[.55,.056],[1.1,.07],[1.65,.08]]) {
            polygon([
              point(station+.8+inset,roadHalfWidth-.95,.043),
              point(station+10.8-inset,roadHalfWidth-.95,.043),
              point(station+18.5-inset,-8+inset,.043),
              point(station+8.5+inset,-8+inset,.043)
            ],"#ffc196",opacity*clarity,"light");
          }
        }
      }
    } else shell(wall,level(-.15),wall,ceilingAt,slab);

    const inset=wall-side*.09;
    shell(inset,level(3.22),inset,level(3.36),side<0 ? "#88cdff" : "#efaae8","light");
    shell(inset,level(windowTop-.08),inset,level(windowTop+.08),"#8a9bbf");
    const lightBar=side*10.8;
    const insetCeiling=distance=>ceilingAt(distance)-.09;
    shell(lightBar-.14,insetCeiling,lightBar+.14,insetCeiling,
      side<0 ? "#b3efff" : "#d7c5ff","light");
    if(a%12===0) {
      const column=basePoint(a,wall-side*.17,0);
      solid(column,.38,1.1,ceilingAt(a),Array(5).fill("#7183a4"),0,"metal");
    }
    if(a>=0 && a%24===0) {
      const light=side===1 ? "#b28bca" : "#6388b7";
      const panel=basePoint(a,wall-side*.24,1.15);
      solid(panel,.13,4.5,1.06,Array(5).fill("#27364f"),0,"metal");
      for(let i=-1;i<=1;i++) {
        solid(basePoint(a+i*1.1,wall-side*.33,1.35),.085,.75,.22,Array(5).fill(light),0,"light");
      }
    }
  }
}

function drawFinishPortal(distance=track.length) {
  const outer=track.index===4 ? "#8eabff" : "#ff747c";
  const inner=track.index===4 ? "#d9fcff" : "#ffd8db";
  const segments=48;
  const ring=(step,r,z)=> {
    const angle=step/segments*Math.PI*2;
    return point(distance+z,Math.cos(angle)*16.4*r,6.5+Math.sin(angle)*7.1*r);
  };
  const center=point(distance,0,6.5);
  for(let step=0;step<segments;step++) {
    polygon([ring(step,1,0),ring(step+1,1,0),ring(step+1,.84,0),ring(step,.84,0)],outer,1,"light");
    polygon([ring(step,.88,-.08),ring(step+1,.88,-.08),ring(step+1,.85,-.08),ring(step,.85,-.08)],inner,1,"light");
    const glow=.56+.14*Math.sin(sceneTime*2+step*.39);
    polygon([center,ring(step,.85,0),ring(step+1,.85,0)],outer,glow,"light");
  }
}

function baseEndWall(distance) {
  const edge=baseHalfWidth;
  polygon([basePoint(distance,-edge,-.14),basePoint(distance,edge,-.14),
    basePoint(distance,edge,17),basePoint(distance,-edge,17)],"#455372",1,"metal");
}

const panoramas=new Map();

function drawPanorama(heading,opacity=1,course=track,position=camera) {
  if(typeof Image!=="function") return;
  if(!panoramas.has(course.index)) {
    const photo=course.index===9 ? "shanghai-photo.webp" : course.index===10 ? "beijing-photo.webp" : null;
    panoramas.set(course.index,(photo ? [photo] : [0,1].map(layer=>"vista-"+course.index+"-"+layer+".webp")).map(source=>{
      const image=new Image();
      image.src=source;
      return image;
    }));
  }

  const horizon=height*.55-focal*camera.pitchSin/Math.max(.45,camera.pitchCos);
  ctx.save();
  for(const [layer,image] of panoramas.get(course.index).entries()) {
    if(opacity<=0 || !image.complete || !image.naturalWidth) continue;
    const parallax=(course.index===9 || course.index===10) ? 0 :
      (position.x*.000017+position.z*.000011)*(layer===0 ? .33 : 1);
    const center=heading/(2*Math.PI)+parallax+layer*.44;
    const photographic=course.index===9 || course.index===10;
    ctx.globalAlpha=(layer===0 ? .94 : .78)*opacity;
    // These photos are limited-angle views. Use one 120-degree sector per copy,
    // matching vertical pixel scale to the horizontal projection at screen center.
    const sectorAngle=photographic ? 2*Math.PI/3 : 2*Math.PI;
    const panoramaHeight=photographic
      ? focal*sectorAngle*image.naturalHeight/image.naturalWidth
      : height*(layer===0 ? .8 : .78);
    const panoramaY=photographic ? horizon-panoramaHeight*.86 :
      horizon-height*(layer===0 ? .55 : .51);
    const step=Math.max(12,Math.ceil(width/48));
    const longitude=x=>(center*2*Math.PI+Math.atan2(x-width*.5,focal))*image.naturalWidth/sectorAngle;
    for(let x=0;x<width;x+=step) {
      const w=Math.min(step,width-x);
      const start=longitude(x);
      const span=longitude(x+w)-start;
      const wrapped=((start%image.naturalWidth)+image.naturalWidth)%image.naturalWidth;
      const first=Math.min(span,image.naturalWidth-wrapped);
      const split=w*first/span;
      ctx.drawImage(image,wrapped,0,first,image.naturalHeight,x,panoramaY,split,panoramaHeight);
      if(first<span) ctx.drawImage(image,0,0,span-first,image.naturalHeight,x+split,panoramaY,w-split,panoramaHeight);
    }
  }
  ctx.restore();
}

function errorProgress() {
  const music=run.competition ? null : sound?.errorClock?.();
  return clamp((music?.position ?? run.elapsed)/(music?.duration ?? errorMusicDuration),0,1);
}

function drawTerminalText(message,color,scale=.063,y=.49) {
  ctx.save();
  ctx.fillStyle=color;
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.font="500 "+Math.round(Math.min(width*scale,height*.11))+"px Courier New, monospace";
  ctx.fillText(message,width*.5,height*y,width*.91);
  ctx.restore();
}

const errorGlyphAlphabet="01#×+<>/–";

function drawErrorGlyphs(seconds,intensity) {
  const frame=Math.floor(seconds*mix(.8,3.2,intensity));
  const cycle=seconds*mix(.8,3.2,intensity)-frame;
  const alphabet=errorGlyphAlphabet;
  ctx.save();
  ctx.font=Math.round(clamp(width*.013,10,24))+"px Courier New, monospace";
  ctx.globalAlpha=.64*(.5+.5*Math.sin(cycle*Math.PI));
  for(let i=0;i<Math.floor(5+intensity*38);i++) {
    const seed=frame*81+i*13;
    const x=width*(hash(seed)%1);
    const y=height*(hash(seed+4)%1);
    ctx.fillStyle=i%4===0 ? "#974857" : "#d16173";
    let glyphs="";
    for(let n=0;n<4+i%9;n++) glyphs+=alphabet[Math.floor((hash(seed+17+n)%1)*alphabet.length)];
    ctx.fillText(glyphs,x,y);
  }
  ctx.restore();
}

function drawGlyphCurtain(coverage,opacity=1) {
  const cell=clamp(Math.round(width/85),10,18);
  const lineHeight=cell*1.12;
  const columns=Math.ceil(width/(cell*.62))+1;
  const rows=Math.ceil(height/lineHeight)+1;
  const alphabet=errorGlyphAlphabet;
  ctx.save();
  ctx.font=cell+"px Courier New, monospace";
  ctx.textAlign="left";
  ctx.textBaseline="top";
  ctx.globalAlpha=opacity*.88;
  for(let row=0;row<rows;row++) {
    const count=Math.floor(columns*smoothMemory((coverage-row/rows*.34)/.66));
    if(!count) continue;
    let line="";
    for(let col=0;col<count;col++) {
      line+=alphabet[Math.floor((hash(row*1217+col*31+19)%1)*alphabet.length)];
    }
    ctx.fillStyle=row%4===0 ? "#ef8795" : row%3===0 ? "#a94257" : "#d86178";
    ctx.fillText(line,-cell*.18,row*lineHeight);
  }
  ctx.restore();
}

function drawErrorReveal(seconds) {
  const fade=1-smoothMemory(seconds/errorRevealDuration);
  ctx.fillStyle="rgba(0,0,0,"+fade+")";
  ctx.fillRect(0,0,width,height);
  drawGlyphCurtain(1,fade);
}

function subtitleFade(elapsed) {
  return smoothMemory(elapsed/.5)*smoothMemory((4-elapsed)/.5);
}

function drawLostTime(seconds) {
  ctx.fillStyle="#000";
  ctx.fillRect(0,0,width,height);
  if(seconds<2) return;
  if(seconds<6) {
    ctx.save();
    ctx.globalAlpha=subtitleFade(seconds-2);
    drawTerminalText("Start loading Celestial Citadel","#fff");
    ctx.restore();
  } else if(seconds<11) {
    const loaded=Math.min(.8,(seconds-6)*.4);
    const w=Math.min(width*.62,720), x=(width-w)/2, y=height*.54;
    drawTerminalText(Math.round(loaded*100)+"%","#fff",.047,.44);
    ctx.fillStyle="#272b37";
    ctx.fillRect(x,y,w,8);
    ctx.fillStyle="#b2bdd5";
    ctx.fillRect(x,y,w*loaded,8);
  } else if(seconds>=20.5) {
    drawGlyphCurtain(clamp((seconds-20.5)/1.5,0,1));
  } else if(seconds<12.5) {
    if(seconds>=11.18) drawErrorGlyphs(seconds,1);
  } else if(seconds<16.5) {
    ctx.save();
    ctx.globalAlpha=subtitleFade(seconds-12.5);
    drawTerminalText("The key has been lost and suspected to have been","#e36b79",.034,.465);
    drawTerminalText("tampered with.","#e36b79",.034,.53);
    ctx.restore();
  }
}

function drawErrorConnection(songProgress) {
  if(songProgress<.5) return;
  const progress=clamp((songProgress-.5)*2,0,1);
  const percent=Math.floor(progress*100);
  const barWidth=Math.min(width*.36,350);
  const left=(width-barWidth)/2;
  const top=clamp(height*.024,12,25);
  ctx.save();
  ctx.fillStyle="#061711ee";
  ctx.fillRect(left-9,top-4,barWidth+18,39);
  ctx.font="700 14px system-ui, sans-serif";
  ctx.textBaseline="top";
  ctx.fillStyle="#b5ffd1";
  ctx.textAlign="left";
  ctx.fillText("Connecting",left,top);
  ctx.textAlign="right";
  ctx.fillText(percent+"%",left+barWidth,top);
  ctx.fillStyle="#29483a";
  ctx.fillRect(left,top+23,barWidth,5);
  ctx.fillStyle="#61ffa8";
  ctx.fillRect(left,top+23,barWidth*progress,5);
  ctx.restore();
}

function drawErrorRecovery(seconds) {
  ctx.fillStyle=seconds<.24 ? "#50202b" : seconds>=6.24 ? "#fff" : "#000";
  ctx.fillRect(0,0,width,height);
  if(seconds>=.24 && seconds<4.24) {
    ctx.save();
    ctx.globalAlpha=subtitleFade(seconds-.24);
    drawTerminalText("Having successfully reclaimed authority over", "#8addae", .032, .43);
    drawTerminalText("key management, we are now initiating a renewed", "#8addae", .032, .49);
    drawTerminalText("connection attempt to the Celestial Citadel.", "#8addae", .032, .55);
    ctx.restore();
  } else if(seconds>=4.24 && seconds<6.24) {
    drawTerminalText("Connecting…","#8addae",.048);
  }
}

function drawErrorRoadTraces(a,b) {
  const density=smoothMemory(errorProgress());
  const section=Math.floor(a/4);
  for(const side of [-1,1]) {
    const seed=Math.floor(section/3)*27+side*13;
    if(hash(seed)%1>.2+.72*density) continue;
    const lane=side*(11.1+(hash(seed+9)%1)*2.5);
    strip(a,b,lane-.046,lane+.046,"#c7425877",.047);
    if(section%3===1) {
      const end=lane+side*(.4+(hash(seed+2)%1)*.8);
      polygon([point(a,lane,.047),point(a,lane+.09,.047),
        point(b,end+.09,.047),point(b,end,.047)],"#ee718d77",1,"light");
    }
  }
}

function errorHeartbeat(seconds,progress=errorProgress()) {
  const phase=(seconds*(.72+.38*progress))%1;
  const beat=Math.exp(-((phase-.16)**2)/.009)+.48*Math.exp(-((phase-.39)**2)/.006);
  return smoothMemory(progress)*(.22+.70*beat);
}

function drawRaceGlitches(seconds,progress) {
  const spread=smoothMemory((progress-.22)/.72);
  const clock=seconds*(.75+.85*progress);
  const frame=Math.floor(clock);
  const flash=Math.sin(Math.PI*(clock-frame))**2;
  ctx.save();
  ctx.font=Math.round(clamp(width*.015,11,26))+"px Courier New, monospace";
  ctx.textAlign="left";
  ctx.textBaseline="top";
  for(let i=0;i<Math.floor(2+18*spread);i++) {
    const seed=frame*997+i*31+370;
    const blockWidth=width*mix(.018,.08+.18*spread,hash(seed+2)%1);
    const blockHeight=height*mix(.018,.07+.22*spread,hash(seed+3)%1);
    const x=width*(hash(seed)%1)-blockWidth*.5;
    const y=height*(hash(seed+1)%1)-blockHeight*.5;
    const nearRoad=x+blockWidth>width*.38 && x<width*.62 && y+blockHeight>height*.48;
    ctx.globalAlpha=flash*(.23+.49*spread)*(nearRoad ? .38 : 1);
    ctx.fillStyle=i%3===0 ? "#160408" : i%3===1 ? "#950e2d" : "#d02540";
    ctx.fillRect(x,y,blockWidth,blockHeight);
  }
  for(let i=0;i<Math.floor(7+91*spread);i++) {
    const seed=frame*991+i*29;
    const x=width*(hash(seed)%1)-width*.035;
    const y=height*(hash(seed+4)%1);
    const nearRoad=x>width*.29 && x<width*.66 && y>height*.48;
    ctx.globalAlpha=flash*(.30+.56*spread)*(nearRoad ? .42 : 1);
    ctx.fillStyle=i%4===0 ? "#a42d45" : "#ff5269";
    let glyphs="";
    for(let n=0;n<6+i%12;n++) {
      glyphs+=errorGlyphAlphabet[Math.floor((hash(seed+6+n)%1)*errorGlyphAlphabet.length)];
    }
    ctx.fillText(glyphs,x,y);
  }
  ctx.restore();
}

function drawErrorEffects() {
  const progress=errorProgress();
  const buildup=smoothMemory(progress);
  const beat=errorHeartbeat(run.elapsed,progress);
  const viewport=ctx.createRadialGradient(width*.5,height*.61,height*(.44-.24*buildup),width*.5,height*.61,
    Math.hypot(width*.54,height*.55)*mix(1,.48,buildup));
  viewport.addColorStop(0,"#12000500");
  viewport.addColorStop(.58,"rgba(20,1,8,"+(.08+.17*beat)*buildup+")");
  viewport.addColorStop(1,"rgba(8,0,4,"+(.86+.14*buildup)*buildup+")");
  ctx.fillStyle=viewport;
  ctx.fillRect(0,0,width,height);
  drawRaceGlitches(run.elapsed,progress);
  drawErrorConnection(progress);
}

function drawStageTitle() {
  const intro=run.transition?.kind==="fortressIntro";
  const remaining=intro ? 5+(run.transition.whiteExtension || 0)-run.transition.time : run.titleTime;
  if(remaining<=0 || remaining>3) return;
  ctx.save();
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  const size=Math.min(width*.117,height*.17);
  ctx.font=track.index===errorWorld ? size+"px Courier New, monospace" : "800 "+size+"px system-ui, sans-serif";
  ctx.shadowColor="#252e54";
  ctx.shadowBlur=24;
  ctx.globalAlpha=.7*Math.min(1,remaining/.6,(3.04-remaining)/.31);
  ctx.fillStyle=track.index===errorWorld ? "#d86178" : "#ffffff";
  ctx.fillText(track.index===errorWorld ? errorHudText(track.name) : track.name,width/2,height*.44,width*.9);
  ctx.restore();
}


let driftVisualRun, driftVisualTrack, driftVisualTime;
let driftSamples=[];

const fortressCueTime=60;

function drawFortressCue(age) {
  if(age<0 || age>=6) return;
  ctx.save();
  if(age<1.55) {
    const decay=Math.exp(-age*4);
    const x=width*.5+Math.sin(age*46)*width*.022*decay;
    const y=height*.51+Math.sin(age*38)*height*.025*decay;
    const diagonal=Math.hypot(width,height);
    const flash=ctx.createRadialGradient(x,y,0,x,y,diagonal*.64);
    flash.addColorStop(0,"#ffffff");
    flash.addColorStop(.32,"#f0f5ff");
    flash.addColorStop(1,"#93b9ff00");
    ctx.globalAlpha=.87*Math.exp(-age*9);
    ctx.fillStyle=flash;
    ctx.fillRect(0,0,width,height);
    for(const [delay,haloWidth,peak] of [[0,.12,1],[.16,.09,.79],[.34,.075,.58]]) {
      const wave=(age-delay)/1.18;
      if(wave<0 || wave>=1) continue;
      const radius=diagonal*mix(.023,.66,1-(1-wave)**1.85);
      const inner=Math.max(0,radius-diagonal*haloWidth*.48);
      const halo=ctx.createRadialGradient(x,y,inner,x,y,radius+diagonal*haloWidth*.54);
      halo.addColorStop(0,"#a7c5ff00");
      halo.addColorStop(.48,"#d1e2ff72");
      halo.addColorStop(.59,"#ffffff");
      halo.addColorStop(.68,"#ebf2ffe0");
      halo.addColorStop(1,"#b69cff00");
      ctx.globalAlpha=peak*(1-wave**1.5);
      ctx.fillStyle=halo;
      ctx.fillRect(0,0,width,height);
    }
  }
  const opacity=.86*smoothMemory((age-.18)/.6)*(1-smoothMemory((age-4.35)/1.65));
  const size=Math.min(width*.093,height*.095,104);
  const y=height*.34;
  const tint=ctx.createLinearGradient(width*.25,0,width*.75,0);
  tint.addColorStop(0,"#bce7ff");
  tint.addColorStop(1,"#d6b9ff");
  ctx.globalAlpha=opacity;
  ctx.fillStyle=tint;
  ctx.font='600 '+size+'px Georgia, serif';
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.shadowColor="#29234f";
  ctx.shadowBlur=12;
  ctx.fillText("Seeking this true realm —",width*.5,y,width*.90);
  ctx.fillText("here is my home.",width*.5,y+size*1.07,width*.90);
  ctx.restore();
}

function drawDriftEffects(carPoint,groundY,intensity=0) {
  if(driftVisualRun!==run || driftVisualTrack!==track) {
    driftSamples=[];
    driftVisualRun=run;
    driftVisualTrack=track;
    driftVisualTime=-Infinity;
  }
  const slip=Math.abs(angleDelta(run.velocityHeading,run.heading));
  const smokeLife=.74+.52*intensity;
  if(state==="race" && run.drift && !run.airborne && sceneTime-driftVisualTime>=.023) {
    const anchors=[-1,1].map(side=>carPoint(side*.9,-1.45,.17));
    const marks=[-1,1].map(side=>({
      a:{...carPoint(side*.9-.11,-1.45,0),y:groundY+.042},
      b:{...carPoint(side*.9+.11,-1.45,0),y:groundY+.042}
    }));
    driftSamples.push({time:sceneTime,anchors,marks,slip:clamp(slip*2.6,.2,1),
      heading:run.velocityHeading,continuous:sceneTime-driftVisualTime<.13});
    driftVisualTime=sceneTime;
  }
  driftSamples=driftSamples.filter(sample=>sceneTime-sample.time<2.6);
  const tint=["#bbc6d6","#d8c6ae","#8ac8d2","#e0edf8","#becce2","#d0c0e5","#c4b5aa","#e4c3ed","#c36a78","#bdd1e3","#e4cfb5"][track.index];
  for(const [index,sample] of driftSamples.entries()) {
    const age=sceneTime-sample.time;
    const previous=driftSamples[index-1];
    if(previous && sample.continuous) {
      for(const [wheel,mark] of sample.marks.entries()) {
        const prior=previous.marks[wheel];
        polygon([prior.a,prior.b,mark.b,mark.a],"#111426",.47*sample.slip*(1-age/2.6),"light");
        if(intensity>0 && age<1.38) {
          const from=previous.anchors[wheel];
          const to=sample.anchors[wheel];
          const lift=.12+.37*intensity;
          polygon([from,to,{...to,y:to.y+lift},{...from,y:from.y+lift}],
            wheel===0 ? "#8ae4ff" : "#d7a7ff",intensity*(.38+.62*sample.slip)*(1-age/1.38),"light");
        }
      }
    }
    if(age>smokeLife || index%2) continue;
    for(const [wheel,anchor] of sample.anchors.entries()) {
      const spread=.14+age*(.9+sample.slip+1.05*intensity);
      const x=anchor.x-Math.sin(sample.heading)*age*2.1;
      const z=anchor.z-Math.cos(sample.heading)*age*2.1;
      const y=anchor.y+age*.76;
      const pointAt=(dx,dy)=>({x:x+camera.cos*dx,y:y+dy,z:z-camera.sin*dx});
      const opacity=(.31+.28*intensity)*sample.slip*(1-age/smokeLife);
      for(const ratio of [1,.64,.35]) {
        const radius=spread*ratio;
        const outline=Array.from({length:7},(_,part)=>{
          const angle=part*Math.PI*2/7+sample.time*19+wheel;
          return pointAt(Math.cos(angle)*radius,Math.sin(angle)*radius*.71);
        });
        polygon(outline,tint,opacity*(ratio===1 ? .48 : .73),"light");
      }
      const sparkLife=.17+.17*intensity;
      if(age<sparkLife && sample.slip>.64-.24*intensity && track.index!==2 && track.index!==7) {
        const spark=pointAt((wheel-.5)*age*8,.06+age*1.4);
        polygon([spark,{x:spark.x+.06,y:spark.y+.03,z:spark.z},
          {x:spark.x-Math.sin(sample.heading)*(.65+1.1*intensity),y:spark.y+.10,
            z:spark.z-Math.cos(sample.heading)*(.65+1.1*intensity)}],intensity>0 ? "#dceaff" : "#ffd699",.89*(1-age/sparkLife),"light");
      }
    }
  }
}

function destructibleProps(from,to) {
  const props=[];
  for(let section=Math.max(0,Math.floor((from-54)/96));section*96<=to;section++) {
    const side=section%2 ? -1 : 1;
    for(const [kind,offset,lane] of [["lamp",22,side*12.9],["rail",39,-side*12.5],["barrel",54,side*8.5]]) {
      const s=section*96+offset;
      if(s>=from && s<=to && s<track.length-60) props.push({key:kind+s,kind,s,lane});
    }
  }
  return props;
}

function updateDestruction(dt,previousS,previousLane) {
  const scenery=run.breakables;
  scenery.time+=dt;
  const carTravel=run.s-previousS;
  const props=destructibleProps(Math.min(run.s,previousS)-5,Math.max(run.s,previousS)+5);
  for(const prop of props) {
    if(scenery.broken.has(prop.key)) continue;
    const startGap=previousS-prop.s;
    const endGap=run.s-prop.s;
    const fraction=startGap===endGap ? 1 : clamp(startGap/(startGap-endGap),0,1);
    const reach=prop.kind==="rail" ? 4.2 : 2.7;
    if(Math.abs(mix(startGap,endGap,fraction))>reach ||
      Math.abs(mix(previousLane,run.lateral,fraction)-prop.lane)>1.35) continue;
    const center=point(prop.s,prop.lane,.13);
    if(run.height-center.y>(prop.kind==="lamp" ? 4.6 : 1.5)) continue;
    scenery.broken.add(prop.key);
    scenery.debris.push({kind:prop.kind,center,time:scenery.time,seed:prop.s,
      momentum:clamp(Math.abs(carTravel)/Math.max(dt,.001)*.38,9,35)});
    sound?.play("breakable",.57);
  }
  scenery.debris=scenery.debris.filter(burst=>scenery.time-burst.time<1.55);
}

const breakableColors={lamp:"#a6c7e0",rail:"#bac2cb",barrel:"#fa925d",traffic:"#53b7bf"};

function drawDestruction(distance) {
  const scenery=run.breakables;
  for(const prop of destructibleProps(distance-55,distance+290)) {
    if(scenery.broken.has(prop.key)) continue;
    const p=point(prop.s,prop.lane,.06);
    const colors=Array(5).fill(breakableColors[prop.kind]);
    if(prop.kind==="lamp") {
      solid(p,.22,.23,4.8,colors,0,"metal");
      solid(p,1.07,.7,.28,colors,4.55,"metal");
      solid(p,.89,.54,.13,Array(5).fill("#eafaff"),4.42,"light");
    } else if(prop.kind==="rail") {
      solid(p,.16,4.8,.26,colors,.88,"metal");
      for(const offset of [-1.9,1.9]) solid(point(prop.s+offset,prop.lane),.18,.23,1.12,colors,0,"metal");
    } else if(prop.kind==="barrel") {
      solid(p,.88,.88,1.02,colors,0,"metal");
      solid(p,.902,.902,.22,Array(5).fill("#fff0c2"),.48,"metal");
    }
  }
  for(const burst of scenery.debris) {
    const age=scenery.time-burst.time;
    const {center,seed,momentum,kind}=burst;
    for(let i=0;i<(kind==="traffic" ? 36 : 13);i++) {
      const bearing=center.h+(hash(seed+i*13)%1-.5)*(kind==="traffic" ? 1.45 : 3);
      const travel=(momentum*(kind==="traffic" ? 1 : .66)+hash(seed+i*29)%1*14)*age;
      const lift=(3+hash(seed+i*43)%1*8)*age-8.6*age*age;
      const size=.19+(hash(seed+i*71)%1)*.39;
      const piece={x:center.x+Math.sin(bearing)*travel,z:center.z+Math.cos(bearing)*travel,
        y:center.y+Math.max(.025,lift)+Math.max(0,1-age*1.5)*(i%5)*.18,h:bearing+age*(6+i%5)};
      const color=i%5===0 ? "#ffcf92" : i%3===0 ? "#29394a" : breakableColors[kind];
      const burning=kind==="traffic" && i%4===0;
      solid(piece,size*(burning ? 2.5 : 1),size*1.36,size*.55,Array(5).fill(color),0,i%5===0 && age<.4 ? "light" : "metal");
      if(burning) {
        const tail={...piece,x:piece.x-Math.sin(bearing)*(1.4+age*4),
          z:piece.z-Math.cos(bearing)*(1.4+age*4),y:piece.y+.38};
        const flame={...piece,y:piece.y+.7+Math.sin(sceneTime*30+i)*.19};
        polygon([tail,{...piece,y:piece.y+.2},flame],i%8 ? "#ff7836" : "#ffdb77",clamp(1-age*.57,0,1),"light");
      }
    }
  }
}

function drawInterceptorBlast(blast,age) {
  const p=view(blast.center);
  if(p.z<2 || age>=.75) return;
  const x=width*.5+focal*p.x/p.z;
  const y=height*.55-focal*p.y/p.z;
  const radius=Math.min(height*.66,focal*(3+age*29)/p.z);
  const fade=1-age/.75;
  const fire=ctx.createRadialGradient(x,y,0,x,y,radius);
  fire.addColorStop(0,"#fff9df");
  fire.addColorStop(.19,"#ffd184");
  fire.addColorStop(.49,"#ff682bba");
  fire.addColorStop(1,"#a3261800");
  ctx.save();
  ctx.globalAlpha=fade*.95;
  ctx.fillStyle=fire;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  ctx.strokeStyle="#ffc77e";
  ctx.globalAlpha=fade*.68;
  ctx.lineWidth=Math.max(1,radius*.033*fade);
  ctx.beginPath();
  ctx.ellipse(x,y,radius*.93,radius*.57,0,0,Math.PI*2);
  ctx.stroke();
  ctx.strokeStyle="#fff1b0";
  ctx.lineWidth=2;
  ctx.beginPath();
  for(let i=0;i<24;i++) {
    const angle=i*2.399;
    const travel=radius*(.24+(hash(blast.seed+i*23)%1)*.79);
    const dx=Math.cos(angle)*travel,dy=Math.sin(angle)*travel*.74;
    ctx.moveTo(x+dx*.64,y+dy*.64);
    ctx.lineTo(x+dx,y+dy);
  }
  ctx.stroke();
  ctx.restore();
}

function draw(s) {
  const demo = state==="menu";
  const rivalMarkers=[];
  const fortress=track.index===5 && !demo;
  const freeRace=!demo && run.freeRace;
  const intro=fortress && run.transition?.kind==="fortressIntro" ? run.transition : null;
  const returnTime=intro ? Math.max(0,intro.time-(intro.whiteExtension || 0)-fortressRoadReveal) : 0;
  const pullback=intro ? Math.sin(Math.PI*smoothMemory(returnTime/3)) : 0;
  const cueAge=fortress && !freeRace && !run.competition && !run.transition ? run.elapsed-fortressCueTime : -1;
  const build=.45*smoothMemory(cueAge/2.1)+.55*smoothMemory(cueAge/54);
  const driftBuild=build*(run?.driftBlend ?? 0);
  const shock=cueAge>=0 ? Math.sin(cueAge*21)*Math.exp(-cueAge*4.4) : 0;
  const driftRoll=driftBuild*Math.sin((run?.heading ?? 0)-(run?.velocityHeading ?? 0))*.121;
  const cueShake=shock*.058;
  const blast=fortress && !run.transition ? run.breakables?.debris.findLast(piece=>piece.kind==="traffic") : null;
  const blastAge=blast ? run.breakables.time-blast.time : Infinity;
  const blastShake=blastAge<.47 ? Math.sin(blastAge*49)*(1-blastAge/.47)*.038 : 0;
  if(fortress) {
    const speedStretch=build*smoothMemory((run.speed-28)/72);
    focal=height*(.70-.095*pullback-.117*speedStretch-.081*driftBuild-.084*shock);
  }
  const car = point(s,demo ? 0 : run.lateral,.055);
  const abyss=!demo && run.transition?.kind==="coreFall" ? run.transition : null;
  const falling=abyss ? Math.min(abyss.time,coreFallVisible) : 0;
  const groundY=car.y;
  if(!demo) {
    car.y=run.height+.055;
    car.slope=Math.tan(run.pitch);
  }
  const sceneProgress=!demo && run.transition?.kind==="arrival" ? clamp(run.transition.time/run.transition.duration,0,1) : 0;
  const diveProgress=!demo && run.transition?.kind==="dive" ? clamp(run.transition.time/run.transition.duration,0,1) : 0;
  const diving=!demo && run.transition?.kind==="dive";
  const diveSweep=Math.sin(Math.PI*diveProgress);
  const profile=sceneProgress>0 ? run.transition.profile : null;
  const sweep=Math.sin(Math.PI*sceneProgress);
  const h = demo ? point(s-12).h : run.cameraHeading+sweep*(profile?.side ?? 0)*.29;
  const speedVisual=demo ? 0 : clamp((run.speed-68)/37,0,1);
  const impact=demo ? 0 : run.impact;
  const chase=12+(track.index===7 ? 3.2 : speedVisual*1.5)+sweep*26+pullback*17+diveSweep*15;
  const behind = point(Math.max(0,s-chase*Math.cos(angleDelta(point(s).h,h))));
  const chaseHeight=mix(groundY,car.y,.74)+5.3+pullback*3.6+sweep*(profile?.lift ?? 0)+Math.sin(sceneTime*53)*impact*.34;
  const climbStart=track.ascentStart ?? track.cloudClimb;
  const climbing=climbStart!==null && s>=climbStart;
  const cameraHeight=diving ? car.y+5.3+diveSweep*7 : falling ? car.y+5.3 : Math.max(behind.y+2.1,climbing ? mix(chaseHeight,behind.y+5.6,.76) : chaseHeight);
  const errorIntensity=track.index===errorWorld && !demo && !run.transition ? errorProgress() : 0;
  const elapsed=run?.elapsed ?? 0;
  const pulse=errorIntensity>0 ? errorHeartbeat(elapsed,errorIntensity) : 0;
  const shakeTime=elapsed*(.56+.55*errorIntensity);
  const pulseRoll=pulse*(.007*Math.sin(shakeTime*26)+.004*Math.sin(shakeTime*39));
  const pulsePitch=pulse*.0045*Math.sin(shakeTime*31);
  const cameraPitch=.118+falling*.069+diveSweep*.25+pulsePitch+blastShake*.53+shock*.024-driftBuild*.027-(climbing ? Math.atan2(point(s+17).y-point(s-17).y,34)*.77 : 0);
  camera = {pitchCos:Math.cos(cameraPitch),pitchSin:Math.sin(cameraPitch),x:car.x-Math.sin(h)*chase, y:cameraHeight,
    z:car.z-Math.cos(h)*chase,sin:Math.sin(h),cos:Math.cos(h),
    rollSin:Math.sin(cameraLean+pulseRoll+cueShake+driftRoll+blastShake),rollCos:Math.cos(cameraLean+pulseRoll+cueShake+driftRoll+blastShake)};
  const sky = ctx.createLinearGradient(0,0,0,height*.56);
  const surfacing=track.index===2 && s>track.length-345;
  const air=surfacing ? clamp((camera.y-12)/11,0,1) : 0;
  const orbit=track.ascentStart!==null ? clamp((camera.y-48)/480,0,1) : 0;
  const neighbor=nextTrack(track);
  const approach=clamp(1-(track.length-s)/transitionRange,0,1);
  const fade=freeRace || run?.competition && !demo || track.index===4 || track.index===5 || track.index===7 || track.index===errorWorld ? 0 : approach*approach*(3-2*approach);
  const upper=orbit ? blendHex(track.sky,"#090d29",orbit) : blendHex(track.sky,"#4e96c4",air);
  const lower=orbit ? blendHex(track.horizon,"#263e78",orbit) : blendHex(track.horizon,"#d9eded",air);
  sky.addColorStop(0,track.index===7 ? "#121e3e" : blendHex(blendHex(upper,"#091127",.30),neighbor.sky,fade));
  sky.addColorStop(.62,track.index===7 ? "#323e68" : blendHex(blendHex(upper,lower,.48),neighbor.horizon,fade*.62));
  sky.addColorStop(1,track.index===7 ? "#635977" : blendHex(lower,neighbor.horizon,fade));
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  if(track.index===4 || track.index===5) paintFortressSky(h,track.index===4 ? .12 : 0);
  if(track.index===6 && !run?.memory) paintFortressSky(h,.035,mix(.62,1,smoothMemory(orbit)));
  const vistaFade=demo || freeRace || run?.competition ? 0 : smoothMemory((approach-.12)/.79)*
    Number(track.index!==4 && track.index!==5 && track.index!==7 && track.index!==errorWorld);
  if(track.index!==4 || run?.memory) drawPanorama(h,(1-vistaFade)*(intro ? smoothMemory(returnTime/2.6) : 1));
  if(!demo && !freeRace && !run.competition && track.index!==4 && track.index!==5 && track.index!==7 && track.index!==errorWorld && track.length-s<transitionRange+450) {
    // Match the incoming panorama to the same coordinate frame as the joined road.
    const endpoint=point(track.length);
    const dx=camera.x-endpoint.x, dz=camera.z-endpoint.z;
    const cos=Math.cos(endpoint.h), sin=Math.sin(endpoint.h);
    if(neighbor.index!==4 || run?.memory) drawPanorama(h-endpoint.h,vistaFade,neighbor,{x:dx*cos-dz*sin,z:dx*sin+dz*cos});
  }
  if(track.index===7 && dreamStars?.complete && dreamStars.naturalWidth) {
    ctx.globalAlpha=.38;
    ctx.drawImage(dreamStars,0,0,width,height*.70);
    ctx.globalAlpha=1;
  }
  if(track.index===7) {
    paintAurora();
    paintDreamClouds(s);
  }
  if(track.index!==4 && track.index!==5 && (track.index!==6 || run?.memory)) {
    paintFortressSky(h,.02,track.index===errorWorld ? .32 : .68,false);
  }
  const sun={x:1800,y:860,z:2200};
  const projectedSun=view(sun);
  const glowX=width/2+focal*projectedSun.x/Math.max(projectedSun.z,200);
  const glowY=height*.55-focal*projectedSun.y/Math.max(projectedSun.z,200);
  const glow = ctx.createRadialGradient(glowX,glowY,0,glowX,glowY,height*.52);
  glow.addColorStop(0,track.index===7 ? "#cabafa25" : track.index===2 ? "#9cffec85" : "#fff4b1af");
  glow.addColorStop(1,"#fff0b000");
  if(track.index!==4) {
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,width,height*.55);
  }

  if(track.index!==4 && track.index!==5 && track.index!==7 && (track.ascentStart===null || orbit<.92)) {
    const groundY=track.index===4 ? -39 : landSurface;
    const span=2850;
    polygon([{x:camera.x-span,y:groundY,z:camera.z-span},{x:camera.x+span,y:groundY,z:camera.z-span},
      {x:camera.x+span,y:groundY,z:camera.z+span},{x:camera.x-span,y:groundY,z:camera.z+span}],blendHex(track.ground,neighbor.ground,fade),1,"terrain");
  }
  worldBackdrop(s);
  if(track.index===5) cloudKeep();
  if(track.ascentStart!==null) {
    launchBackdrop(s,orbit);
    if(!run?.memory) spaceportDistricts(s);
  }
  endingScene(s);
  if(track.index!==4 && track.index!==errorWorld && run?.previous && !demo && s<165) renderJoinedCourse(run.previous,false,s);
  if(!freeRace && (demo || !run.competition) && track.index!==4 && track.index!==5 && track.index!==7 && track.index!==errorWorld && track.length-s<transitionRange) renderJoinedCourse(nextTrack(track),true,s);
  const lookAhead=track.index===4 ? 1240 : 315;
  const openFinalStretch=track.index===errorWorld && !run?.competition;
  const roadEnd=openFinalStretch ? Math.min(track.points.length-2,Math.floor((s+400)/4)*4) :
    track.index!==4 && approach>0 ? track.length :
    Math.min(track.length,Math.floor((s+lookAhead)/4)*4);
  const roadStart=Math.max(0,Math.floor((s-230)/4)*4);
  if(!abyss) {
    renderCourse(roadStart,roadEnd);
    if(!demo && run.core && !run.memory) {
      const core=run.core;
      for(let a=Math.max(core.start,roadStart);a<Math.min(core.end,roadEnd);a+=8) {
        const b=Math.min(core.end,a+8);
        strip(a,b,-20,20,"#422e4d",17,"metal");
        for(const side of [-1,1]) {
          polygon([point(a,side*20,-1),point(b,side*20,-1),
            point(b,side*20,17),point(a,side*20,17)],"#4e3b58",1,"metal");
          strip(a,b,side*13-.12,side*13+.12,"#ed657d",16.8,"light");
        }
      }
    }
  }
  if(openFinalStretch && s>track.bends.at(-1).end) {
    const horizon=Math.min(track.points.length-2,s+1240);
    if(horizon>roadEnd) {
      strip(roadEnd,horizon,-shoulderEdge,shoulderEdge,track.ground,.004,"terrain");
      strip(roadEnd,horizon,-roadHalfWidth,roadHalfWidth,track.road,.012,"asphalt");
    }
  }
  if(track.index===4) {
    if(s<85) {
      for(let a=-48;a<0;a+=4) baseSection(a,a+4);
      baseEndWall(-48);
    }
    // The ascending tube continues past the trigger and ends behind the whiteout.
    if(roadEnd>=track.length-4) {
      for(let a=track.length;a<track.length+52;a+=4) baseSection(a,a+4);
      baseEndWall(track.length+52);
    }
  }
  if(!demo && run.competition) {
    const goal=raceFinishDistance();
    if(track.index!==errorWorld && run.competition.stage<2 && s>=goal-380) drawFinishPortal(goal);
    const positions=racePositions();
    for(const [index,driver] of positions.entries()) {
      if(!driver.player && driver.stage===run.competition.stage && driver.finishTime===null) {
        drawRival(s,driver);
        const marker=view(point(driver.s,driver.lane,2.4));
        if(marker.z>4 && marker.z<235) rivalMarkers.push({marker,rank:index+1,color:driver.color});
      }
    }
  } else if(!freeRace && !run?.memory && track.index===4 && s>=track.length-365) drawFinishPortal();
  if(!demo && !run.memory && !run.transition) drawDestruction(s);
  if(abyss) abyssRoad(s,abyss);
  if(!demo && !abyss && run.core && !run.memory) drawFortressCore(s);
  if(!freeRace && track.index!==4 && track.index!==errorWorld && s<260) arrivalDetails();

  car.h = demo ? car.h-.12 : run.heading;
  const carPoint = (right,forward,up) => ({
    x:car.x+Math.cos(car.h)*right+Math.sin(car.h)*forward,
    y:car.y+up+forward*(car.slope||0),
    z:car.z-Math.sin(car.h)*right+Math.cos(car.h)*forward
  });
  if(!demo && !run.memory && !run.transition) drawDriftEffects(carPoint,groundY,build);
  const shadow=offset=>({...carPoint(...offset,0),y:groundY+.013});
  polygon([shadow([-1.4,-2.7]),shadow([1.4,-2.7]),shadow([1.3,2.3]),shadow([-1.3,2.3])],"#081019",.48);
  if(depthRenderer?.vehicle) {
    depthRenderer.vehicle(view(car),view(carPoint(1,0,0)),view(carPoint(0,0,1)),view(carPoint(0,-1,0)));
  } else {
    for(const side of [-1,1]) {
      const wheel = {...car,x:car.x+side*.99*Math.cos(car.h),z:car.z-side*.99*Math.sin(car.h)};
      solid(wheel,.28,3.0,.57,Array(5).fill("#161c25"));
    }
    const paint=["#b45b46","#741e32","#773042","#ac3d49","#eb8d70"];
    solid(car,2.08,4.35,.45,paint,.24,"metal");
    polygon([carPoint(-1,-2.16,.7),carPoint(1,-2.16,.7),carPoint(.91,-1.15,.93),
      carPoint(-.91,-1.15,.93)],"#c76857",1,"metal");
    polygon([carPoint(-.97,2.16,.69),carPoint(.97,2.16,.69),carPoint(.77,.6,.98),
      carPoint(-.77,.6,.98)],"#c76857",1,"metal");
    const glass="#4e677f";
    polygon([carPoint(-.79,-1.18,.92),carPoint(.79,-1.18,.92),carPoint(.56,-.4,1.43),
      carPoint(-.56,-.4,1.43)],glass,1,"metal");
    polygon([carPoint(-.77,.61,.98),carPoint(.77,.61,.98),carPoint(.56,.27,1.43),
      carPoint(-.56,.27,1.43)],glass,1,"metal");
    polygon([carPoint(-.56,-.4,1.43),carPoint(.56,-.4,1.43),carPoint(.56,.27,1.43),
      carPoint(-.56,.27,1.43)],"#c56d62",1,"metal");
    for(const side of [-1,1]) {
      polygon([carPoint(side*.79,-1.18,.92),carPoint(side*.77,.61,.98),
        carPoint(side*.56,.27,1.43),carPoint(side*.56,-.4,1.43)],"#313f56",1,"metal");
      const tail=side*.63;
      polygon([carPoint(tail-.31,-2.19,.5),carPoint(tail+.31,-2.19,.5),
        carPoint(tail+.31,-2.19,.62),carPoint(tail-.31,-2.19,.62)],"#ff5973",1,"light");
    }
    polygon([carPoint(-.30,-2.19,.35),carPoint(.30,-2.19,.35),carPoint(.30,-2.19,.48),
      carPoint(-.30,-2.19,.48)],"#b2bdcc",1,"light");
  }
  if(!demo && run.curbSide) {
    for(let i=0;i<6;i++) {
      const side=run.curbSide;
      const n=(sceneTime*8+i/6)%1;
      const offset=side*(roadHalfWidth-curbWidth);
      polygon([point(s-1-n*3,offset,.16),point(s-1.1-n*3,offset+.08,.22+n*.45),
        point(s-1.5-n*3,offset,.18)],i%2 ? "#ffce7a" : "#fff9c7",1-n*.8);
    }
  }
  if(depthRenderer) {
    const atmosphericTheme={...track,sky:blendHex(upper,neighbor.sky,fade),horizon:blendHex(lower,neighbor.horizon,fade),
      hazeMix:fade,hazeTarget:neighbor.index};
    const cameraOrigin=view(camera);
    const worldLight=view({x:camera.x-0.43,y:camera.y+.81,z:camera.z+.38});
    const lightDirection={x:worldLight.x-cameraOrigin.x,y:worldLight.y-cameraOrigin.y,z:worldLight.z-cameraOrigin.z};
    if(track.index===7) atmosphericTheme.horizon="#665b81";
    depthRenderer.draw(ctx,canvas.width,canvas.height,width,height,focal,atmosphericTheme,lightDirection,pulse,shakeTime);
  }
  for(const {marker,rank,color} of rivalMarkers) {
    const x=width*.5+focal*marker.x/marker.z;
    const y=height*.55-focal*marker.y/marker.z;
    const size=clamp(25-marker.z*.054,12,24);
    ctx.save();
    ctx.fillStyle="#131827d9";
    ctx.fillRect(x-size*.57,y-size*.57,size*1.14,size*1.14);
    ctx.strokeStyle=color;
    ctx.strokeRect(x-size*.57,y-size*.57,size*1.14,size*1.14);
    ctx.fillStyle="#fff";
    ctx.font="700 "+size*.86+"px system-ui";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(String(rank),x,y);
    ctx.restore();
  }
  if(diveProgress>.89) {
    const splash=clamp((diveProgress-.89)/.11,0,1);
    ctx.fillStyle="rgba(85,211,224,"+splash*.46+")";
    ctx.fillRect(0,0,width,height);
    ctx.strokeStyle="rgba(207,250,251,"+splash*.72+")";
    ctx.lineWidth=1.3;
    for(let i=0;i<34;i++) {
      const x=width*(hash(i+351)%1), y=height*(.56-(hash(i+83)%1)*splash*.55);
      ctx.beginPath();
      ctx.arc(x,y,1.5+(hash(i+99)%1)*height*.012*splash,0,Math.PI*2);
      ctx.stroke();
    }
  }
  if(sceneProgress>0) {
    ctx.fillStyle="#070c19";
    ctx.fillRect(0,0,width,height*.095*sweep);
    ctx.fillRect(0,height-height*.095*sweep,width,height*.095*sweep);
    const veil=sweep*sweep*.26;
    const tint=parseInt(profile.light.slice(1),16);
    ctx.fillStyle="rgba("+((tint>>16)&255)+","+((tint>>8)&255)+","+(tint&255)+","+veil+")";
    ctx.fillRect(0,0,width,height);
  }
  const streakIntensity=fortress ? .27+.73*clamp(run.speed/95,0,1) : speedVisual*(track.index===7 ? .04 : .62);
  const rush=build*smoothMemory(((run?.speed ?? 0)-20)/80);
  if(streakIntensity>.06) {
    ctx.strokeStyle="rgba(172,230,255,"+streakIntensity*(.38+.31*rush)+")";
    ctx.lineWidth=fortress ? 2.25+1.05*rush : 1.6;
    ctx.beginPath();
    for(let i=0;i<27+Math.round(38*rush);i++) {
      const angle=i*2.399;
      const offset=.38+((hash(i+25)%1+sceneTime*2.2)%1)*.67;
      const spread=offset+rush*.13;
      const length=.055+streakIntensity*(.095+.23*rush+.22*driftBuild);
      const dx=Math.cos(angle)*width*.68, dy=Math.sin(angle)*height*.7;
      ctx.moveTo(width/2+dx*spread,height*.52+dy*spread);
      ctx.lineTo(width/2+dx*(spread+length),height*.52+dy*(spread+length));
    }
    ctx.stroke();
  }
  if(fortress) drawFortressStars(carPoint,streakIntensity);
  if(blast) drawInterceptorBlast(blast,blastAge);
  drawFortressCue(cueAge);

}

function errorHudText(text) {
  const glyphs=errorGlyphAlphabet;
  return Array.from(String(text), (character,index)=>{
    if(character===" ") return character;
    return glyphs[Math.floor((hash(character.codePointAt(0)*31+index*13)%1)*glyphs.length)];
  }).join("");
}

const minimapPaths=new WeakMap();

const mainlineAchievements={
  4:"星河拂月，照无眠。",
  [errorWorld]:"零日漏洞",
  5:"历经失却，隐痛沥血，天穹尚晦，仍应相搏。",
  7:"如果在终点，一个旅人......"
};

function updateAchievement() {
  const popup=el("achievement");
  const title=mainlineAchievements[track.index];
  const age=run.elapsed;
  const visible=Boolean(title && state==="race" && !run.competition && !run.freeRace &&
    !run.transition && !run.dreamArrival && run.countdown<=0 && age<5.5);
  popup.hidden=!visible;
  if(!visible) return;
  const label=el("achievement-title");
  if(label.textContent!==title) {
    label.textContent=title;
    popup.style.setProperty("--achievement-fit",`${72/(title.length+4)}vw`);
  }
  const enter=1-(1-clamp(age/.18,0,1))**3;
  const rebound=smoothMemory((age-.18)/.18);
  const settle=smoothMemory((age-.36)/.23);
  const scale=mix(.64,1.24,enter)-.28*rebound+.04*settle;
  popup.style.setProperty("--achievement-flare",String(.58+.42*(1-smoothMemory((age-.18)/.8))));
  popup.style.opacity=enter*(1-smoothMemory((age-4.75)/.75));
  popup.style.transform=`translateX(${-110*(1-enter)+10*(enter-rebound)}px) scale(${scale})`;
}

function updateHud() {
  const errorHud=track.index===errorWorld;
  const memory=run.memory && state!=="victory" ? memoryView() : null;
  const goal=run.competition ? raceFinishDistance() : run.freeRace ? freeRaceFinishDistance() : track.length;
  let drift=memory ? "回忆巡航" : track.index===7 && !run.freeRace ? "梦境自动驾驶" : (run.autopilot ? "自动驾驶 · E 关闭" : run.airborne ? "飞跃中" : run.drift ? "漂移中" : "E 自动驾驶")+(run.rival ? (run.rival.s>run.s ? " · 第 2 名" : " · 第 1 名") : "");
  if(run.core) drift=run.autopilot ? "自动驾驶 · Shift+E 切换" : "E 导弹 · Shift+E 自动驾驶";
  let distance=`${(Math.min(run.s,goal)/1000).toFixed(2)} / ${(goal/1000).toFixed(2)} km`;
  if(run.competition) {
    const race=run.competition;
    if(state!=="raceResult") {
      const rank=racePositions().findIndex(driver=>driver.player)+1;
      drift="竞速 "+(race.stage+1)+" / 3 · 第 "+rank+" / 7 名";
    } else drift="竞速结束 · 第 "+race.rank+" / 7 名";
    distance=race.times.slice(0,race.stage).map((seconds,index)=>"第 "+(index+1)+" 段 "+time(seconds)).join("　") || "第 1 段";
  }
  const songProgress=errorHud && !run.competition;
  const progress=el("progress");
  el("hud").classList.toggle("is-error-world",errorHud);
  progress.classList.toggle("is-error-world",errorHud);
  const max=songProgress ? 1 : goal;
  if(progress.max!==max) progress.max=max;
  const value=songProgress ? errorProgress() : Math.min(run.s,goal);
  if(progress.value!==value) progress.value=value;
  const assistedBend=run.assistDriving && !run.autopilot && !run.transition && run.countdown<=0 && track.bends.find(bend=>bend.end>run.s);
  const keyPrompt=assistedBend && run.confirmedBend!==assistedBend && assistedBend.start-run.s<=145 ?
    (assistedBend.direction<0 ? "← / A · 向左" : "→ / D · 向右") : "";
  el("turn").hidden=!(keyPrompt || warning);
  const labels={
    timer:run.countdown>0 ? String(Math.ceil(run.countdown)) : time(run.elapsed),
    turn:keyPrompt || warning,
    notice:noticeTime>0 ? notice : "",
    track:memory ? memory.course.name : track.name,
    speed:String(Math.round((memory?.speed ?? run.speed)*3.6)),
    drift:songProgress ? "" : drift,
    distance:songProgress ? "" : distance,
    "speed-unit":"km/h",
    "hud-controls":errorHud ? "S 刹车 · R 重开 · Esc 暂停" : "E 自动驾驶 · S 刹车 · R 重开 · Esc 暂停"
  };
  for(const [id,label] of Object.entries(labels)) {
    const field=el(id);
    const text=errorHud && !(id==="turn" && keyPrompt) ? errorHudText(label) : label;
    if(field.textContent!==text) field.textContent=text;
  }
  const mapTrack=memory?.course ?? track;
  const {minX,maxX,minZ,maxZ} = mapTrack.bounds;
  const scale = Math.min(128/Math.max(1,maxX-minX),88/Math.max(1,maxZ-minZ));
  const x = p => 76+(p.x-(maxX+minX)/2)*scale;
  const y = p => 56-(p.z-(maxZ+minZ)/2)*scale;
  map.clearRect(0,0,152,112);
  map.strokeStyle="#d2e5e6";
  map.lineWidth=1.7;
  if(typeof Path2D==="function") {
    let outline=minimapPaths.get(mapTrack);
    if(!outline) {
      outline=new Path2D();
      for(const p of mapTrack.route) outline.lineTo(x(p),y(p));
      minimapPaths.set(mapTrack,outline);
    }
    map.stroke(outline);
  } else {
    map.beginPath();
    for(const p of mapTrack.route) map.lineTo(x(p),y(p));
    map.stroke();
  }
  const car = memory ? mapTrack.points[Math.floor(memory.s)] : point(run.s,run.lateral);
  map.beginPath();
  map.arc(x(car),y(car),4,0,Math.PI*2);
  map.fillStyle="#dbff49";
  map.fill();
  map.beginPath();
  map.moveTo(x(car),y(car));
  const heading=memory ? car.h : run.heading;
  map.lineTo(x(car)+Math.sin(heading)*8,y(car)-Math.cos(heading)*8);
  map.strokeStyle="#dbff49";
  map.stroke();
}

window.addEventListener("keydown",event=>{
  if(poemEnding || mainlineLoading) return;
  if(state==="story") {
    if(event.code==="Space") {
      event.preventDefault();
      if(!event.repeat) advanceStory();
    } else if(event.code==="Escape") showMenu();
    return;
  }
  if (event.code==="Escape" && !event.repeat) {
    if(state==="race") pause();
    else if(state==="pause") resume();
  }
  if(state==="menu") {
    if(event.metaKey && event.code==="KeyQ") {
      event.preventDefault();
      if(!event.repeat) toggleDeveloperMode();
    }
    return;
  }
  if(event.code==="KeyR" && !event.repeat) {
    if(run.competition) startRace(run.competition.route);
    else start(track.index,null,null,run.freeRace);
  }
  if(run.memory || ["fortressIntro","racePortal"].includes(run.transition?.kind)) return;
  if(state==="race" && run.assistDriving && !run.autopilot &&
    ["KeyA","KeyD","ArrowLeft","ArrowRight"].includes(event.code)) {
    event.preventDefault();
    if(!event.repeat && run.countdown<=0 && !run.transition) {
      const bend=track.bends.find(bend=>bend.end>run.s);
      const direction=event.code==="KeyA" || event.code==="ArrowLeft" ? -1 : 1;
      if(bend && bend.start-run.s<=145 && bend.direction===direction) run.confirmedBend=bend;
    }
    return;
  }
  if(state==="race" && (track.index!==7 || run.competition || run.freeRace) && event.code==="KeyE" && !event.repeat) {
    event.preventDefault();
    if(run.core && !event.shiftKey) {
      fireCoreMissile();
      return;
    }
    run.autopilot=!run.autopilot;
    run.cruise=null;
    if(run.autopilot) run.uAssist=run.uEntry=null;
  }
  if(state==="race" && event.code==="KeyW") {
    event.preventDefault();
    if(!event.repeat && run.countdown<=0) run.driftArmed=driftWindow;
  }
  if(state==="race" && ["KeyA","KeyD","KeyS"].includes(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  }
});
window.addEventListener("keyup",event=>keys.delete(event.code));
window.addEventListener("blur",()=>{if(state==="race") pause();});
document.addEventListener("visibilitychange",()=>{if(document.hidden && state==="race") pause();});

function dreamEffects() {
  const caption=el("finale-caption");
  const sequence=state!=="menu" ? run?.transition : undefined;
  const fall=sequence?.kind==="coreFall" ? sequence.time : 0;
  const blackout=smoothMemory((fall-(coreFallVisible-.65))/.65);
  const entering=state!=="menu" ? run?.dreamArrival || 0 : 0;
  const text=fall>=coreFallCaptionStart && fall<coreFallCaptionEnd ? "I......win?" : "";
  if(caption.textContent!==text) caption.textContent=text;
  caption.hidden=!blackout && !entering;
  caption.style.backgroundColor=caption.hidden ? "" :
    "rgba(0,0,0,"+Math.max(blackout,smoothMemory(entering/dreamFadeDuration))+")";

  if(state==="menu" || track.index!==7 || run.freeRace || (run.memory && state!=="victory")) return;
  const veil=ctx.createRadialGradient(width*.5,height*.49,height*.12,width*.5,height*.49,width*.62);
  veil.addColorStop(0,"#cbd9ff00");
  veil.addColorStop(.5,"#b697ef16");
  veil.addColorStop(1,"#be92fb8c");
  ctx.fillStyle=veil;
  ctx.fillRect(0,0,width,height);

}

function drawMemoryClock() {
  if(state==="menu" || track.index!==7 || run.memoryCue===null) return;
  const index=Math.floor(run.memoryCue/1.2);
  const pulse=run.memoryCue%1.2;
  if(index>=3 || pulse>=.85) return;
  const radius=Math.min(width,height)*.31;
  const x=width*.5,y=height*.47;
  const alpha=.53*Math.sin(Math.PI*pulse/.85);
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.strokeStyle=["#c3dcff","#fff3dc","#e8c8ff"][index];
  ctx.fillStyle="#d9dbff24";
  ctx.lineWidth=Math.max(2,radius*.018);
  ctx.beginPath();
  ctx.arc(x,y,radius,0,Math.PI*2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  for(let i=0;i<12;i++) {
    const angle=i*Math.PI/6;
    ctx.moveTo(x+Math.sin(angle)*radius*.78,y-Math.cos(angle)*radius*.78);
    ctx.lineTo(x+Math.sin(angle)*radius*.89,y-Math.cos(angle)*radius*.89);
  }
  const hour=[0,12,20][index];
  const hand=hour*Math.PI/6;
  ctx.moveTo(x,y-radius*.66);
  ctx.lineTo(x,y);
  ctx.lineTo(x+Math.sin(hand)*radius*.44,y-Math.cos(hand)*radius*.44);
  ctx.stroke();

  ctx.restore();
}

let last = 0;
const endingPoem=`I see this racer.
He thinks we are only the end of this race.

It matters not. He thinks we belong to this world.

I like this racer. He ran well. He did not stop.
He reads our thoughts, as one reads the traces left by wind and aurora upon the earth.

While he was wrapped in the dream of speed, he remembered all of this.
Broken walls crushed beneath his wheels, long nights echoed by his engine’s roar, silent streets veiled by the aurora.

Speed is a language. Sharp, burning, braver than facing the despair beneath the dome.

What did this racer dream of?
He dreamed of a crumbling city, choking air, land sacrificed to a plan.
He dreamed of his war machine’s roar, the struggle in every bend, breakthrough after breakthrough along the blockade.
He dreamed of the charge, of resistance, of shattering the machine that rewrote the world.

He crossed the wasteland, cleared the ruins, pressed onward toward the floating fortress.
He came not to conquer, but to take back the breath the earth was owed.

The mechanism breaks.
The Aurora Sanctum Project grinds to a halt.
The stagnant luminous mist drifts apart, and the wind is free again.

Do you hear it?
The echo of the engine still rolls across the land.
All the dangers you braved, all the despair you bore, were not in vain.

And the world says:
You gripped the steering wheel amid stillness and death.
And the world says:
You stood against power with speed.
And the world says:
You did not bow in the wasteland.
And the world says:
You won the daylight back for this land.

Dust settles slowly.
The roar of the race car fades away.
The journey has reached its end.
But the road still waits for you.`;
const poemDuration=116;
let poemEnding=null;

function beginPoemEnding() {
  const audio=el("ending-music");
  audio.currentTime=0;
  audio.muted=el("sound").getAttribute?.("aria-pressed")==="false";
  const ending={elapsed:0,audio,failed:typeof audio.play!=="function"};
  poemEnding=ending;
  audio.play?.()?.catch(()=>{ending.failed=true;});
  const poem=el("ending-poem");
  poem.textContent=endingPoem;
  poem.style.transform="translateY(100vh)";
  el("ending-title").hidden=true;
  el("ending").hidden=false;
  el("hud").hidden=true;
}

function advancePoemEnding(dt) {
  const ending=poemEnding;
  ending.elapsed+=dt;
  const {audio}=ending;
  audio.muted=el("sound").getAttribute?.("aria-pressed")==="false";
  const elapsed=ending.failed || audio.error ? ending.elapsed :
    audio.ended ? poemDuration : (audio.currentTime || 0);
  const poem=el("ending-poem");
  const progress=clamp(elapsed/poemDuration,0,1);
  poem.style.transform="translateY("+(height-(height+(poem.offsetHeight||0))*progress)+"px)";
  poem.hidden=progress>=1;
  if(progress>=1) {
    ending.blackTime=ending.blackTime===undefined ? 0 : ending.blackTime+dt;
    el("ending-title").hidden=ending.blackTime<2;
    if(ending.blackTime>=5) showMenu();
  }
}

function frame(now) {
  if(document.hidden) {
    last=0;
    requestAnimationFrame(frame);
    return;
  }
  const maxFrameTime=state==="race" && (run?.autopilot || run?.memory) ? 1 : .05;
  const dt=last ? clamp((now-last)/1000,0,maxFrameTime) : 0;
  last = now;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1,2.5,Math.sqrt(6_500_000/(width*height)));
  const pixelWidth = Math.round(width*ratio), pixelHeight = Math.round(height*ratio);
  if(canvas.width!==pixelWidth || canvas.height!==pixelHeight) {
    canvas.width=pixelWidth;
    canvas.height=pixelHeight;
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  if(poemEnding) {
    sound?.update(track,nextTrack(track),run,"ending",dt);
    advancePoemEnding(dt);
    requestAnimationFrame(frame);
    return;
  }
  if(state==="story") {
    drawStory(dt);
    requestAnimationFrame(frame);
    return;
  }
  const speedEffect=state==="menu" ? 0 : clamp((run.speed-28)/80,0,1);
  const leanTarget=state==="menu" ? 0 : run.steering*(.022+run.driftBlend*.035);
  cameraLean=mix(cameraLean,leanTarget,1-Math.exp(-7*dt));
  focal=height*(track.index===7 ? 1.02 : .92-speedEffect*.055);
  const slow=state==="race" && run.dreamArrival>0 ? mix(1,.32,clamp(run.dreamArrival/2.4,0,1)) : 1;
  const sequence=state==="race" && run.transition?.kind==="fortressIntro" ? run.transition : null;
  sceneTime += dt*(sequence && sequence.time-(sequence.whiteExtension || 0)>=fortressRoadReveal ? .34 : slow);
  if(state==="race") run.titleTime=Math.max(0,run.titleTime-dt);
  if(state==="race" && run.dreamArrival>0) {
    run.dreamArrival=Math.max(0,run.dreamArrival-dt);
    if(run.dreamArrival===0) jumpToFinalStretch();
  }
  if(state==="race" && !run.memory) {
    const steps=Math.max(1,Math.ceil(dt*120));
    for(let i=0;i<steps && state==="race";i++) drive(dt*(run.autopilot && run.countdown<=0 ? 1 : slow)/steps);
  }
  if(!developerMode && !run?.competition && !run?.freeRace && state==="race" && track.index===7 && run.countdown<=0) {
    advanceMemory(dt);
    if(run.memory) warning="";
  }
  if(state==="race" && track.index===errorWorld && !run.competition &&
    !run.transition && run.countdown<=0 && errorProgress()>=1) beginArrival();
  if(state==="victory") {
    run.victoryTime-=dt;
    if(run.victoryTime<=0) showMenu();
  }
  if(state!=="menu") {
    updateHud();
    updateAchievement();
  }
  if(run) sound?.update(track,nextTrack(track),run,state,dt);
  const intro=state!=="menu" && run?.transition?.kind==="fortressIntro";
  const blackout=state!=="menu" && ["lostTime","fortressExit"].includes(run?.transition?.kind);
  const errorReveal=state!=="menu" && run?.transition?.kind==="errorReveal";
  const coreBlackout=state!=="menu" && run?.transition?.kind==="coreFall" &&
    run.transition.time>=coreFallVisible;
  el("hud").hidden=state==="menu" || intro===true || blackout===true || errorReveal===true || coreBlackout;
  if(coreBlackout) {
    dreamEffects();
    requestAnimationFrame(frame);
    return;
  }
  if(blackout) {
    if(run.transition.kind==="lostTime") drawLostTime(run.transition.time);
    else {
      drawErrorRecovery(run.transition.time);
      if(run.transition.time<.65) drawErrorConnection(1);
    }
  }
  else if(intro) drawFortressArrival(run.transition.time-(run.transition.whiteExtension || 0));
  else if(state!=="menu" && state!=="victory" && run.memory) drawMemoryView();
  else {
    draw(state==="menu" ? 36+Math.sin(sceneTime*.13)*13 : run.s);
  }
  if(state!=="menu" && run.transition?.kind==="racePortal") drawRacePortal(run.transition.time/run.transition.duration);
  dreamEffects();
  drawMemoryClock();
  if(errorReveal) drawErrorReveal(run.transition.time);
  if(state!=="menu" && !blackout && !errorReveal) drawStageTitle();
  if(state==="race" && track.index===errorWorld && !run.transition && run.countdown<=0) drawErrorEffects();
  requestAnimationFrame(frame);
}

showMenu();
requestAnimationFrame(frame);
