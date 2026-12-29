/* The 3D study room: a procedural Three.js scene (no external models or textures).
   React owns the page and the panels; this module owns the canvas and reports back
   through the `on` callbacks (select, dismiss, hover, toast, quest, clock, time, weather, sound, ready). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import gsap from 'gsap';
import { projects, roomText } from '../data/content';
import { coverUrl } from '../data/covers';

const L=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const rand=(a=0,b=1)=>a+Math.random()*(b-a);

export async function createRoom(canvas,opts={}){
const on=opts.on||{};
const emit=(k,...a)=>{if(on[k])on[k](...a)};
const toast=m=>emit('toast',m);
const quest=k=>emit('quest',k);
const cleanups=[];
let disposed=false,openKey=null,focus=()=>{};
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch(e){throw new Error('WebGL unavailable')}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.background=new THREE.Color('#120E1A');
const camera=new THREE.PerspectiveCamera(46,innerWidth/innerHeight,.05,220);
const controls=new OrbitControls(camera,canvas);
const LIMITS={minDistance:2.6,maxDistance:8.9,minPolarAngle:1.24,maxPolarAngle:1.72,minAzimuthAngle:-.55,maxAzimuthAngle:.55};
Object.assign(controls,{enableDamping:true,dampingFactor:.045,enablePan:false,rotateSpeed:.38,zoomSpeed:.5},LIMITS);
function homeView(){const a=innerWidth/innerHeight;const p=new THREE.Vector3(.15,2.5,6.0),t=new THREE.Vector3(.1,1.95,-1.6);
  if(a<1){p.set(.15,2.55,7.1);t.set(.1,1.85,-1.6)}else if(a<1.35){p.set(.15,2.55,6.2)}return{pos:p,target:t}}

/* MSAA in the post-processing chain = clean, non-jagged edges */
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:devicePixelRatio>=1.75?2:4}));
composer.addPass(new RenderPass(scene,camera));
const outline=new OutlinePass(new THREE.Vector2(innerWidth,innerHeight),scene,camera);
Object.assign(outline,{edgeStrength:3.2,edgeGlow:.6,edgeThickness:1.4,pulsePeriod:2.6});
outline.visibleEdgeColor.set('#FFD9A0');outline.hiddenEdgeColor.set('#3a2a20');composer.addPass(outline);outline.enabled=false;
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.6,.6,.92);composer.addPass(bloom);
/* the glow is soft by nature, so compute it at half resolution: same look, far less GPU work */
{const bs=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>bs(Math.max(1,Math.round(w/2)),Math.max(1,Math.round(h/2)))}
composer.addPass(new OutputPass());
const portrait=()=>innerWidth/innerHeight<1,isMobile=()=>innerWidth<=760;
const view={shift:0}; // vertical view offset used on phones so the object sits above the bottom sheet
function applyView(){const w=innerWidth,h=innerHeight;if(view.shift>0.001)camera.setViewOffset(w,h,0,h*view.shift,w,h);else camera.clearViewOffset();camera.updateProjectionMatrix()}
function resize(){renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;
  const a=camera.aspect;camera.fov=a<.6?66:a<1?58:a<1.35?50:46;applyView()}
addEventListener('resize',resize);resize();cleanups.push(()=>removeEventListener('resize',resize));

/* ---------- helpers ---------- */
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function cnv(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;if(draw)draw(c.getContext('2d'),w,h,c);return c}
function tex(c,{repeat}={}){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}return t}
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.82,metalness:0,...o});
const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const Cyl=(a,b,h,s=24,open=false)=>new THREE.CylinderGeometry(a,b,h,s,1,open);
const Sph=(r,a=20,b=16)=>new THREE.SphereGeometry(r,a,b);
function add(parent,geo,mat,x=0,y=0,z=0,{cast=true,receive=true}={}){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m}
const hdr=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b)});
const softDot=tex(cnv(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}));
const glyphTex=(ch,color,font='700 96px Caveat')=>tex(cnv(128,128,g=>{g.fillStyle=color;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(ch,64,70)}));

await Promise.race([Promise.all(['500 40px Fraunces','700 40px Caveat','700 20px "DM Sans"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,3000))]);
const images={};
await Promise.all([['photo',opts.photoUrl],...projects.map(p=>[p.id,coverUrl(p.id)])].map(([n,url])=>new Promise(res=>{if(!url)return res();const i=new Image();i.onload=()=>{images[n]=i;res()};i.onerror=()=>res();i.src=url})));
if(disposed)return null;

/* =====================================================================
   ENVIRONMENT STATE  (tod: 0 = night, .5 = dusk/dawn, 1 = golden hour)
   ===================================================================== */
const saved={time:opts.initial?.time==='night'?'night':'golden',weather:['clear','rain','snow'].includes(opts.initial?.weather)?opts.initial.weather:'clear'};
const env={tod:saved.time==='night'?0:1,hour:saved.time==='night'?23.2:18.6,rain:saved.weather==='rain'?1:0,snow:saved.weather==='snow'?1:0,flash:0,snowAcc:saved.weather==='snow'?1:0};
const state={time:saved.time,weather:saved.weather,lampOn:true,lanternOn:true,fairyMode:0};

/* =====================================================================
   SKY  (shader: gradient that walks night → dusk → golden, stars, sun & moon glow, overcast, lightning)
   ===================================================================== */
const SKY={w:120,h:60,y:5,z:-48};
const cols=a=>a.map(h=>new THREE.Color(h));
const skyU={uTod:{value:1},uOver:{value:0},uOverCol:{value:new THREE.Color()},uFlash:{value:0},uTime:{value:0},uHz:{value:(1.06-(SKY.y-SKY.h/2))/SKY.h},
  uSun:{value:new THREE.Vector2()},uSunA:{value:1},uMoon:{value:new THREE.Vector2()},uMoonA:{value:0},
  uTop:{value:cols(['#02040F','#1A1440','#22306A'])},uUp:{value:cols(['#0A0F33','#45306E','#6A5FA6'])},
  uLow:{value:cols(['#1A1F52','#A8507E','#E08A78'])},uHor:{value:cols(['#2A2C5E','#F2865E','#FFD38A'])}};
const skyMat=new THREE.ShaderMaterial({uniforms:skyU,depthWrite:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;uniform float uTod,uOver,uFlash,uTime,uHz,uSunA,uMoonA;uniform vec3 uOverCol;uniform vec2 uSun,uMoon;
  uniform vec3 uTop[3];uniform vec3 uUp[3];uniform vec3 uLow[3];uniform vec3 uHor[3];
  vec3 pal(vec3 a,vec3 b,vec3 c,float t){return t<.5?mix(a,b,t*2.):mix(b,c,t*2.-1.);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){float y=vUv.y;bool water=y<uHz;float yy=water?(uHz-y)/uHz*.8:min(1.,(y-uHz)/(1.-uHz)*2.4);
    vec3 top=pal(uTop[0],uTop[1],uTop[2],uTod),up=pal(uUp[0],uUp[1],uUp[2],uTod),lo=pal(uLow[0],uLow[1],uLow[2],uTod),hz=pal(uHor[0],uHor[1],uHor[2],uTod);
    vec3 c=yy<.22?mix(hz,lo,yy/.22):yy<.55?mix(lo,up,(yy-.22)/.33):mix(up,top,(yy-.55)/.45);
    vec2 asp=vec2(2.,1.);vec2 sp=vec2(uSun.x,water?2.*uHz-uSun.y:uSun.y);float ds=length((vUv-sp)*asp);
    c+=vec3(1.,.66,.38)*uSunA*(exp(-ds*7.)*1.1+exp(-ds*2.)*.35);
    vec2 mp=vec2(uMoon.x,water?2.*uHz-uMoon.y:uMoon.y);float dm=length((vUv-mp)*asp);c+=vec3(.55,.6,1.)*uMoonA*exp(-dm*5.)*.45;
    if(!water){vec2 g=vUv*vec2(520.,260.);vec2 id=floor(g);float h=hash(id);float tw=.55+.45*sin(uTime*(1.5+h*3.)+h*60.);
      float st=step(.9955,h)*smoothstep(.5,.0,length(fract(g)-.5))*tw;c+=st*max(0.,1.-uTod*1.6)*(1.-uOver)*vec3(1.,.97,.9)*1.4;}
    c=mix(c,uOverCol,uOver);c+=uFlash*vec3(.75,.8,1.);
    if(water)c*=.55;gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.PlaneGeometry(SKY.w,SKY.h),skyMat);sky.position.set(0,SKY.y,SKY.z);scene.add(sky);

/* sun + moon sprites (they really sink behind the painted mountains) */
const sunCore=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:new THREE.Color(7,5,3),transparent:true,depthWrite:false}));sunCore.scale.setScalar(3.4);scene.add(sunCore);
const sunHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:new THREE.Color(1.6,.85,.45),transparent:true,depthWrite:false}));sunHalo.scale.setScalar(16);scene.add(sunHalo);
const moonTex=tex(cnv(256,256,g=>{const r=g.createRadialGradient(128,128,40,128,128,128);r.addColorStop(0,'rgba(230,235,255,.5)');r.addColorStop(1,'rgba(200,210,255,0)');g.fillStyle=r;g.fillRect(0,0,256,256);
  g.fillStyle='#F4F1FF';g.beginPath();g.arc(128,128,44,0,7);g.fill();g.fillStyle='rgba(170,175,210,.45)';[[-14,-10,11],[16,10,8],[-6,18,6],[12,-18,5]].forEach(([x,y,r])=>{g.beginPath();g.arc(128+x,128+y,r,0,7);g.fill()})}));
const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex,color:new THREE.Color(1.7,1.7,1.8),transparent:true,depthWrite:false}));moon.scale.setScalar(4.2);scene.add(moon);
const glint=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:new THREE.Color(2.2,1.4,.8),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glint.scale.set(2.2,5,1);scene.add(glint);

/* clouds that drift and get tinted by the time of day */
const cloudTex=tex(cnv(2048,512,(g,W)=>{const R=rng(77);g.filter='blur(16px)';for(let i=0;i<38;i++){const x=R()*W,y=110+R()*300,w=160+R()*340,h=24+R()*48;
  for(const dx of [-W,0,W]){g.fillStyle=`rgba(255,255,255,${.2+R()*.3})`;g.beginPath();g.ellipse(x+dx,y,w,h,0,0,7);g.fill()}}}));
cloudTex.wrapS=THREE.RepeatWrapping;
const cloudMat=new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,depthWrite:false});
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(110,22),cloudMat);clouds.position.set(0,15,-44);scene.add(clouds);

/* =====================================================================
   PAINTED MOUNTAINS + LAKE (two moods, cross-faded)
   ===================================================================== */
function paintRange(night){
  const W=2048,H=1024,HZ=650,R=rng(night?21:9),sx=night?835:1509,sy=night?420:560;
  return cnv(W,H,g=>{
    function ridge(base,amp,seed,peak){const r=rng(seed),ph=[0,1,2,3,4].map(()=>r()*999);
      return x=>{let n=0,a=1,f=.0019,s=0;for(let k=0;k<5;k++){n+=a*(1-Math.abs(Math.sin(x*f+ph[k])))**2;s+=a;a*=.5;f*=2.05}
        const env=.35+.65*Math.pow(.5+.5*Math.sin(x*.0024+ph[0]),1.4);let y=base-amp*env*(n/s);if(peak)y-=peak.h*Math.exp(-(((x-peak.x)/peak.w)**2));return y}}
    function range(base,amp,seed,color,{snow,peak,trees,lit}={}){
      const f=ridge(base,amp,seed,peak);g.beginPath();g.moveTo(0,H);let top=H;for(let x=0;x<=W;x+=3){const y=f(x);top=Math.min(top,y);g.lineTo(x,y)}g.lineTo(W,H);g.closePath();g.fillStyle=color;g.fill();
      if(snow){g.save();g.clip();const line=top+(base-top)*.3;g.beginPath();g.moveTo(0,line);for(let x=0;x<=W;x+=6)g.lineTo(x,line+Math.sin(x*.05)*10+Math.sin(x*.013)*18);
        g.lineTo(W,0);g.lineTo(0,0);g.closePath();g.fillStyle=snow;g.fill();g.restore()}
      if(lit){g.save();g.clip();const lg=g.createRadialGradient(sx,sy,0,sx,sy,900);lg.addColorStop(0,lit);lg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=lg;g.fillRect(0,0,W,H);g.restore()}
      if(trees){g.fillStyle=color;for(let x=0;x<W;x+=5+R()*6){const y=f(x)+2,h=8+R()*20;g.beginPath();g.moveTo(x-h*.28,y);g.lineTo(x,y-h);g.lineTo(x+h*.28,y);g.fill()}}}
    function haze(y0,y1,c){const hg=g.createLinearGradient(0,y0,0,y1);hg.addColorStop(0,c.replace('A','0'));hg.addColorStop(1,c.replace('A','.28'));g.fillStyle=hg;g.fillRect(0,y0,W,y1-y0)}
    if(night){range(HZ,360,3,'#232857',{snow:'rgba(190,200,245,.95)',peak:{x:1000,w:210,h:200},lit:'rgba(160,170,255,.22)'});haze(HZ-200,HZ+10,'rgba(40,40,90,A)');
      range(HZ+8,200,7,'#1A1E44');range(HZ+18,80,12,'#10132E',{trees:true})}
    else{range(HZ,360,3,'#46437C',{snow:'rgba(255,232,214,1)',peak:{x:1000,w:210,h:200},lit:'rgba(255,170,120,.45)'});haze(HZ-200,HZ+10,'rgba(235,150,120,A)');
      range(HZ+8,200,7,'#33315F',{lit:'rgba(255,150,110,.3)'});range(HZ+18,80,12,'#24264A',{trees:true})}
    const LY=HZ+44,snap=cnv(W,LY,t=>t.drawImage(g.canvas,0,0));
    g.clearRect(0,LY,W,H-LY);
    const lg=g.createLinearGradient(0,LY,0,H);
    if(night){lg.addColorStop(0,'rgba(12,14,40,.45)');lg.addColorStop(1,'rgba(4,5,16,.92)')}else{lg.addColorStop(0,'rgba(70,50,90,.35)');lg.addColorStop(1,'rgba(22,20,48,.9)')}
    g.fillStyle=lg;g.fillRect(0,LY,W,H-LY);
    g.save();g.globalAlpha=.4;g.filter='blur(3px)';g.translate(0,LY*2);g.scale(1,-1);g.drawImage(snap,0,LY-380,W,380,0,LY-380,W,380);g.restore();g.filter='none';
    for(let i=0;i<200;i++){const y=LY+Math.pow(R(),1.6)*(H-LY),w=20+R()*120;g.fillStyle=`rgba(255,255,255,${.03+R()*.06})`;g.fillRect(R()*W,y,w,1.5)}
    g.fillStyle=night?'#0C0E26':'#2A2A50';g.fillRect(0,LY-4,W,6);
    for(let i=0;i<(night?240:50);i++){const x=120+R()*(W-240),y=LY-6-R()*12;g.fillStyle=`rgba(255,${200+R()*40},${110+R()*60},${night?.7+R()*.3:.3})`;
      g.shadowColor='#FFC46B';g.shadowBlur=night?8:0;g.fillRect(x,y,1.8,1.8)}g.shadowBlur=0;
  })}
function paintTrees(night){return cnv(2048,1024,(g,W,H)=>{const R=rng(4);
  const pine=(x,base,h,w,col)=>{g.fillStyle=col;for(let i=0;i<6;i++){const ty=base-h*(i/6),tw=w*(1-i/6*.82);g.beginPath();g.moveTo(x-tw,ty);g.lineTo(x,ty-h/6*1.9);g.lineTo(x+tw,ty);g.fill()}g.fillRect(x-w*.06,base-4,w*.12,40)};
  const c1=night?'#0A0C1E':'#1E1E3C',c2=night?'#0E1128':'#2A2950';
  for(let i=0;i<16;i++)pine(R()*800,H,220+R()*330,44+R()*30,i%2?c1:c2);
  for(let i=0;i<16;i++)pine(1250+R()*800,H,220+R()*330,44+R()*30,i%2?c1:c2);
  for(let i=0;i<40;i++)pine(R()*W,H+30,70+R()*90,26+R()*16,c1)})}
const layer=(c,w,h,x,y,z,o={})=>{const m=new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,...o});const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);mesh.position.set(x,y,z);scene.add(mesh);return m};
const rangeDay=layer(paintRange(false),76,38,0,6.4,-40),rangeNight=layer(paintRange(true),76,38,0,6.4,-39.95,{opacity:0});
/* weather mist rolling over the lake */
const mistMat=layer(cnv(1024,256,(g,w,h)=>{const R=rng(3);g.filter='blur(18px)';for(let i=0;i<70;i++){g.fillStyle=`rgba(255,255,255,${.12+R()*.2})`;g.beginPath();g.ellipse(R()*w,90+R()*90,80+R()*160,20+R()*30,0,0,7);g.fill()}}),80,14,0,1.6,-26,{opacity:0});
const treesDay=layer(paintTrees(false),34,13,0,3.4,-12.5),treesNight=layer(paintTrees(true),34,13,0,3.4,-12.45,{opacity:0});

/* birds (clear golden hour) */
const BIRDS=14,birdGeo=new THREE.BufferGeometry(),birdPos=new Float32Array(BIRDS*12),birdData=[];
for(let i=0;i<BIRDS;i++)birdData.push({flock:i%3,ox:(i/3|0)*.9-(i%2)*.4,oy:((i/3|0)%2)*.5+rand(-.2,.2),ph:rand(0,6)});
birdGeo.setAttribute('position',new THREE.BufferAttribute(birdPos,3));
const birdMat=new THREE.LineBasicMaterial({color:'#2A2238',transparent:true,opacity:0});
scene.add(new THREE.LineSegments(birdGeo,birdMat));
const flocks=[{x:-30,y:9,s:1.6},{x:-12,y:11.5,s:1.1},{x:-42,y:7.5,s:1.3}];
/* shooting stars (clear nights) */
const streakTex=tex(cnv(256,16,g=>{const r=g.createLinearGradient(0,0,256,0);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=r;g.fillRect(0,6,256,4)}));
const shoot=new THREE.Mesh(new THREE.PlaneGeometry(6,.12),new THREE.MeshBasicMaterial({map:streakTex,color:new THREE.Color(2,2,2.2),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
shoot.position.z=-45;scene.add(shoot);let nextShoot=4;

/* =====================================================================
   ROOM SHELL
   ===================================================================== */
function woodCanvas(base,{w=512,h=512,planks=6,vertical=true,seed=1,grainA=.12,gap='rgba(0,0,0,.45)'}={}){
  return cnv(w,h,g=>{const R=rng(seed);g.fillStyle=base;g.fillRect(0,0,w,h);const pw=(vertical?w:h)/planks;
    for(let i=0;i<planks;i++){const v=(R()-.5)*.14;g.fillStyle=v>0?`rgba(255,230,200,${v})`:`rgba(0,0,0,${-v})`;vertical?g.fillRect(i*pw,0,pw,h):g.fillRect(0,i*pw,w,pw);
      for(let k=0;k<40;k++){g.strokeStyle=`rgba(${R()<.5?'0,0,0':'255,220,180'},${R()*grainA})`;g.lineWidth=.6+R()*1.2;g.beginPath();
        const o=i*pw+R()*pw;if(vertical){g.moveTo(o,0);for(let y=0;y<=h;y+=32)g.lineTo(o+Math.sin(y*.02+k)*2,y)}else{g.moveTo(0,o);for(let x=0;x<=w;x+=32)g.lineTo(x,o+Math.sin(x*.02+k)*2)}g.stroke()}
      g.fillStyle=gap;vertical?g.fillRect(i*pw,0,2.5,h):g.fillRect(0,i*pw,w,2.5);if(!vertical)g.fillRect(R()*w,i*pw,2,pw)}})}
const wallMat=M('#fff',{map:tex(woodCanvas('#5B3F2E',{planks:8,seed:3}),{repeat:[3,1.6]}),roughness:.9});
const floorMat=M('#fff',{map:tex(woodCanvas('#7A5238',{planks:7,vertical:false,seed:5,grainA:.15}),{repeat:[3,3]}),roughness:.7});
const frameMat=M('#3A281D',{roughness:.7});
const deskMat=M('#fff',{map:tex(woodCanvas('#A0714B',{planks:4,vertical:false,seed:8,gap:'rgba(0,0,0,.12)'}),{repeat:[2,1]}),roughness:.5});
const metal=M('#2C2A33',{metalness:.55,roughness:.35});
const room=new THREE.Group();scene.add(room);
const WZ=-3,WX0=-2.4,WX1=2.4,WCX=(WX0+WX1)/2,WW=WX1-WX0;
/* the room is a fully closed box (floor, ceiling, four walls) so orbiting never reveals an edge */
const RD=10.6,RZ=WZ+RD/2; // room depth + centre
const floor=add(room,new THREE.PlaneGeometry(10.4,RD),floorMat,0,0,RZ,{cast:false});floor.rotation.x=-Math.PI/2;
const ceil=add(room,new THREE.PlaneGeometry(10.4,RD),M('#fff',{map:tex(woodCanvas('#3E2B20',{planks:10,seed:12}),{repeat:[2,2]})}),0,5.2,RZ);ceil.rotation.x=Math.PI/2;add(room,B(10.4,.1,RD),M('#2A1D15'),0,5.32,RZ);
for(const x of [-3.4,0,3.4])add(room,B(.22,.28,RD),frameMat,x,5.06,RZ);
add(room,B(10.2,.26,.26),frameMat,0,5.05,-2.92);
add(room,B(10.4,1.05,.22),wallMat,0,.525,WZ);
add(room,B(10.4,.9,.22),wallMat,0,4.75,WZ);
add(room,B(WX0+5.2,3.25,.22),wallMat,(WX0-5.2)/2,2.675,WZ);
add(room,B(5.2-WX1,3.25,.22),wallMat,(WX1+5.2)/2,2.675,WZ);
add(room,B(.22,5.2,RD),wallMat,-5.1,2.6,RZ);
add(room,B(.22,5.2,RD),wallMat,5.1,2.6,RZ);
add(room,B(10.4,5.2,.22),wallMat,0,2.6,WZ+RD,{cast:false}); // front wall (behind you)
add(room,B(1.1,2.3,.06),M('#4A3324',{roughness:.6}),-2.6,1.15,WZ+RD-.14);add(room,Sph(.04),M('#C9A36E',{metalness:.7,roughness:.3}),-2.15,1.1,WZ+RD-.2);
add(room,B(10.2,.12,.05),frameMat,0,.06,WZ+.12);
for(const s of [-1,1])add(room,B(.05,.12,RD),frameMat,s*4.97,.06,RZ);
// window frame, mullions, transom
add(room,B(WW+.3,.16,.34),frameMat,WCX,4.3,WZ);
add(room,B(.16,3.4,.34),frameMat,WX0,2.675,WZ);add(room,B(.16,3.4,.34),frameMat,WX1,2.675,WZ);
const mull=[WX0+WW/3,WX0+WW*2/3];mull.forEach(x=>add(room,B(.11,2.5,.24),frameMat,x,2.3,WZ));
add(room,B(WW,.11,.24),frameMat,WCX,3.55,WZ);
for(let i=1;i<5;i++)add(room,B(.08,.75,.2),frameMat,WX0+WW*i/5,3.925,WZ);
add(room,B(WW+.5,.08,.4),frameMat,WCX,1.04,WZ+.15);
add(room,B(WW+.2,.06,.3),frameMat,WCX,1.02,WZ-.24); // exterior ledge

/* snow that piles up outside the window */
const snowWhite=M('#F4F6FF',{roughness:1});
const sillSnow=add(room,new THREE.CapsuleGeometry(.07,WW-.2,4,8),snowWhite,WCX,1.06,WZ-.22,{cast:false});sillSnow.rotation.z=Math.PI/2;
const transomSnow=add(room,new THREE.CapsuleGeometry(.035,WW-.2,4,8),snowWhite,WCX,3.62,WZ-.12,{cast:false});transomSnow.rotation.z=Math.PI/2;

/* glass: animated raindrops + frost */
const gW=1024,gH=Math.round(1024*3.25/WW);
const rainGlassC=cnv(gW,gH),rgc=rainGlassC.getContext('2d'),rainGlassTex=tex(rainGlassC);
const rainGlassMat=new THREE.MeshBasicMaterial({map:rainGlassTex,transparent:true,opacity:0,depthWrite:false});
add(room,new THREE.PlaneGeometry(WW,3.25),rainGlassMat,WCX,2.675,WZ-.02,{cast:false,receive:false});
const frostMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,map:tex(cnv(gW,gH,(g,w,h)=>{const R=rng(9);
  const sx=w/WW,panes=[];const tY=(4.3-3.55)*sx;[0,1,2].forEach(i=>panes.push([i*w/3,tY,w/3,h-tY]));[0,1,2,3,4].forEach(i=>panes.push([i*w/5,0,w/5,tY]));
  panes.forEach(([x,y,pw,ph])=>{for(let i=0;i<5000;i++){const px=x+R()*pw,py=y+R()*ph,d=Math.min(px-x,x+pw-px,py-y,(y+ph-py)*.6),p=Math.exp(-d/34);
    if(R()<p){g.fillStyle=`rgba(240,246,255,${.25+.5*p})`;const s=1+R()*2.6;g.fillRect(px,py,s,s)}}
    const cg=g.createLinearGradient(0,y+ph-60,0,y+ph);cg.addColorStop(0,'rgba(240,246,255,0)');cg.addColorStop(1,'rgba(240,246,255,.55)');g.fillStyle=cg;g.fillRect(x,y+ph-60,pw,60)})}))});
add(room,new THREE.PlaneGeometry(WW,3.25),frostMat,WCX,2.675,WZ+.01,{cast:false,receive:false});
const glassDrops=[],sliders=[];
for(let i=0;i<120;i++)glassDrops.push({x:rand(0,gW),y:rand(0,gH),r:rand(1,3.4)});
const newSlider=s=>Object.assign(s||{},{x:rand(0,gW),y:rand(-300,-10),r:rand(3.5,7.5),v:rand(30,140)});
for(let i=0;i<14;i++)sliders.push(newSlider());
function drawDrop(x,y,r){rgc.fillStyle='rgba(190,205,240,.2)';rgc.beginPath();rgc.arc(x,y,r,0,7);rgc.fill();rgc.fillStyle='rgba(15,18,30,.18)';rgc.beginPath();rgc.arc(x+r*.15,y+r*.3,r*.7,0,7);rgc.fill();
  rgc.fillStyle='rgba(255,255,255,.75)';rgc.beginPath();rgc.arc(x-r*.3,y-r*.35,r*.28,0,7);rgc.fill()}
function updateGlass(dt){rgc.clearRect(0,0,gW,gH);
  if(Math.random()<.35)glassDrops.push({x:rand(0,gW),y:rand(0,gH),r:rand(.8,2.6)});if(glassDrops.length>220)glassDrops.splice(0,glassDrops.length-220);
  for(const d of glassDrops)drawDrop(d.x,d.y,d.r);
  for(const s of sliders){s.y+=s.v*dt*rand(.4,1.6);s.x+=rand(-.6,.6);rgc.fillStyle='rgba(200,215,245,.1)';rgc.fillRect(s.x-s.r*.25,s.y-60,s.r*.5,60);
    if(Math.random()<.06)glassDrops.push({x:s.x,y:s.y-s.r*2,r:s.r*.35});drawDrop(s.x,s.y,s.r);if(s.y>gH+20)newSlider(s)}
  rainGlassTex.needsUpdate=true}

/* =====================================================================
   INTERACTIVE THINGS
   ===================================================================== */
const items=[];
function item(key,obj,info){obj.userData={key,...info};items.push(obj);return obj}

/* ---------- long desk under the window ---------- */
const DY=.985; // desk surface height
const deskTop=add(room,new THREE.BoxGeometry(5.5,.07,1.04),deskMat,0,.95,-2.36);
add(room,B(5.5,.012,.012),M('#5E3E2A'),0,.92,-1.84,{cast:false});
for(const [x,z] of [[-2.68,-2.82],[-2.68,-1.9],[2.68,-2.82],[2.68,-1.9]])add(room,B(.07,.92,.07),frameMat,x,.46,z);
add(room,B(.86,.86,.95),M('#7E5539',{roughness:.6}),-1.75,.45,-2.36);
[.62,.32].forEach(y=>add(room,B(.6,.025,.025),M('#C9A36E',{metalness:.6,roughness:.3}),-1.75,y,-1.87));

/* ---------- monitor → projects ---------- */
const mon=new THREE.Group();mon.position.set(.45,DY,-2.58);mon.rotation.y=0;room.add(mon);
add(mon,B(.44,.025,.27),metal,0,.012,0);add(mon,B(.07,.44,.05),metal,0,.23,-.05);
add(mon,B(1.5,.9,.05),M('#1C1B22',{roughness:.5}),0,.78,0);
const screenTex=tex(cnv(1024,600,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#2B2148');gr.addColorStop(1,'#5B3B5E');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,0,w,44);['#FF6B6B','#FFD06B','#6BE38C'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(26+i*24,22,7,0,7);g.fill()});
  g.fillStyle='#F6E7D0';g.font='500 54px Fraunces';g.fillText('Things I\u2019ve built',40,116);g.font='700 30px Caveat';g.fillStyle='#FFD9A0';g.fillText('click to open the folder ✦',44,156);
  projects.slice(0,6).forEach((p,i)=>{const x=40+(i%3)*322,y=186+(i/3|0)*204;g.fillStyle='rgba(255,255,255,.07)';rr(g,x,y,300,188,16);g.fill();
    const im=images[p.id];if(im){g.save();rr(g,x+10,y+10,280,128,10);g.clip();const s=Math.max(280/im.width,128/im.height);g.drawImage(im,x+150-im.width*s/2,y+74-im.height*s/2,im.width*s,im.height*s);g.restore()}
    g.fillStyle='#F6E7D0';g.font='700 22px "DM Sans"';g.fillText(p.title.length>22?p.title.slice(0,21)+'…':p.title,x+14,y+170)})}));
const screenMat=new THREE.MeshBasicMaterial({map:screenTex,color:new THREE.Color(.8,.8,.8)});
add(mon,new THREE.PlaneGeometry(1.42,.83),screenMat,0,.78,.027,{cast:false});
const monLight=new THREE.PointLight('#B9A6FF',.6,2.8,2);monLight.position.set(0,.8,.5);mon.add(monLight);
item('projects',mon,{title:'Monitor',hint:'my projects',view:[0,.15,2.2]});
{const kb=new THREE.Group();kb.position.set(.45,DY,-2.02);kb.rotation.y=0;room.add(kb);add(kb,B(.95,.03,.31),M('#E8E0D2'),0,.015,0);
  const kt=new THREE.Mesh(new THREE.PlaneGeometry(.9,.27),M('#fff',{map:tex(cnv(256,76,(g,w,h)=>{g.fillStyle='#E8E0D2';g.fillRect(0,0,w,h);g.fillStyle='#CFC5B4';for(let r=0;r<4;r++)for(let c=0;c<14;c++){rr(g,4+c*18,4+r*18,15,14,3);g.fill()}}))}));kt.rotation.x=-Math.PI/2;kt.position.y=.032;kb.add(kt);
  add(kb,B(.1,.03,.16),M('#E8E0D2'),.66,.015,.04)}

/* ---------- desk lamp (click: on/off) ---------- */
const lamp=new THREE.Group();lamp.position.set(-2.3,DY,-2.6);lamp.rotation.y=-.35;room.add(lamp);
add(lamp,Cyl(.17,.19,.05,28),metal,0,.025,0);
const la1=new THREE.Group();la1.position.y=.05;la1.rotation.z=-.3;lamp.add(la1);add(la1,Cyl(.018,.018,1.0,10),metal,0,.5,0);add(la1,Sph(.04),metal,0,1.0,0);
const la2=new THREE.Group();la2.position.y=1.0;la2.rotation.z=-1.75;la1.add(la2);add(la2,Cyl(.016,.016,.72,10),metal,0,.36,0);
const lhead=new THREE.Group();lhead.position.y=.72;lhead.rotation.z=-Math.PI+2.05;la2.add(lhead);
add(lhead,Cyl(.24,.07,.26,28,true),M('#2C2A33',{metalness:.5,roughness:.4,side:THREE.DoubleSide}),0,.12,0);
const bulbMat=hdr(4,3,1.8);add(lhead,Sph(.07),bulbMat,0,.2,0,{cast:false});
const lampLight=new THREE.PointLight('#FFB46B',3,6,1.8);lampLight.position.y=.32;lhead.add(lampLight);
item('lamp',lamp,{title:'Desk lamp',hint:'click to switch it on / off',action:'lamp'});

/* ---------- hot cocoa (click: sip / refill) ---------- */
const mug=new THREE.Group();mug.position.set(-.55,DY,-2.0);room.add(mug);
add(mug,Cyl(.095,.085,.2,24),M('#E9D8C4',{roughness:.45}),0,.1,0);
const cocoa=add(mug,Cyl(.087,.087,.01,24),M('#5A341F',{roughness:.3}),0,.19,0,{cast:false});
add(mug,new THREE.TorusGeometry(.055,.014,8,16),M('#E9D8C4',{roughness:.45}),.1,.1,0);
const marsh=[0,1,2].map(i=>add(mug,B(.03,.025,.03),M('#FFF6EE'),Math.cos(i*2)*.04,.2,Math.sin(i*2)*.04,{cast:false}));
const steam=[0,1,2,3].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,transparent:true,opacity:0,depthWrite:false,color:'#fff4e6'}));mug.add(s);return s});
let cocoaLevel=1;
item('mug',mug,{title:'Hot cocoa',hint:'take a sip',action:'mug'});

/* ---------- notebook → skills (pages flip) ---------- */
const noteTex=tex(cnv(760,480,(g,w,h)=>{g.fillStyle='#F4ECDD';g.fillRect(0,0,w,h);g.strokeStyle='rgba(90,120,180,.25)';g.lineWidth=2;for(let y=70;y<h;y+=34){g.beginPath();g.moveTo(20,y);g.lineTo(w-20,y);g.stroke()}
  const sg=g.createLinearGradient(w/2-30,0,w/2+30,0);sg.addColorStop(0,'rgba(0,0,0,0)');sg.addColorStop(.5,'rgba(0,0,0,.22)');sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.fillRect(w/2-30,0,60,h);
  g.fillStyle='#3B2F4A';g.font='700 46px Caveat';g.fillText('my toolkit ✎',36,58);g.font='700 31px Caveat';
  roomText.notebookLeft.forEach((s,i)=>g.fillText(s,40,128+i*68));
  roomText.notebookRight.forEach((s,i)=>g.fillText(s,w/2+30,128+i*68));
  g.fillStyle='#E07A5F';g.font='700 40px Caveat';g.fillText('★',640,64)}));
const nb=new THREE.Group();nb.position.set(-1.4,DY,-2.08);nb.rotation.y=.14;room.add(nb);
add(nb,B(.74,.025,.47),M('#5E3A57'),0,.012,0);
const nbTop=add(nb,new THREE.PlaneGeometry(.72,.45),M('#fff',{map:noteTex,roughness:.95}),0,.026,0,{cast:false});nbTop.rotation.x=-Math.PI/2;
const pages=[0,1].map(i=>{const pv=new THREE.Group();pv.position.y=.029+i*.001;nb.add(pv);const pg=add(pv,new THREE.PlaneGeometry(.355,.44),M('#F4ECDD',{side:THREE.DoubleSide,roughness:.95}),.178,0,0,{cast:false});pg.rotation.x=-Math.PI/2;pv.visible=false;return pv});
add(nb,Cyl(.011,.011,.4,8),M('#E07A5F'),.25,.04,.05).rotation.set(Math.PI/2,0,.5);
item('skills',nb,{title:'Notebook',hint:'my toolkit',view:[0,1.05,.95]});

/* ---------- letter → contact (flap opens) ---------- */
const letTex=tex(cnv(512,340,(g,w,h)=>{g.fillStyle='#EFE2CB';g.fillRect(0,0,w,h);g.strokeStyle='rgba(80,50,30,.35)';g.lineWidth=3;
  g.beginPath();g.moveTo(0,h);g.lineTo(200,170);g.moveTo(w,h);g.lineTo(312,170);g.stroke();g.textAlign='left';g.fillStyle='#4A3528';g.font='700 40px Caveat';g.fillText('to: you ✦',30,310);
  g.strokeStyle='#C9744E';g.setLineDash([6,5]);g.lineWidth=3;g.strokeRect(410,234,70,84);g.setLineDash([]);g.fillStyle='#E7A889';g.fillRect(416,240,58,72)}));
const letter=new THREE.Group();letter.position.set(1.6,DY,-2.0);letter.rotation.y=-.22;room.add(letter);
add(letter,B(.46,.012,.3),M('#EFE2CB'),0,.006,0);
add(letter,new THREE.PlaneGeometry(.46,.3),M('#fff',{map:letTex,roughness:.95}),0,.013,0,{cast:false}).rotation.x=-Math.PI/2;
const paper=add(letter,new THREE.PlaneGeometry(.4,.26),M('#FFFDF6',{map:tex(cnv(256,170,(g)=>{g.fillStyle='#FFFDF6';g.fillRect(0,0,256,170);g.fillStyle='#4A3528';g.font='700 30px Caveat';g.fillText('hi! let\u2019s chat ✦',24,60);g.font='600 15px "DM Sans"';g.fillText('theja1905@gmail.com',24,100)})),roughness:.9}),0,.009,0,{cast:false});paper.rotation.x=-Math.PI/2;
const flapPivot=new THREE.Group();flapPivot.position.set(0,.014,-.15);letter.add(flapPivot);
{const sh=new THREE.Shape();sh.moveTo(-.23,0);sh.lineTo(.23,0);sh.lineTo(0,-.17);sh.closePath();const f=add(flapPivot,new THREE.ShapeGeometry(sh),M('#E6D4B6',{side:THREE.DoubleSide}),0,0,0,{cast:false});f.rotation.x=Math.PI/2;
  const seal=add(flapPivot,Cyl(.03,.03,.008,20),M('#9E2F2F',{roughness:.4}),0,.004,.15,{cast:false})}
item('contact',letter,{title:'A letter',hint:'say hi',view:[0,.95,.85]});

/* ---------- pinboard → about, wall clock (click: time travel) ---------- */
const pinTex=tex(cnv(560,660,(g,w,h)=>{const R=rng(14);g.fillStyle='#B98B5F';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=`rgba(${R()<.5?60:240},${R()<.5?35:200},${R()<.5?20:150},${R()*.18})`;g.fillRect(R()*w,R()*h,2,2)}
  const pin=(x,y,c)=>{g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(x+3,y+4,9,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x,y,9,0,7);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(x-3,y-3,3,0,7);g.fill()};
  g.save();g.translate(70,60);g.rotate(-.07);g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=14;g.fillStyle='#FBF8F2';g.fillRect(0,0,250,300);g.shadowBlur=0;
  const im=images.photo;if(im){const s=Math.min(im.width,im.height);g.drawImage(im,(im.width-s)/2,0,s,s,16,16,218,218)}
  g.fillStyle='#3B2F4A';g.font='700 34px Caveat';g.textAlign='center';g.fillText("that's me :)",125,278);g.restore();pin(190,70,'#E0584A');
  const note=(x,y,r,c,lines)=>{g.save();g.translate(x,y);g.rotate(r);g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=10;g.fillStyle=c;g.fillRect(0,0,190,150);g.shadowBlur=0;g.fillStyle='#3B2F4A';lines.forEach((l,i)=>{g.font='700 34px Caveat';const w=g.measureText(l).width;if(w>160)g.font=`700 ${Math.floor(34*160/w)}px Caveat`;g.fillText(l,16,52+i*40)});g.restore()};
  note(340,90,.08,'#FFE48A',roomText.pinNotes[0]);pin(430,96,'#4A7FE0');note(320,300,-.06,'#F7B7C6',roomText.pinNotes[1]);pin(410,300,'#3FB06E');
  note(60,420,.05,'#A8E0C9',roomText.pinNotes[2]);pin(150,424,'#E0584A');note(300,480,-.04,'#BFD6FF',roomText.pinNotes[3]);pin(392,482,'#F2B93B');
  g.strokeStyle='rgba(200,40,40,.6)';g.lineWidth=2;g.beginPath();g.moveTo(190,70);g.quadraticCurveTo(320,140,430,96);g.stroke()}));
const board=new THREE.Group();board.position.set(3.75,2.4,WZ+.13);board.scale.setScalar(1.18);room.add(board);
add(board,B(1.12,1.32,.06),frameMat);add(board,new THREE.PlaneGeometry(1.0,1.2),M('#fff',{map:pinTex,roughness:1}),0,0,.032,{cast:false});
item('about',board,{title:'Pinboard',hint:'about me',view:[-.25,0,2.5]});

const clock=new THREE.Group();clock.position.set(3.75,3.72,WZ+.13);room.add(clock);
add(clock,Cyl(.3,.3,.06,40),M('#3A281D'),0,0,0).rotation.x=Math.PI/2;
add(clock,new THREE.CircleGeometry(.26,40),M('#fff',{map:tex(cnv(256,256,g=>{g.fillStyle='#F5EBDA';g.beginPath();g.arc(128,128,128,0,7);g.fill();g.fillStyle='#3B2F4A';
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;g.save();g.translate(128+Math.sin(a)*104,128-Math.cos(a)*104);g.rotate(a);g.fillRect(-2,-8,4,i%3?10:18);g.restore()}
  g.font='700 26px Caveat';g.textAlign='center';g.fillText('theja',128,180)}))}),0,0,.032,{cast:false});
const hourHand=new THREE.Group(),minHand=new THREE.Group();hourHand.position.z=minHand.position.z=.04;clock.add(hourHand,minHand);
add(hourHand,B(.025,.14,.01),M('#2A1E1A'),0,.06,0,{cast:false});add(minHand,B(.016,.21,.01),M('#2A1E1A'),0,.095,.005,{cast:false});add(clock,Sph(.018),M('#C9744E'),0,0,.05);
item('clock',clock,{title:'Wall clock',hint:'click to fast-forward time',action:'clock'});

/* ---------- floating shelves → journey (globe spins, pothos grows) ---------- */
const shelf=new THREE.Group();shelf.position.set(-3.75,0,WZ+.27);room.add(shelf);
const shelfWood=M('#7A5236',{roughness:.6});
const SH=[1.78,2.5];
SH.forEach(y=>{add(shelf,B(2.0,.045,.32),shelfWood,0,y,0);add(shelf,B(2.0,.012,.012),hdr(2,1.45,.8),0,y-.03,.15,{cast:false});
  [-.8,.8].forEach(x=>add(shelf,B(.03,.12,.25),metal,x,y-.08,-.04))});
const shelfLight=new THREE.PointLight('#FFC27A',1.4,3.2,1.6);shelfLight.position.set(0,1.6,.45);shelf.add(shelfLight);
{const inst=new THREE.InstancedMesh(B(1,1,1),new THREE.MeshStandardMaterial({roughness:.75}),90);inst.castShadow=inst.receiveShadow=true;
  const pal=['#7D3B2E','#2F4858','#C9A227','#5D6B4E','#8E6C8A','#D9C3A5','#A65D3F','#3E5C76','#E3B98B','#6B4E71','#B5452F','#45644F'];
  const R=rng(42),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color();let n=0;
  [[SH[0],-.92,.9],[SH[1],-.5,.38]].forEach(([y,x0,x1])=>{let x=x0;while(x<x1&&n<88){if(y===SH[0]&&x>.17&&x<.34){x=.34;continue}if(R()<.05){x+=.13;continue}
    const w=rand(.045,.09),h=rand(.22,.36),d=rand(.2,.26),lean=R()<.07?.2:0;e.set(0,0,lean);q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x+w/2+lean*.3,y+.022+h/2,-.02),q,new THREE.Vector3(w,h,d));inst.setMatrixAt(n,m4);inst.setColorAt(n,c.set(pal[R()*pal.length|0]));n++;x+=w+.004+lean*.4}});
  inst.count=n;inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;shelf.add(inst)}
const storyBook=add(shelf,B(.08,.34,.25),M('#B5452F'),.25,SH[0]+.192,.02);
item('journey',shelf,{title:'Bookshelf',hint:'my story, chapter by chapter',view:[.35,.15,2.6]});
const globe=new THREE.Group();globe.position.set(.64,SH[1]+.022,0);shelf.add(globe);
add(globe,Cyl(.05,.07,.04,16),metal,0,.02,0);add(globe,new THREE.TorusGeometry(.17,.006,6,40,Math.PI),metal,0,.2,0).rotation.z=Math.PI/2;
const ball=new THREE.Group();ball.position.y=.2;ball.rotation.z=.4;globe.add(ball);
add(ball,Sph(.15,28,20),M('#fff',{map:tex(cnv(256,128,(g,w,h)=>{g.fillStyle='#4E7FA6';g.fillRect(0,0,w,h);const R=rng(8);g.fillStyle='#C9B27A';for(let i=0;i<14;i++){g.beginPath();g.ellipse(R()*w,20+R()*88,10+R()*30,6+R()*20,R()*3,0,7);g.fill()}})),roughness:.45}));
item('globe',globe,{title:'Globe',hint:'give it a spin',action:'globe'});

/* ---------- plants (click: water → grow → bloom) ---------- */
function leafMesh(col,s){const sh=new THREE.Shape();sh.moveTo(0,0);sh.bezierCurveTo(.35,.18,.38,.62,0,1);sh.bezierCurveTo(-.38,.62,-.35,.18,0,0);
  const m=new THREE.Mesh(new THREE.ShapeGeometry(sh,10),M(col,{side:THREE.DoubleSide,roughness:.6}));m.scale.setScalar(s);m.castShadow=true;m.rotation.set(-1.2,0,0);const w=new THREE.Group();w.add(m);return w}
function flowerMesh(col,s=1){const f=new THREE.Group();for(let i=0;i<5;i++){const p=add(f,Sph(.028*s,10,8),M(col,{roughness:.6}),Math.cos(i*1.256)*.03*s,0,Math.sin(i*1.256)*.03*s,{cast:false});p.scale.y=.5}
  add(f,Sph(.018*s,8,6),M('#F8D34A'),0,.01,0,{cast:false});f.scale.setScalar(.001);return f}
const plants=[];
function makePlant(name,parent,pos,{pot='#D8C9B4',potR=.11,scale=1,leaves=8,leafS=.18,flowerCol='#F49AC1',kind='leafy',hTop=.4}={}){
  const p=new THREE.Group();p.position.copy(pos);p.scale.setScalar(scale);parent.add(p);
  add(p,Cyl(potR,potR*.75,potR*1.4,18),M(pot,{roughness:.7}),0,potR*.7,0);add(p,Cyl(potR*.95,potR*.95,.01,18),M('#3E2A1E'),0,potR*1.38,0,{cast:false});
  const grow=new THREE.Group();grow.position.y=potR*1.38;p.add(grow);
  if(kind==='leafy'){for(let i=0;i<leaves;i++){const l=leafMesh(i%2?'#4E8E55':'#3F7A4A',leafS*rand(.85,1.15));l.rotation.set(-.35-rand(0,.5),i*(Math.PI*2/leaves)+rand(-.2,.2),0);grow.add(l)}}
  if(kind==='succulent'){for(let i=0;i<14;i++){const l=add(grow,new THREE.ConeGeometry(.022,.13,6),M(i%2?'#7FB38A':'#6E9E6A'),Math.cos(i*.9)*.03,.05,Math.sin(i*.9)*.03);l.rotation.set(Math.sin(i*.9)*.7,0,-Math.cos(i*.9)*.7)}}
  if(kind==='trailing'){for(let v=0;v<5;v++){const vine=new THREE.Group();vine.position.set(rand(-.06,.06),0,rand(-.02,.08));vine.rotation.y=rand(-.5,.5);grow.add(vine);
      const len=rand(5,9);for(let k=0;k<len;k++){const l=leafMesh(k%2?'#5FA066':'#4E8E55',.06);l.position.set(Math.sin(k*.8)*.03,-k*.07,.06+k*.01);l.rotation.set(.4,k*1.3,0);vine.add(l)}}
    for(let i=0;i<6;i++){const l=leafMesh('#4E8E55',.08);l.rotation.set(-.6,i,0);grow.add(l)}}
  const flowers=[];for(let i=0;i<(kind==='trailing'?4:3);i++){const f=flowerMesh(flowerCol,kind==='leafy'&&scale>2?.6:1);const a=i*2.1+rand(0,.5);
    f.position.set(Math.cos(a)*.07,kind==='trailing'?-.08*i:hTop*rand(.7,1),Math.sin(a)*.07+(kind==='trailing'?.08:0));grow.add(f);flowers.push(f)}
  p.userData={};const data={name,grow,flowers,level:0,busy:false,hTop};plants.push(data);
  item('plant',p,{title:name,hint:'water me 💧',action:'plant',plant:data});return p}
// monstera (big, on the floor)
{const p=new THREE.Group();p.position.set(4.35,0,1.9);p.scale.setScalar(.88);room.add(p);add(p,Cyl(.36,.28,.62,28),M('#D7CDBE',{roughness:.6}),0,.31,0);add(p,Cyl(.34,.34,.02,24),M('#3E2A1E'),0,.61,0);
  const grow=new THREE.Group();grow.position.y=.6;p.add(grow);const R=rng(5);
  for(let i=0;i<13;i++){const stem=new THREE.Group();stem.rotation.y=R()*Math.PI*2;grow.add(stem);const h=.9+R()*1.2;
    const piv=new THREE.Group();piv.rotation.x=.35+R()*.5;stem.add(piv);add(piv,Cyl(.012,.016,h,6),M('#4C7A45'),0,h/2,0);
    const l=leafMesh(['#2F6440','#3F7A4A','#4E8E55'][R()*3|0],.55+R()*.35);l.position.y=h;l.children[0].rotation.set(-.6-R()*.6,0,(R()-.5)*.4);piv.add(l)}
  const flowers=[0,1,2].map(i=>{const f=flowerMesh('#FFF4E0',2.2);f.position.set(Math.cos(i*2.1)*.45,1.3+i*.2,Math.sin(i*2.1)*.45);grow.add(f);return f});
  const data={name:'Monstera',grow,flowers,level:0,busy:false,hTop:2.0};plants.push(data);item('plant',p,{title:'Monstera',hint:'water me 💧',action:'plant',plant:data})}
makePlant('Fern',room,new THREE.Vector3(-1.95,1.08,WZ+.17),{scale:1.1,flowerCol:'#F49AC1',hTop:.3});
makePlant('Succulent',room,new THREE.Vector3(2.4,DY,-2.2),{kind:'succulent',pot:'#E9E1D4',potR:.08,flowerCol:'#FF8A65',hTop:.2});
makePlant('Pothos',shelf,new THREE.Vector3(-.74,SH[1]+.022,.02),{kind:'trailing',pot:'#C46F4E',potR:.09,flowerCol:'#FFFFFF'});
/* book stack in the corner */
{let y=DY;[['#2F4858',.5,.07],['#C9A227',.46,.06],['#7D3B2E',.42,.08]].forEach(([c,w,h],i)=>{const b=add(room,B(w,h,.34),M(c),2.15,y+h/2,-2.62);b.rotation.y=(i-1)*.12+.3;y+=h})}

/* watering can (appears when you water) */
const can=new THREE.Group();can.visible=false;scene.add(can);
{const cm=M('#6FA39B',{metalness:.35,roughness:.4});add(can,Cyl(.11,.12,.2,22),cm,0,.1,0);add(can,Cyl(.115,.115,.02,22),cm,0,.205,0);
  const sp=add(can,Cyl(.015,.025,.3,10),cm,.17,.16,0);sp.rotation.z=-1.0;add(can,Cyl(.035,.02,.04,12),cm,.3,.24,0).rotation.z=-1.0;
  add(can,new THREE.TorusGeometry(.09,.015,8,20,Math.PI),cm,-.02,.22,0).rotation.set(0,0,.2)}
const canTip=new THREE.Object3D();canTip.position.set(.32,.25,0);can.add(canTip);
const DROPS=60,drops=[];for(let i=0;i<DROPS;i++){const d=add(scene,Sph(.012,6,5),new THREE.MeshBasicMaterial({color:'#9FD3FF',transparent:true,opacity:.85}),0,-99,0,{cast:false});d.userData.v=new THREE.Vector3();d.userData.life=0;drops.push(d)}
let pouring=false;

/* ---------- Mochi the cat (click: pet) — a round, sleepy loaf ---------- */
const cat=new THREE.Group();cat.position.set(-.95,1.08,WZ+.2);cat.rotation.y=.22;cat.scale.setScalar(1.12);room.add(cat);
const fur=M('#F1B47A',{roughness:1}),furD=M('#DE9455',{roughness:1}),furL=M('#FFF0DE',{roughness:1}),pink=M('#F7A6B4',{roughness:.7}),ink=M('#3A2418',{roughness:.5});
const catBody=add(cat,Sph(.2,32,24),fur,0,.14,0);catBody.scale.set(1.3,.8,1);
add(catBody,Sph(.13,24,18),furL,.15,-.03,.1,{cast:false}).scale.set(.8,.9,.7);          // cream chest
const catHead=new THREE.Group();catHead.position.set(.2,.27,.05);cat.add(catHead);
const skull=add(catHead,Sph(.15,32,24),fur);skull.scale.set(1.1,.94,1);
// forehead tabby marks (soft little stripes on a decal)
{const t=tex(cnv(128,128,g=>{g.fillStyle='rgba(0,0,0,0)';g.fillRect(0,0,128,128);g.fillStyle='#D98A4B';[[64,30,9,26],[42,38,7,20],[86,38,7,20]].forEach(([x,y,w,h])=>{g.beginPath();g.ellipse(x,y,w/2,h/2,0,0,7);g.fill()})}));
  const d=add(catHead,new THREE.PlaneGeometry(.12,.12),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:1,depthWrite:false}),0,.08,.128,{cast:false});d.rotation.x=-.55}
[-1,1].forEach(s=>add(catHead,Sph(.055,18,14),furL,s*.042,-.05,.1,{cast:false}).scale.set(1,.8,.9)); // muzzle puffs
const ears=[-1,1].map(s=>{const e=new THREE.Group();e.position.set(s*.09,.105,-.01);e.rotation.set(-.12,0,-s*.42);catHead.add(e);
  add(e,new THREE.ConeGeometry(.058,.11,24),fur,0,.04,0);add(e,new THREE.ConeGeometry(.034,.07,20),pink,0,.03,.018,{cast:false}).scale.z=.5;return e});
const eyesClosed=[-1,1].map(s=>{const e=add(catHead,new THREE.TorusGeometry(.024,.0065,8,20,Math.PI),ink,s*.06,.01,.138,{cast:false});e.rotation.set(-.15,s*.25,0);return e}); // happy ^ ^
const eyesOpen=[-1,1].map(s=>{const e=add(catHead,Sph(.031,20,16),M('#1B120E',{roughness:.15}),s*.06,.005,.125,{cast:false});e.scale.z=.6;
  add(e,Sph(.011,10,8),new THREE.MeshBasicMaterial({color:'#fff'}),-.01,.012,.024,{cast:false});add(e,Sph(.005,8,6),new THREE.MeshBasicMaterial({color:'#fff'}),.009,-.008,.026,{cast:false});
  const sx=e.scale.x;e.userData.full=[sx,1,.6];e.scale.set(.001,.001,.001);return e});
add(catHead,Sph(.017,12,10),pink,0,-.03,.152,{cast:false}).scale.set(1.3,.8,.8);                  // nose
[-1,1].forEach(s=>{const m=add(catHead,new THREE.TorusGeometry(.012,.003,6,12,Math.PI),ink,s*.012,-.052,.148,{cast:false});m.rotation.z=Math.PI}); // ω mouth
const blush=new THREE.MeshBasicMaterial({color:'#FF9FB0',transparent:true,opacity:.55,depthWrite:false});
[-1,1].forEach(s=>{const b=add(catHead,new THREE.CircleGeometry(.024,20),blush,s*.1,-.03,.118,{cast:false,receive:false});b.rotation.y=s*.55});
[-1,1].forEach(s=>[-.012,.004,.02].forEach((dy,i)=>{const w=add(catHead,Cyl(.0012,.0012,.11,4),M('#FFFFFF',{roughness:.4}),s*.115,-.045+dy,.11,{cast:false});w.rotation.z=Math.PI/2+s*(i-1)*.18}));
[-1,1].forEach(s=>add(cat,Sph(.048,16,12),furL,.18+s*.055,.03,.15,{cast:false}).scale.set(1,.7,1.25));  // front paws
const catTail=new THREE.Group();catTail.position.set(-.18,.03,0);cat.add(catTail);
{const curve=new THREE.CatmullRomCurve3([[0,0,-.05],[-.1,0,.08],[-.02,0,.2],[.14,.005,.24],[.26,.01,.22]].map(a=>new THREE.Vector3(...a)));
  add(catTail,new THREE.TubeGeometry(curve,32,.038,12),furD);add(catTail,Sph(.04,14,10),furL,.26,.01,.22,{cast:false})}
let purrUntil=0,pets=0;
item('cat',cat,{title:'Mochi',hint:'pet me ♥',action:'cat'});
const heartTex=glyphTex('♥','#FF7A9A','700 100px "DM Sans"'),noteTexs=['♪','♫'].map(c=>glyphTex(c,'#FFD9A0','700 100px "DM Sans"'));
const floaters=[];
function floatSprite(texture,pos,{vy=.35,life=1.6,size=.12,drift=.12}={}){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));s.position.copy(pos);s.scale.setScalar(size);scene.add(s);
  floaters.push({s,vy,life,age:0,drift:rand(-drift,drift),size})}

/* ---------- radio (click: lofi) ---------- */
const radio=new THREE.Group();radio.position.set(1.75,1.08,WZ+.17);radio.rotation.y=-.12;room.add(radio);
add(radio,B(.56,.32,.2),M('#B98A5E',{roughness:.6}),0,.16,0);
const rTex=tex(cnv(256,150,(g,w,h)=>{g.fillStyle='#B98A5E';g.fillRect(0,0,w,h);g.fillStyle='#3B2A1F';rr(g,12,14,120,120,14);g.fill();g.fillStyle='#5E4433';for(let x=24;x<128;x+=10)for(let y=26;y<128;y+=10){g.beginPath();g.arc(x,y,3,0,7);g.fill()}
  g.fillStyle='#F2E3C8';rr(g,146,20,98,46,8);g.fill();g.fillStyle='#8E2B2B';g.fillRect(190,24,3,38);g.fillStyle='#3B2A1F';g.font='700 16px "DM Sans"';g.fillText('lofi 88.1',152,88);g.beginPath();g.arc(170,118,14,0,7);g.fill();g.beginPath();g.arc(222,118,14,0,7);g.fill()}));
add(radio,new THREE.PlaneGeometry(.54,.31),M('#fff',{map:rTex}),0,.16,.101,{cast:false});
const speaker=add(radio,new THREE.CircleGeometry(.1,24),M('#2A1D15',{roughness:.9}),-.12,.16,.102,{cast:false});
const dial=add(radio,B(.15,.06,.01),new THREE.MeshBasicMaterial({color:new THREE.Color(.6,.5,.3)}),.12,.24,.103,{cast:false});
add(radio,Cyl(.006,.006,.45,6),metal,.2,.5,0).rotation.z=-.5;
item('radio',radio,{title:'Radio',hint:'lofi beats + rain sounds',action:'radio'});

/* ---------- chair, floor lamp, paper lantern, rug ---------- */
{const ch=new THREE.Group();ch.position.set(.45,0,-1.15);ch.rotation.y=.12;room.add(ch);const lea=M('#8A4B2E',{roughness:.5});
  add(ch,B(.6,.08,.56),lea,0,.52,0);const back=add(ch,B(.6,.6,.07),lea,0,.9,.3);back.rotation.x=-.12;add(ch,Cyl(.03,.03,.45,10),metal,0,.27,0);
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;const l=add(ch,B(.32,.03,.04),metal,Math.cos(a)*.16,.05,Math.sin(a)*.16);l.rotation.y=-a;add(ch,Sph(.03,8,6),metal,Math.cos(a)*.3,.03,Math.sin(a)*.3)}}
const fl=new THREE.Group();fl.position.set(-4.35,0,.6);room.add(fl);
add(fl,Cyl(.22,.25,.04,28),metal,0,.02,0);add(fl,Cyl(.02,.02,1.95,10),metal,0,1.0,0);
add(fl,Cyl(.2,.36,.46,32,true),M('#F3DFC0',{emissive:'#FFB86B',emissiveIntensity:.9,side:THREE.DoubleSide,roughness:1}),0,2.05,0,{cast:false});
const flLight=new THREE.PointLight('#FFC27A',3,7,1.6);flLight.position.y=1.95;fl.add(flLight);
const lantern=new THREE.Group();lantern.position.set(3.0,4.45,-1.5);lantern.scale.setScalar(.85);room.add(lantern);
add(lantern,Cyl(.004,.004,1.0,4),M('#222'),0,.5,0,{cast:false});
const lanternMat=new THREE.MeshStandardMaterial({color:'#FFF1DC',emissive:'#FFC98A',emissiveIntensity:1.4,roughness:1});
const lanternBall=add(lantern,Sph(.3,28,20),lanternMat,0,-.25,0,{cast:false});lanternBall.scale.y=.9;
for(let i=-2;i<=2;i++)add(lantern,new THREE.TorusGeometry(Math.sqrt(.09-(i*.1)**2)+.003,.003,4,40),M('#E8D6BC'),0,-.25+i*.1*.9,0,{cast:false}).rotation.x=Math.PI/2;
const lanternLight=new THREE.PointLight('#FFC98A',1.2,7,1.8);lanternLight.position.y=-.3;lantern.add(lanternLight);
item('lantern',lantern,{title:'Paper lantern',hint:'click to switch it on / off',action:'lantern'});
const rugTex=tex(cnv(512,384,(g,w,h)=>{g.fillStyle='#C9A783';g.fillRect(0,0,w,h);g.strokeStyle='#8E4A36';g.lineWidth=18;g.strokeRect(18,18,w-36,h-36);g.strokeStyle='#E8D2B2';g.lineWidth=6;g.strokeRect(40,40,w-80,h-80);
  g.fillStyle='#A55B43';for(let x=80;x<w-60;x+=52)for(let y=80;y<h-60;y+=52){g.beginPath();g.moveTo(x,y-14);g.lineTo(x+14,y);g.lineTo(x,y+14);g.lineTo(x-14,y);g.fill()}
  const R=rng(2);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${R()<.5?0:255},${R()<.5?0:240},${R()<.5?0:220},.06)`;g.fillRect(R()*w,R()*h,2,2)}}));
add(room,new THREE.PlaneGeometry(3.9,2.7),M('#fff',{map:rugTex,roughness:1}),.3,.006,-.15,{cast:false}).rotation.x=-Math.PI/2;

/* ---------- fairy lights (click: change mode) ---------- */
const fairy=[];let fairyCurve;
{const pts=[];const sag=(t,n)=>.17*Math.abs(Math.sin(t*Math.PI*n));
  for(let i=0;i<=12;i++){const t=i/12;pts.push(new THREE.Vector3(-4.86,4.2-sag(t,1),.6-(.6-WZ-.2)*t))}
  for(let i=1;i<=56;i++){const t=i/56;pts.push(new THREE.Vector3(-4.86+9.72*t,4.2-sag(t,5),WZ+.2))}
  for(let i=1;i<=12;i++){const t=i/12;pts.push(new THREE.Vector3(4.86,4.2-sag(t,1),WZ+.2+(.6-WZ-.2)*t))}
  fairyCurve=new THREE.CatmullRomCurve3(pts);add(room,new THREE.TubeGeometry(fairyCurve,200,.005,4),M('#2A2220'),0,0,0,{cast:false});
  for(let i=0;i<64;i++){const p=fairyCurve.getPoint(i/63);fairy.push(add(room,Sph(.03,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.2,1.2)}),p.x,p.y-.03,p.z,{cast:false}))}
  const hit=new THREE.Mesh(new THREE.TubeGeometry(fairyCurve,120,.09,6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));room.add(hit);
  item('fairy',hit,{title:'Fairy lights',hint:'click to change the mood',action:'fairy'})}
const fairyLight=new THREE.PointLight('#FFC98A',.4,7,2);fairyLight.position.set(0,3.8,-2.1);room.add(fairyLight);

/* ---------- sideboard with candles under the shelf + a framed print ---------- */
add(room,B(1.9,.66,.46),M('#6B4630',{roughness:.55}),-3.75,.33,WZ+.34);
[-.48,.48].forEach(x=>add(room,B(.86,.54,.01),M('#7E5539',{roughness:.6}),-3.75+x,.34,WZ+.575));
[-.1,.1].forEach(x=>add(room,Sph(.02,10,8),M('#C9A36E',{metalness:.7,roughness:.3}),-3.75+x,.4,WZ+.59));
const flames=[];
[[-4.3,.2],[-4.1,.13],[-3.2,.17]].forEach(([x,h])=>{add(room,Cyl(.045,.045,h,20),M('#F3E6D2',{roughness:.6}),x,.66+h/2,WZ+.3);
  const f=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:new THREE.Color(4,2.4,1),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));f.position.set(x,.66+h+.04,WZ+.3);f.scale.set(.05,.09,1);room.add(f);flames.push(f)});
const candleLight=new THREE.PointLight('#FFB060',.9,2.6,2);candleLight.position.set(-3.9,1.0,WZ+.55);room.add(candleLight);
{const art=tex(cnv(300,380,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#F4D9B8');gr.addColorStop(1,'#E8B48F');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='#E9785A';g.beginPath();g.arc(150,170,62,0,7);g.fill();g.fillStyle='#6E5A8C';g.beginPath();g.moveTo(0,300);g.lineTo(90,200);g.lineTo(150,262);g.lineTo(220,180);g.lineTo(w,280);g.lineTo(w,h);g.lineTo(0,h);g.fill();
  g.fillStyle='#4A3D66';g.fillRect(0,318,w,62);g.fillStyle='#3B2F4A';g.font='700 26px Caveat';g.textAlign='center';g.fillText('keep building',150,360)}));
  add(room,B(.72,.9,.04),frameMat,-3.75,3.62,WZ+.13);add(room,new THREE.PlaneGeometry(.6,.76),M('#fff',{map:art,roughness:.9}),-3.75,3.62,WZ+.155,{cast:false})}

/* ---------- the window itself (click: weather) ---------- */
const winHit=new THREE.Mesh(new THREE.PlaneGeometry(WW-.1,3.15),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));winHit.position.set(WCX,2.68,WZ-.06);room.add(winHit);
item('window',winHit,{title:'The view',hint:'click to change the weather',action:'window'});

/* =====================================================================
   LIGHTS + PARTICLES
   ===================================================================== */
const hemi=new THREE.HemisphereLight('#FFD9B8','#2A1E1A',.6);scene.add(hemi);
const sunL=new THREE.DirectionalLight('#FFB37A',3.4);sunL.position.set(-3.5,7,-15);sunL.target.position.set(1.2,0,.3);scene.add(sunL,sunL.target);
sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);Object.assign(sunL.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:40});sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.02;sunL.shadow.radius=3;

const RAIN=1300,rainGeo=new THREE.BufferGeometry(),rainPos=new Float32Array(RAIN*6),rainSpd=new Float32Array(RAIN);
for(let i=0;i<RAIN;i++){const x=rand(-22,22),y=rand(-4,15),z=rand(-18,-3.4);rainSpd[i]=rand(12,17);rainPos.set([x,y,z,x+.1,y-.6,z],i*6)}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rainMat=new THREE.LineBasicMaterial({color:new THREE.Color(1.1,1.2,1.5),transparent:true,opacity:0});scene.add(new THREE.LineSegments(rainGeo,rainMat));
const SNOW=1300,snowGeo=new THREE.BufferGeometry(),snowPos=new Float32Array(SNOW*3),snowSeed=new Float32Array(SNOW);
for(let i=0;i<SNOW;i++){snowPos.set([rand(-22,22),rand(-4,15),rand(-18,-3.35)],i*3);snowSeed[i]=rand(0,100)}
snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
const snowMat=new THREE.PointsMaterial({map:softDot,size:.1,transparent:true,opacity:0,depthWrite:false,color:new THREE.Color(1.3,1.3,1.4)});scene.add(new THREE.Points(snowGeo,snowMat));
const DUST=180,dustGeo=new THREE.BufferGeometry(),dustPos=new Float32Array(DUST*3);
for(let i=0;i<DUST;i++)dustPos.set([rand(-3.5,4.5),rand(.4,4.2),rand(-2.8,1.2)],i*3);
dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
const dustMat=new THREE.PointsMaterial({map:softDot,size:.035,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,color:'#FFD9A0'});scene.add(new THREE.Points(dustGeo,dustMat));

/* =====================================================================
   SOUND — everything is synthesised, no audio files
   ===================================================================== */
const S={ac:null,on:false};
function audio(){if(S.ac){if(S.ac.state==='suspended')S.ac.resume();return S.ac}
  const ac=new AudioContext();S.ac=ac;S.out=ac.createGain();S.out.gain.value=.9;S.out.connect(ac.destination);
  S.sfx=ac.createGain();S.sfx.gain.value=.45;S.sfx.connect(S.out);
  S.music=ac.createGain();S.music.gain.value=0;S.music.connect(S.out);S.bus=ac.createBiquadFilter();S.bus.type='lowpass';S.bus.frequency.value=2400;S.bus.connect(S.music);
  S.amb=ac.createGain();S.amb.gain.value=0;S.amb.connect(S.out);
  const white=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);{const d=white.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const brown=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);{const d=brown.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=(l+.03*(Math.random()*2-1))/1.03;d[i]=l*3.2}}
  S.white=white;S.brown=brown;
  const loop=(buf,...nodes)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;let n=s;nodes.forEach(x=>{n.connect(x);n=x});s.start();return nodes[nodes.length-1]};
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;S.rainG=ac.createGain();S.rainG.gain.value=0;loop(brown,lp,S.rainG).connect(S.amb);
  const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=3000;S.patterG=ac.createGain();S.patterG.gain.value=0;loop(white,hp,S.patterG).connect(S.amb);
  const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=450;bp.Q.value=.7;S.windG=ac.createGain();S.windG.gain.value=0;loop(white,bp,S.windG).connect(S.amb);
  const lfo=ac.createOscillator();lfo.frequency.value=.12;const lfoG=ac.createGain();lfoG.gain.value=300;lfo.connect(lfoG).connect(bp.frequency);lfo.start();
  const crack=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);{const d=crack.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()<.0004?(Math.random()*2-1)*.5:0}
  const cg=ac.createGain();cg.gain.value=.3;loop(crack,cg).connect(S.bus);
  S.next=ac.currentTime+.1;S.step=0;S.timer=setInterval(schedule,60);return ac}
const midi=m=>440*2**((m-69)/12);
function tone(type,f,t,dur,vol,dest,{attack=.01,detune=0}={}){const ac=S.ac,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;o.detune.value=detune;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(dest);o.start(t);o.stop(t+dur+.05);return o}
function noise(t,dur,vol,dest,{type='bandpass',f=1000,q=1,buf}={}){const ac=S.ac,s=ac.createBufferSource();s.buffer=buf||S.white;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl).connect(g).connect(dest);s.start(t);s.stop(t+dur+.05);return{fl,g}}
const CHORDS=[[53,57,60,64,67],[52,55,59,62,67],[50,53,57,60,64],[48,52,55,59,62]],BASS=[41,40,38,36],PENTA=[72,74,77,79,81,84];
function schedule(){const ac=S.ac;if(!S.on){S.next=Math.max(S.next,ac.currentTime+.05);return}
  const spb=60/72/2;while(S.next<ac.currentTime+.25){const st=S.step%8,bar=(S.step/8|0)%4,t=S.next+(S.step%2?spb*.16:0);
    if(st===0){CHORDS[bar].forEach((m,k)=>tone('triangle',midi(m),t+k*.03,spb*8.4,.055,S.bus,{attack:.35,detune:rand(-8,8)}));tone('sine',midi(BASS[bar]),t,spb*3.5,.22,S.bus,{attack:.02})}
    if(st===4)tone('sine',midi(BASS[bar]+7),t,spb*3,.15,S.bus,{attack:.02});
    if(st===0||st===5){const o=tone('sine',120,t,.32,.55,S.bus);o.frequency.exponentialRampToValueAtTime(42,t+.14)}
    if(st===2||st===6)noise(t,.18,.22,S.bus,{f:1700,q:.8});
    noise(t,.05,st%2?.025:.045,S.bus,{type:'highpass',f:7000});
    if(Math.random()<.32)tone('triangle',midi(PENTA[Math.random()*6|0]),t,1.4,.07,S.bus,{detune:rand(-6,6)});
    S.next+=spb;S.step++}}
const sfx={
  click(){const ac=audio(),t=ac.currentTime;tone('square',1600,t,.03,.08,S.sfx);noise(t,.04,.2,S.sfx,{f:3000})},
  purr(d=2){const ac=audio(),t=ac.currentTime,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),am=ac.createOscillator(),amg=ac.createGain();
    o.type='sawtooth';o.frequency.value=26;f.type='lowpass';f.frequency.value=230;am.frequency.value=.9;amg.gain.value=.25;am.connect(amg).connect(g.gain);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.55,t+.2);g.gain.linearRampToValueAtTime(0,t+d);o.connect(f).connect(g).connect(S.sfx);o.start(t);am.start(t);o.stop(t+d+.1);am.stop(t+d+.1)},
  meow(){const ac=audio(),t=ac.currentTime,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';f.type='bandpass';f.frequency.value=1100;f.Q.value=3;
    o.frequency.setValueAtTime(480,t);o.frequency.linearRampToValueAtTime(820,t+.16);o.frequency.linearRampToValueAtTime(560,t+.55);f.frequency.linearRampToValueAtTime(1500,t+.2);f.frequency.linearRampToValueAtTime(900,t+.55);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.05);g.gain.linearRampToValueAtTime(0,t+.6);o.connect(f).connect(g).connect(S.sfx);o.start(t);o.stop(t+.65)},
  water(d=1.3){const ac=audio(),t=ac.currentTime;const{g}=noise(t,d,.25,S.sfx,{f:2600,q:1.2});for(let k=0;k<d/.035;k++)g.gain.setValueAtTime(rand(.05,.28),t+k*.035);g.gain.linearRampToValueAtTime(0,t+d)},
  sip(){const ac=audio(),t=ac.currentTime;const{fl}=noise(t,.4,.3,S.sfx,{f:400,q:4});fl.frequency.exponentialRampToValueAtTime(1300,t+.35)},
  chime(){const ac=audio(),t=ac.currentTime;[72,76,79,84,88].forEach((m,i)=>tone('sine',midi(m),t+i*.08,1.2,.12,S.sfx))},
  page(){const ac=audio(),t=ac.currentTime;noise(t,.2,.25,S.sfx,{type:'highpass',f:2500})},
  whoosh(){const ac=audio(),t=ac.currentTime;const{fl}=noise(t,.8,.25,S.sfx,{f:300,q:1.5});fl.frequency.exponentialRampToValueAtTime(1800,t+.7)},
  thunder(){if(!S.on)return;const ac=audio(),t=ac.currentTime+rand(.3,1.2);const{g}=noise(t,3.2,.9,S.amb,{type:'lowpass',f:160,q:.5,buf:S.brown});g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+3.2)},
  tick(){const ac=audio(),t=ac.currentTime;for(let i=0;i<10;i++)tone('square',2400,t+i*.09,.02,.04,S.sfx)}};
function toggleSound(){audio();S.on=!S.on;const t=S.ac.currentTime;S.music.gain.setTargetAtTime(S.on?.75:0,t,.4);S.amb.gain.setTargetAtTime(S.on?.9:0,t,.4);
  emit('sound',S.on);toast(S.on?'♪ lofi 88.1: now playing':'radio off');if(S.on)quest('radio')}

/* =====================================================================
   TIME + WEATHER
   ===================================================================== */
function setTime(t){if(t===state.time&&!gsap.isTweening(env))return;state.time=t;emit('time',t);
  const night=t==='night',target=night?23.2:6.6;let h=Math.floor(env.hour/24)*24+target;if(h<=env.hour+.5)h+=24;
  gsap.to(env,{tod:night?0:1,hour:h,duration:8,ease:'sine.inOut',overwrite:'auto'});
  toast(night?'🌇 the sun is setting…':'🌄 here comes the sunrise…');quest('time');sfx.tick()}
function setWeather(w){state.weather=w;emit('weather',w);
  gsap.to(env,{rain:w==='rain'?1:0,snow:w==='snow'?1:0,duration:4,ease:'sine.inOut',overwrite:'auto'})}
let nextFlash=5;
function lightning(){gsap.timeline().to(env,{flash:.55,duration:.06}).to(env,{flash:0,duration:.15}).to(env,{flash:.35,duration:.06}).to(env,{flash:0,duration:.8});sfx.thunder()}

/* =====================================================================
   ACTIONS
   ===================================================================== */
const weatherCycle=['clear','rain','snow'];
const actions={
  lamp(){state.lampOn=!state.lampOn;sfx.click();toast(state.lampOn?'💡 lamp on':'lamp off')},
  lantern(){state.lanternOn=!state.lanternOn;sfx.click();gsap.fromTo(lantern.rotation,{z:.15},{z:0,duration:1.6,ease:'elastic.out(1,.3)'})},
  clock(){setTime(state.time==='night'?'golden':'night')},
  window(){const w=weatherCycle[(weatherCycle.indexOf(state.weather)+1)%3];setWeather(w);quest('weather');toast({clear:'☀ the sky cleared up',rain:'🌧 a storm rolls in',snow:'❄ it started snowing'}[w])},
  radio(){toggleSound()},
  globe(){sfx.whoosh();gsap.to(ball.rotation,{y:ball.rotation.y+Math.PI*6,duration:2.4,ease:'power3.out'});toast(['🌍 somewhere new, someday','spin… stop… that\u2019s the next trip','the world is big and I want to build for it'][Math.random()*3|0])},
  fairy(){state.fairyMode=(state.fairyMode+1)%3;sfx.click();quest('fairy');toast(['✨ warm glow','🌈 rainbow mode','💫 twinkle chase'][state.fairyMode])},
  mug(){quest('sip');
    if(cocoaLevel<=0){sfx.water(.8);gsap.to(cocoa.position,{y:.19,duration:.9});cocoa.visible=true;marsh.forEach(m=>m.visible=true);cocoaLevel=1;return toast('☕ refilled. with extra marshmallows')}
    sfx.sip();cocoaLevel-=.34;const tl=gsap.timeline();tl.to(mug.position,{y:DY+.28,duration:.45,ease:'power2.out'}).to(mug.rotation,{x:.6,duration:.35},'<.15').to(mug.rotation,{x:0,duration:.35},'+=.35').to(mug.position,{y:DY,duration:.45,ease:'bounce.out'},'<');
    gsap.to(cocoa.position,{y:.04+.15*Math.max(0,cocoaLevel),duration:.6,delay:.6});if(cocoaLevel<=.4)marsh.forEach(m=>m.visible=false);
    if(cocoaLevel<=0){setTimeout(()=>cocoa.visible=false,1200);toast('all gone. click again to refill')}else toast(['mmm, cocoa','one more sip, then we ship','warm hands, warm heart'][Math.random()*3|0])},
  cat(){pets++;quest('pet');purrUntil=clock3.elapsedTime+2.6;sfx.purr(2.4);
    eyesOpen.forEach(e=>gsap.to(e.scale,{x:1,y:1,z:.6,duration:.3,ease:'back.out(2)'}));eyesClosed.forEach(e=>e.visible=false);
    const tl=gsap.timeline();tl.to(catHead.position,{y:.31,duration:.35,ease:'sine.out'}).to(catHead.rotation,{z:.28,x:-.15,duration:.3},'<').to(catHead.rotation,{z:-.22,duration:.45,yoyo:true,repeat:3,ease:'sine.inOut'})
      .to(catHead.rotation,{z:0,x:0,duration:.4}).to(catHead.position,{y:.27,duration:.5,ease:'sine.inOut'},'<');
    ears.forEach((e,i)=>gsap.fromTo(e.rotation,{x:0},{x:-.5,duration:.12,yoyo:true,repeat:3,delay:i*.08}));
    gsap.fromTo(catTail.rotation,{y:0},{y:.35,duration:.25,yoyo:true,repeat:7,ease:'sine.inOut'});
    clearTimeout(actions.cat.t);actions.cat.t=setTimeout(()=>{eyesOpen.forEach(e=>gsap.to(e.scale,{x:.001,y:.001,z:.001,duration:.3}));setTimeout(()=>eyesClosed.forEach(e=>e.visible=true),300)},3200);
    const hp=catHead.getWorldPosition(new THREE.Vector3());for(let i=0;i<5;i++)setTimeout(()=>floatSprite(heartTex,hp.clone().add(new THREE.Vector3(rand(-.1,.1),.15,rand(-.05,.05))),{size:rand(.08,.14)}),i*140);
    if(pets%5===0){setTimeout(sfx.meow,300);gsap.fromTo(catBody.scale,{x:1.3},{x:1.42,duration:.45,yoyo:true,repeat:1,ease:'sine.inOut'});toast('Mochi loves you now ♥')}
    else toast(['purrrrr…','Mochi leans into the scritches','*slow blink* (that\u2019s cat for I love you)','Mochi rolls over a little',`pets today: ${pets}`][(pets-1)%5])},
  plant(o){const p=o.userData.plant;if(p.busy)return;p.busy=true;quest('water');
    const wp=o.getWorldPosition(new THREE.Vector3()),top=p.hTop*o.scale.y;
    can.position.set(wp.x-.42,wp.y+top+.25,wp.z+.08);can.rotation.set(0,0,0);can.scale.setScalar(.001);can.visible=true;
    const tl=gsap.timeline({onComplete:()=>{can.visible=false;grow()}});
    tl.to(can.scale,{x:1,y:1,z:1,duration:.35,ease:'back.out(2)'}).to(can.rotation,{z:-.75,duration:.45,ease:'power2.inOut',onComplete:()=>{pouring=true;sfx.water()}})
      .to({},{duration:1.3,onComplete:()=>pouring=false}).to(can.rotation,{z:0,duration:.35}).to(can.scale,{x:.001,y:.001,z:.001,duration:.3,ease:'back.in(2)'});
    function grow(){p.level=Math.min(p.level+1,3);const s=1+p.level*.08;
      gsap.fromTo(p.grow.scale,{x:s*.92,y:s*.85,z:s*.92},{x:s,y:s,z:s,duration:1.4,ease:'elastic.out(1,.35)'});
      if(p.level===3&&!p.bloomed){p.bloomed=true;p.flowers.forEach((f,i)=>gsap.to(f.scale,{x:1,y:1,z:1,duration:.8,delay:.3+i*.25,ease:'back.out(3)'}));setTimeout(sfx.chime,300);quest('bloom');toast(`🌸 the ${p.name.toLowerCase()} bloomed!`)}
      else if(!p.bloomed)toast(`💧 ${p.name} watered (${p.level}/3), it\u2019s growing!`);else toast(`💧 ${p.name} is thriving`);
      p.busy=false}}};

/* =====================================================================
   INTERACTION + SECTION CAMERA MOVES
   ===================================================================== */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(9,9);
let hovered=null,down=null,busy=false;
function setHover(o){if(o===hovered)return;hovered=o;outline.selectedObjects=o&&o!==winHit?[o]:[];outline.enabled=outline.selectedObjects.length>0;
  emit('hover',o?{key:o.userData.key,title:o.userData.title,hint:o.userData.hint}:null);canvas.style.cursor=o?'pointer':''}
function pick(){ray.setFromCamera(ptr,camera);const h=ray.intersectObjects(items,true)[0];let o=h&&h.object;while(o&&!o.userData.key)o=o.parent;setHover(o||null)}
canvas.addEventListener('pointermove',e=>{ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);if(!down&&!busy&&!openKey)pick()});
canvas.addEventListener('pointerleave',()=>setHover(null));
let lastTouch=0;canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};lastTouch=performance.now()});
canvas.addEventListener('wheel',()=>lastTouch=performance.now(),{passive:true});
canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||busy)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)return;
  if(openKey){emit('dismiss');return}ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);pick();if(hovered){const u=hovered.userData;u.action?actions[u.action](hovered):emit('select',u.key)}});

const before={pos:new THREE.Vector3(),target:new THREE.Vector3()};
function flyTo(pos,target,dur,done){busy=true;controls.enabled=false;gsap.killTweensOf(camera.position);gsap.killTweensOf(controls.target);
  gsap.to(camera.position,{x:pos.x,y:pos.y,z:pos.z,duration:dur,ease:'power3.inOut'});
  gsap.to(controls.target,{x:target.x,y:target.y,z:target.z,duration:dur,ease:'power3.inOut',onComplete:()=>{busy=false;done&&done()}})}
const intro={
  projects(){gsap.fromTo(screenMat.color,{r:2.2,g:2.2,b:2.2},{r:.8,g:.8,b:.8,duration:.8})},
  skills(){pages.forEach((p,i)=>{p.visible=true;p.rotation.z=0;gsap.to(p.rotation,{z:Math.PI,duration:.7,delay:.5+i*.35,ease:'power2.inOut',onStart:sfx.page,onComplete:()=>p.visible=false})})},
  contact(){gsap.to(flapPivot.rotation,{x:-2.6,duration:.6,delay:.5,ease:'power2.out'});gsap.to(paper.position,{y:.2,z:-.05,duration:.7,delay:.9,ease:'back.out(1.6)'});gsap.to(paper.rotation,{x:-1.1,duration:.7,delay:.9})},
  journey(){gsap.to(storyBook.position,{z:.16,duration:.6,delay:.6,ease:'back.out(2)'})},
  about(){gsap.fromTo(board.rotation,{z:.02},{z:0,duration:1.2,ease:'elastic.out(1,.3)'})}};
const outro={contact(){gsap.to(flapPivot.rotation,{x:0,duration:.5,delay:.4});gsap.to(paper.position,{y:.009,z:0,duration:.5});gsap.to(paper.rotation,{x:-Math.PI/2,duration:.5})},journey(){gsap.to(storyBook.position,{z:.02,duration:.5})}};
focus=key=>{const o=items.find(i=>i.userData.key===key);if(!o||busy||openKey===key)return;setHover(null);
  if(!openKey){before.pos.copy(camera.position);before.target.copy(controls.target)}else outro[openKey]?.();
  const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()),off=new THREE.Vector3(...o.userData.view),pos=c.clone().add(off),target=c.clone();
  if(innerWidth>760){const right=new THREE.Vector3().subVectors(target,pos).cross(camera.up).normalize();const k=off.length()*.27;pos.add(right.clone().multiplyScalar(k));target.add(right.multiplyScalar(k))}else{pos.sub(target).multiplyScalar(1.75).add(target)}
  if(isMobile())gsap.to(view,{shift:.33,duration:1.7,ease:'power3.inOut',onUpdate:applyView});
  Object.assign(controls,{minDistance:.4,minPolarAngle:.1,maxPolarAngle:2.4,minAzimuthAngle:-Infinity,maxAzimuthAngle:Infinity});
  flyTo(pos,target,1.7);intro[key]?.();openKey=key};
const unfocus=()=>{if(!openKey)return;const k=openKey;openKey=null;outro[k]?.();gsap.to(view,{shift:0,duration:1.5,ease:'power3.inOut',onUpdate:applyView});flyTo(before.pos,before.target,1.5,()=>{controls.enabled=true;Object.assign(controls,LIMITS)})};

/* =====================================================================
   APPLY ENVIRONMENT EVERY FRAME
   ===================================================================== */
const C=h=>new THREE.Color(h),tmp=new THREE.Color(),tmp2=new THREE.Color();
const K={rainDay:C('#5E6475'),rainNight:C('#12141C'),snowDay:C('#C9C6D4'),snowNight:C('#2E3247'),
  sunGold:C('#FFB37A'),sunDusk:C('#FF7A5A'),moonBlue:C('#7F8FE0'),hemiDay:C('#FFD9B8'),hemiNight:C('#5563A8'),cool:C('#AFC3FF'),
  cloudNight:C('#2A2E52'),cloudDusk:C('#E59AA8'),cloudGold:C('#FFE1C8'),grey:C('#6B6E7E'),mistDay:C('#E8E6F0'),mistNight:C('#3A3F5A'),duskTint:C('#E0A0B0'),white:C('#FFFFFF')};
function lerp3(a,b,c,t,out){return t<.5?out.copy(a).lerp(b,t*2):out.copy(b).lerp(c,t*2-1)}
let lastClock='';
function applyEnv(t,dt){
  const tod=env.tod,wet=Math.max(env.rain,env.snow),over=Math.min(1,env.rain*.48+env.snow*.32),clear=1-wet;
  skyU.uTod.value=tod;skyU.uOver.value=over;skyU.uFlash.value=env.flash;skyU.uTime.value=t;
  tmp.copy(K.rainNight).lerp(K.rainDay,tod);tmp2.copy(K.snowNight).lerp(K.snowDay,tod);skyU.uOverCol.value.copy(tmp).lerp(tmp2,env.snow/(env.rain+env.snow+1e-4));
  // sun sinks / rises, moon rises / sets
  const sk=ss(.4,1,tod),sy=L(-3,5.4,sk),sxw=L(9.2,7,sk);sunCore.position.set(sxw,sy,-46);sunHalo.position.set(sxw,sy,-46.5);
  const sunA=ss(-2.5,1,sy)*(1-over*.55);sunCore.material.opacity=sunA;sunHalo.material.opacity=sunA*.45;
  sunCore.material.color.setRGB(7,L(2.6,5,sk),L(1.2,3,sk));
  const mk=ss(.6,0,tod),my=L(-3,7.2,mk),mx=L(-11,-8.2,mk);moon.position.set(mx,my,-46);const moonA=ss(.3,2,my)*(1-over*.55);moon.material.opacity=moonA;
  skyU.uSun.value.set((sxw+SKY.w/2)/SKY.w,(sy-(SKY.y-SKY.h/2))/SKY.h);skyU.uSunA.value=sunA*(.6+.6*(1-sk));
  skyU.uMoon.value.set((mx+SKY.w/2)/SKY.w,(my-(SKY.y-SKY.h/2))/SKY.h);skyU.uMoonA.value=moonA;
  if(sunA>moonA){glint.position.set(sxw*.87,-1.7,-39.6);glint.material.color.setRGB(2.4,1.3,.7);glint.material.opacity=sunA*.8}else{glint.position.set(mx*.87,-1.7,-39.6);glint.material.color.setRGB(1.1,1.2,1.6);glint.material.opacity=moonA*.6}
  // painted layers
  const nightK=1-ss(.15,.7,tod);rangeNight.opacity=nightK;treesNight.opacity=nightK;
  tmp.copy(K.duskTint).lerp(K.white,ss(.5,1,tod)).multiplyScalar(.85*(1-over*.45));rangeDay.color.copy(tmp);treesDay.color.copy(tmp);
  rangeNight.color.setScalar(.9*(1-over*.4));treesNight.color.setScalar(1-over*.3);
  lerp3(K.cloudNight,K.cloudDusk,K.cloudGold,tod,cloudMat.color).lerp(K.grey,over);cloudMat.opacity=.12+.14*tod*clear+over*.6;cloudTex.offset.x+=dt*(.003+env.rain*.012);
  mistMat.opacity=env.rain*.22+env.snow*.28;mistMat.color.copy(K.mistNight).lerp(K.mistDay,tod);
  // birds + shooting stars
  birdMat.opacity=clear*ss(.75,1,tod)*.85;
  if(birdMat.opacity>.01){birdData.forEach((b,i)=>{const fl=flocks[b.flock];const x=fl.x+b.ox,y=fl.y+b.oy,wing=Math.sin(t*9+b.ph)*.12,k=i*12,s=.22;
    birdPos.set([x-s,y+wing,-30, x,y,-30, x,y,-30, x+s,y+wing,-30],k)});birdGeo.attributes.position.needsUpdate=true;flocks.forEach(f=>{f.x+=dt*f.s;if(f.x>40)f.x=-40})}
  if(clear>.95&&tod<.2&&t>nextShoot){nextShoot=t+rand(5,10);const x0=rand(-20,10),y0=rand(10,18);shoot.position.set(x0,y0,-45);shoot.rotation.z=-.35;
    gsap.fromTo(shoot.position,{x:x0,y:y0},{x:x0+12,y:y0-4,duration:.9,ease:'power1.in'});gsap.fromTo(shoot.material,{opacity:0},{opacity:1,duration:.15,yoyo:true,repeat:1,repeatDelay:.5})}
  // lightning during storms
  if(env.rain>.8&&t>nextFlash){nextFlash=t+rand(10,20);lightning()}
  // room light
  sunL.intensity=(3.4*ss(.45,1,tod)+.55*(1-tod))*(1-over*.5)+env.flash*4;
  lerp3(K.moonBlue,K.sunDusk,K.sunGold,tod,sunL.color);
  hemi.intensity=(.42+.2*tod)*(1-over*.15)+env.flash*2;hemi.color.copy(K.hemiNight).lerp(K.hemiDay,tod).lerp(K.cool,env.rain*.35+env.snow*.3);
  const n=1-tod;lampLight.intensity=state.lampOn?2.8+3.6*n:0;bulbMat.color.setRGB(state.lampOn?4:.3,state.lampOn?3:.25,state.lampOn?1.8:.2);
  flLight.intensity=2.4+3.2*n;fairyLight.intensity=.5+2.6*n;shelfLight.intensity=1+1.8*n;monLight.intensity=.6+.8*n;
  lanternLight.intensity=state.lanternOn?.6+1.8*n:0;lanternMat.emissiveIntensity=state.lanternOn?.8+.8*n:.02;
  renderer.toneMappingExposure=1.05+.12*n;
  // weather visuals
  rainMat.opacity=env.rain*.32;snowMat.opacity=env.snow*.8;rainGlassMat.opacity=env.rain*.7;frostMat.opacity=env.snow*.55;
  env.snowAcc=Math.min(1,Math.max(0,env.snowAcc+(env.snow>.5?dt*.06:-dt*.15)));const sa=Math.max(.001,env.snowAcc);
  sillSnow.scale.set(1,1,1);sillSnow.scale.x=sa;sillSnow.visible=sa>.01;transomSnow.scale.x=sa;transomSnow.visible=sa>.01;sillSnow.position.y=1.03+.06*sa;
  dustMat.opacity=(.12+.4*ss(.6,1,tod))*clear;
  // ambience
  if(S.ac){S.rainG.gain.value=env.rain*.55;S.patterG.gain.value=env.rain*.05;S.windG.gain.value=env.snow*.12+env.rain*.04}
  // clock + label
  const hm=((env.hour%24)+24)%24,hh=Math.floor(hm),mm=Math.floor((hm-hh)*60);
  hourHand.rotation.z=-(hm/12)*Math.PI*2;minHand.rotation.z=-((hm%1))*Math.PI*2;
  const str=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
  if(str+state.weather!==lastClock){lastClock=str+state.weather;
    const phase=tod>.04&&tod<.96?(state.time==='night'?'sunset':'sunrise'):tod>=.96?(hm<12?'golden morning':'golden hour'):'late night';
    emit('clock',str,{clear:'clear skies',rain:'storm outside',snow:'snowing outside'}[state.weather]+' · '+phase)}
}

/* =====================================================================
   INTRO + LOOP
   ===================================================================== */
const hv=homeView();camera.position.set(hv.pos.x-1.5,hv.pos.y+.7,hv.pos.z+3.4);controls.target.copy(hv.target);
controls.maxDistance=14;controls.update();applyEnv(0,0);composer.render();
emit('ready');
gsap.to(camera.position,{...hv.pos,duration:3.2,ease:'power3.out',delay:.3,onComplete:()=>controls.maxDistance=LIMITS.maxDistance});

const clock3=new THREE.Clock(),tmpV=new THREE.Vector3();
let notesT=0;
/* adaptive resolution: if frames get slow, render fewer pixels */
/* quality guard. Never renders below the screen's native sharpness (PRMIN). If frames are slow it first
   updates shadows less often and drops the post-processing anti-aliasing, and only then lowers extra resolution. */
const PRMAX=Math.min(devicePixelRatio,2),PRMIN=Math.min(devicePixelRatio,1.25);
const Q={pr:Math.min(devicePixelRatio,1.5),frames:0,t0:performance.now(),warm:performance.now()+5000,slow:0,fast:0,level:0,frame:0};
function setPR(p){Q.pr=p;renderer.setPixelRatio(p);composer.setPixelRatio(p);resize()}setPR(Q.pr);
function watchFPS(){Q.frames++;const now=performance.now();if(now-Q.t0<1500)return;const fps=Q.frames*1000/(now-Q.t0);Q.frames=0;Q.t0=now;
  if(document.hidden||now<Q.warm)return;           // ignore the loading / shader-compile hiccup
  if(fps<40){Q.slow++;Q.fast=0}else if(fps>57){Q.fast++;Q.slow=0}else{Q.slow=Q.fast=0}
  if(Q.slow>=2){Q.slow=0;
    if(Q.level===0){Q.level=1;renderer.shadowMap.autoUpdate=false}                       // shadows every 3rd frame
    else if(Q.pr>PRMIN)setPR(Math.max(PRMIN,Q.pr-.25))}
  else if(Q.fast>=3){Q.fast=0;if(Q.pr<PRMAX)setPR(Math.min(PRMAX,Q.pr+.25))}}
const sph=new THREE.Spherical(),swayV=new THREE.Vector3();let swayT=0;
/* on narrow screens the room is wider than the view, so the camera drifts gently left↔right until you touch it */
function idleSway(dt){if(!portrait()||openKey||busy||!controls.enabled||performance.now()-lastTouch<4000)return;swayT+=dt;
  swayV.subVectors(camera.position,controls.target);sph.setFromVector3(swayV);sph.theta=L(sph.theta,.5*Math.sin(swayT*.2),.015);
  camera.position.copy(controls.target).add(swayV.setFromSpherical(sph))}
renderer.setAnimationLoop(()=>{const dt=Math.min(clock3.getDelta(),.05),t=clock3.elapsedTime;idleSway(dt);controls.update();applyEnv(t,dt);watchFPS();
  if(env.rain>.01){for(let i=0;i<RAIN;i++){const k=i*6;let y=rainPos[k+1]-rainSpd[i]*dt,x=rainPos[k]+rainSpd[i]*dt*.15;if(y<-4){y=15;x=rand(-22,22)}rainPos[k]=x;rainPos[k+1]=y;rainPos[k+3]=x+.1;rainPos[k+4]=y-.6}rainGeo.attributes.position.needsUpdate=true;updateGlass(dt)}
  if(env.snow>.01){const gust=Math.sin(t*.4)*.5+.2;for(let i=0;i<SNOW;i++){const k=i*3;snowPos[k+1]-=dt*(.4+(snowSeed[i]%1)*.5);snowPos[k]+=(Math.sin(t*.8+snowSeed[i])*.3+gust)*dt;if(snowPos[k+1]<-4){snowPos[k+1]=15;snowPos[k]=rand(-22,22)}}snowGeo.attributes.position.needsUpdate=true}
  for(let i=0;i<DUST;i++){const k=i*3;dustPos[k]+=Math.sin(t*.3+i)*dt*.04;dustPos[k+1]+=Math.cos(t*.2+i*1.7)*dt*.03}dustGeo.attributes.position.needsUpdate=true;
  steam.forEach((s,i)=>{const p=(t*.35+i/4)%1;s.position.set(Math.sin(p*5+i)*.03,.24+p*.4,0);s.scale.setScalar(.05+p*.12);s.material.opacity=cocoaLevel>0?.35*Math.sin(p*Math.PI):0});
  fairy.forEach((f,i)=>{let r,g,b;if(state.fairyMode===0){const v=.75+.25*Math.sin(t*2+i*1.3);r=3*v;g=2.2*v;b=1.2*v}
    else if(state.fairyMode===1){tmp.setHSL((i*.07+t*.12)%1,.9,.6);r=tmp.r*3.2;g=tmp.g*3.2;b=tmp.b*3.2}
    else{const v=Math.pow(.5+.5*Math.sin(i*.9-t*7),6)*3+.15;r=3*v;g=2.4*v;b=1.6*v}f.material.color.setRGB(r,g,b)});
  // cat: breathing + purr vibration
  catBody.scale.y=.8+Math.sin(t*1.6)*.025+(t<purrUntil?Math.sin(t*70)*.008:0);catHead.position.y+= (t<purrUntil?Math.sin(t*70)*.0006:0);
  flames.forEach((f,i)=>{const k=.85+.15*Math.sin(t*11+i*2)*Math.sin(t*7.3+i);f.scale.set(.05*k,.09*k,1)});candleLight.intensity=(.7+.15*Math.sin(t*9)*Math.sin(t*5.7))*(.5+.8*(1-env.tod));
  // radio: speaker pulse + floating notes when music is on
  if(S.on){speaker.scale.setScalar(1+Math.max(0,Math.sin(t*Math.PI*2.4))*.06);dial.material.color.setRGB(2,1.5,.8);if(t>notesT){notesT=t+.7;floatSprite(noteTexs[Math.random()*2|0],radio.localToWorld(tmpV.set(-.1,.4,.1)),{size:.12,life:2.2,vy:.25})}}
  else dial.material.color.setRGB(.6,.5,.3);
  // floating hearts / notes
  for(let i=floaters.length-1;i>=0;i--){const f=floaters[i];f.age+=dt;f.s.position.y+=f.vy*dt;f.s.position.x+=f.drift*dt;f.s.material.opacity=Math.sin(Math.min(1,f.age/f.life)*Math.PI);
    if(f.age>f.life){scene.remove(f.s);f.s.material.dispose();floaters.splice(i,1)}}
  // watering-can droplets
  if(pouring){for(let k=0;k<2;k++){const d=drops.find(d=>d.userData.life<=0);if(d){canTip.getWorldPosition(d.position);d.userData.v.set(rand(.2,.5),rand(-.2,.1),rand(-.1,.1));d.userData.life=.9}}}
  drops.forEach(d=>{if(d.userData.life>0){d.userData.life-=dt;d.userData.v.y-=9.8*dt;d.position.addScaledVector(d.userData.v,dt);if(d.userData.life<=0)d.position.y=-99}});
  if(!renderer.shadowMap.autoUpdate&&(Q.frame++%3===0))renderer.shadowMap.needsUpdate=true;
  composer.render()});

if(import.meta.env.DEV)window.__room={renderer,composer,bloom,outline,sunL,Q,setPR,scene,camera};
function dispose(){disposed=true;renderer.setAnimationLoop(null);cleanups.forEach(f=>f());controls.dispose();composer.dispose();renderer.dispose();
  scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{if(x.map)x.map.dispose();x.dispose()})});
  if(S.timer)clearInterval(S.timer);if(S.ac)S.ac.close()}

return{
  focus:key=>focus(key),
  unfocus:()=>unfocus(),
  setTime:t=>setTime(t),
  setWeather:w=>{setWeather(w);quest('weather')},
  cycleTime:()=>actions.clock(),
  cycleWeather:()=>actions.window(),
  toggleSound:()=>toggleSound(),
  dispose,
};
}
