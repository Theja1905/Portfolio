/* The 3D study room: a procedural Three.js scene (no external models or textures).
   React owns the page and the panels; this module owns the canvas and reports back
   through the `on` callbacks (select, dismiss, hover, toast, quest, clock, time, weather, sound, ready). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import gsap from 'gsap';
import { projects, roomText, travels } from '../data/content';
import globeMapUrl from '../assets/images/globe-map.webp';
import globeMap8kUrl from '../assets/images/globe-map-8k.webp';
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
const fine=matchMedia('(pointer: fine)').matches; // mouse / trackpad (gets smooth wheel zoom + parallax)
const LIMITS={minDistance:2.6,maxDistance:8.9,minPolarAngle:1.24,maxPolarAngle:1.72,minAzimuthAngle:-.55,maxAzimuthAngle:.55};
Object.assign(controls,{enableDamping:true,dampingFactor:.05,enablePan:false,rotateSpeed:.36,zoomSpeed:.5,enableZoom:!fine},LIMITS);
function homeView(){const a=innerWidth/innerHeight;const p=new THREE.Vector3(.15,2.5,6.0),t=new THREE.Vector3(.1,1.95,-1.6);
  if(a<1){p.set(.15,2.55,7.1);t.set(.1,1.85,-1.6)}else if(a<1.35){p.set(.15,2.55,6.2)}return{pos:p,target:t}}

/* the frame normally renders straight to the screen (native MSAA); the composer only runs while something is hovered, for the outline */
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:devicePixelRatio>=1.75?2:4}));
composer.addPass(new RenderPass(scene,camera));
const outline=new OutlinePass(new THREE.Vector2(innerWidth,innerHeight),scene,camera);
Object.assign(outline,{edgeStrength:2.3,edgeGlow:1,edgeThickness:1.8,pulsePeriod:3.4});
outline.visibleEdgeColor.set('#FFD9A0');outline.hiddenEdgeColor.set('#000000');composer.addPass(outline);outline.enabled=false;
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.32,.55,1.05);composer.addPass(bloom);   // only HDR-bright bits (flames, bulbs, lamps) glow
composer.addPass(new OutputPass());
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches; // calmer motion for visitors who ask for it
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
const env={tod:saved.time==='night'?0:1,hour:saved.time==='night'?23.2:18.6,rain:saved.weather==='rain'?1:0,snow:saved.weather==='snow'?1:0,cloudR:saved.weather==='rain'?1:0,cloudS:saved.weather==='snow'?1:0,flash:0,snowAcc:saved.weather==='snow'?.6:0};
/* weather is staged: clouds (cloudR / cloudS) roll in before the rain or snow starts, and the precipitation stops before the sky clears */
const state={time:saved.time,weather:saved.weather,lampOn:true,lanternOn:true,fairyMode:0};

/* =====================================================================
   SKY  (shader: gradient that walks night → dusk → golden, stars, sun & moon glow, overcast, lightning)
   ===================================================================== */
const SKY={w:120,h:60,y:5,z:-48};
const cols=a=>a.map(h=>new THREE.Color(h));
const skyU={uTod:{value:1},uOver:{value:0},uOverCol:{value:new THREE.Color()},uFlash:{value:0},uTime:{value:0},uHz:{value:(1.06-(SKY.y-SKY.h/2))/SKY.h},
  uSun:{value:new THREE.Vector2()},uSunA:{value:1},uMoon:{value:new THREE.Vector2()},uMoonA:{value:0},uStar:{value:1},
  uTop:{value:cols(['#040820','#1A1440','#22306A'])},uUp:{value:cols(['#11184C','#45306E','#6A5FA6'])},
  uLow:{value:cols(['#33296A','#A8507E','#E08A78'])},uHor:{value:cols(['#6E4486','#F2865E','#FFD38A'])}};
const skyMat=new THREE.ShaderMaterial({uniforms:skyU,depthWrite:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;uniform float uTod,uOver,uFlash,uTime,uHz,uSunA,uMoonA,uStar;uniform vec3 uOverCol;uniform vec2 uSun,uMoon;
  uniform vec3 uTop[3];uniform vec3 uUp[3];uniform vec3 uLow[3];uniform vec3 uHor[3];
  vec3 pal(vec3 a,vec3 b,vec3 c,float t){return t<.5?mix(a,b,t*2.):mix(b,c,t*2.-1.);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.3);a*=.5;}return s;}
  float stars(vec2 g,float dens,float rad,float seed){vec2 id=floor(g);float h=hash(id+seed);if(h<1.-dens)return 0.;
    vec2 o=vec2(hash(id+seed+3.1),hash(id+seed+7.7))*.5+.25;float d=length(fract(g)-o);
    float tw=.65+.35*sin(uTime*(1.1+h*2.6)+h*80.);return smoothstep(rad,rad*.25,d)*tw;}
  void main(){float y=vUv.y;bool water=y<uHz;float yy=water?(uHz-y)/uHz*.8:min(1.,(y-uHz)/(1.-uHz)*2.4);
    vec3 top=pal(uTop[0],uTop[1],uTop[2],uTod),up=pal(uUp[0],uUp[1],uUp[2],uTod),lo=pal(uLow[0],uLow[1],uLow[2],uTod),hz=pal(uHor[0],uHor[1],uHor[2],uTod);
    vec3 c=yy<.22?mix(hz,lo,yy/.22):yy<.55?mix(lo,up,(yy-.22)/.33):mix(up,top,(yy-.55)/.45);
    vec2 asp=vec2(2.,1.);vec2 sp=vec2(uSun.x,water?2.*uHz-uSun.y:uSun.y);float ds=length((vUv-sp)*asp);
    c+=vec3(1.,.66,.38)*uSunA*(exp(-ds*7.)*1.1+exp(-ds*2.)*.35);
    vec2 mp=vec2(uMoon.x,water?2.*uHz-uMoon.y:uMoon.y);float dm=length((vUv-mp)*asp);c+=vec3(.55,.6,1.)*uMoonA*(exp(-dm*5.)*.4+exp(-dm*16.)*.3);
    float nk=max(0.,1.-uTod*1.6)*(1.-uOver)*uStar;
    if(!water&&nk>0.){
      vec2 w=vec2((vUv.x-.5)*120.,(y-uHz)*60.);   /* world units; y=0 is the horizon */
      float bd=dot(w-vec2(1.5,6.5),normalize(vec2(1.,-.55)));
      float band=exp(-bd*bd/10.);
      float dust=fbm(w*.3+vec2(3.,uTime*.01));
      float lane=smoothstep(.5,.72,fbm(w*.7+11.));
      vec3 mw=mix(vec3(.42,.36,.85),vec3(1.,.68,.86),dust)*band*(.16+.62*dust*dust)*(1.-lane*.7);
      float st=stars(vUv*vec2(1400.,700.),.007,.4,0.)+stars(vUv*vec2(480.,240.),.012,.22,9.)*1.6+stars(vUv*vec2(2000.,1000.),.09*band,.44,21.)*.7;
      float ax=w.x*.33+fbm(vec2(w.x*.07,uTime*.025))*4.;
      float cur=pow(.5+.5*sin(ax+uTime*.1),3.)*(.35+.65*fbm(vec2(w.x*.8,w.y*.12+uTime*.08)));
      float av=smoothstep(4.5,7.,w.y)*(1.-smoothstep(7.,15.,w.y));
      vec3 aur=mix(vec3(.25,1.,.72),vec3(.72,.38,1.),smoothstep(6.,12.,w.y))*cur*av;
      c+=(mw*.6+st*vec3(1.,.95,.88)*1.6+aur*.3)*nk*smoothstep(0.,2.5,w.y);}
    c=mix(c,uOverCol,uOver);c+=uFlash*vec3(.75,.8,1.);
    if(water)c*=.55;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const sky=new THREE.Mesh(new THREE.PlaneGeometry(SKY.w,SKY.h),skyMat);sky.position.set(0,SKY.y,SKY.z);scene.add(sky);

/* sun + moon (they really sink behind the painted mountains) */
const sunCore=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:new THREE.Color(7,5,3),transparent:true,depthWrite:false}));sunCore.scale.setScalar(3.4);scene.add(sunCore);
const sunHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:new THREE.Color(1.6,.85,.45),transparent:true,depthWrite:false}));sunHalo.scale.setScalar(16);scene.add(sunHalo);
const moonTex=tex(cnv(512,512,g=>{const c=256,r=88;
  const hg=g.createRadialGradient(c,c,r*.9,c,c,256);hg.addColorStop(0,'rgba(220,226,255,.32)');hg.addColorStop(.45,'rgba(200,210,255,.07)');hg.addColorStop(1,'rgba(200,210,255,0)');g.fillStyle=hg;g.fillRect(0,0,512,512);
  const dg=g.createRadialGradient(c-r*.3,c-r*.3,r*.1,c,c,r);dg.addColorStop(0,'#FFFDF4');dg.addColorStop(1,'#DAD6EE');g.fillStyle=dg;g.beginPath();g.arc(c,c,r,0,7);g.fill();
  g.save();g.beginPath();g.arc(c,c,r,0,7);g.clip();g.filter='blur(7px)';g.fillStyle='rgba(150,150,195,.34)';
  [[-30,-20,34,24],[20,-34,22,16],[28,18,30,22],[-18,30,20,14],[-48,10,14,20]].forEach(([x,y,a,b])=>{g.beginPath();g.ellipse(c+x,c+y,a,b,.4,0,7);g.fill()});
  g.filter='none';const R=rng(31);for(let i=0;i<24;i++){const x=c+(R()-.5)*r*1.6,y=c+(R()-.5)*r*1.6,s=2+R()*6;g.strokeStyle='rgba(140,140,185,.3)';g.lineWidth=1.5;g.beginPath();g.arc(x,y,s,0,7);g.stroke()}
  g.restore()}));
const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex,color:new THREE.Color(1.35,1.35,1.45),transparent:true,depthWrite:false}));moon.scale.setScalar(5.6);scene.add(moon);

/* resolution for the painted backdrop: sharp on big screens, lighter on phones */
const VR=(Math.min(innerWidth,innerHeight)<=760||renderer.capabilities.maxTextureSize<4096)?1:2;

/* clouds: procedural shader layers. Billowy cumulus with flat bases and self-shadowing lit from the sun or moon side,
   plus a thin high cirrus layer. Coverage and colours are driven by weather and time of day in applyEnv */
const CLOUD_GLSL=`varying vec2 vUv;uniform float uCov,uOp,uDrift,uTime,uSoft;uniform vec3 uLit,uShade,uRim;uniform vec2 uLight;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
  const mat2 RM=mat2(1.6,1.2,-1.2,1.6);
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=RM*p+vec2(3.7,1.9);a*=.5;}return s;}`;
const cloudVS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const mkCloudU=()=>({uCov:{value:.4},uOp:{value:1},uDrift:{value:0},uTime:{value:0},uSoft:{value:0},uLit:{value:new THREE.Color()},uShade:{value:new THREE.Color()},uRim:{value:new THREE.Color()},uLight:{value:new THREE.Vector2(0,1)}});
const cloudU=mkCloudU();
const cloudMat=new THREE.ShaderMaterial({uniforms:cloudU,transparent:true,depthWrite:false,vertexShader:cloudVS,fragmentShader:CLOUD_GLSL+`
  /* w: world units on the plane, y=0 is the plane centre */
  float dens(vec2 w){vec2 p=vec2(w.x+uDrift,w.y);
    float big=fbm(p*vec2(.075,.13)+vec2(5.,uTime*.004));
    float base=-2.2+(vn(vec2(p.x*.11,2.))-.5)*2.;float h=w.y-base;
    float top=2.2+big*big*12.*(.6+uCov*.6);
    float detail=fbm(p*vec2(.3,.42)+vec2(0.,uTime*.012));
    float d=big*.9+detail*.5-(.72-uCov*.33);
    float hb=h+(detail-.5)*uSoft*2.2;
    d*=smoothstep(-.2-uSoft*2.6,.6+uSoft*1.6,hb)*smoothstep(top+uSoft*8.,top*.3,h);
    d+=uSoft*smoothstep(-3.,3.5,hb)*(.15+detail*.35+big*.25);
    return clamp(d*4.,0.,1.);}
  void main(){vec2 w=(vUv-.5)*vec2(110.,20.)-vec2(0.,3.);float d=dens(w);if(d<.004)discard;
    vec2 L=normalize(uLight-w*vec2(1.,.4)+vec2(0.,.001));
    float occ=dens(w+L*.35)*.75+dens(w+L*.9)*.55;float lit=exp(-occ*2.1);
    float h=smoothstep(-2.4,4.,w.y);lit=mix(lit,lit*(.6+.4*h),.6);lit=mix(lit,.55+.25*h,uSoft*.55);
    vec3 c=mix(uShade,uLit,lit);
    c+=uRim*pow(1.-d,2.)*lit*.9;
    float a=smoothstep(0.,.4+uSoft*.6,d)*uOp*smoothstep(0.,.06,vUv.y)*smoothstep(1.,.9,vUv.y);
    gl_FragColor=vec4(c,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(110,20),cloudMat);clouds.position.set(0,11.9,-47);scene.add(clouds);
const cloud2U=mkCloudU();
const cloud2Mat=new THREE.ShaderMaterial({uniforms:cloud2U,transparent:true,depthWrite:false,vertexShader:cloudVS,fragmentShader:CLOUD_GLSL+`
  void main(){vec2 w=(vUv-.5)*vec2(100.,8.);vec2 p=vec2(w.x+uDrift,w.y);
    float band=smoothstep(-3.6,-1.,w.y)*smoothstep(3.8,.5,w.y);
    float n=fbm(p*vec2(.03,.42)+vec2(0.,uTime*.006));float fib=fbm(vec2(p.x*.12+p.y*.6,p.y*1.6)+3.);
    float d=clamp((n*.9+fib*.35-(.86-uCov*.3))*2.4,0.,1.)*band;if(d<.004)discard;
    vec3 c=mix(uShade,uLit,.55+.45*smoothstep(-2.,2.,w.y)+fib*.2);
    gl_FragColor=vec4(c,d*uOp);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const clouds2=new THREE.Mesh(new THREE.PlaneGeometry(100,8),cloud2Mat);clouds2.position.set(0,7.6,-46.8);scene.add(clouds2);

function paintTrees(night,snowy){const S=VR;return cnv(2048*S,1024*S,g=>{g.setTransform(S,0,0,S,0,0);const W=2048,H=1024,R=rng(4);
  /* a wildflower meadow along the bottom edge of the view */
  const top=x=>800-120*((x-1024)/1024)**2-10*Math.sin(x*.009)-6*Math.sin(x*.031);
  if(snowy){const sg=g.createLinearGradient(0,690,0,H);sg.addColorStop(0,'#F4F7FD');sg.addColorStop(.3,'#DCE3F1');sg.addColorStop(1,'#A9B4CF');g.fillStyle=sg;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=4)g.lineTo(x,top(x)+1);g.lineTo(W,H);g.closePath();g.fill();
    for(let i=0;i<500;i++){const x=R()*W,y=top(x)+4+R()*140;g.fillStyle=`rgba(${150+R()*40},${165+R()*40},${200+R()*30},.35)`;g.beginPath();g.ellipse(x,y,6+R()*20,1.5+R()*3,0,0,7);g.fill()}return}
  const mg=g.createLinearGradient(0,690,0,H);mg.addColorStop(0,night?'#1A2630':'#55603E');mg.addColorStop(.25,night?'#121B24':'#3C4A33');mg.addColorStop(1,night?'#080C14':'#202A22');
  g.fillStyle=mg;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=4)g.lineTo(x,top(x));g.lineTo(W,H);g.closePath();g.fill();
  for(let i=0;i<1400;i++){const x=R()*W,y=top(x)+R()*8;g.strokeStyle=night?`rgba(${40+R()*30},${70+R()*30},${70+R()*30},.8)`:`rgba(${90+R()*60},${110+R()*50},${60+R()*30},.85)`;g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*5,y-4-R()*11);g.stroke()}
  const flowers=night?['#B07AA8','#8A72C0','#D8D4E8','#9A6A90','#C49A70']:['#F49AC1','#E86A9A','#B07CE0','#8E6AD8','#FFF4E8','#FFB36B','#FF8A8A'];
  const fl=[];for(let i=0;i<900;i++){const x=R()*W,y=top(x)-2-R()*5+Math.pow(R(),2.2)*120;fl.push([x,y,1.1+R()*1.9,flowers[R()*flowers.length|0],R()<.12])}
  fl.sort((a,b)=>a[1]-b[1]).forEach(([x,y,r,c,spike])=>{g.strokeStyle=night?'rgba(30,50,50,.9)':'rgba(60,90,50,.9)';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+5+r*2);g.stroke();
    g.fillStyle=c;if(spike){for(let k=0;k<4;k++){g.beginPath();g.arc(x,y-k*2.2,r*.75*(1-k*.15),0,7);g.fill()}}else{g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle=night?'rgba(255,240,200,.35)':'rgba(255,240,170,.9)';g.beginPath();g.arc(x,y,r*.35,0,7);g.fill()}})})}
const layer=(c,w,h,x,y,z,o={})=>{const m=new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,...o});const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);mesh.position.set(x,y,z);scene.add(mesh);return m};
/* =====================================================================
   THE VALLEY: a real lit 3D landscape. Eroded ridges (domain-warped ridged noise), rock strata,
   alpine grass, snow on the flatter high ground, aerial haze; a lake that truly mirrors the valley,
   a pine forest and a small village with warm windows.
   ===================================================================== */
function makeNoise(seed){const R=rng(seed),perm=[...Array(256).keys()];for(let i=255;i>0;i--){const j=R()*(i+1)|0;[perm[i],perm[j]]=[perm[j],perm[i]]}
  const p=new Uint8Array(512);for(let i=0;i<512;i++)p[i]=perm[i&255];
  const fade=t=>t*t*t*(t*(t*6-15)+10),gr=(h,x,y)=>{switch(h&7){case 0:return x+y;case 1:return -x+y;case 2:return x-y;case 3:return -x-y;case 4:return x;case 5:return -x;case 6:return y;default:return -y}};
  return(x,y)=>{const fx=Math.floor(x),fy=Math.floor(y),X=fx&255,Y=fy&255;x-=fx;y-=fy;const u=fade(x),v=fade(y),a=p[X]+Y,b=p[X+1]+Y;
    return L(L(gr(p[a],x,y),gr(p[b],x-1,y),u),L(gr(p[a+1],x,y-1),gr(p[b+1],x-1,y-1),u),v)}}
const PN=makeNoise(11);
const fbm2=(x,z,o=5)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*PN(x*f,z*f);a*=.5;f*=2.03}return s};
const ridged=(x,z)=>{let s=0,a=.55,f=1,w=1;for(let i=0;i<7;i++){let n=1-Math.abs(PN(x*f+i*7.3,z*f-i*3.1));n*=n;n*=w;w=Math.min(1,Math.max(0,n*1.7));s+=n*a;a*=.5;f*=2.1}return s};
const WATER=-1;
function landH(x,z){
  const wx=x+fbm2(x*.05,z*.05,3)*6,wz=z+fbm2(x*.05+9,z*.05+4,3)*6;
  const e=Math.hypot(x/25,(z+25)/10.5),rise=ss(.92,1.7,e);
  const back=ss(-32,-44,z),side=ss(13,30,Math.abs(x))*ss(-20,-34,z);
  let A=1.6+back*6.2+side*5;A*=1-.6*back*Math.exp(-(((x-8)/4.5)**2));        // a low saddle where the sun sets
  let h=ridged(wx*.055,wz*.055)*A+fbm2(x*.12,z*.12,4)*1.1;
  h+=4.2*back*Math.exp(-(((x+3)/3.6)**2+((z+45)/3.6)**2))*(.75+.25*ridged(x*.2,z*.2)); // the big peak
  h+=4*Math.exp(-(((x-16)/4.2)**2+((z+41)/4)**2));
  h*=.45+.55*ss(-47,-44,z);
  return WATER-.3+rise*(h+.4)}
const landU={uL:{value:new THREE.Vector3(.8,.32,-.5).normalize()},uLC:{value:new THREE.Color(2,1.25,.8)},uAmbS:{value:new THREE.Color(.42,.36,.52)},uAmbG:{value:new THREE.Color(.2,.14,.14)},
  uHaze:{value:new THREE.Color(.9,.65,.66)},uFog:{value:.032},uSnow:{value:4.3},uWet:{value:0}};
function landMat(kind,mirror,base){return new THREE.ShaderMaterial({uniforms:{...landU,uTime:skyU.uTime,uMirror:{value:mirror?1:0},uBase:{value:new THREE.Color(base||'#ffffff')}},defines:{KIND:kind},
  vertexShader:`uniform float uMirror,uTime;varying vec3 vW;varying vec3 vN;varying vec3 vL;varying vec3 vC;
    void main(){mat4 im=mat4(1.);
    #ifdef USE_INSTANCING
      im=instanceMatrix;
    #endif
      vec4 lp=im*vec4(position,1.);vL=lp.xyz;vN=normalize(mat3(im)*normal);vC=vec3(1.);
    #ifdef USE_INSTANCING_COLOR
      vC=instanceColor;
    #endif
      vec4 w=modelMatrix*lp;
      if(uMirror>.5){float dz=${WATER.toFixed(2)}-w.y;w.y+=min(dz,1.)*(.05*sin(w.z*2.4+uTime*1.5)+.03*sin(w.z*5.3-w.x*.8+uTime*2.3));w.x+=min(dz,1.)*.045*sin(w.z*3.1+uTime*1.1);}
      vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 uL,uLC,uAmbS,uAmbG,uHaze,uBase;uniform float uFog,uSnow,uWet,uMirror;varying vec3 vW;varying vec3 vN;varying vec3 vL;varying vec3 vC;
    float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){
      if(uMirror>.5&&vW.y>${WATER.toFixed(2)})discard;
      vec3 n=normalize(vN),col;float sn=0.;
    #if KIND==0
      if(uMirror<.5&&vL.y<${(WATER-.02).toFixed(2)})discard;
      float d1=vn(vL*1.6)*.6+vn(vL*3.4+7.)*.4,d2=vn(vL*5.7)*.6+vn(vL*11.+3.)*.4,d3=vn(vL*17.);
      n=normalize(n+vec3(d1-.5,0.,d2-.5)*.45+vec3(d3-.5,0.,d1-.5)*.18);
      float slope=n.y;
      vec3 rock=mix(vec3(.27,.25,.29),vec3(.44,.39,.38),vn(vec3(vL.x*.3,vL.y*2.6,vL.z*.3)))*(.85+.3*d3);
      vec3 grass=mix(vec3(.12,.22,.12),vec3(.27,.34,.15),d1);
      float g=smoothstep(.48,.74,slope)*(1.-smoothstep(2.2,4.6,vL.y+d1*1.6));
      col=mix(rock,grass,g);
      col=mix(col,vec3(.36,.33,.28),smoothstep(${(WATER+.25).toFixed(2)},${(WATER+.02).toFixed(2)},vL.y)); /* pebbly shoreline */
      sn=smoothstep(uSnow-.45,uSnow+.45,vL.y+(d1-.5)*2.+(d2-.5)*.7)*smoothstep(.34,.6,slope);
      col=mix(col,vec3(.93,.94,.98),sn);
    #else
      col=uBase*vC*(.82+.36*hash(floor(vL*4.)));
    #endif
      col*=1.-uWet*.28;
      float nl=dot(n,uL),dif=max(nl,0.);
      vec3 amb=mix(uAmbG,uAmbS,n.y*.5+.5);
      vec3 c=col*(amb+uLC*dif)+col*uLC*.1*max(nl*.5+.5,0.);
      c+=sn*vec3(.05,.07,.16)*(1.-dif);                       /* snow in shadow turns blue */
      float dist=length(vW-cameraPosition),f=1.-exp(-max(dist-9.,0.)*uFog);
      f*=mix(1.,.55,smoothstep(0.,10.,vL.y));
      c=mix(c,uHaze,clamp(f,0.,1.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})}
const land=new THREE.Group(),landMirror=new THREE.Group();scene.add(land,landMirror);
landMirror.scale.y=-1;landMirror.position.y=2*WATER;   // the lake's reflection: the valley flipped about the water line
{const geo=new THREE.PlaneGeometry(94,33,VR>1?420:260,VR>1?150:96);geo.rotateX(-Math.PI/2);geo.translate(0,0,-30.5);
  const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,landH(pos.getX(i),pos.getZ(i)));geo.computeVertexNormals();
  land.add(new THREE.Mesh(geo,landMat(0,false)));landMirror.add(new THREE.Mesh(geo,landMat(0,true)))}
/* pines on the gentle lower slopes */
{const cone=new THREE.LatheGeometry([[0,0],[.19,.06],[.07,.24],[.15,.26],[.05,.45],[.11,.47],[.03,.62],[0,.7]].map(([x,y])=>new THREE.Vector2(x,y)),6);const R=rng(29),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),ps=new THREE.Vector3(),c=new THREE.Color();
  const N=VR>1?7000:3000,trees=new THREE.InstancedMesh(cone,landMat(1,false,'#26452F'),N);let n=0;
  for(let k=0;k<N*4&&n<N;k++){const x=-44+R()*88,z=-15-R()*30,h=landH(x,z);if(h<WATER+.05||h>3.6+R()*1.2)continue;
    const gx=landH(x+.25,z)-landH(x-.25,z),gz=landH(x,z+.25)-landH(x,z-.25);if(Math.hypot(gx,gz)>.8+R()*.3)continue;
    const s=.55+R()*.55;ps.set(x,h-.03,z);sc.set(s,s*(.85+R()*.6),s);m4.compose(ps,q,sc);trees.setMatrixAt(n,m4);trees.setColorAt(n,c.setHSL(.4+R()*.06,.35+R()*.2,.75+R()*.3));n++}
  trees.count=n;trees.instanceMatrix.needsUpdate=true;trees.instanceColor.needsUpdate=true;land.add(trees);
  const lo=new THREE.LatheGeometry([[0,0],[.17,.08],[.09,.42],[0,.7]].map(([x,y])=>new THREE.Vector2(x,y)),4),tm=new THREE.InstancedMesh(lo,landMat(1,true,'#26452F'),n);tm.instanceMatrix.copy(trees.instanceMatrix);tm.instanceColor=trees.instanceColor;tm.count=n;landMirror.add(tm)}
/* a little village on the right-hand shore: houses, a church spire, lit windows */
const villageLights=[];
{const box=new THREE.BoxGeometry(1,1,1);box.translate(0,.5,0);const roof=new THREE.ConeGeometry(.75,.55,4);roof.rotateY(Math.PI/4);roof.translate(0,.27,0);
  const R=rng(41),walls=[],roofs=[];
  for(let k=0;k<400&&walls.length<16;k++){const x=6+R()*6,z=-26.5-R()*5,h=landH(x,z);if(h<WATER+.08||h>.9)continue;if(walls.some(w=>Math.hypot(w[0]-x,w[2]-z)<.42))continue;
    const sx=.22+R()*.12,sy=.15+R()*.08,sz=.18+R()*.08;walls.push([x,h,z,sx,sy,sz]);villageLights.push([x+(R()-.5)*sx*.5,h+sy*.55,z+sz/2+.01])}
  walls.push([8.6,landH(8.6,-28.6),-28.6,.16,.55,.16]);villageLights.push([8.6,landH(8.6,-28.6)+.4,-28.51]);
  const mk=(geo,col,list,mirror)=>{const im=new THREE.InstancedMesh(geo,landMat(1,mirror,col),list.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion();
    list.forEach((w,i)=>im.setMatrixAt(i,m4.compose(new THREE.Vector3(w[0],w[1],w[2]),q,new THREE.Vector3(w[3],w[4],w[5]))));im.instanceMatrix.needsUpdate=true;return im};
  walls.forEach(w=>roofs.push([w[0],w[1]+w[4],w[2],w[3]*1.15,w[4]>.4?.9:.7,w[5]*1.15]));
  land.add(mk(box,'#D9C9B0',walls,false),mk(roof,'#6B3A34',roofs,false));landMirror.add(mk(box,'#D9C9B0',walls,true),mk(roof,'#6B3A34',roofs,true))}
const vlGeo=new THREE.BufferGeometry();vlGeo.setAttribute('position',new THREE.Float32BufferAttribute(villageLights.flat(),3));
const vlMat=new THREE.PointsMaterial({map:softDot,size:.16,color:new THREE.Color(1.6,1.05,.5),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
land.add(new THREE.Points(vlGeo,vlMat));
const vlMirMat=vlMat.clone();landMirror.add(new THREE.Points(vlGeo,vlMirMat));
/* the water: transparent over the mirrored valley; fresnel, wind ripples and a glitter path toward the sun / moon */
const lakeU={uTime:skyU.uTime,uL:landU.uL,uLC:landU.uLC,uHaze:landU.uHaze,uFog:landU.uFog,uDeep:{value:new THREE.Color(.08,.07,.14)},uSkyR:{value:new THREE.Color(.6,.45,.55)},uRain:{value:0}};
const lakeMat=new THREE.ShaderMaterial({uniforms:lakeU,transparent:true,depthWrite:false,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uTime,uFog,uRain;uniform vec3 uL,uLC,uHaze,uDeep,uSkyR;varying vec3 vW;
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vW.xz;float k=1.3+uRain*1.5;float T=uTime*1.6;
      float dx=k*(.035*sin(p.x*1.1+p.y*.3+T*.5)+.022*sin(p.x*3.7-p.y*1.9+T*1.1)+.012*sin(p.x*9.+p.y*5.+T*2.));
      float dz=k*(.05*cos(p.y*1.7+p.x*.4+T*.6)+.03*cos(p.y*4.3+p.x*2.2-T*.9)+.016*cos(p.y*11.-p.x*4.+T*1.8));
      vec3 N=normalize(vec3(dx,1.,dz)),V=normalize(cameraPosition-vW);
      float fr=.2+.8*pow(1.-max(dot(V,N),0.),4.);
      vec3 R=reflect(-V,N);float rl=max(dot(R,uL),0.);
      float sp=pow(rl,260.)*5.+pow(rl,40.)*.18;
      vec3 c=mix(uDeep,uSkyR,fr*.55);float a=.7-fr*.52;
      float pat=smoothstep(.45,.85,n2(p*.22+vec2(uTime*.05,uTime*.018)));            /* wind patches drifting across */
      float lin=pow(.5+.5*sin(p.y*6.5+n2(p*.5+uTime*.08)*7.-uTime*1.3),14.)*(.4+.6*n2(p*.35-uTime*.03)); /* ripple lines rolling in */
      c+=uSkyR*(lin*.22+pat*.08);a=clamp(a+lin*.1+pat*.06,0.,1.);
      float dist=length(vW-cameraPosition),f=1.-exp(-max(dist-9.,0.)*uFog);c=mix(c,uHaze,f*.6);
      gl_FragColor=vec4(c+uLC*sp,clamp(a+sp*.6,0.,1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
{const lake=new THREE.Mesh(new THREE.PlaneGeometry(60,30),lakeMat);lake.rotation.x=-Math.PI/2;lake.position.set(0,WATER,-27);scene.add(lake)}
const C3=h=>new THREE.Color(h),LK={lcNight:C3('#3A4A8C'),lcDusk:C3('#E0705A'),lcGold:C3('#FFB27A'),asNight:C3('#161B3C'),asGold:C3('#55628E'),agNight:C3('#08080F'),agGold:C3('#382628'),deepNight:C3('#05070F'),deepGold:C3('#1C1428')};
const _h1=new THREE.Color(),_h2=new THREE.Color();
function updateLand(tod,over,nightK){const gold=ss(.4,1,tod),dim=1-over*.65;
  landU.uL.value.set(L(-.72,.82,gold),L(.5,.28,gold),L(-.4,-.55,gold)).normalize();
  lerp3(LK.lcNight,LK.lcDusk,LK.lcGold,tod,landU.uLC.value).multiplyScalar(L(.55,2.1,gold)*dim);
  landU.uAmbS.value.copy(LK.asNight).lerp(LK.asGold,tod).lerp(K.grey,over*.5);landU.uAmbG.value.copy(LK.agNight).lerp(LK.agGold,tod);
  lerp3(skyU.uHor.value[0],skyU.uHor.value[1],skyU.uHor.value[2],tod,_h1);lerp3(skyU.uLow.value[0],skyU.uLow.value[1],skyU.uLow.value[2],tod,_h2);
  lerp3(skyU.uUp.value[0],skyU.uUp.value[1],skyU.uUp.value[2],tod,_h1);landU.uHaze.value.copy(_h2).lerp(_h1,.5).multiplyScalar(.85).lerp(skyU.uOverCol.value,over);
  landU.uFog.value=.014+over*.035+env.snow*.004;landU.uSnow.value=L(4.3,.1,env.snowAcc);landU.uWet.value=env.rain;
  lakeU.uDeep.value.copy(LK.deepNight).lerp(LK.deepGold,tod);lakeU.uSkyR.value.copy(landU.uHaze.value);lakeU.uRain.value=env.rain;
  vlMat.opacity=.12+.88*nightK;vlMirMat.opacity=vlMat.opacity*.45}
/* weather mist rolling over the lake */
const mistMat=layer(cnv(1024,256,(g,w,h)=>{const R=rng(3);g.filter='blur(18px)';for(let i=0;i<70;i++){g.fillStyle=`rgba(255,255,255,${.12+R()*.2})`;g.beginPath();g.ellipse(R()*w,90+R()*90,80+R()*160,20+R()*30,0,0,7);g.fill()}}),80,14,0,1.6,-26,{opacity:0});
/* thin valley mist that always drifts between the forest bands, for depth (tiles horizontally so it can scroll) */
const vMist=[[2.4,-31,110,9,7],[4.2,-40,150,12,11]].map(([y,z,w,h,seed])=>{const m=layer(cnv(1024,128,(g,W,H)=>{const R=rng(seed);g.filter='blur(14px)';for(let i=0;i<60;i++){const x=R()*W,yy=50+R()*40,rx=60+R()*150,ry=10+R()*16;g.fillStyle=`rgba(255,255,255,${.1+R()*.18})`;for(const o of [-W,0,W]){g.beginPath();g.ellipse(x+o,yy,rx,ry,0,0,7);g.fill()}}}),w,h,0,y,z,{opacity:0});m.map.wrapS=THREE.RepeatWrapping;return m});
/* foreground pines outside the window: layered, drooping, ragged tiers with soft self-shadowing, lit like the valley,
   swaying a little in the wind and catching snow on their upper sides */
{const R=rng(61),parts=[],v=new THREE.Vector3();
  const withAO=(g,fn)=>{const p=g.attributes.position,a=new Float32Array(p.count);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);a[i]=fn(v)}g.setAttribute('aAO',new THREE.BufferAttribute(a,1));g.deleteAttribute('uv');return g};
  const trunk=new THREE.CylinderGeometry(.02,.034,.32,8);trunk.translate(0,.16,0);parts.push(withAO(trunk,()=>.3));
  const T=10;for(let i=0;i<T;i++){const t=i/(T-1),yb=.13+t*.77,h=.2-t*.07,rb=.37*(1-t*.86)+.03;
    const g=new THREE.LatheGeometry([[0,yb+h],[rb*.32,yb+h*.62],[rb*.72,yb+h*.2],[rb,yb-.025],[rb*.9,yb-.04],[rb*.2,yb+.01]].map(([x,y])=>new THREE.Vector2(x,y)),26);
    const p=g.attributes.position;
    for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k);const a=Math.atan2(v.z,v.x),q=Math.hypot(v.x,v.z)/rb;
      const jag=1+(Math.sin(a*7+i*1.7)*.13+Math.sin(a*13+i*2.3)*.07)*q*q;v.x*=jag;v.z*=jag;v.y-=q*q*.035*(1+.6*Math.sin(a*5+i));p.setXYZ(k,v.x,v.y,v.z)}
    g.computeVertexNormals();parts.push(withAO(g,u=>(.3+.7*Math.min(1,Math.hypot(u.x,u.z)/rb))*(.72+.28*t)))}
  const geo=mergeGeometries(parts);
  const mat=new THREE.ShaderMaterial({uniforms:{...landU,uTime:skyU.uTime,uBase:{value:new THREE.Color('#3F6A4A')}},
    vertexShader:`attribute float aAO;uniform float uTime;varying vec3 vW;varying vec3 vN;varying vec3 vC;varying float vAO;
      void main(){vec4 lp=instanceMatrix*vec4(position,1.);vec3 o=instanceMatrix[3].xyz;float y2=position.y*position.y;
        float sw=y2*(.1*sin(uTime*.8+o.x*.7)+.035*sin(uTime*2.2+o.x*1.3+position.y*4.));lp.x+=sw;lp.z+=sw*.35;
        vN=normalize(mat3(instanceMatrix)*normal);vC=vec3(1.);
      #ifdef USE_INSTANCING_COLOR
        vC=instanceColor;
      #endif
        vAO=aAO;vec4 w=modelMatrix*lp;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec3 uL,uLC,uAmbS,uAmbG,uHaze,uBase;uniform float uFog,uSnow,uWet;varying vec3 vW;varying vec3 vN;varying vec3 vC;varying float vAO;
      float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
        vec3 col=uBase*vC*(.78+.44*hash(floor(vW*26.)));                       /* needle speckle */
        float snowK=clamp((4.3-uSnow)/4.2,0.,1.);
        float sn=snowK*smoothstep(.1,.55,n.y)*smoothstep(.35,.8,vAO)*(.7+.3*hash(floor(vW*31.)));
        col=mix(col,vec3(.9,.93,.99),sn);col*=1.-uWet*.25;
        float nl=dot(n,uL),dif=max(nl,0.)*.8+.2*max(nl*.5+.5,0.);
        vec3 amb=mix(uAmbG,uAmbS,n.y*.5+.5);
        vec3 c=col*(amb*(.7+.6*vAO)+uLC*dif*vAO);
        vec3 V=normalize(cameraPosition-vW);c+=col*uLC*pow(1.-abs(dot(V,n)),3.)*vAO*.5; /* light catching the ragged edges */
        c+=sn*vec3(.04,.06,.14)*(1.-dif);
        float dist=length(vW-cameraPosition),f=1.-exp(-max(dist-9.,0.)*uFog);c=mix(c,uHaze,clamp(f,0.,1.)*.85);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,side:THREE.DoubleSide});
  const N=34,im=new THREE.InstancedMesh(geo,mat,N),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color(),pts=[];let n=0;
  for(let k=0;k<600&&n<N;k++){const side=k%2?1:-1,x=side*(4.3+Math.pow(R(),.85)*10),z=-13.2-R()*5;
    if(pts.some(([px,pz])=>Math.hypot(px-x,pz-z)<1.15))continue;pts.push([x,z]);
    const s=(1.7+R()*2.3)*(1+Math.min(1,(Math.abs(x)-4.3)/6)*.45);
    q.setFromEuler(e.set((R()-.5)*.06,R()*6.28,(R()-.5)*.06));m4.compose(new THREE.Vector3(x,-1.15,z),q,new THREE.Vector3(s*(.85+R()*.3),s,s*(.85+R()*.3)));
    im.setMatrixAt(n,m4);im.setColorAt(n,c.setHSL(.37+R()*.07,.75,.85+R()*.3));n++}
  im.count=n;im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;im.frustumCulled=false;scene.add(im)}
const treesDay=layer(paintTrees(false),34,13,0,3.4,-12.5),treesNight=layer(paintTrees(true),34,13,0,3.4,-12.45,{opacity:0}),treesSnow=layer(paintTrees(false,true),34,13,0,3.4,-12.4,{opacity:0});

/* fireflies over the meadow on clear nights (outside only) */
const FF=34,ffGeo=new THREE.BufferGeometry(),ffPos=new Float32Array(FF*3),ffCol=new Float32Array(FF*3),ffSeed=[];
for(let i=0;i<FF;i++)ffSeed.push({x:rand(-5,5),y:rand(-.1,1.5),z:rand(-12.2,-9.6),p:rand(0,6.3),s:rand(.35,.9)});
ffGeo.setAttribute('position',new THREE.BufferAttribute(ffPos,3));ffGeo.setAttribute('color',new THREE.BufferAttribute(ffCol,3));
const ffMat=new THREE.PointsMaterial({map:softDot,size:.12,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});scene.add(new THREE.Points(ffGeo,ffMat));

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
/* soft mottled plaster in warm cream, so the room isn't all wood */
const plaster=cnv(256,256,(g,w,h)=>{const R=rng(14);g.fillStyle='#EFE5D5';g.fillRect(0,0,w,h);

  for(let i=0;i<2600;i++){g.fillStyle=R()<.5?'rgba(255,250,240,.035)':'rgba(120,95,70,.03)';g.fillRect(R()*w,R()*h,1,1)}});
const wallMat=M('#fff',{map:tex(plaster,{repeat:[6,3]}),roughness:.95});
const wainMat=M('#fff',{map:tex(woodCanvas('#7E5641',{planks:8,seed:3}),{repeat:[4,1]}),roughness:.8});
const floorMat=M('#fff',{map:tex(woodCanvas('#7A5238',{planks:7,vertical:false,seed:5,grainA:.15}),{repeat:[3,3]}),roughness:.7});
const frameMat=M('#3A281D',{roughness:.7});
const deskMat=M('#fff',{map:tex(woodCanvas('#A0714B',{planks:4,vertical:false,seed:8,gap:'rgba(0,0,0,.12)'}),{repeat:[2,1]}),roughness:.5});
const metal=M('#2C2A33',{metalness:.55,roughness:.35}),brass=M('#C9A36E',{metalness:.7,roughness:.3});
const room=new THREE.Group();scene.add(room);
const WZ=-3,WX0=-2.4,WX1=2.4,WCX=(WX0+WX1)/2,WW=WX1-WX0;
/* the room is a fully closed box (floor, ceiling, four walls) so orbiting never reveals an edge */
const RD=10.6,RZ=WZ+RD/2; // room depth + centre
const floor=add(room,new THREE.PlaneGeometry(10.4,RD),floorMat,0,0,RZ,{cast:false});floor.rotation.x=-Math.PI/2;
const ceil=add(room,new THREE.PlaneGeometry(10.4,RD),M('#fff',{map:tex(woodCanvas('#6E5240',{planks:10,seed:12}),{repeat:[2,2]})}),0,5.2,RZ);ceil.rotation.x=Math.PI/2;add(room,B(10.4,.1,RD),M('#2A1D15'),0,5.32,RZ);
for(const x of [-3.4,0,3.4])add(room,B(.22,.28,RD),frameMat,x,5.06,RZ);
add(room,B(10.2,.26,.26),frameMat,0,5.05,-2.92);
add(room,B(10.4,1.1,.22),wainMat,0,.55,WZ);
add(room,B(10.4,.9,.22),wallMat,0,4.75,WZ);
add(room,B(WX0+5.2,3.2,.22),wallMat,(WX0-5.2)/2,2.7,WZ);
add(room,B(5.2-WX1,3.2,.22),wallMat,(WX1+5.2)/2,2.7,WZ);
add(room,B(.22,5.2,RD),wallMat,-5.1,2.6,RZ);
add(room,B(.22,5.2,RD),wallMat,5.1,2.6,RZ);
add(room,B(10.4,5.2,.22),wallMat,0,2.6,WZ+RD,{cast:false}); // front wall (behind you)
/* wood wainscoting along the lower walls, with a little rail on top */
{const H=1.1,panel=(w,x,z,ry)=>{add(room,new THREE.PlaneGeometry(w,H),wainMat,x,H/2,z,{cast:false}).rotation.y=ry;add(room,B(w,.05,.035),frameMat,x,H+.02,z,{cast:false}).rotation.y=ry};
  panel(RD,-4.985,RZ,Math.PI/2);panel(RD,4.985,RZ,-Math.PI/2);panel(10.2,0,WZ+RD-.115,Math.PI);
  [-1,1].forEach(sx=>add(room,B(2.62,.05,.035),frameMat,sx*3.68,1.12,WZ+.13,{cast:false}))}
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

/* while looking out of the window the frost on the glass fades so it never blocks the view */
const viewK={k:0};
/* snow that piles up outside the window */
const snowWhite=M('#F4F6FF',{roughness:1});
const sillSnow=add(room,new THREE.CapsuleGeometry(.07,WW-.2,4,8),snowWhite,WCX,1.06,WZ-.22,{cast:false});sillSnow.rotation.z=Math.PI/2;
const transomSnow=add(room,new THREE.CapsuleGeometry(.035,WW-.2,4,8),snowWhite,WCX,3.62,WZ-.12,{cast:false});transomSnow.rotation.z=Math.PI/2;

/* glass: animated raindrops + frost */
const gW=640,gH=Math.round(640*3.25/WW),gs=gW/1024;
const rainGlassC=cnv(gW,gH),rgc=rainGlassC.getContext('2d'),rainGlassTex=tex(rainGlassC);
const rainGlassMat=new THREE.MeshBasicMaterial({map:rainGlassTex,transparent:true,opacity:0,depthWrite:false});
add(room,new THREE.PlaneGeometry(WW,3.25),rainGlassMat,WCX,2.675,WZ-.02,{cast:false,receive:false});
const frostMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,map:tex(cnv(gW,gH,(g,w,h)=>{const R=rng(9);
  const sx=w/WW,panes=[];const tY=(4.3-3.55)*sx;[0,1,2].forEach(i=>panes.push([i*w/3,tY,w/3,h-tY]));[0,1,2,3,4].forEach(i=>panes.push([i*w/5,0,w/5,tY]));
  panes.forEach(([x,y,pw,ph])=>{for(let i=0;i<5000;i++){const px=x+R()*pw,py=y+R()*ph,d=Math.min(px-x,x+pw-px,py-y,(y+ph-py)*.6),p=Math.exp(-d/34);
    if(R()<p){g.fillStyle=`rgba(240,246,255,${.25+.5*p})`;const s=1+R()*2.6;g.fillRect(px,py,s,s)}}
    const cg=g.createLinearGradient(0,y+ph-60,0,y+ph);cg.addColorStop(0,'rgba(240,246,255,0)');cg.addColorStop(1,'rgba(240,246,255,.55)');g.fillStyle=cg;g.fillRect(x,y+ph-60,pw,60)})}))});
add(room,new THREE.PlaneGeometry(WW,3.25),frostMat,WCX,2.675,WZ+.01,{cast:false,receive:false});
/* rain on the glass: lens-like droplets (dark rim, bright underside, a pinpoint highlight) drawn from one pre-rendered sprite;
   bigger drops stick, then slip down in bursts, swallow the drops they cross and leave a thin fading wet trail */
const dropSpr=cnv(64,64,g=>{const r=g.createRadialGradient(32,26,3,32,32,30);r.addColorStop(0,"rgba(235,240,255,.10)");r.addColorStop(.72,"rgba(170,185,220,.16)");r.addColorStop(.9,"rgba(30,36,58,.5)");r.addColorStop(1,"rgba(30,36,58,0)");g.fillStyle=r;g.beginPath();g.arc(32,32,30,0,7);g.fill();
  g.fillStyle="rgba(255,255,255,.28)";g.beginPath();g.ellipse(32,43,15,7,0,0,7);g.fill();g.fillStyle="rgba(255,255,255,.85)";g.beginPath();g.arc(24,21,4,0,7);g.fill()});
const glassDrops=[],sliders=[];
for(let i=0;i<160;i++)glassDrops.push({x:rand(0,gW),y:rand(0,gH),r:(Math.pow(Math.random(),2)*3+.8)*gs});
const newSlider=s=>Object.assign(s||{},{x:rand(0,gW),y:rand(-200,gH*.6),r:rand(3.5,6.5)*gs,v:rand(60,170)*gs,hold:rand(0,3),trail:[]});
for(let i=0;i<12;i++)sliders.push(newSlider());
function drawDrop(x,y,r){rgc.drawImage(dropSpr,x-r,y-r*1.05,r*2,r*2.1)}
function updateGlass(dt){rgc.clearRect(0,0,gW,gH);rgc.fillStyle="rgba(205,215,235,.05)";rgc.fillRect(0,0,gW,gH);
  if(Math.random()<.45)glassDrops.push({x:rand(0,gW),y:rand(0,gH),r:(Math.pow(Math.random(),2)*2.6+.7)*gs});if(glassDrops.length>260)glassDrops.splice(0,glassDrops.length-260);
  for(const s of sliders){if(s.hold>0)s.hold-=dt;else{s.y+=s.v*dt;s.x+=Math.sin(s.y*.05)*.25;s.trail.push(s.x,s.y);if(s.trail.length>36)s.trail.splice(0,2);if(Math.random()<dt*.8)s.hold=rand(.2,1.4)}
    for(let k=glassDrops.length-1;k>=0;k--){const d=glassDrops[k];if(Math.abs(d.x-s.x)<s.r&&Math.abs(d.y-s.y)<s.r){glassDrops.splice(k,1);s.r=Math.min(8*gs,s.r+d.r*.12)}}
    if(s.trail.length>3){rgc.strokeStyle="rgba(200,212,240,.06)";rgc.lineWidth=s.r*.35;rgc.lineCap="round";rgc.beginPath();rgc.moveTo(s.trail[0],s.trail[1]);for(let k=2;k<s.trail.length;k+=2)rgc.lineTo(s.trail[k],s.trail[k+1]);rgc.stroke()}
    if(Math.random()<dt*3&&s.hold<=0)glassDrops.push({x:s.x+rand(-1,1),y:s.y-s.r*2.2,r:s.r*rand(.2,.35)});if(s.y>gH+20)newSlider(s)}
  for(const d of glassDrops)drawDrop(d.x,d.y,d.r);for(const s of sliders)drawDrop(s.x,s.y,s.r*1.1);
  rainGlassTex.needsUpdate=true}

/* =====================================================================
   INTERACTIVE THINGS
   ===================================================================== */
const items=[];
function item(key,obj,info){obj.userData={key,...info};items.push(obj);return obj}

/* ---------- long desk under the window ---------- */
const DY=.985; // desk surface height
{const DXC=.15,DW=4.0,legM=M('#6E4A30',{roughness:.5}),brassM=M('#C9A36E',{metalness:.7,roughness:.3});
  add(room,new RoundedBoxGeometry(DW,.06,1.04,4,.026),deskMat,DXC,.955,-2.36);                       // rounded light-oak top
  add(room,new RoundedBoxGeometry(DW-.2,.08,.88,3,.02),M('#8C6242',{roughness:.55}),DXC,.885,-2.4);  // slim apron
  for(const [sx,sz] of [[-1,-1],[-1,1],[1,-1],[1,1]]){const x=DXC+sx*(DW/2-.2),z=-2.38+sz*.34;      // splayed mid-century legs
    const lg=add(room,Cyl(.032,.02,.9,12),legM,x+sx*.035,.43,z+sz*.03);lg.rotation.set(-sz*.08,0,sx*.08);add(room,Cyl(.022,.022,.035,12),brassM,x+sx*.07,.018,z+sz*.065)}
  // a cream drawer pedestal with brass pulls
  const cream=M('#EDE3D3',{roughness:.55});add(room,new RoundedBoxGeometry(.62,.8,.78,3,.02),cream,-1.3,.44,-2.4);
  [.72,.46,.2].forEach(y=>{add(room,new RoundedBoxGeometry(.56,.22,.02,2,.008),M('#F6EEE2',{roughness:.5}),-1.3,y,-2.005);add(room,Cyl(.008,.008,.14,8),brassM,-1.3,y+.05,-1.99).rotation.z=Math.PI/2});
  // a felt desk mat under the keyboard
  add(room,new RoundedBoxGeometry(1.0,.008,.42,2,.004),M('#B98590',{roughness:1}),.45,DY+.002,-2.06,{cast:false})}

/* ---------- monitor → projects ---------- */
const mon=new THREE.Group();mon.position.set(.45,DY,-2.58);mon.rotation.y=0;room.add(mon);
add(mon,B(.44,.025,.27),metal,0,.012,0);add(mon,B(.07,.44,.05),metal,0,.23,-.05);
add(mon,B(1.5,.9,.05),M('#1C1B22',{roughness:.5}),0,.78,0);
const SK=3,screenTex=tex(cnv(1024*SK,600*SK,(g,w,h)=>{g.scale(SK,SK);w=1024;h=600;g.imageSmoothingQuality='high';const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#2B2148');gr.addColorStop(1,'#5B3B5E');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,0,w,44);['#FF6B6B','#FFD06B','#6BE38C'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(26+i*24,22,7,0,7);g.fill()});
  g.fillStyle='#F6E7D0';g.font='500 54px Fraunces';g.fillText('Things I\u2019ve built',40,116);g.font='700 30px Caveat';g.fillStyle='#FFD9A0';g.fillText('click to open the folder ✦',44,156);
  projects.slice(0,6).forEach((p,i)=>{const x=40+(i%3)*322,y=186+(i/3|0)*204;g.fillStyle='rgba(255,255,255,.07)';rr(g,x,y,300,188,16);g.fill();
    const im=images[p.id];if(im){g.save();rr(g,x+10,y+10,280,128,10);g.clip();const s=Math.max(280/im.width,128/im.height);g.drawImage(im,x+150-im.width*s/2,y+74-im.height*s/2,im.width*s,im.height*s);g.restore()}
    g.fillStyle='#F6E7D0';g.font='700 22px "DM Sans"';g.fillText(p.title.length>22?p.title.slice(0,21)+'…':p.title,x+14,y+170)})}));
screenTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
const screenMat=new THREE.MeshBasicMaterial({map:screenTex,color:new THREE.Color(.8,.8,.8)});
add(mon,new THREE.PlaneGeometry(1.42,.83),screenMat,0,.78,.027,{cast:false});
const monLight=new THREE.PointLight('#B9A6FF',.6,2.8,2);monLight.position.set(0,.8,.5);mon.add(monLight);
item('projects',mon,{title:'Monitor',hint:'my projects',view:[0,.15,2.2]});
{const kb=new THREE.Group();kb.position.set(.45,DY,-2.02);kb.rotation.y=0;room.add(kb);add(kb,B(.72,.03,.28),M('#E8E0D2'),0,.015,0);
  const kt=new THREE.Mesh(new THREE.PlaneGeometry(.68,.25),M('#fff',{map:tex(cnv(256,76,(g,w,h)=>{g.fillStyle='#E8E0D2';g.fillRect(0,0,w,h);g.fillStyle='#CFC5B4';for(let r=0;r<4;r++)for(let c=0;c<14;c++){rr(g,4+c*18,4+r*18,15,14,3);g.fill()}}))}));kt.rotation.x=-Math.PI/2;kt.position.y=.032;kb.add(kt)}

/* ---------- desk lamp (click: on/off) ---------- */
const lamp=new THREE.Group();lamp.position.set(-2.3,DY,-2.6);lamp.rotation.y=-.35; // (no longer shown; its warm light stays)
add(lamp,Cyl(.17,.19,.05,28),metal,0,.025,0);
const la1=new THREE.Group();la1.position.y=.05;la1.rotation.z=-.3;lamp.add(la1);add(la1,Cyl(.018,.018,1.0,10),metal,0,.5,0);add(la1,Sph(.04),metal,0,1.0,0);
const la2=new THREE.Group();la2.position.y=1.0;la2.rotation.z=-1.75;la1.add(la2);add(la2,Cyl(.016,.016,.72,10),metal,0,.36,0);
const lhead=new THREE.Group();lhead.position.y=.72;lhead.rotation.z=-Math.PI+2.05;la2.add(lhead);
add(lhead,Cyl(.24,.07,.26,28,true),M('#2C2A33',{metalness:.5,roughness:.4,side:THREE.DoubleSide}),0,.12,0);
const bulbMat=hdr(2.2,1.7,1.1);add(lhead,Sph(.07),bulbMat,0,.2,0,{cast:false});
const halo=(parent,x,y,z,size,col)=>{const h=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.5}));h.position.set(x,y,z);h.scale.setScalar(size);parent.add(h);return h};
const lampHalo=halo(lhead,0,.16,0,.42,new THREE.Color(1,.72,.42));
const lampLight=new THREE.PointLight('#FFB46B',3,6,1.8);lampLight.position.set(-.5,DY+1.45,-1.5);room.add(lampLight);

/* ---------- a mug of hot cocoa, still steaming ---------- */
const mug=new THREE.Group();mug.position.set(-.13,DY,-1.98);room.add(mug);
add(mug,Cyl(.095,.085,.2,24),M('#E9D8C4',{roughness:.45}),0,.1,0);
const cocoa=add(mug,Cyl(.087,.087,.01,24),M('#5A341F',{roughness:.3}),0,.19,0,{cast:false});
add(mug,new THREE.TorusGeometry(.055,.014,8,16),M('#E9D8C4',{roughness:.45}),.1,.1,0);
const marsh=[0,1,2].map(i=>add(mug,B(.03,.025,.03),M('#FFF6EE'),Math.cos(i*2)*.04,.2,Math.sin(i*2)*.04,{cast:false}));
const steam=[0,1,2,3].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,transparent:true,opacity:0,depthWrite:false,color:'#fff4e6'}));mug.add(s);return s});
let cocoaLevel=1;

/* ---------- an open journal ---------- */
{const jt=tex(cnv(512,360,(g,w,h)=>{g.fillStyle='#FBF4E6';g.fillRect(0,0,w,h);g.strokeStyle='rgba(120,140,190,.3)';g.lineWidth=2;for(let y=60;y<h-20;y+=26){g.beginPath();g.moveTo(24,y);g.lineTo(w/2-18,y);g.moveTo(w/2+18,y);g.lineTo(w-24,y);g.stroke()}
  const sg=g.createLinearGradient(w/2-24,0,w/2+24,0);sg.addColorStop(0,'rgba(0,0,0,0)');sg.addColorStop(.5,'rgba(0,0,0,.2)');sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.fillRect(w/2-24,0,48,h);
  g.fillStyle='#4A3A5A';g.font='700 30px Caveat';['to do \u2726','ship the demo','water the plants','read 20 pages'].forEach((t,i)=>g.fillText(t,34,52+i*26*1.6));
  g.font='700 26px Caveat';g.fillStyle='#7A5A8A';['ideas:','a cat that','reviews PRs','~ maybe'].forEach((t,i)=>g.fillText(t,w/2+30,52+i*26*1.6))}));
  const jr=new THREE.Group();jr.position.set(.99,DY,-1.97);jr.rotation.y=-.2;room.add(jr);
  add(jr,B(.31,.016,.22),M('#8E6A9E'),0,.008,0);const jp=add(jr,new THREE.PlaneGeometry(.3,.21),M('#fff',{map:jt,roughness:.95}),0,.0175,0,{cast:false});jp.rotation.x=-Math.PI/2;
  add(jr,B(.008,.002,.2),M('#D96A6A'),.03,.019,.03,{cast:false}).rotation.y=.1}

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
/* ---------- clipboard → resume ---------- */
const cvTex=tex(cnv(512,724,(g,w,h)=>{g.fillStyle='#FFFDF7';g.fillRect(0,0,w,h);g.textAlign='center';g.fillStyle='#2A2220';g.font='700 40px "DM Sans"';g.fillText('THEJESWARI',w/2,92);
  g.fillStyle='#A0573E';g.fillRect(150,110,212,3);g.textAlign='left';const R=rng(21);let y=156;
  ['EDUCATION','EXPERIENCE','PROJECTS','SKILLS'].forEach((t,i)=>{g.fillStyle='#A0573E';g.font='700 19px "DM Sans"';g.fillText(t,40,y);g.fillRect(40,y+8,w-80,2);y+=34;
    const n=[3,6,5,2][i];for(let k=0;k<n;k++){g.fillStyle=k%3===0?'rgba(42,34,32,.75)':'rgba(42,34,32,.32)';g.fillRect(k%3===0?40:58,y-9,(k%3===0?200:300)+R()*110,k%3===0?9:7);y+=k%3===0?22:19}y+=20});
  g.save();g.translate(360,640);g.rotate(-.18);g.strokeStyle='#C9744E';g.lineWidth=4;g.strokeRect(-70,-30,140,60);g.fillStyle='#C9744E';g.font='700 30px Caveat';g.textAlign='center';g.fillText('hire me ♡',0,10);g.restore()}));
const clip=new THREE.Group();clip.position.set(-.8,DY,-2.14);clip.rotation.y=.2;room.add(clip);
add(clip,new RoundedBoxGeometry(.27,.012,.37,2,.004),M('#A9794E',{roughness:.7}),0,.006,0);
add(clip,new THREE.PlaneGeometry(.24,.34),M('#fff',{map:cvTex,roughness:.95}),0,.0125,.012,{cast:false}).rotation.x=-Math.PI/2;
{const steel=M('#C9CDD3',{metalness:.85,roughness:.3});add(clip,new RoundedBoxGeometry(.11,.014,.04,2,.005),steel,0,.019,-.16);add(clip,Cyl(.007,.007,.09,12),steel,0,.028,-.172).rotation.z=Math.PI/2}
item('resume',clip,{title:'My resume',hint:'view or download ✦',view:[0,.9,.7]});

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
SH.forEach(y=>{add(shelf,B(2.0,.045,.32),shelfWood,0,y,0);
  [-.8,.8].forEach(x=>add(shelf,B(.03,.12,.25),metal,x,y-.08,-.04))});
const shelfLight=new THREE.PointLight('#FFC27A',1.4,3.2,1.6);shelfLight.position.set(0,1.6,.45);shelf.add(shelfLight);
{const inst=new THREE.InstancedMesh(B(1,1,1),new THREE.MeshStandardMaterial({roughness:.75}),90);inst.castShadow=inst.receiveShadow=true;
  const pal=['#9A5B4A','#5E6F7A','#C7A867','#7C8A6A','#9C8496','#E2D3BC','#B9846A','#6D7F8F','#E6CBA8','#857089','#A8674F','#6F8A72','#EFE5D3'];
  const R=rng(42),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color();let n=0;
  [[SH[0],-.92,.9],[SH[1],-.5,.38]].forEach(([y,x0,x1])=>{let x=x0;while(x<x1&&n<82){if(y===SH[0]&&x>.17&&x<.34){x=.34;continue}if(R()<.07){let yy=y+.022;for(let k=0;k<2+(R()*2|0);k++){const bh=rand(.03,.05),bw=rand(.17,.22);e.set(0,rand(-.25,.25),0);q.setFromEuler(e);m4.compose(new THREE.Vector3(x+.11,yy+bh/2,-.02),q,new THREE.Vector3(bw,bh,rand(.15,.2)));inst.setMatrixAt(n,m4);inst.setColorAt(n,c.set(pal[R()*pal.length|0]));n++;yy+=bh}x+=.25;continue}
    const w=rand(.04,.095),h=rand(.2,.37),d=rand(.18,.26),lean=R()<.1?.2:0;e.set(0,0,lean);q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x+w/2+lean*.3,y+.022+h/2,-.02),q,new THREE.Vector3(w,h,d));inst.setMatrixAt(n,m4);inst.setColorAt(n,c.set(pal[R()*pal.length|0]));n++;x+=w+.004+lean*.4}});
  inst.count=n;inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;shelf.add(inst)}
const storyBook=add(shelf,B(.08,.34,.25),M('#B5452F'),.25,SH[0]+.192,.02);
item('journey',shelf,{title:'Bookshelf',hint:'my story, chapter by chapter',view:[.35,.15,2.6]});
const globe=new THREE.Group();globe.position.set(.64,SH[1]+.022,0);shelf.add(globe);
/* an antique desk globe: turned walnut base, brass collar, a brass half-meridian with pivot pins, varnished parchment ball */
const TILT=.4;
{const walnut=new THREE.MeshPhysicalMaterial({color:'#6A3B20',roughness:.38,clearcoat:.6,clearcoatRoughness:.35}),
    brass=new THREE.MeshStandardMaterial({color:'#C79A4B',metalness:.85,roughness:.3});
  const prof=[[0,0],[.079,0],[.083,.005],[.082,.011],[.074,.016],[.07,.021],[.058,.025],[.04,.029],[.03,.033],[.026,.038],[0,.038]].map(([x,y])=>new THREE.Vector2(x,y));
  add(globe,new THREE.LatheGeometry(prof,48),walnut,0,0,0);
  add(globe,Cyl(.013,.019,.012,28),brass,0,.043,0);
  const mer=new THREE.Group();mer.position.y=.2;mer.rotation.z=TILT;globe.add(mer);
  add(mer,new THREE.TorusGeometry(.168,.0058,10,96,Math.PI+TILT),brass,0,0,0).rotation.z=-Math.PI/2-TILT;
  for(let i=-8;i<=8;i++){const a=i/8*Math.PI/2;if(i===8||i===-8)continue;const t=add(mer,B(i%4===0?.008:.005,.0011,.0034),brass,Math.cos(a)*.1775,Math.sin(a)*.1775,0,{cast:false});t.rotation.z=a}
  [1,-1].forEach(k=>add(mer,Cyl(.005,.005,.02,16),brass,0,k*.158,0));add(mer,Sph(.0072,16,12),brass,0,.176,0)}
const ball=new THREE.Group();ball.position.y=.2;ball.rotation.z=TILT;globe.add(ball);
const spin=new THREE.Group();ball.add(spin);   // the ball turns inside the tilted axis, so the brass pivots always line up
/* travel globe: Natural Earth map on parchment, countries I've been to in sage (home amber, this year coral), a golden pin on every place */
const GR=.15,gTex=new THREE.TextureLoader(),globeMap=gTex.load(globeMapUrl);
globeMap.colorSpace=THREE.SRGBColorSpace;globeMap.anisotropy=renderer.capabilities.getMaxAnisotropy();
const globeMat=new THREE.MeshPhysicalMaterial({map:globeMap,emissiveMap:globeMap,emissive:'#ffffff',emissiveIntensity:.12,roughness:.55,clearcoat:.5,clearcoatRoughness:.3});
const earth=add(spin,Sph(GR,72,48),globeMat,0,0,0);
const atmo=halo(ball,0,0,0,GR*3,'#FFD9A0');atmo.material.opacity=0;
const llv=(lat,lon,r,v=new THREE.Vector3())=>{const a=lat*Math.PI/180,b=lon*Math.PI/180;return v.set(r*Math.cos(a)*Math.cos(b),r*Math.sin(a),-r*Math.cos(a)*Math.sin(b))};
/* the places I've been; the big cities get first claim on a label when the globe is zoomed out */
const MAJOR=new Set(['Singapore','Kuala Lumpur','Phuket','Beijing','Sydney','Melbourne','Paris','London','Munich','Vienna','Chennai','Bangalore']);
const PLACES=[];travels.forEach(c=>c.places.forEach(([name,lat,lon])=>PLACES.push({name,country:c.country,tag:c.tag||'v',n:llv(lat,lon,1),order:PLACES.length,major:MAJOR.has(name)})));
item('globe',globe,{title:'Globe',hint:'places I\u2019ve been \u2708',action:'globe'});

/* ---------- plants (click: water → grow → bloom) ---------- */
/* leaves: a folded, arching blade (not a flat cut-out), lighter toward the tip and edges; three curl variants shared by every plant */
const LEAFG=[.18,.32,.5].map(arch=>{const g=new THREE.PlaneGeometry(1,1,6,14),p=g.attributes.position,col=[];
  for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i)+.5,w=.4*Math.pow(Math.sin(Math.PI*Math.min(v,.999)),.75)*(1-.2*v)+.004,x=u*2*w;
    p.setXYZ(i,x,v,-Math.abs(x)*.45+arch*v*v*-.6+.012*Math.sin(v*9)*Math.abs(u));const k=.78+.22*v+.18*Math.abs(u)*2;col.push(k,k,k*.96)}
  g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g});
const leafMats={};
function leafMesh(col,s){const mat=leafMats[col]||(leafMats[col]=M(col,{side:THREE.DoubleSide,roughness:.55,vertexColors:true}));
  const m=new THREE.Mesh(LEAFG[Math.random()*3|0],mat);m.scale.setScalar(s);m.castShadow=true;m.rotation.set(-1.2,0,0);const w=new THREE.Group();w.add(m);return w}
function flowerMesh(col,s=1){const f=new THREE.Group();for(let i=0;i<5;i++){const p=add(f,Sph(.028*s,10,8),M(col,{roughness:.6}),Math.cos(i*1.256)*.03*s,0,Math.sin(i*1.256)*.03*s,{cast:false});p.scale.y=.5}
  add(f,Sph(.018*s,8,6),M('#F8D34A'),0,.01,0,{cast:false});f.scale.setScalar(.001);return f}
/* a geranium bloom: a dome of five-petal florets merged into one mesh */
const bloomGeo=(()=>{const fl=[];for(let k=0;k<5;k++){const g=new THREE.SphereGeometry(.013,8,6);g.scale(1,.32,1);g.translate(Math.cos(k*1.2566)*.012,0,Math.sin(k*1.2566)*.012);fl.push(g)}
  const floret=mergeGeometries(fl),gs=[],m=new THREE.Matrix4(),e=new THREE.Euler();
  for(let i=0;i<8;i++){const a=i*.8,u=i?.55+(i%2)*.25:0,g=floret.clone();m.makeRotationFromEuler(e.set(Math.sin(a)*u*.8,0,-Math.cos(a)*u*.8));m.setPosition(Math.cos(a)*.034*u,.016*(1-u*u),Math.sin(a)*.034*u);g.applyMatrix4(m);gs.push(g)}
  return mergeGeometries(gs)})();
/* buds: appear after the first watering, blush after the second, open into flowers on the third */
function budFor(f,col,k){const b=add(f.parent,Sph(.018,12,10),M('#7FAF62',{roughness:.6}),f.position.x,f.position.y,f.position.z,{cast:false});b.scale.setScalar(.001);
  b.userData={k,to:new THREE.Color('#7FAF62').lerp(new THREE.Color(col),.75)};return b}
const plants=[];
/* fewer draw calls: fold every static leaf and stem under a plant into one mesh per material (flowers + buds stay separate so they can grow) */
function mergeFoliage(grow,keep){const skip=new Set();keep.forEach(o=>o.traverse(c=>skip.add(c)));grow.updateWorldMatrix(true,true);const inv=grow.matrixWorld.clone().invert(),groups=new Map(),dead=[];
  grow.traverse(o=>{if(!o.isMesh||skip.has(o))return;const g=o.geometry,mt=o.material,key=[mt.type,mt.color.getHexString(),mt.vertexColors,mt.side,mt.roughness,Object.keys(g.attributes).sort().join(),!!g.index].join('|');
    if(!groups.has(key))groups.set(key,{mat:mt,geos:[]});groups.get(key).geos.push(g.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));dead.push(o)});
  dead.forEach(o=>o.parent.remove(o));groups.forEach(({mat,geos})=>{const m=new THREE.Mesh(mergeGeometries(geos),mat);m.castShadow=m.receiveShadow=true;grow.add(m)})}
function makePlant(name,parent,pos,{pot='#D8C9B4',potR=.11,scale=1,leaves=8,leafS=.18,flowerCol='#F49AC1',kind='leafy',hTop=.4}={}){
  const p=new THREE.Group();p.position.copy(pos);p.scale.setScalar(scale);parent.add(p);
  add(p,Cyl(potR,potR*.75,potR*1.4,18),M(pot,{roughness:.7}),0,potR*.7,0);add(p,Cyl(potR*.95,potR*.95,.01,18),M('#3E2A1E'),0,potR*1.38,0,{cast:false});
  const grow=new THREE.Group();grow.position.y=potR*1.38;p.add(grow);const blooms=[];
  if(kind==='leafy'){leaves=Math.max(leaves,13);for(let i=0;i<leaves;i++){const l=leafMesh(i%2?'#4E8E55':'#3F7A4A',leafS*rand(.85,1.15));l.rotation.set(-.35-rand(0,.5),i*(Math.PI*2/leaves)+rand(-.2,.2),0);grow.add(l)}}
  if(kind==='flowering'){const R=rng(17),cols=[flowerCol,'#F59DBE','#FFC2D6'].map(c=>M(c,{roughness:.5}));
    for(let i=0;i<13;i++){const l=leafMesh(i%2?'#4E8E55':'#3F7A4A',leafS*rand(.8,1.1));l.position.y=rand(0,.04);l.rotation.set(-.75-rand(0,.45),i*(Math.PI*2/13)+rand(-.2,.2),0);grow.add(l)}
    for(let i=0;i<7;i++){const st=new THREE.Group(),a=i*.95+R()*.4,r=i?.035+R()*.05:0,h=hTop*(.5+R()*.38);st.position.set(Math.cos(a)*r,0,Math.sin(a)*r);
      if(r)st.rotation.set(Math.sin(a)*.3,0,-Math.cos(a)*.3);grow.add(st);add(st,Cyl(.004,.006,h,5),M('#4C7A45'),0,h/2,0,{cast:false});
      const b=add(st,bloomGeo,cols[i%3],0,h,0,{cast:false});b.rotation.y=R()*6;add(b,Sph(.006,6,5),M('#FFE07A'),0,.02,0,{cast:false});b.scale.setScalar(.001);b.userData.k=1.4;blooms.push(b)}}
  if(kind==='snake'){const R=rng(31);for(let i=0;i<9;i++){const sh=new THREE.Shape();sh.moveTo(-.05,0);sh.quadraticCurveTo(-.065,.62,0,1);sh.quadraticCurveTo(.065,.62,.05,0);sh.closePath();
      const bl=new THREE.Mesh(new THREE.ShapeGeometry(sh,8),M(['#3F6E46','#4E7D4F','#5B8A55'][i%3],{side:THREE.DoubleSide,roughness:.5}));bl.scale.set(1.25,hTop*(.55+R()*.5),1);bl.castShadow=true;bl.rotation.y=R()*.8;
      const w=new THREE.Group();w.rotation.set((R()-.5)*.4,i*.7,(R()-.5)*.4);w.position.set((R()-.5)*.08,0,(R()-.5)*.08);w.add(bl);grow.add(w)}}
  if(kind==='succulent'){for(let i=0;i<14;i++){const l=add(grow,new THREE.ConeGeometry(.022,.13,6),M(i%2?'#7FB38A':'#6E9E6A'),Math.cos(i*.9)*.03,.05,Math.sin(i*.9)*.03);l.rotation.set(Math.sin(i*.9)*.7,0,-Math.cos(i*.9)*.7)}}
  if(kind==='trailing'){for(let v=0;v<7;v++){const vine=new THREE.Group();vine.position.set(rand(-.06,.06),0,rand(-.02,.08));vine.rotation.y=rand(-.5,.5);grow.add(vine);
      const len=rand(10,16)|0,ph=rand(0,6),pts=[];for(let k=0;k<len;k++){const p=new THREE.Vector3(Math.sin(k*.55+ph)*.035,-k*.048+.02,.05+k*.012+Math.sin(k*.3)*.01);pts.push(p);if(k){const l=leafMesh(k%3?'#5FA066':'#4E8E55',.05+.025*Math.sin(k*.9)**2+(len-k)*.001);l.position.copy(p);l.rotation.set(.3+Math.random()*.4,k*2.1+ph,(k%2?.5:-.5));vine.add(l)}}add(vine,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,.02,0),...pts]),len*3,.0035,4),M('#5E8A4E',{roughness:.7}),0,0,0,{cast:false})}
    for(let i=0;i<11;i++){const l=leafMesh(i%2?'#5FA066':'#4E8E55',.07+Math.random()*.03);l.rotation.set(-.4-Math.random()*.5,i*.57,0);grow.add(l)}}
  const flowers=blooms;if(kind!=='flowering')for(let i=0;i<(kind==='trailing'?4:3);i++){const fk=kind==='leafy'&&scale>2?.6:1,f=flowerMesh(flowerCol,fk);f.userData.k=fk;const a=i*2.1+rand(0,.5);
    f.position.set(Math.cos(a)*.07,kind==='trailing'?-.08*i:hTop*rand(.7,1),Math.sin(a)*.07+(kind==='trailing'?.08:0));grow.add(f);flowers.push(f)}
  p.userData={};const data={name,grow,flowers,buds:flowers.map(f=>budFor(f,flowerCol,f.userData.k||1)),level:0,busy:false,hTop,potTop:potR*1.38,potR};plants.push(data);mergeFoliage(grow,[...flowers,...data.buds]);
  item('plant',p,{title:name,hint:'water me 💧',action:'plant',plant:data});return p}
makePlant('Geranium',room,new THREE.Vector3(-1.95,1.08,WZ+.17),{kind:'flowering',scale:1.1,pot:'#E7B9A4',flowerCol:'#EE6F9A',hTop:.3});
makePlant('Succulent',room,new THREE.Vector3(2.28,1.08,WZ+.17),{kind:'succulent',pot:'#E9E1D4',potR:.08,flowerCol:'#FF8A65',hTop:.2});
makePlant('Pothos',shelf,new THREE.Vector3(-.74,SH[1]+.022,.02),{kind:'trailing',pot:'#C46F4E',potR:.09,flowerCol:'#FFFFFF'});
/* book stack in the corner */
{let y=DY;[['#2F4858',.5,.07],['#C9A227',.46,.06],['#7D3B2E',.42,.08]].forEach(([c,w,h],i)=>{const b=add(room,B(w,h,.34),M(c),1.86,y+h/2,-2.64);b.rotation.y=(i-1)*.12+.3;y+=h})}

/* watering can (appears when you water) */
const can=new THREE.Group();can.visible=false;scene.add(can);
{const cm=M('#6FA39B',{metalness:.35,roughness:.4});add(can,Cyl(.11,.12,.2,22),cm,0,.1,0);add(can,Cyl(.115,.115,.02,22),cm,0,.205,0);
  const sp=add(can,Cyl(.015,.025,.3,10),cm,.17,.16,0);sp.rotation.z=-1.0;add(can,Cyl(.035,.02,.04,12),cm,.3,.24,0).rotation.z=-1.0;
  add(can,new THREE.TorusGeometry(.09,.015,8,20,Math.PI),cm,-.02,.22,0).rotation.set(0,0,.2)}
const canTip=new THREE.Object3D();canTip.position.set(.32,.25,0);can.add(canTip);
const DROPS=60,drops=[];for(let i=0;i<DROPS;i++){const d=add(scene,Sph(.012,6,5),new THREE.MeshBasicMaterial({color:'#9FD3FF',transparent:true,opacity:.85}),0,-99,0,{cast:false});d.userData.v=new THREE.Vector3();d.userData.life=0;drops.push(d)}
let pouring=false,canDir=1;const aim=new THREE.Vector3();let aimR=.05;
// where the spout tip sits (relative to the can) once it has tipped forward by .75 rad
const TIPX=.32*Math.cos(.75)+.25*Math.sin(.75),TIPY=-.32*Math.sin(.75)+.25*Math.cos(.75);

/* ---------- Mochi the cat (click: pet) — a curled-up ginger tabby, asleep on a cushion ---------- */
const cat=new THREE.Group();cat.position.set(-.95,1.08,WZ+.19);cat.rotation.y=.3;room.add(cat);
const cushTex=tex(cnv(256,256,g=>{g.fillStyle='#A68CCB';g.fillRect(0,0,256,256);const R=rng(6);
  for(let i=0;i<70;i++){g.fillStyle=R()<.5?'rgba(255,255,255,.3)':'rgba(255,205,235,.35)';g.beginPath();g.arc(R()*256,R()*256,3+R()*4,0,7);g.fill()}
  g.strokeStyle='rgba(80,60,120,.25)';g.lineWidth=3;g.strokeRect(6,6,244,244)}));
// the cushion is not part of Mochi, so it doesn't answer to 'pet me'
const catBed=new THREE.Group();catBed.position.copy(cat.position);catBed.rotation.y=cat.rotation.y;room.add(catBed);add(catBed,new RoundedBoxGeometry(.6,.085,.36,4,.035),M('#fff',{map:cushTex,roughness:.95}),0,.0425,0);
const ORANGE='#EDA15F',ORANGE_D='#D98843',STRIPE='rgba(172,88,36,.6)',CREAM='#FFF2E0';
const furStrokes=(g,w,h,R,n)=>{for(let i=0;i<n;i++){g.strokeStyle=R()<.5?'rgba(255,240,220,.16)':'rgba(150,80,30,.12)';g.lineWidth=1;const x=R()*w,y=R()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*3,y+3+R()*3);g.stroke()}};
/* body: the sphere is turned so its poles run nose-to-tail, so canvas rows become stripes over the back */
const bodyTex=tex(cnv(512,256,(g,w,h)=>{const R=rng(17);
  const lg=g.createLinearGradient(0,0,w,0);[[0,CREAM],[.2,'#F6C08A'],[.36,ORANGE],[.5,ORANGE_D],[.64,ORANGE],[.8,'#F6C08A'],[1,CREAM]].forEach(([o,c])=>lg.addColorStop(o,c));
  g.fillStyle=lg;g.fillRect(0,0,w,h);g.filter='blur(2px)';g.fillStyle=STRIPE;
  for(let i=0;i<11;i++){const y=20+i*(h-40)/10+(R()-.5)*6,half=.12+R()*.12,th=5+R()*5;g.beginPath();
    for(let x=w*(.5-half);x<=w*(.5+half);x+=4){const t=(x/w-.5)/half;g.lineTo(x,y+Math.sin(x*.05+i)*4-th*(1-t*t)*.5)}
    for(let x=w*(.5+half);x>=w*(.5-half);x-=4){const t=(x/w-.5)/half;g.lineTo(x,y+Math.sin(x*.05+i)*4+th*(1-t*t)*.5)}
    g.closePath();g.fill()}
  g.filter='none';furStrokes(g,w,h,R,2500)}));
const bodyMat=M('#fff',{map:bodyTex,roughness:1});
const catBody=add(cat,Sph(.2,64,40),bodyMat,-.03,.2,.01);catBody.rotation.z=Math.PI/2;catBody.scale.set(.74,1.34,1.02);
/* head: the face sits at u = .25 of the texture (the sphere's +z side) */
const headCanvas=open=>cnv(1024,512,(g,w,h)=>{const R=rng(23);
  const lg=g.createLinearGradient(0,0,0,h);lg.addColorStop(0,ORANGE_D);lg.addColorStop(.45,ORANGE);lg.addColorStop(.62,'#F6BE86');lg.addColorStop(1,CREAM);g.fillStyle=lg;g.fillRect(0,0,w,h);
  g.filter='blur(10px)';g.fillStyle=CREAM;g.beginPath();g.ellipse(256,345,120,80,0,0,7);g.fill();
  g.filter='blur(3px)';g.fillStyle=STRIPE;
  [[256,150,10,52],[222,162,7,40],[290,162,7,40]].forEach(([x,y,rx,ry])=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()});
  [[110,270,-.5],[402,270,.5]].forEach(([x,y,a])=>{for(let k=0;k<2;k++){g.save();g.translate(x,y+k*24);g.rotate(a);g.beginPath();g.ellipse(0,0,34,6,0,0,7);g.fill();g.restore()}});
  for(let i=0;i<9;i++){g.beginPath();g.ellipse(480+i*60,140+R()*40,12,70,0,0,7);g.fill()}
  g.filter='blur(14px)';g.fillStyle='rgba(255,140,160,.5)';[150,362].forEach(x=>{g.beginPath();g.arc(x,300,34,0,7);g.fill()});
  g.filter='none';furStrokes(g,w,h,R,3000);g.lineCap='round';
  [194,318].forEach(x=>{if(open){g.fillStyle='#2A1A12';g.beginPath();g.ellipse(x,262,19,23,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x-6,252,6.5,0,7);g.fill();g.beginPath();g.arc(x+6,272,3,0,7);g.fill()}
    else{g.strokeStyle='#4A2A1A';g.lineWidth=6;g.beginPath();g.moveTo(x-24,256);g.quadraticCurveTo(x,276,x+24,256);g.stroke();
      g.lineWidth=3;[-1,1].forEach(s=>{g.beginPath();g.moveTo(x+s*22,260);g.lineTo(x+s*30,267);g.stroke()})}})});
const headClosed=tex(headCanvas(false)),headOpen=tex(headCanvas(true));
const headMat=M('#fff',{map:headClosed,roughness:1});
const catHead=new THREE.Group();catHead.position.set(.22,.2,.12);catHead.rotation.set(.3,.35,.18);cat.add(catHead);
const HEAD_REST={y:.2,rx:.3};
add(catHead,Sph(.12,48,32),headMat).scale.set(1.14,.94,1);
const muzzleTex=tex(cnv(256,128,g=>{g.fillStyle=CREAM;g.fillRect(0,0,256,128);g.strokeStyle='#8A5A48';g.lineWidth=3;g.lineCap='round';
  g.beginPath();g.moveTo(64,58);g.lineTo(64,70);g.moveTo(50,68);g.quadraticCurveTo(57,78,64,70);g.quadraticCurveTo(71,78,78,68);g.stroke()}));
add(catHead,Sph(.045,28,20),M('#fff',{map:muzzleTex,roughness:1}),0,-.035,.094,{cast:false}).scale.set(1.25,.78,.85);
add(catHead,Sph(.013,16,12),M('#E88A9A',{roughness:.6}),0,-.017,.13,{cast:false}).scale.set(1.3,.85,.7);
function earGeo(s){const sh=new THREE.Shape();sh.moveTo(-.05*s,0);sh.quadraticCurveTo(-.03*s,.06*s,-.006*s,.085*s);sh.quadraticCurveTo(0,.092*s,.006*s,.085*s);sh.quadraticCurveTo(.03*s,.06*s,.05*s,0);sh.quadraticCurveTo(0,-.012*s,-.05*s,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:.006*s,bevelEnabled:true,bevelThickness:.007*s,bevelSize:.006*s,bevelSegments:3,curveSegments:10});g.translate(0,0,-.003*s);return g}
const ears=[-1,1].map(s=>{const e=new THREE.Group();e.position.set(s*.066,.072,-.005);e.rotation.set(-.18,s*.25,-s*.32);catHead.add(e);
  add(e,earGeo(1),M(ORANGE_D,{roughness:1}));add(e,earGeo(.62),M('#F5A8B4',{roughness:.8}),0,.008,.009,{cast:false});return e});
{const wp=[];[-1,1].forEach(s=>[-.012,.0,.012].forEach((dy,i)=>{wp.push(s*.05,-.036+dy*.4,.11, s*.16,-.034+dy*2.2-(i-1)*.004,.085)}));
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));catHead.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:'#FFF8EE',transparent:true,opacity:.65})))}
const pawMat=M(CREAM,{roughness:1});
[[.15,.085,.17],[.07,.08,.2]].forEach(([x,y,z])=>add(cat,Sph(.042,20,16),pawMat,x,y,z,{cast:false}).scale.set(1.1,.62,1.4));
/* tail: a tapered, ringed tube that wraps around the front of the loaf */
const tailRoot=new THREE.Vector3(-.3,.12,-.04);
const catTail=new THREE.Group();catTail.position.copy(tailRoot);cat.add(catTail);
{const curve=new THREE.CatmullRomCurve3([[-.3,.12,-.04],[-.34,.1,.1],[-.22,.085,.22],[-.04,.08,.27],[.11,.085,.25]].map(a=>new THREE.Vector3(...a).sub(tailRoot)));
  const TS=48,RS=14,geo=new THREE.TubeGeometry(curve,TS,.045,RS),pos=geo.attributes.position,P=new THREE.Vector3(),C=new THREE.Vector3();
  for(let i=0;i<=TS;i++){curve.getPointAt(i/TS,C);const k=1-.45*(i/TS);for(let j=0;j<=RS;j++){const n=i*(RS+1)+j;P.fromBufferAttribute(pos,n).sub(C).multiplyScalar(k).add(C);pos.setXYZ(n,P.x,P.y,P.z)}}
  const tt=tex(cnv(512,64,(g,w,h)=>{g.fillStyle=ORANGE;g.fillRect(0,0,w,h);g.filter='blur(3px)';g.fillStyle=STRIPE;for(let x=30;x<w*.85;x+=46){g.fillRect(x,0,16,h)}g.fillStyle=ORANGE_D;g.fillRect(w*.86,0,w*.14,h)}));
  add(catTail,geo,M('#fff',{map:tt,roughness:1}));const end=curve.getPointAt(1);add(catTail,Sph(.025,16,12),M(ORANGE_D,{roughness:1}),end.x,end.y,end.z)}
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
item('radio',radio,{title:'Radio',hint:'lofi beats',action:'radio'});

/* ---------- chair, floor lamp, paper lantern, rug ---------- */
const chair=new THREE.Group(),seatSw=new THREE.Group();chair.position.set(.45,0,-1.5);room.add(chair);chair.add(seatSw);
{const ch=chair;const up=new THREE.MeshPhysicalMaterial({color:'#E9DFCF',roughness:.95,sheen:.5,sheenColor:new THREE.Color('#FFF5E8'),sheenRoughness:.8}),sage=new THREE.MeshPhysicalMaterial({color:'#9FB092',roughness:.95,sheen:.4,sheenColor:new THREE.Color('#E6F0DC')}),wal=M('#5E3F2C',{roughness:.45});
  const bend=(g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)-x*x*k)}g.computeVertexNormals();return g};
  add(seatSw,new RoundedBoxGeometry(.6,.12,.56,5,.05),up,0,.52,0);add(seatSw,new RoundedBoxGeometry(.5,.06,.44,5,.028),sage,0,.6,-.01);
  const back=add(seatSw,bend(new RoundedBoxGeometry(.66,.5,.1,6,.045),.55),up,0,.88,.29);back.rotation.x=-.12;
  [-1,1].forEach(sx=>{add(seatSw,new RoundedBoxGeometry(.06,.05,.4,3,.02),wal,sx*.32,.74,.02);add(seatSw,new RoundedBoxGeometry(.04,.18,.04,3,.015),wal,sx*.32,.64,.16)});
  
  add(ch,Cyl(.028,.028,.45,12),brass,0,.27,0);
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;const l=add(ch,new RoundedBoxGeometry(.32,.035,.05,2,.015),wal,Math.cos(a)*.16,.06,Math.sin(a)*.16);l.rotation.y=-a;add(ch,Sph(.03,10,8),metal,Math.cos(a)*.3,.03,Math.sin(a)*.3)}}
const fl=new THREE.Group();fl.position.set(4.5,0,1.0);room.add(fl);
add(fl,Cyl(.22,.25,.04,28),metal,0,.02,0);add(fl,Cyl(.02,.02,1.95,10),metal,0,1.0,0);
add(fl,Cyl(.2,.36,.46,32,true),M('#F3DFC0',{emissive:'#FFB86B',emissiveIntensity:.9,side:THREE.DoubleSide,roughness:1}),0,2.05,0,{cast:false});
const flLight=new THREE.PointLight('#FFC27A',3,7,1.6);flLight.position.y=1.95;fl.add(flLight);
/* a soft, central warm fill so both halves of the room read evenly */
const fillLight=new THREE.PointLight('#FFE3C6',1,14,1.05);fillLight.position.set(.9,4.3,1.5);room.add(fillLight);
const lantern=new THREE.Group();lantern.position.set(3.0,4.45,-1.5);lantern.scale.setScalar(.85);room.add(lantern);
add(lantern,Cyl(.004,.004,1.0,4),M('#222'),0,.5,0,{cast:false});
const lanternMat=new THREE.MeshStandardMaterial({color:'#FFF1DC',emissive:'#FFC98A',emissiveIntensity:1.4,roughness:1});
const lanternBall=add(lantern,Sph(.3,28,20),lanternMat,0,-.25,0,{cast:false});lanternBall.scale.y=.9;
for(let i=-2;i<=2;i++)add(lantern,new THREE.TorusGeometry(Math.sqrt(.09-(i*.1)**2)+.003,.003,4,40),M('#E8D6BC'),0,-.25+i*.1*.9,0,{cast:false}).rotation.x=Math.PI/2;
const lanternLight=new THREE.PointLight('#FFC98A',1.2,7,1.8);lanternLight.position.y=-.3;lantern.add(lanternLight);
item('lantern',lantern,{title:'Paper lantern',hint:'click to switch it on / off',action:'lantern'});
/* a fluffy cream rug: stacked shells, each keeping only the longer fibres, so it reads as deep, soft pile */
{const N=18,fur=cnv(1024,1024,(g,w,h)=>{const R=rng(77);g.fillStyle='#000';g.fillRect(0,0,w,h);
    for(let i=0;i<70000;i++){const x=R()*w,y=R()*h,r=Math.hypot(x-w/2,y-h/2)/(w/2),edge=1-ss(.8,1,r+(R()-.5)*.1);if(edge<=0)continue;
      const c=.55+.45*Math.sin(x*.045+Math.sin(y*.03)*2)*Math.sin(y*.05+Math.sin(x*.02)*2),v=Math.min(1,Math.pow(R(),.55)*edge*(.75+.35*c));g.fillStyle=`rgb(${v*255|0},${v*255|0},${v*255|0})`;g.beginPath();g.arc(x,y,1.6+R()*2.2,0,7);g.fill()}
    g.filter='blur(1.4px)';g.drawImage(g.canvas,0,0);g.filter='none'});
  const ft=new THREE.CanvasTexture(fur),geo=new THREE.CircleGeometry(1.75,72);geo.rotateX(-Math.PI/2);const base=new THREE.Color('#BCAE9C'),tip=new THREE.Color('#F6EEE2');
  for(let i=0;i<N;i++){const k=i/(N-1),m=new THREE.MeshStandardMaterial({color:base.clone().lerp(tip,Math.pow(k,.55)),alphaMap:ft,alphaTest:.03+k*.83,roughness:1});
    const l=new THREE.Mesh(geo,m);l.position.set(.3,.004+k*.06,-.05);l.scale.set(1+k*.01,1,1+k*.01);l.receiveShadow=true;room.add(l)}}
/* ---------- cosy extras: sheer curtains, hanging plants, a pouf with a blanket, polaroids ---------- */
{const rod=add(room,Cyl(.018,.018,6.4,12),brass,WCX,4.56,WZ+.24,{cast:false});rod.rotation.z=Math.PI/2;[-3.2,3.2].forEach(x=>add(room,Sph(.035,12,10),brass,WCX+x,4.56,WZ+.24,{cast:false}))}
const curtains=[];
let curtainMat;
{const ct=tex(cnv(256,512,(g,w,h)=>{g.fillStyle='#F3E9DA';g.fillRect(0,0,w,h);const R=rng(3);for(let i=0;i<1400;i++){g.fillStyle=`rgba(${R()<.5?255:200},${R()<.5?240:190},${R()<.5?235:200},.08)`;g.fillRect(R()*w,R()*h,1,2+R()*4)}
    for(let x=0;x<w;x+=18){const fg=g.createLinearGradient(x,0,x+18,0);fg.addColorStop(0,'rgba(120,60,60,.0)');fg.addColorStop(.5,'rgba(130,100,70,.16)');fg.addColorStop(1,'rgba(120,60,60,0)');g.fillStyle=fg;g.fillRect(x,0,18,h)}}));
  const mat=new THREE.MeshStandardMaterial({map:ct,transparent:true,opacity:.86,side:THREE.DoubleSide,roughness:1,emissive:'#FFD6AE',emissiveIntensity:.04,depthWrite:false});curtainMat=mat;
  [[-2.6,1],[2.6,-1]].forEach(([x,s])=>{const geo=new THREE.PlaneGeometry(.72,3.5,44,14);geo.translate(0,-1.75,0);const base=geo.attributes.position.array.slice();
    add(room,geo,mat,x,4.53,WZ+.25,{cast:false});curtains.push({geo,base,s})})}
function swayCurtains(t){curtains.forEach(({geo,base,s},ci)=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],k=-y/3.5;
    const m=RM?0:1;p.setZ(i,.085*Math.sin(x*34+ci)*(.55+k*.55)+.02*Math.sin(x*91+ci*3)+m*k*k*(.035*Math.sin(t*.6+ci*2+x*3)+.016*Math.sin(t*1.25+y*2)));p.setX(i,x*(1+k*.16)+s*k*k*.04+m*k*k*.012*Math.sin(t*.45+ci))}p.needsUpdate=true;geo.computeVertexNormals()})}
/* macramé hangers with trailing ivy */
[[-4.35,-1.9],[4.5,-.5]].forEach(([x,z],i)=>{const y=3.45;
  for(let k=0;k<3;k++){const a=k/3*Math.PI*2+.3,bx=x+Math.cos(a)*.12,bz=z+Math.sin(a)*.12,top=new THREE.Vector3(x,5.2,z),bot=new THREE.Vector3(bx,y+.18,bz),len=top.distanceTo(bot);
    const c=add(room,Cyl(.006,.006,len,5),M('#E8D9C0',{roughness:1}),(x+bx)/2,(5.2+y+.18)/2,(z+bz)/2,{cast:false});c.lookAt(top);c.rotateX(Math.PI/2)}
  makePlant(i?'Ivy':'String of hearts',room,new THREE.Vector3(x,y,z),{kind:'trailing',pot:i?'#E9DCCB':'#D98C6E',potR:.13,scale:1.35,flowerCol:i?'#FFFFFF':'#F49AC1'})});
let hugTeddy=()=>{};
/* a plush terracotta beanbag: a tall, back-leaning teardrop with a seat pressed into the front, stitched gores,
   a cream woven cushion against the back and a sage knitted throw slung over the right shoulder */
{const pf=new THREE.Group();pf.position.set(-3.85,0,-.8);pf.rotation.y=.85;room.add(pf);
  const sx_=v=>v<0?-1:1;
  const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};
  // shape as a function of sphere direction (polar th from +y, azimuth ph), so the throw can follow it exactly
  const surf=(th,ph,out=new THREE.Vector3())=>{const sy=Math.cos(th),sr=Math.sin(th),cx=sr*Math.cos(ph),cz=sr*Math.sin(ph),t=(sy+1)/2;
    const R=.7*(1-.6*Math.pow(t,1.5))*(1+.12*Math.sin(Math.PI*Math.min(1,t*1.5)));
    let x=cx*R,z=cz*R-.3*t*t,y=t*1.0;
    const fr=ss(-.25,.85,Math.sin(ph))*ss(.25,.8,t);y-=fr*.42*t;z-=fr*.12;                                            // the front sinks into a seat
    const d2=x*x*1.2+(y-.5)**2*1.8+(z-.12)**2,carve=.2*Math.exp(-d2/.07);y-=carve*.8;z-=carve*.5;            // a body-shaped hollow
    const k=1+(.014*Math.sin(ph*8+th*5)+.008*Math.sin(ph*15-th*9))*ss(.15,.75,t)+.03*Math.cos(ph-2.2)*sr;     // soft folds + slouch
    x*=k;z*=k;y=smax(y,.05,.12)-.05;return out.set(x,y,z)};
  const nrm=(th,ph)=>{const e=.003,a=surf(th,ph),b=surf(th+e,ph).sub(a),c=surf(th,ph+e).sub(a);const n=c.cross(b).normalize();const t=(Math.cos(th)+1)/2,o=a.clone().sub(new THREE.Vector3(0,Math.min(a.y,.55),-.3*t*t));return n.dot(o)<0?n.negate():n};
  {const bg=new THREE.SphereGeometry(1,96,64),p=bg.attributes.position,v=new THREE.Vector3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const th=Math.acos(Math.max(-1,Math.min(1,v.y))),ph=Math.atan2(v.z,v.x);surf(th,ph,v);p.setXYZ(i,v.x,v.y,v.z)}
    bg.computeVertexNormals();
    // linen-weave terracotta with six stitched gores and a seam round the base
    const C=1024,fab=cnv(C,512,(g,w,h)=>{g.fillStyle='#B9654A';g.fillRect(0,0,w,h);const R=rng(8);
      for(let y=0;y<h;y+=3)for(let x=(y/3)%2*3;x<w;x+=6){g.fillStyle=`rgba(${R()<.5?'255,210,180':'70,30,20'},${.05+R()*.05})`;g.fillRect(x,y,3,2)}
      for(let i=0;i<4000;i++){g.fillStyle=`rgba(${R()<.5?'255,225,200':'60,25,15'},.05)`;g.fillRect(R()*w,R()*h,1+R()*2,1)}
      const seam=(x0,y0,x1,y1)=>{g.strokeStyle='rgba(70,28,18,.5)';g.lineWidth=5;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.setLineDash([7,6]);g.strokeStyle='rgba(240,180,140,.55)';g.lineWidth=1.6;
        const ox=y0===y1?0:5,oy=y0===y1?5:0;[-1,1].forEach(s=>{g.beginPath();g.moveTo(x0+ox*s,y0+oy*s);g.lineTo(x1+ox*s,y1+oy*s);g.stroke()});g.setLineDash([])};
      for(let k=0;k<6;k++){const x=(k+.5)/6*w;seam(x,h*.04,x,h*.93)}seam(0,h*.86,w,h*.86)});
    const bump=cnv(C,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=3)for(let x=(y/3)%2*3;x<w;x+=6){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x,y,3,2)}
      g.strokeStyle='#202020';g.lineWidth=6;for(let k=0;k<6;k++){const x=(k+.5)/6*w;g.beginPath();g.moveTo(x,h*.04);g.lineTo(x,h*.93);g.stroke()}g.beginPath();g.moveTo(0,h*.86);g.lineTo(w,h*.86);g.stroke()});
    const fm=tex(fab),bm=new THREE.CanvasTexture(bump);
    add(pf,bg,new THREE.MeshPhysicalMaterial({map:fm,bumpMap:bm,bumpScale:1.6,roughness:.95,sheen:.5,sheenColor:new THREE.Color('#FFC7A8'),sheenRoughness:.7}),0,0,0)}
  // cream woven cushion, upright, settled into the seat against the back
  {const g=new THREE.SphereGeometry(1,40,24),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r2=x*x+y*y;p.setXYZ(i,sx_(x)*Math.pow(Math.abs(x),.5)*.2,sx_(y)*Math.pow(Math.abs(y),.5)*.19,z*.07*(1-.5*r2))}
    g.computeVertexNormals();
    const wv=cnv(256,256,(gg,w,h)=>{gg.fillStyle='#E9D6B4';gg.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){const hz=((x+y)/8)%2;gg.fillStyle=hz?'rgba(255,248,230,.55)':'rgba(150,120,80,.35)';gg.beginPath();gg.ellipse(x+4,y+4,hz?3.6:2,hz?2:3.6,0,0,7);gg.fill()}});
    const wt=tex(wv,{repeat:[2,2]}),wb=new THREE.CanvasTexture(wv);wb.wrapS=wb.wrapT=THREE.RepeatWrapping;wb.repeat.set(2,2);
    const c=add(pf,g,new THREE.MeshPhysicalMaterial({map:wt,bumpMap:wb,bumpScale:1.4,roughness:1,sheen:.4,sheenColor:new THREE.Color('#FFF6E6')}),-.03,.66,-.1);c.rotation.set(-.38,.08,.04)}
  // sage knitted throw: rows walk down the bag from the right shoulder, leave it where it curves under, then hang; real thickness + fringe
  {const kc=cnv(256,256,(g,w,h)=>{g.fillStyle='#8E9C70';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle='rgba(40,55,30,.28)';g.fillRect(x+14,0,2,h)}
      for(let y=0;y<h;y+=10)for(let x=0;x<w;x+=16){g.fillStyle='rgba(225,236,200,.45)';g.beginPath();g.ellipse(x+4.5,y+5,3.4,5.6,.55,0,7);g.fill();g.beginPath();g.ellipse(x+10.5,y+5,3.4,5.6,-.55,0,7);g.fill();
        g.fillStyle='rgba(45,60,32,.3)';g.fillRect(x+7,y,2,10)}});
    const kt=tex(kc,{repeat:[5,7]}),kb=new THREE.CanvasTexture(kc);kb.wrapS=kb.wrapT=THREE.RepeatWrapping;kb.repeat.set(5,7);
    const phC=-.05,th0=.95,NS=200,pts=[],nrms=[];
    for(let i=0;i<=NS;i++){const th=th0+(Math.PI*.95-th0)*i/NS;pts.push(surf(th,phC));nrms.push(nrm(th,phC))}
    let iH=NS;for(let i=10;i<=NS;i++)if(pts[i].y<.45&&nrms[i].y<-.05){iH=i;break}                // where the bag starts curving under
    const dist=[0];for(let i=1;i<=iH;i++)dist.push(dist[i-1]+pts[i].distanceTo(pts[i-1]));
    const sH=dist[iH],LEN=sH+Math.max(.05,pts[iH].y-.2),HW=.34,CU=18,CV=64,T=.014;
    const front=[],back=[],uvs=[];const P=new THREE.Vector3();
    for(let j=0;j<=CV;j++)for(let i=0;i<=CU;i++){const u=i/CU*2-1,s=j/CV*LEN;let n;
      if(s<=sH){let k=0;while(k<iH-1&&dist[k+1]<s)k++;const f=(s-dist[k])/(dist[k+1]-dist[k]+1e-6),th=th0+(Math.PI*.95-th0)*(k+f)/NS,base=surf(th,phC),rho=Math.max(.12,Math.hypot(base.x,base.z+.3*((Math.cos(th)+1)/2)**2));
        const ph=phC+u*HW/rho;surf(th,ph,P);n=nrm(th,ph)}
      else{const e=s-sH,th=th0+(Math.PI*.95-th0)*iH/NS,rho=Math.max(.12,Math.hypot(pts[iH].x,pts[iH].z));surf(th,phC+u*HW/rho,P);n=nrm(th,phC+u*HW/rho);n.y=0;n.normalize();P.y-=e;P.addScaledVector(n,.02+e*.08)}
      const fold=.03*Math.sin(u*Math.PI*2.6+s*2)*ss(.1,.6,s)+.012*Math.sin(u*9-s*4),edge=.025*u*u;      // cascading folds, edges curling off the bag
      P.addScaledVector(n,.03+Math.max(0,fold)+edge*ss(.2,.6,s));front.push(P.x,P.y,P.z);back.push(P.x-n.x*T,P.y-n.y*T,P.z-n.z*T);uvs.push(i/CU,1-j/CV)}
    const V=(CU+1)*(CV+1),pos=new Float32Array(V*6),uv=new Float32Array(V*4);pos.set(front);pos.set(back,V*3);uv.set(uvs);uv.set(uvs,V*2);
    const idx=[],id=(i,j)=>j*(CU+1)+i;
    for(let j=0;j<CV;j++)for(let i=0;i<CU;i++){const a=id(i,j),b=id(i+1,j),c=id(i,j+1),d=id(i+1,j+1);idx.push(a,c,b,b,c,d,a+V,b+V,c+V,b+V,d+V,c+V)}
    const rim=(a,b)=>idx.push(a,b,a+V,b,b+V,a+V);
    for(let j=0;j<CV;j++){rim(id(0,j+1),id(0,j));rim(id(CU,j),id(CU,j+1))}for(let i=0;i<CU;i++){rim(id(i,0),id(i+1,0));rim(id(i+1,CV),id(i,CV))}
    const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(pos,3));tg.setAttribute('uv',new THREE.BufferAttribute(uv,2));tg.setIndex(idx);tg.computeVertexNormals();
    const knitM=new THREE.MeshPhysicalMaterial({map:kt,bumpMap:kb,bumpScale:3.5,color:'#fff',roughness:1,sheen:.7,sheenColor:new THREE.Color('#E4EED6'),side:THREE.DoubleSide});
    const bl=add(pf,tg,knitM,0,0,0);bl.castShadow=true;
    // fringe: twisted tassels hanging from the bottom edge
    const tas=[],last=CV*(CU+1);for(let i=0;i<=CU;i++)for(const fr of [0,.5]){if(i===CU&&fr)continue;const A=new THREE.Vector3(front[(last+i)*3],front[(last+i)*3+1],front[(last+i)*3+2]);
      if(fr){const j=last+i+1;A.lerp(new THREE.Vector3(front[j*3],front[j*3+1],front[j*3+2]),.5)}const L=rand(.09,.13),tg2=new THREE.CylinderGeometry(.006,.004,L,5);tg2.translate(0,-L/2,0);tg2.rotateZ(rand(-.12,.12));tg2.translate(A.x,A.y-.005,A.z);tas.push(tg2)}
    add(pf,mergeGeometries(tas),M('#8A986C',{roughness:1}),0,0,0,{cast:false})}
  // a paperback resting by the bag
  add(pf,new RoundedBoxGeometry(.24,.035,.17,2,.008),M('#E9D8C4',{roughness:.8}),-.7,.018,.45).rotation.y=.6;
  add(pf,new RoundedBoxGeometry(.22,.03,.16,2,.008),M('#C98468',{roughness:.8}),-.68,.05,.44).rotation.y=.35
  // a cuddly teddy bear sitting in the seat, leaning back on the cushion (click: a hug)
  {const fur=cnv(256,256,(g,w,h)=>{const R=rng(88);g.fillStyle='#B98257';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const x=R()*w,y=R()*h,a=R()*6.3,l=2+R()*4;
      g.strokeStyle=R()<.5?'rgba(235,190,140,.35)':'rgba(110,65,35,.3)';g.lineWidth=1+R();g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}});
    const fm=tex(fur,{repeat:[2,2]}),fb=new THREE.CanvasTexture(fur);fb.wrapS=fb.wrapT=THREE.RepeatWrapping;fb.repeat.set(2,2);
    const furM=new THREE.MeshPhysicalMaterial({map:fm,bumpMap:fb,bumpScale:2.2,roughness:1,sheen:1,sheenRoughness:.6,sheenColor:new THREE.Color('#F6D3A8')});
    const cream=new THREE.MeshPhysicalMaterial({color:'#F1DFC4',bumpMap:fb,bumpScale:1.4,roughness:1,sheen:.8,sheenColor:new THREE.Color('#FFF3E2')});
    const bead=new THREE.MeshPhysicalMaterial({color:'#1E1614',roughness:.15,clearcoat:1}),bow=M('#E59AAE',{roughness:.7});
    const bear=new THREE.Group();bear.position.set(0,.232,.07);bear.rotation.set(-.14,.08,0);bear.scale.setScalar(1.15);pf.add(bear);
    const S=(r,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=add(bear,new THREE.SphereGeometry(r,24,18),m,x,y,z);o.scale.set(sx,sy,sz);return o};
    S(.11,furM,0,.12,0,1,1.15,.9);S(.074,cream,0,.11,.068,1,1.12,.5);
    const head=new THREE.Group();head.position.set(0,.3,.02);bear.add(head);
    const H=(r,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=add(head,new THREE.SphereGeometry(r,24,18),m,x,y,z);o.scale.set(sx,sy,sz);return o};
    H(.086,furM,0,0,0,1.05,.95,.95);H(.038,cream,0,-.018,.072,1.18,.85,.9);H(.012,bead,0,-.004,.106,1.35,.9,.8);
    [-1,1].forEach(s=>{H(.009,bead,s*.031,.02,.074);H(.033,furM,s*.066,.066,-.004,1,1,.55);H(.02,cream,s*.066,.066,.012,1,1,.4)});
    const mouth=new THREE.Mesh(new THREE.TorusGeometry(.011,.0018,6,16,Math.PI),bead);mouth.position.set(0,-.03,.103);mouth.rotation.set(0,0,Math.PI);head.add(mouth);
    [-1,1].forEach(s=>{const a=S(.045,furM,s*.112,.15,.035,.8,1.6,.8);a.rotation.set(-.45,0,s*.55);S(.05,furM,s*.062,.035,.09,.9,.85,1.55);S(.031,cream,s*.062,.035,.163,1,1,.32)});
    add(bear,new THREE.TorusGeometry(.062,.011,8,28),bow,0,.21,0,{cast:false}).rotation.x=Math.PI/2-.15;
    [-1,1].forEach(s=>{const c=add(bear,new THREE.ConeGeometry(.022,.045,12),bow,s*.024,.205,.066,{cast:false});c.rotation.set(.1,0,s*Math.PI/2)});add(bear,new THREE.SphereGeometry(.012,12,10),bow,0,.205,.068,{cast:false});
    item('teddy',bear,{title:'Teddy',hint:'give me a hug ♡',action:'teddy'});
    hugTeddy=()=>{gsap.killTweensOf([bear.scale,head.rotation]);gsap.fromTo(bear.scale,{x:1.15,y:1.15,z:1.15},{x:1.15,y:1.15,z:1.15,keyframes:[{x:1.24,y:1.06,z:1.24,duration:.18},{x:1.12,y:1.19,z:1.12,duration:.22},{x:1.15,y:1.15,z:1.15,duration:.3}],ease:'sine.inOut'});
      gsap.fromTo(head.rotation,{z:0},{z:0,keyframes:[{z:.22,duration:.3},{z:-.12,duration:.3},{z:0,duration:.35}],ease:'sine.inOut'})}}
}
/* soft contact shadow so the bag sinks into the rug */
{const sh=tex(cnv(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,64,10,64,64,64);r.addColorStop(0,'rgba(40,20,10,.75)');r.addColorStop(.6,'rgba(40,20,10,.35)');r.addColorStop(1,'rgba(40,20,10,0)');g.fillStyle=r;g.fillRect(0,0,w,h)}));
  const m=add(room,new THREE.PlaneGeometry(1.75,1.75),new THREE.MeshBasicMaterial({map:sh,transparent:true,depthWrite:false,opacity:.7}),-3.85,.007,-.8,{cast:false});m.rotation.x=-Math.PI/2;m.renderOrder=2}
/* ---------- a tiny procedural painter: layered gouache-style landscapes for the frames and polaroids ---------- */
function painting(W,H,o){const px=o.pixel||1,w=Math.round(W/px),h=Math.round(H/px);
  const art=cnv(w,h,g=>{const R=rng(o.seed||1),hz=h*(o.horizon||.62),ground=o.water?hz:h;
    const sk=g.createLinearGradient(0,0,0,hz);o.sky.forEach((c,i)=>sk.addColorStop(i/(o.sky.length-1),c));g.fillStyle=sk;g.fillRect(0,0,w,h);
    if(o.stars)for(let i=0;i<o.stars;i++){g.fillStyle=`rgba(255,248,230,${.25+R()*.7})`;const s=R()<.1?1.6:.8;g.fillRect(R()*w,R()*hz*.8,s*Math.max(1,w/300),s*Math.max(1,w/300))}
    if(o.sun){const [sx,sy,sr,sc,glow]=o.sun,X=sx*w,Y=sy*h,r=sr*w,gl=g.createRadialGradient(X,Y,r*.6,X,Y,r*5);gl.addColorStop(0,glow||sc);gl.addColorStop(1,'rgba(255,255,255,0)');
      g.globalAlpha=.5;g.fillStyle=gl;g.fillRect(0,0,w,h);g.globalAlpha=1;g.fillStyle=sc;g.beginPath();g.arc(X,Y,r,0,7);g.fill();
      if(o.crescent){g.fillStyle=o.sky[0];g.beginPath();g.arc(X+r*.45,Y-r*.2,r*.92,0,7);g.fill()}}
    if(o.aurora){g.save();g.globalCompositeOperation='screen';for(let k=0;k<3;k++){g.beginPath();const y0=h*(.12+k*.07);g.moveTo(0,y0);for(let x=0;x<=w;x+=w/24)g.lineTo(x,y0+Math.sin(x/w*7+k*2)*h*.04);
        g.strokeStyle=o.aurora[k%o.aurora.length];g.globalAlpha=.22;g.lineWidth=h*.07;g.filter=`blur(${Math.max(2,w/60)}px)`;g.stroke()}g.restore();g.filter='none'}
    // soft cumulus clouds: a shaded underside, a lit top
    (o.clouds||[]).forEach(cl=>{for(let n=0;n<cl.n;n++){const cx=R()*w,cy=h*(cl.y0+R()*(cl.y1-cl.y0)),s=w*(cl.s||.09)*(.6+R()*.8),blobs=[];
      for(let b=0;b<7;b++)blobs.push([cx+(R()-.5)*s*2.6,cy-Math.abs(R()-.5)*s*1.1*(1-Math.abs(b-3)/4),s*(.45+R()*.5)]);
      g.filter=`blur(${Math.max(.6,w/400)}px)`;g.fillStyle=cl.shade;blobs.forEach(([x,y,r])=>{g.beginPath();g.ellipse(x,y+r*.18,r,r*.8,0,0,7);g.fill()});
      g.fillStyle=cl.lit;blobs.forEach(([x,y,r])=>{g.beginPath();g.ellipse(x-r*.08,y-r*.08,r*.86,r*.68,0,0,7);g.fill()});g.filter='none'}});
    // mountain / hill bands, far to near, with rim light, snow and pines
    (o.ridges||[]).forEach((rd,ri)=>{const waves=[1,2.3,5.1,11.7,23].map((f,k)=>({a:Math.pow(.5,k),f:f*(rd.f||1)*Math.PI*2/w,p:R()*9}));
      const Y=x=>{let v=0,t=0;waves.forEach(({a,f,p})=>{v+=a*(rd.jag?1-Math.abs(Math.sin(x*f*.5+p)):Math.sin(x*f+p));t+=a});return h*rd.top-(v/t)*h*rd.amp};
      const path=()=>{g.beginPath();g.moveTo(0,ground+1);for(let x=0;x<=w;x+=Math.max(1,w/180))g.lineTo(x,Y(x));g.lineTo(w,ground+1);g.closePath()};
      path();g.fillStyle=rd.c;g.fill();
      g.save();path();g.clip();
      const sh=g.createLinearGradient(0,h*(rd.top-rd.amp),0,ground);sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(1,rd.base||'rgba(0,0,0,.12)');g.fillStyle=sh;g.fillRect(0,0,w,h);
      if(rd.snow){const sg=g.createLinearGradient(0,h*(rd.top-rd.amp),0,h*(rd.top-rd.amp*.15));sg.addColorStop(0,rd.snow);sg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sg;g.fillRect(0,0,w,h)}
      if(rd.trees){g.fillStyle=rd.tc||'rgba(20,30,25,.55)';for(let k=0;k<rd.trees;k++){const x=R()*w,b=Y(x)+R()*(ground-Y(x))*.7+2,s=w*(rd.ts||.012)*(.6+R()*.7);
        for(let t=0;t<3;t++){g.beginPath();g.moveTo(x,b-s*(3.2-t*.9));g.lineTo(x+s*(.55+t*.25),b-s*(1.4-t*.7)*.9);g.lineTo(x-s*(.55+t*.25),b-s*(1.4-t*.7)*.9);g.fill()}}}
      g.restore();
      if(rd.rim){g.beginPath();for(let x=0;x<=w;x+=Math.max(1,w/180))x?g.lineTo(x,Y(x)):g.moveTo(x,Y(x));g.strokeStyle=rd.rim;g.lineWidth=Math.max(1,w/260);g.globalAlpha=.7;g.stroke();g.globalAlpha=1}});
    // still water: mirror what is above the horizon, darken it, add shimmer
    if(o.pre)o.pre(g,w,h,R);
    if(o.water){g.save();g.translate(0,2*hz);g.scale(1,-1);g.globalAlpha=.6;g.drawImage(g.canvas,0,0,w,hz,0,0,w,hz);g.restore();
      const wg=g.createLinearGradient(0,hz,0,h);wg.addColorStop(0,'rgba(0,0,0,0)');wg.addColorStop(1,o.water);g.fillStyle=wg;g.fillRect(0,hz,w,h-hz);
      for(let i=0;i<w/2;i++){const y=hz+Math.pow(R(),1.4)*(h-hz),l=w*(.01+R()*.05);g.fillStyle=`rgba(255,240,225,${.05+R()*.14})`;g.fillRect(R()*w,y,l,Math.max(1,w/400))}}
    if(o.fg){g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=w/60)g.lineTo(x,h*o.fg.top-Math.sin(x/w*3+1)*h*.025);g.lineTo(w,h);g.fillStyle=o.fg.c;g.fill();
      (o.fg.flowers||[]).forEach(c=>{g.fillStyle=c;for(let i=0;i<w/6;i++){const x=R()*w,y=h*o.fg.top+R()*h*(1-o.fg.top)*.9;g.beginPath();g.arc(x,y,Math.max(.8,w/260)*(.6+R()),0,7);g.fill()}})}
    if(o.extra)o.extra(g,w,h,R);
    if(px===1){// gouache brush texture, paper grain and a soft vignette
      for(let i=0;i<w*h/55;i++){const x=R()*w,y=R()*h,l=2+R()*6,a=-.35+(R()-.5)*.5;g.strokeStyle=R()<.5?'rgba(255,250,240,.05)':'rgba(40,25,30,.05)';g.lineWidth=1+R()*1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
      const vg=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(40,20,30,.22)');g.fillStyle=vg;g.fillRect(0,0,w,h)}});
  if(px===1&&!o.mat)return art;
  return cnv(W,H,g=>{const m=o.mat?Math.round(W*o.mat):0;g.fillStyle=o.matCol||'#F4EEE3';g.fillRect(0,0,W,H);
    if(m){const R=rng(3);for(let i=0;i<W*H/40;i++){g.fillStyle=`rgba(${R()<.5?'255,255,255':'120,100,80'},.04)`;g.fillRect(R()*W,R()*H,1,1)}}
    g.imageSmoothingEnabled=px===1;g.drawImage(art,m,m,W-2*m,(o.matBottom?H-m*o.matBottom:H-m)-m);
    if(m){g.strokeStyle='rgba(60,40,30,.25)';g.lineWidth=2;g.strokeRect(m-1,m-1,W-2*m+2,(o.matBottom?H-m*o.matBottom:H-m)-m+2)}
    if(o.after)o.after(g,W,H)})}
const ARTS={
  fuji:()=>painting(360,500,{seed:4,mat:.075,horizon:.66,sky:['#F6C9C4','#FADCCB','#CFE0EE'],sun:[.78,.2,.05,'#FFF6E8','#FFE2CC'],
    clouds:[{n:3,y0:.12,y1:.26,s:.06,shade:'#E9B9BE',lit:'#FFF1E8'}],
    pre:(g,w,h)=>{const hz=h*.66,cx=w*.5;const mg=g.createLinearGradient(0,h*.28,0,hz);mg.addColorStop(0,'#7F8DBE');mg.addColorStop(1,'#56669A');g.fillStyle=mg;
      g.beginPath();g.moveTo(-w*.05,hz);g.quadraticCurveTo(w*.3,h*.5,cx-w*.07,h*.29);g.lineTo(cx+w*.07,h*.29);g.quadraticCurveTo(w*.7,h*.5,w*1.05,hz);g.closePath();g.fill();
      g.fillStyle='#FBF8F6';g.beginPath();g.moveTo(cx-w*.07,h*.29);g.lineTo(cx+w*.07,h*.29);g.quadraticCurveTo(cx+w*.14,h*.35,cx+w*.2,h*.4);
      for(let i=0;i<=8;i++){const x=cx+w*.2-i*w*.05,y=h*(.4+(i%2?.035:-.005)+(i>3&&i<6?.02:0));g.lineTo(x,y)}g.quadraticCurveTo(cx-w*.14,h*.35,cx-w*.07,h*.29);g.fill();
      g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(cx-w*.07,h*.29);g.lineTo(cx-w*.02,h*.29);g.lineTo(cx-w*.1,h*.4);g.lineTo(cx-w*.17,h*.4);g.fill();
      g.fillStyle='#3E5A55';g.beginPath();g.moveTo(0,hz+1);for(let x=0;x<=w;x+=w/40)g.lineTo(x,hz-h*.012-Math.abs(Math.sin(x*.37))*h*.012);g.lineTo(w,hz+1);g.fill()},
    water:'#55689A',
    extra:(g,w,h,R)=>{g.fillStyle='#3F5B45';g.beginPath();g.moveTo(0,h);g.lineTo(0,h*.6);g.quadraticCurveTo(w*.22,h*.55,w*.42,h*.78);g.lineTo(w*.5,h);g.fill();
      const px=w*.17,py=h*.64;for(let t=0;t<5;t++){const y=py-t*h*.042,ww=w*(.085-t*.011);g.fillStyle='#C8463D';g.fillRect(px-ww*.55,y-h*.03,ww*1.1,h*.03);g.fillStyle='#3B2E33';g.beginPath();g.moveTo(px-ww,y-h*.026);g.lineTo(px+ww,y-h*.026);g.lineTo(px+ww*.6,y-h*.042);g.lineTo(px-ww*.6,y-h*.042);g.fill()}
      g.fillStyle='#3B2E33';g.fillRect(px-1,py-h*.27,2,h*.06);
      g.strokeStyle='#5A3E36';g.lineWidth=w*.014;g.beginPath();g.moveTo(w*1.02,h*.04);g.quadraticCurveTo(w*.8,h*.1,w*.62,h*.06);g.moveTo(w*.84,h*.08);g.quadraticCurveTo(w*.78,h*.16,w*.7,h*.18);g.stroke();
      for(let i=0;i<120;i++){const a=R(),x=w*(.6+a*.45),y=h*(.03+R()*.16*(1-a*.3));g.fillStyle=['#F7B6C8','#FBD0DC','#F28FB0','#FFFFFF'][i%4];g.beginPath();g.arc(x,y,w*(.008+R()*.014),0,7);g.fill()}
      for(let i=0;i<40;i++){g.fillStyle='rgba(247,182,200,.9)';g.beginPath();g.ellipse(R()*w,h*(.2+R()*.75),w*.006,w*.004,R()*3,0,7);g.fill()}}}),
  santorini:()=>painting(300,380,{seed:12,mat:.075,horizon:.5,sky:['#8FC3EA','#CFE6F2','#FBEBD8'],sun:[.8,.16,.05,'#FFFDF2','#FFF1D2'],
    clouds:[{n:2,y0:.12,y1:.24,s:.1,shade:'#C8D8EA',lit:'#FFFFFF'}],water:'#1F4E8C',
    pre:(g,w,h)=>{g.fillStyle='#7FA0C4';g.beginPath();g.moveTo(w*.55,h*.5);g.quadraticCurveTo(w*.75,h*.45,w,h*.47);g.lineTo(w,h*.5);g.fill()},
    extra:(g,w,h,R)=>{g.fillStyle='#2A5C9A';g.fillRect(0,h*.5,w,h*.5);for(let i=0;i<60;i++){g.fillStyle=`rgba(255,255,255,${.08+R()*.18})`;g.fillRect(w*(.45+R()*.55),h*(.52+R()*.45),w*(.02+R()*.06),1.2)}
      g.fillStyle='#B98C6A';g.beginPath();g.moveTo(0,h*.3);g.quadraticCurveTo(w*.35,h*.34,w*.58,h*.62);g.quadraticCurveTo(w*.6,h*.85,w*.5,h);g.lineTo(0,h);g.fill();
      const houses=[];for(let r=0;r<8;r++)for(let c=0;c<7;c++){const x=w*(-.04+c*.085+r*.03+R()*.02),y=h*(.34+r*.065+c*.024+R()*.01);if(x<w*(.42+r*.02))houses.push([x,y,w*(.1+R()*.04),h*(.06+R()*.03)])}
      houses.sort((a,b)=>a[1]-b[1]).forEach(([x,y,ww,hh],i)=>{g.fillStyle='rgba(120,100,90,.25)';g.fillRect(x+ww*.12,y+hh*.12,ww,hh);g.fillStyle=i%5===2?'#F6E3C8':'#FBFAF6';g.fillRect(x,y,ww,hh);
        g.fillStyle='#2F5DA8';if(i%3===0){g.fillRect(x+ww*.35,y+hh*.45,ww*.22,hh*.55)}else{g.fillRect(x+ww*.2,y+hh*.35,ww*.16,hh*.24);g.fillRect(x+ww*.6,y+hh*.35,ww*.16,hh*.24)}
        if(i%6===1){g.fillStyle='#2F5DA8';g.beginPath();g.arc(x+ww*.5,y,ww*.38,Math.PI,0);g.fill();g.fillStyle='#FBFAF6';g.fillRect(x+ww*.48,y-ww*.5,ww*.04,ww*.14)}});
      g.fillStyle='#FBFAF6';g.fillRect(w*.36,h*.3,w*.08,h*.1);g.fillStyle='#2F5DA8';g.beginPath();g.arc(w*.4,h*.3,w*.05,Math.PI,0);g.fill();g.fillStyle='#E3C46A';g.fillRect(w*.395,h*.235,w*.01,h*.02);
      for(let i=0;i<70;i++){g.fillStyle=['#E8528A','#F27FAE','#C93D7A'][i%3];g.beginPath();g.arc(w*(R()*.55),h*(.42+R()*.5),w*(.006+R()*.01),0,7);g.fill()}}}),
  sea:()=>painting(360,500,{seed:21,mat:.075,horizon:.6,sky:['#1E2246','#3B386A','#7D6A9F'],stars:140,sun:[.34,.24,.06,'#FFF4DC','#B9A8EA'],
    clouds:[{n:3,y0:.34,y1:.48,s:.08,shade:'#4A4373',lit:'#8F80B7'}],ridges:[{c:'#33305C',top:.6,amp:.04,f:.45}],water:'#14162F',
    extra:(g,w,h)=>{const x=w*.8,b=h*.6;g.fillStyle='#2A2748';g.fillRect(x-w*.018,b-h*.14,w*.036,h*.14);g.fillStyle='#F3E6D2';g.fillRect(x-w*.018,b-h*.11,w*.036,h*.02);
      const bg=g.createRadialGradient(x,b-h*.15,1,x,b-h*.15,w*.25);bg.addColorStop(0,'rgba(255,224,160,.85)');bg.addColorStop(1,'rgba(255,224,160,0)');g.fillStyle=bg;g.fillRect(0,0,w,h);
      for(let i=0;i<40;i++){g.fillStyle=`rgba(255,244,220,${.1+Math.random()*.25})`;g.fillRect(w*.34-w*.05+Math.random()*w*.1,h*.62+Math.random()*h*.35,w*(.02+Math.random()*.05),1.5)}}}),
  start:()=>painting(300,420,{seed:9,pixel:4,horizon:.75,sky:['#2B2546','#5A3E7A','#D27FA2'],stars:30,sun:[.5,.44,.13,'#FFC58A','#FF8FA8'],
    ridges:[{c:'#7A5A96',top:.56,amp:.14,jag:1,f:.6,snow:'rgba(255,214,230,.7)',rim:'#FFB8C8'},{c:'#46356A',top:.67,amp:.05,f:1.3,trees:16,ts:.03,tc:'#221A3C'}],fg:{c:'#1B1530',top:.76},
    extra:(g,w,h)=>{const x=w*.46|0,y=h*.73|0;g.fillStyle='#F28FB0';g.fillRect(x,y-6,4,6);g.fillStyle='#FFE3B3';g.fillRect(x+1,y-9,3,3);g.fillStyle='#1B1530';g.fillRect(x+1,y-2,1,2);g.fillRect(x+3,y-2,1,2)},
    after:(g,w,h)=>{g.fillStyle='#1B1530';g.fillRect(0,h*.79,w,h*.21);g.fillStyle='#FFE3B3';g.font='800 40px "DM Sans"';g.textAlign='center';g.fillText('PRESS START',w/2,h*.885);
      g.font='700 22px Caveat';g.fillStyle='#F28FB0';g.fillText('game jam · 48 hours · no sleep',w/2,h*.955)}}),
  polaroids:[
    // Paris at sunset
    {seed:31,horizon:.86,sky:['#FFB38A','#F6A2A2','#A688BA'],sun:[.3,.62,.1,'#FFF0D0','#FFC9A0'],fg:{c:'#5A4A6A',top:.86},
      extra:(g,w,h)=>{const cx=w*.56,gy=h*.87,top=h*.14;g.fillStyle='#3B2F4A';g.beginPath();g.moveTo(cx-w*.22,gy);g.quadraticCurveTo(cx-w*.08,gy-h*.22,cx-w*.03,h*.42);g.lineTo(cx-w*.012,top);g.lineTo(cx+w*.012,top);g.lineTo(cx+w*.03,h*.42);
        g.quadraticCurveTo(cx+w*.08,gy-h*.22,cx+w*.22,gy);g.lineTo(cx+w*.13,gy);g.quadraticCurveTo(cx,gy-h*.2,cx-w*.13,gy);g.closePath();g.fill();g.fillRect(cx-w*.11,h*.63,w*.22,h*.02);g.fillRect(cx-w*.06,h*.45,w*.12,h*.015);g.fillRect(cx-1,top-h*.05,2,h*.05)}},
    // Singapore: Marina Bay at night
    {seed:32,horizon:.72,sky:['#1C1F45','#4A3B78','#C77FA6'],stars:25,water:'#151834',
      pre:(g,w,h)=>{const hz=h*.72;g.fillStyle='#2A2650';for(let i=0;i<9;i++){const x=w*(i/9),hh=h*(.08+((i*37)%5)*.03);g.fillRect(x,hz-hh,w*.09,hh)}
        [.3,.46,.62].forEach((x,i)=>{g.fillStyle='#E8E2F2';g.beginPath();g.moveTo(w*x,hz);g.lineTo(w*(x+.02),h*.44);g.lineTo(w*(x+.1),h*.44);g.lineTo(w*(x+.1),hz);g.fill();g.fillStyle='rgba(255,214,140,.8)';for(let k=0;k<7;k++)g.fillRect(w*(x+.035),h*(.48+k*.032),w*.05,1)});
        g.fillStyle='#E8E2F2';g.beginPath();g.moveTo(w*.26,h*.43);g.lineTo(w*.78,h*.41);g.lineTo(w*.76,h*.445);g.lineTo(w*.28,h*.45);g.fill()}},
    // Munich: Frauenkirche against the Alps
    {seed:33,horizon:.9,sky:['#8FC1E6','#DCEBF3'],ridges:[{c:'#B7C7DC',top:.62,amp:.2,jag:1,f:.8,snow:'rgba(255,255,255,.95)',rim:'#FFFFFF'}],fg:{c:'#7A5A4A',top:.9},
      extra:(g,w,h)=>{g.fillStyle='#A65F48';g.beginPath();g.moveTo(w*.18,h*.9);g.lineTo(w*.18,h*.66);g.lineTo(w*.5,h*.52);g.lineTo(w*.82,h*.66);g.lineTo(w*.82,h*.9);g.fill();
        [.3,.56].forEach(x=>{g.fillStyle='#B5715A';g.fillRect(w*x,h*.34,w*.14,h*.56);g.fillStyle='#8E4E3C';g.fillRect(w*(x+.03),h*.42,w*.025,h*.06);g.fillRect(w*(x+.085),h*.42,w*.025,h*.06);
          g.fillStyle='#5F9C8A';g.beginPath();g.ellipse(w*(x+.07),h*.31,w*.08,h*.06,0,0,7);g.fill();g.beginPath();g.moveTo(w*(x+.04),h*.28);g.quadraticCurveTo(w*(x+.07),h*.17,w*(x+.07),h*.15);g.quadraticCurveTo(w*(x+.07),h*.17,w*(x+.1),h*.28);g.fill()})}},
    // northern lights over a fjord
    {seed:34,horizon:.72,sky:['#0E1430','#1E2A52','#2E4A6A'],stars:60,aurora:['#6EE7B7','#34D399','#A78BFA'],ridges:[{c:'#1B2340',top:.66,amp:.14,jag:1,f:1.1,snow:'rgba(220,235,255,.5)'}],water:'#0B1026'},
    // Venice canal
    {seed:35,horizon:.68,sky:['#FFD3A0','#F6B9A0'],water:'#3E6E8E',
      pre:(g,w,h)=>{const hz=h*.68;[[0,.24,'#D9A066'],[.05,.3,'#E58F6A'],[.72,.3,'#E7B7A0'],[.8,.26,'#C9785A']].forEach(([x,top,c],i)=>{const left=x<.5;g.fillStyle=c;g.beginPath();
          if(left){g.moveTo(w*x,hz);g.lineTo(w*x,h*top);g.lineTo(w*(x+.28),h*(top+.12));g.lineTo(w*(x+.28),hz)}else{g.moveTo(w*(x+.2),hz);g.lineTo(w*(x+.2),h*top);g.lineTo(w*(x-.08),h*(top+.12));g.lineTo(w*(x-.08),hz)}g.fill();
          g.fillStyle='rgba(60,40,40,.45)';for(let k=0;k<3;k++)g.fillRect(w*(left?x+.06:x),h*(top+.12+k*.09),w*.04,h*.05)});
        g.fillStyle='#E9D8C4';g.fillRect(w*.47,h*.38,w*.06,hz-h*.38);g.beginPath();g.moveTo(w*.46,h*.38);g.lineTo(w*.5,h*.3);g.lineTo(w*.54,h*.38);g.fill()},
      extra:(g,w,h)=>{g.fillStyle='#1E1719';g.beginPath();g.moveTo(w*.3,h*.82);g.quadraticCurveTo(w*.5,h*.9,w*.72,h*.8);g.lineTo(w*.7,h*.83);g.quadraticCurveTo(w*.5,h*.92,w*.32,h*.85);g.fill();g.fillRect(w*.58,h*.7,w*.02,h*.12);g.beginPath();g.arc(w*.59,h*.68,w*.022,0,7);g.fill();
        g.strokeStyle='#1E1719';g.lineWidth=1.5;g.beginPath();g.moveTo(w*.6,h*.74);g.lineTo(w*.68,h*.9);g.stroke()}},
    // Seoul: the tower on the hill in cherry-blossom season
    {seed:36,horizon:.9,sky:['#C3B4E8','#F7C6D3','#FCE3EA'],ridges:[{c:'#6E9A78',top:.72,amp:.08,f:.6,trees:30,ts:.03,tc:'rgba(40,70,50,.6)'}],fg:{c:'#9CBF86',top:.9},
      extra:(g,w,h,R)=>{const x=w*.5,b=h*.66;g.fillStyle='#F4EEF6';g.fillRect(x-w*.016,h*.3,w*.032,b-h*.3);g.beginPath();g.ellipse(x,h*.32,w*.06,h*.03,0,0,7);g.fill();g.fillStyle='#8E7BB8';g.fillRect(x-w*.05,h*.325,w*.1,h*.008);
        g.fillStyle='#F4EEF6';g.fillRect(x-1,h*.14,2,h*.16);g.fillStyle='#FF8FA8';g.beginPath();g.arc(x,h*.14,1.5,0,7);g.fill();
        for(let i=0;i<90;i++){const side=i%2,cx=side?w*(.82+R()*.2):w*(R()*.2),cy=h*(.7+R()*.25);g.fillStyle=['#F7A9C2','#FBC7D6','#FFFFFF'][i%3];g.beginPath();g.arc(cx,cy,w*(.02+R()*.03),0,7);g.fill()}}}]};
/* polaroid garland on the right wall */
{const pts=[];for(let i=0;i<=20;i++){const t=i/20;pts.push(new THREE.Vector3(4.96,3.35-.22*Math.sin(t*Math.PI),-2.3+3.4*t))}
  const curve=new THREE.CatmullRomCurve3(pts);add(room,new THREE.TubeGeometry(curve,40,.004,4),M('#6B4A3A'),0,0,0,{cast:false});
  const scenes=[['#FFB38A','#8E5A9E','sun'],['#9CC9E8','#3E6E8E','peak'],['#FFD3A0','#E07A5F','cat'],['#C3B4E8','#5C4E9E','moon'],['#A8E0C9','#3F7A4A','tree'],['#F7B7C6','#B05A7A','heart']];
  scenes.forEach(([a,b,k],i)=>{const t=(i+.5)/6,p=curve.getPoint(t);const ph=tex(painting(128,150,{...ARTS.polaroids[i],mat:.08,matBottom:3.5,matCol:'#FBF8F2'}));
    const pl=add(room,new THREE.PlaneGeometry(.2,.235),M('#fff',{map:ph,emissive:'#fff',emissiveMap:ph,emissiveIntensity:.15,roughness:.85}),4.955,p.y-.13,p.z,{cast:false});pl.rotation.set(0,-Math.PI/2,(i%2?.08:-.06));
    add(room,B(.012,.04,.018),M(['#E0584A','#F2B93B','#4A7FE0'][i%3]),4.95,p.y-.01,p.z,{cast:false})})}
/* desk bits: a pencil cup, a little framed photo, sticky notes on the monitor */
{const cup=add(room,Cyl(.045,.04,.12,18),M('#7FA7A0',{roughness:.6}),1.22,DY+.06,-2.45);
  ['#E07A5F','#F2B93B','#3E5C76'].forEach((c,i)=>{const pc=add(room,Cyl(.006,.006,.2,6),M(c),1.22+(i-1)*.015,DY+.14,-2.45+(i%2)*.012,{cast:false});pc.rotation.z=(i-1)*.15});
  const fr=new THREE.Group();fr.position.set(-.28,DY,-2.7);fr.rotation.set(-.12,.35,0);room.add(fr);add(fr,B(.2,.25,.02),M('#E9D8C4'),0,.125,0);
  add(fr,new THREE.PlaneGeometry(.16,.2),M('#fff',{map:tex(cnv(80,100,(g)=>{const gr=g.createLinearGradient(0,0,0,100);gr.addColorStop(0,'#FFC6A0');gr.addColorStop(1,'#8E6AB8');g.fillStyle=gr;g.fillRect(0,0,80,100);g.fillStyle='#3B2F4A';g.beginPath();g.moveTo(0,100);g.lineTo(30,55);g.lineTo(48,75);g.lineTo(80,40);g.lineTo(80,100);g.fill()}))}),0,.125,.011,{cast:false});
}

/* ---------- a vase of fresh flowers on the desk: roses (red, pink, white), daisies, pink tulips, baby's breath and greenery ---------- */
let swayBouquet=()=>{};
{const vg=new THREE.Group();vg.position.set(-1.47,DY,-2.62);vg.rotation.y=.3;room.add(vg);
  const prof=[[0,0],[.05,0],[.058,.012],[.074,.06],[.072,.1],[.05,.15],[.038,.18],[.042,.198],[.05,.205],[.046,.207],[.034,.2]].map(([r,h])=>new THREE.Vector2(r,h));
  const vaseC=cnv(256,128,(g,w,h)=>{const R=rng(41);g.fillStyle='#EADCCB';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=`rgba(${R()<.5?'120,95,80':'255,250,240'},${.15+R()*.2})`;g.fillRect(R()*w,R()*h,1.4,1.4)}
    g.strokeStyle='#C98F9B';g.lineWidth=3;g.beginPath();g.moveTo(0,h*.34);for(let x=0;x<=w;x+=8)g.lineTo(x,h*.34+Math.sin(x/w*Math.PI*8)*4);g.stroke()});
  add(vg,new THREE.LatheGeometry(prof,40),new THREE.MeshPhysicalMaterial({map:tex(vaseC),roughness:.35,clearcoat:.8,clearcoatRoughness:.2,side:THREE.DoubleSide}),0,0,0);
  const bq=new THREE.Group();bq.position.y=.19;bq.scale.setScalar(1.3);vg.add(bq);
  const R=rng(7),UP=new THREE.Vector3(0,1,0),mtx=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1);
  const parts={},put=(key,geo,pos,q,sc)=>{const g=geo.clone();g.applyMatrix4(mtx.compose(pos,q,sc||one));(parts[key]=parts[key]||[]).push(g)};
  const SPH=new THREE.SphereGeometry(1,10,8),CYL=new THREE.CylinderGeometry(1,1,1,6,1,true);
  const qa=(x,y,z,o='XYZ')=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o));
  // a stem from the neck out along d; returns the head frame
  const stem=(ang,tilt,len)=>{const d=new THREE.Vector3(Math.sin(tilt)*Math.cos(ang),Math.cos(tilt),Math.sin(tilt)*Math.sin(ang)),qh=new THREE.Quaternion().setFromUnitVectors(UP,d);
    const base=new THREE.Vector3(Math.cos(ang)*.012,0,Math.sin(ang)*.012),head=base.clone().addScaledVector(d,len);
    put('stem',CYL,base.clone().addScaledVector(d,len/2),qh,new THREE.Vector3(.0028,len,.0028));put('stem',CYL,base.clone().setY(-.05),new THREE.Quaternion(),new THREE.Vector3(.0028,.1,.0028));
    if(R()<.7){const lp=base.clone().addScaledVector(d,len*(.35+R()*.3)),la=R()*6.3;put('leaf',SPH,lp.clone().add(new THREE.Vector3(Math.cos(la)*.02,.005,Math.sin(la)*.02)),qh.clone().multiply(qa(.9,la,0,'YXZ')),new THREE.Vector3(.011,.004,.032))}
    return {head,qh}};
  const local=(f,v)=>f.head.clone().add(v.clone().applyQuaternion(f.qh));
  const rose=(f,col)=>{put(col,SPH,local(f,new THREE.Vector3(0,.012,0)),f.qh,new THREE.Vector3(.011,.014,.011));
    for(let k=0;k<3;k++){const n=5+k,rk=.007+k*.0085,tilt=.2+k*.38;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+k*.6+R()*.3;
      put(col,SPH,local(f,new THREE.Vector3(Math.cos(a)*rk,.012-k*.004,Math.sin(a)*rk)),f.qh.clone().multiply(qa(0,Math.PI/2-a,0)).multiply(qa(tilt,0,0)),new THREE.Vector3(.014+k*.004,.016+k*.003,.004))}}
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2;put('sepal',SPH,local(f,new THREE.Vector3(Math.cos(a)*.008,-.006,Math.sin(a)*.008)),f.qh.clone().multiply(qa(0,Math.PI/2-a,0)).multiply(qa(1.2,0,0)),new THREE.Vector3(.004,.012,.002))}};
  const daisy=(f)=>{for(let i=0;i<14;i++){const a=i/14*Math.PI*2;put('daisy',SPH,local(f,new THREE.Vector3(Math.cos(a)*.02,0,Math.sin(a)*.02)),f.qh.clone().multiply(qa(0,Math.PI/2-a,0)).multiply(qa(-.18,0,0)),new THREE.Vector3(.0055,.0022,.017))}
    put('eye',SPH,local(f,new THREE.Vector3(0,.002,0)),f.qh,new THREE.Vector3(.0105,.006,.0105))};
  const tulip=(f)=>{for(let i=0;i<6;i++){const a=i/6*Math.PI*2+(i%2)*.2,r=i%2?.008:.006;put('tulip',SPH,local(f,new THREE.Vector3(Math.cos(a)*r,.02,Math.sin(a)*r)),f.qh.clone().multiply(qa(0,Math.PI/2-a,0)).multiply(qa(-.12,0,0)),new THREE.Vector3(.013,.026,.006))}};
  const breath=(f)=>{for(let i=0;i<9;i++){const v=new THREE.Vector3((R()-.5)*.05,R()*.03,(R()-.5)*.05);put('breath',SPH,local(f,v),f.qh,new THREE.Vector3(.0045,.0045,.0045))}};
  // arrange: a dome of blooms, roses in the middle, daisies and tulips around, filler and greenery in the gaps
  const plan=[['rose','roseRed',0,.05,.2],['rose','rosePink',1.3,.32,.19],['rose','roseWhite',2.6,.3,.19],['rose','roseRed',3.9,.34,.18],['rose','rosePink',5.2,.3,.19],['rose','roseRed',.65,.62,.15],['rose','roseWhite',4.55,.6,.155],
    ['daisy','',.2,.55,.18],['daisy','',1.9,.62,.165],['daisy','',3.2,.6,.17],['daisy','',5.7,.58,.17],['daisy','',2.9,.82,.13],
    ['tulip','',.95,.45,.215],['tulip','',3.55,.42,.21],['tulip','',5.9,.85,.14],
    ['breath','',1.6,.75,.2],['breath','',4.1,.8,.19],['breath','',.3,.9,.17],['breath','',2.3,.45,.22],['breath','',5.0,.55,.21],['rose','rosePink',2.0,.12,.21],['rose','roseRed',2.2,.75,.14],['rose','rosePink',3.0,.38,.2],['daisy','',4.9,.4,.19],['daisy','',1.1,.85,.13],['tulip','',2.5,.25,.22],['rose','roseWhite',6.1,.4,.19]];
  plan.forEach(([kind,col,ang,tilt,len])=>{const f=stem(ang,tilt,len);kind==='rose'?rose(f,col):kind==='daisy'?daisy(f):kind==='tulip'?tulip(f):breath(f)});
  for(let i=0;i<8;i++){const a=i*.8+R()*.3,f=stem(a,.75+R()*.2,.1+R()*.04);put('leaf',SPH,local(f,new THREE.Vector3(0,.012,0)),f.qh,new THREE.Vector3(.014,.04,.005))}
  const MAT={roseRed:['#B51F35',.45],rosePink:['#F08BA6',.5],roseWhite:['#F8F1EA',.55],daisy:['#FBF8F3',.55],eye:['#F2B92A',.7],tulip:['#F6A3BC',.45],breath:['#FFFFFF',.7],stem:['#4F7A3E',.6],leaf:['#4C8A46',.5],sepal:['#3E6E36',.6]};
  for(const k in parts){const [c,r]=MAT[k];const m=new THREE.MeshPhysicalMaterial({color:c,roughness:r,sheen:.6,sheenColor:new THREE.Color('#ffffff')});const mesh=new THREE.Mesh(mergeGeometries(parts[k]),m);mesh.castShadow=k!=='breath';bq.add(mesh)}
  item('flowers',vg,{title:'Fresh flowers',hint:'smell the roses ♡',action:'flowers'});
  swayBouquet=()=>gsap.fromTo(bq.rotation,{z:0},{z:0,keyframes:[{z:.07,duration:.25},{z:-.05,duration:.3},{z:.02,duration:.3},{z:0,duration:.3}],ease:'sine.inOut'})}

/* ---------- a record cabinet with a turntable (it spins while the music plays) ---------- */
const platter=new THREE.Group(),vDisc=new THREE.Group(),deck={on:false,busy:false,spin:0};let armRef=null,deckPlay=()=>{},deckStop=()=>{};
const vinyl=new THREE.Group();vinyl.position.set(3.72,0,WZ+.36);room.add(vinyl);
{const cab=M('#C49A6C',{roughness:.5}),dark=M('#4A3326',{roughness:.7}),W=1.5,H=.62,D=.44,y0=.1;
  [[W,.03,D,0,y0+H-.015],[W,.03,D,0,y0+.015],[.03,H,D,-W/2+.015,y0+H/2],[.03,H,D,W/2-.015,y0+H/2],[.03,H,D,0,y0+H/2]].forEach(([w,h,d,x,y])=>add(vinyl,B(w,h,d),cab,x,y,0));
  add(vinyl,B(W,H,.02),dark,0,y0+H/2,-D/2+.01);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sz])=>add(vinyl,Cyl(.02,.014,y0,8),dark,sx*(W/2-.08),y0/2,sz*(D/2-.06)));
  const R=rng(23),pal=['#E07A5F','#3D5A80','#F2CC8F','#81B29A','#9B5DE5','#F28482','#2B2D42','#EAC4D5','#F4A261','#6D597A'];
  [-1].forEach(side=>{for(let i=0;i<12;i++){const sl=add(vinyl,B(.012,.31,.31),M(pal[(R()*pal.length)|0],{roughness:.7}),side*W/4-.27+i*.046+R()*.008,y0+.03+.155,.03);sl.rotation.z=.06+R()*.05}});
  const tt=new THREE.Group();tt.position.set(-.3,y0+H,0);vinyl.add(tt);
  add(tt,new RoundedBoxGeometry(.5,.07,.4,3,.015),M('#EFE5D4',{roughness:.5}),0,.035,0);
  platter.position.set(-.04,.072,0);tt.add(platter);add(platter,Cyl(.165,.165,.012,40),metal,0,.006,0);
  const lab=tex(cnv(256,256,g=>{g.fillStyle='#141216';g.fillRect(0,0,256,256);g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=1;for(let r=44;r<126;r+=3){g.beginPath();g.arc(128,128,r,0,7);g.stroke()}
    g.fillStyle='#E07A5F';g.beginPath();g.arc(128,128,40,0,7);g.fill();g.fillStyle='#FBEBD8';g.font='700 22px Caveat';g.textAlign='center';g.fillText('side b',128,126);g.font='700 14px Caveat';g.fillText('late night mix',128,146);g.fillStyle='#141216';g.beginPath();g.arc(128,128,4,0,7);g.fill()}));
  // the record lives in its sleeve behind the deck until it is played
  tt.add(vDisc);add(vDisc,Cyl(.156,.156,.003,48),M('#141216',{roughness:.3}),0,0,0);const rec=add(vDisc,new THREE.CircleGeometry(.155,48),M('#fff',{map:lab,roughness:.28}),0,.0016,0,{cast:false});rec.rotation.x=-Math.PI/2;
  const sleeveT=tex(cnv(256,256,g=>{g.fillStyle='#22324A';g.fillRect(0,0,256,256);g.fillStyle='#E9A65A';g.beginPath();g.arc(176,150,62,0,7);g.fill();g.fillStyle='#F4E6CF';g.font='700 40px Caveat';g.fillText('late night',20,50);g.font='800 22px "DM Sans"';g.fillText('JAZZ · LP',22,80);g.strokeStyle='rgba(244,230,207,.45)';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();g.moveTo(22,110+i*16);g.lineTo(84,110+i*16);g.stroke()}}));
  const SL={x:-.04,y:.163,z:-.212,rx:-.1};const sleeve=new THREE.Mesh(new THREE.BoxGeometry(.32,.32,.008),[M('#22324A'),M('#22324A'),M('#22324A'),M('#22324A'),M('#fff',{map:sleeveT,roughness:.7}),M('#22324A')]);sleeve.position.set(SL.x,SL.y,SL.z);sleeve.rotation.x=SL.rx;sleeve.castShadow=true;tt.add(sleeve);
  const ON={x:-.04,y:.0855,z:0};vDisc.position.set(SL.x,SL.y,SL.z);vDisc.rotation.x=Math.PI/2+SL.rx;
  deckPlay=done=>{deck.busy=true;deck.on=true;gsap.killTweensOf([vDisc.position,vDisc.rotation,deck]);const tl=gsap.timeline({onComplete:()=>{deck.busy=false}});
    tl.to(vDisc.position,{y:.5,duration:.6,ease:'power2.out'}).to(vDisc.position,{z:ON.z,x:ON.x,y:.22,duration:.65,ease:'power1.inOut'}).to(vDisc.rotation,{x:0,duration:.65,ease:'power1.inOut'},'<')
      .to(vDisc.position,{y:ON.y,duration:.35,ease:'power2.in'}).to(deck,{spin:3.3,duration:1.2,ease:'power1.in'})
      .to(armRef.rotation,{x:-.07,duration:.2},'<').to(armRef.rotation,{y:-.45,duration:.75,ease:'sine.inOut'},'<.15').to(armRef.rotation,{x:0,duration:.3,ease:'power1.in',onComplete:()=>done&&done()})};
  deckStop=()=>{deck.busy=true;deck.on=false;gsap.killTweensOf([vDisc.position,vDisc.rotation,deck,armRef.rotation]);const tl=gsap.timeline({onComplete:()=>{deck.busy=false}});
    tl.to(armRef.rotation,{x:-.07,duration:.2}).to(armRef.rotation,{y:0,duration:.6,ease:'sine.inOut'}).to(armRef.rotation,{x:0,duration:.2}).to(deck,{spin:0,duration:1.4,ease:'power2.out'},0)
      .to(vDisc.position,{y:.22,duration:.4,ease:'power2.out'},1.5).to(vDisc.rotation,{x:Math.PI/2+SL.rx,duration:.6,ease:'power1.inOut'}).to(vDisc.position,{x:SL.x,z:SL.z,y:.5,duration:.6,ease:'power1.inOut'},'<')
      .to(vDisc.position,{y:SL.y,duration:.55,ease:'power2.inOut'})};
  add(tt,Cyl(.022,.022,.03,12),metal,.18,.085,-.12);const armG=new THREE.Group();armG.position.set(.18,.1,-.12);armG.rotation.y=0;armRef=armG;tt.add(armG);
  const armM=new THREE.MeshStandardMaterial({color:'#D3D7DC',metalness:.75,roughness:.28});add(armG,Cyl(.005,.005,.24,6),armM,0,0,.12).rotation.x=Math.PI/2;add(armG,B(.025,.012,.04),armM,0,-.005,.245);
  add(vinyl,B(.26,.38,.24),M('#5A3D2B',{roughness:.6}),.42,y0+H+.19,0);add(vinyl,new THREE.CircleGeometry(.085,28),M('#241A14',{roughness:.9}),.42,y0+H+.16,.121,{cast:false});add(vinyl,new THREE.CircleGeometry(.035,20),M('#241A14'),.42,y0+H+.31,.121,{cast:false});
  item('vinyl',vinyl,{title:'Record player',hint:'put on some jazz',action:'vinyl'})}
makePlant('Peace lily',vinyl,new THREE.Vector3(.08,.72,.04),{potR:.075,scale:.9,pot:'#D8C9B4',flowerCol:'#FFFFFF',leafS:.16,hTop:.28});

/* ---------- an acoustic guitar leaning on the wall (click: strum) ---------- */
const guitar=new THREE.Group();guitar.position.set(2.6,.02,WZ+.44);guitar.rotation.set(-.2,-.45,0,'YXZ');room.add(guitar);
{const sh=new THREE.Shape();sh.moveTo(0,0);sh.bezierCurveTo(.27,0,.28,.27,.15,.33);sh.bezierCurveTo(.21,.39,.2,.6,0,.6);sh.bezierCurveTo(-.2,.6,-.21,.39,-.15,.33);sh.bezierCurveTo(-.28,.27,-.27,0,0,0);
  const body=new THREE.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,curveSegments:24});
  const top=M('#E2AA6A',{roughness:.42}),side=M('#7A4424',{roughness:.5}),dark=M('#2A1A12',{roughness:.6}),neckM=M('#6B3A1E',{roughness:.5});
  add(guitar,body,[top,side],0,0,-.045);
  add(guitar,new THREE.CircleGeometry(.056,28),dark,0,.38,.059,{cast:false});add(guitar,new THREE.TorusGeometry(.066,.006,6,32),M('#5A3420'),0,.38,.059,{cast:false});
  add(guitar,B(.13,.022,.012),dark,0,.13,.062);add(guitar,B(.055,.52,.035),neckM,0,.86,.015);add(guitar,B(.05,.5,.006),dark,0,.86,.035);
  add(guitar,B(.08,.17,.025),neckM,0,1.2,.012);for(let i=0;i<6;i++)add(guitar,Sph(.008,6,5),M('#D9C7A0',{metalness:.6,roughness:.3}),(i<3?-1:1)*.048,1.15+(i%3)*.045,.012,{cast:false});
  for(let i=0;i<6;i++)add(guitar,Cyl(.0011,.0011,.99,3),M('#E8E2D6',{metalness:.8,roughness:.3}),(i-2.5)*.0075,.62,.065,{cast:false});
  item('guitar',guitar,{title:'Guitar',hint:'strum it',action:'guitar'})}

/* ---------- a velvet sofa along the right wall, with cushions and a throw ---------- */
{const sofa=new THREE.Group();sofa.position.set(4.42,0,-.7);sofa.rotation.y=-Math.PI/2;room.add(sofa);
  const loops=new THREE.CanvasTexture(cnv(256,256,(g,w,h)=>{const R=rng(52);g.fillStyle='#7A7A7A';g.fillRect(0,0,w,h);for(let i=0;i<2800;i++){const v=140+R()*115|0;g.strokeStyle=`rgb(${v},${v},${v})`;g.lineWidth=1.5;g.beginPath();const a=R()*6;g.arc(R()*w,R()*h,1.4+R()*2.4,a,a+4);g.stroke()}}));
  loops.wrapS=loops.wrapT=THREE.RepeatWrapping;loops.repeat.set(4,4);
  const bou=new THREE.MeshPhysicalMaterial({color:'#EFE6D8',roughness:.95,bumpMap:loops,bumpScale:1.4,sheen:.6,sheenColor:new THREE.Color('#FFF6EA'),sheenRoughness:.8}),wood=M('#5E3F2C',{roughness:.5});
  add(sofa,new RoundedBoxGeometry(2.2,.22,.92,5,.09),bou,0,.21,0);
  add(sofa,new RoundedBoxGeometry(2.24,.36,.22,6,.1),bou,0,.44,-.36);
  [-.55,.55].forEach(x=>{add(sofa,new RoundedBoxGeometry(1.06,.21,.78,6,.1),bou,x,.42,.07);const bk=add(sofa,new RoundedBoxGeometry(1.04,.52,.28,6,.13),bou,x,.74,-.27);bk.rotation.x=-.18});
  [-1,1].forEach(sx=>add(sofa,new RoundedBoxGeometry(.26,.52,.92,6,.12),bou,sx*1.1,.37,0));
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sz])=>add(sofa,Cyl(.024,.018,.1,8),wood,sx*1.0,.05,sz*.36));
  const pil=(c,x,rz,sc=1)=>{const p=add(sofa,Sph(.18*sc,22,16),new THREE.MeshPhysicalMaterial({color:c,roughness:.95,sheen:.5,sheenColor:new THREE.Color('#ffffff')}),x,.7,-.12);p.scale.set(1,.92,.36);p.rotation.set(-.3,0,rz)};
  pil('#A9B89C',-.7,.18);pil('#F4EDE3',-.38,-.1,.9);pil('#D49A7A',.74,-.14);
  // knitted terracotta blanket, draped over the right arm and spilling onto the seat
  const knitC=new THREE.CanvasTexture(cnv(128,128,(g,w,h)=>{g.fillStyle='#C9876A';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16)for(let y=0;y<h;y+=10){g.fillStyle='rgba(255,220,190,.22)';g.beginPath();g.ellipse(x+5,y+5,4,6,.5,0,7);g.fill();g.fillStyle='rgba(90,40,25,.25)';g.beginPath();g.ellipse(x+11,y+5,4,6,-.5,0,7);g.fill()}}));
  knitC.wrapS=knitC.wrapT=THREE.RepeatWrapping;knitC.repeat.set(5,5);knitC.colorSpace=THREE.SRGBColorSpace;
  {const path=new THREE.CatmullRomCurve3([[.42,.53],[.7,.54],[.92,.6],[1.02,.66],[1.16,.66],[1.25,.56],[1.27,.36],[1.26,.16]].map(([x,y])=>new THREE.Vector3(x,y,0))),S=40,U=22,pos=[],uv=[],idx=[],P=new THREE.Vector3();
    for(let i=0;i<=S;i++){path.getPoint(i/S,P);for(let j=0;j<=U;j++){const u=j/U,z=-.36+u*.74,sag=.018*Math.sin(u*9+i*.35)+(i<6?.01*Math.sin(u*14):0);pos.push(P.x+(i>34?.01*Math.sin(u*11):0),P.y+sag+.012,z+(i/S)*.03*Math.sin(u*6));uv.push(u,i/S)}}
    for(let i=0;i<S;i++)for(let j=0;j<U;j++){const a=i*(U+1)+j,b=a+U+1;idx.push(a,b,a+1,b,b+1,a+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    add(sofa,g,new THREE.MeshStandardMaterial({map:knitC,bumpMap:knitC,bumpScale:2,roughness:1,side:THREE.DoubleSide}),0,0,0)}
  const book=add(sofa,B(.22,.04,.16),M('#3E5C76'),.1,.54,.15);book.rotation.y=.4;add(sofa,B(.2,.035,.15),M('#E9D8C4'),.12,.575,.16).rotation.y=.2}

/* ---------- posters: game jams, mountains, music ---------- */
const hang=(texture,w,h,x,y,z,ry)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;room.add(g);add(g,B(w+.05,h+.05,.025),M('#2A2220',{roughness:.6}),0,0,0,{cast:false});add(g,new THREE.PlaneGeometry(w,h),M('#fff',{map:texture,emissive:'#fff',emissiveMap:texture,emissiveIntensity:.22,roughness:.85}),0,0,.0135,{cast:false});return g};
{const alps=tex(ARTS.fuji()),start=tex(ARTS.start()),sideb=tex(ARTS.sea());
  hang(alps,.62,.86,-4.965,2.95,-.85,Math.PI/2);hang(start,.56,.78,-4.965,2.85,1.7,Math.PI/2);hang(sideb,.62,.86,4.965,2.75,2.85,-Math.PI/2)}

/* ---------- a little TXT corner: a lightstick on the sideboard, albums on the record cabinet, a poster over the sofa (fan-made, original art) ---------- */
let waveStick=()=>{},popAlbums=()=>{};
{// lightstick: frosted globe, a grey × inside, a teal + across the front, silver collar, long white handle with TXT down it, in a clear stand
  const ls=new THREE.Group();ls.position.set(-3.66,.66,WZ+.36);ls.rotation.y=.2;ls.scale.setScalar(1.3);room.add(ls);
  const stand=new THREE.MeshPhysicalMaterial({color:'#EAF4F4',roughness:.08,transparent:true,opacity:.3,clearcoat:1,depthWrite:false});
  add(ls,Cyl(.048,.054,.01,28),stand,0,.005,0,{cast:false});add(ls,Cyl(.025,.025,.045,20,true),stand,0,.032,0,{cast:false});
  const stick=new THREE.Group();stick.position.y=.01;ls.add(stick);
  const white=new THREE.MeshPhysicalMaterial({color:'#F6F5F2',roughness:.32,clearcoat:.4}),silver=new THREE.MeshStandardMaterial({color:'#E2E6EA',metalness:.55,roughness:.28});
  add(stick,Cyl(.0205,.0205,.014,24),M('#E4E2DE',{roughness:.4}),0,.007,0);add(stick,Cyl(.019,.0205,.15,24),white,0,.089,0);
  const logo=tex(cnv(32,160,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#A9ADB3';g.font='800 26px "DM Sans"';g.textAlign='center';['T','X','T'].forEach((c,i)=>g.fillText(c,w/2,40+i*44))}));
  const lg=add(stick,new THREE.PlaneGeometry(.011,.055),new THREE.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}),0,.1,.0198,{cast:false});lg.renderOrder=1;
  add(stick,Cyl(.026,.021,.034,28),silver,0,.181,0);add(stick,Cyl(.0275,.0275,.006,28),M('#9AA0A8',{metalness:.8,roughness:.3}),0,.2,0);
  const gY=.258,gR=.062;
  const inner=new THREE.MeshPhysicalMaterial({color:'#959CA5',roughness:.3,metalness:.3,clearcoat:.7});
  [-1,1].forEach(s=>{const b=add(stick,new RoundedBoxGeometry(.028,.098,.05,3,.01),inner,0,gY,0,{cast:false});b.rotation.z=s*Math.PI/4});
  const teal=new THREE.MeshPhysicalMaterial({color:'#46D8C8',roughness:.1,clearcoat:1,clearcoatRoughness:.06,emissive:'#22C9B4',emissiveIntensity:.6,transparent:true,opacity:.8,depthWrite:false});
  const plus=new THREE.Group();plus.position.set(0,gY,0);plus.rotation.z=0;stick.add(plus);
  [0,Math.PI/2].forEach(r=>{const b=add(plus,new RoundedBoxGeometry(.027,.148,.026,3,.006),teal,0,0,.05,{cast:false});b.rotation.z=r;b.renderOrder=3;[-1,1].forEach(e=>{const w=add(plus,new RoundedBoxGeometry(.027,.026,.07,3,.006),teal,0,0,0,{cast:false});w.position.set(-Math.sin(r)*e*.061,Math.cos(r)*e*.061,.022);w.rotation.z=r;w.renderOrder=3})});
  const globe=new THREE.MeshPhysicalMaterial({color:'#F7FAFB',roughness:.45,transparent:true,opacity:.36,clearcoat:.9,clearcoatRoughness:.15,emissive:'#EFFFFC',emissiveIntensity:.38,depthWrite:false});
  const gm=add(stick,new THREE.SphereGeometry(gR,40,28),globe,0,gY,0,{cast:false});gm.renderOrder=2;
  const glowH=halo(stick,0,gY,.03,.34,new THREE.Color(.1,.42,.38));
  item('lightstick',ls,{title:'TXT lightstick',hint:'click to cheer ♡',action:'lightstick'});
  let on=true;waveStick=()=>{on=!on;gsap.to(teal,{emissiveIntensity:on?.6:.04,duration:.3});gsap.to(glowH.material,{opacity:on?.5:0,duration:.3});gsap.to(globe,{emissiveIntensity:on?.38:.05,duration:.3});
    if(on)gsap.fromTo(stick.rotation,{z:0},{z:0,keyframes:[{z:.35},{z:-.35},{z:.25},{z:0}],duration:.9,ease:'sine.inOut'});return on}}
{// TXT albums in the record cabinet: spines with a TXT band and the title, plus one standing face-out (original cover designs)
  const ALB=[['The Dream Chapter: STAR','#BFE3F2','#2F5D8C'],['The Dream Chapter: MAGIC','#2E2A55','#F3D27A'],['The Dream Chapter: ETERNITY','#F5D9E6','#7A4A8C'],
    ['minisode1: Blue Hour','#F7B98A','#5A3E7A'],['The Chaos Chapter: FREEZE','#1F2430','#C9D3E0'],['minisode 2: Thursday\'s Child','#E9E2D6','#3A3A3A'],
    ['The Name Chapter: TEMPTATION','#F1E6C6','#6A4E3A'],['The Name Chapter: FREEFALL','#22263A','#F0A3B4'],['The Star Chapter: SANCTUARY','#2B2140','#E9C98E']];
  const shelf=new THREE.Group();shelf.position.set(3.72+.36,.13,WZ+.36+.06);room.add(shelf);const alb=[];
  ALB.forEach(([t,bg,fg],i)=>{const sp=tex(cnv(48,320,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.fillRect(0,0,w,58);g.fillStyle=bg;g.font='900 19px "DM Sans"';g.textAlign='center';g.fillText('TXT',w/2,37);
      g.fillStyle=fg;g.save();g.translate(w/2+6,58+(h-58)/2);g.rotate(-Math.PI/2);let fs=17;g.font='700 '+fs+'px "DM Sans"';while(g.measureText(t).width>h-80&&fs>9){fs--;g.font='700 '+fs+'px "DM Sans"'}g.textAlign='center';g.fillText(t,0,0);g.restore();
      g.fillRect(0,h-8,w,8)}));
    const m=[M(bg,{roughness:.55}),M(bg,{roughness:.55}),M(bg,{roughness:.55}),M(bg,{roughness:.55}),M('#fff',{map:sp,roughness:.5}),M(bg,{roughness:.55})];
    const thick=.024+(i%3)*.004,b=new THREE.Mesh(new RoundedBoxGeometry(thick,.2,.16,2,.004),m);b.castShadow=true;b.position.set(-.27+i*.031,.1,0);shelf.add(b);alb.push(b)});
  add(shelf,B(.008,.14,.12),M('#3CCFC0',{roughness:.4}),.0,.07,0);
  // one album face-out, leaning on the back of the cubby
  const cover=tex(cnv(256,320,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#A9D4F0');s.addColorStop(.6,'#D9E9F4');s.addColorStop(1,'#F6D3DC');g.fillStyle=s;g.fillRect(0,0,w,h);
    const R=rng(5);for(let i=0;i<40;i++){g.fillStyle=`rgba(255,255,255,${.4+R()*.5})`;g.beginPath();g.arc(R()*w,R()*h*.5,R()*1.6+.4,0,7);g.fill()}
    g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.ellipse(w*.5,h*.72,w*.6,h*.08,0,0,7);g.fill();
    g.fillStyle='#1E3A5C';g.textAlign='center';g.font='900 34px "DM Sans"';g.fillText('TOMORROW',w/2,58);g.font='900 22px "DM Sans"';g.fillText('X',w/2,86);g.font='900 34px "DM Sans"';g.fillText('TOGETHER',w/2,120);
    g.font='700 17px "DM Sans"';g.fillStyle='#3E6E8E';g.fillText('minisode 3: TOMORROW',w/2,h-28)}));
  const fm=[M('#CFE7F5'),M('#CFE7F5'),M('#CFE7F5'),M('#CFE7F5'),M('#fff',{map:cover,roughness:.45}),M('#CFE7F5')];
  const fo=new THREE.Mesh(new RoundedBoxGeometry(.16,.2,.022,2,.004),fm);fo.position.set(.2,.1,-.11);fo.rotation.x=-.13;fo.castShadow=true;shelf.add(fo);alb.push(fo);
  item('albums',shelf,{title:'TXT albums',hint:'the whole shelf ♡',action:'albums'});
  popAlbums=()=>alb.forEach((b,i)=>gsap.fromTo(b.position,{y:.1},{y:.1,keyframes:[{y:.13},{y:.1}],duration:.35,delay:i*.04,ease:'sine.inOut'}))}
{// poster: a cyanotype print, TOMORROW X TOGETHER in big cream type, stars, surf and five figures on the shore (original artwork)
  const pt=tex(cnv(480,680,(g,w,h)=>{const R=rng(77),ink='#1C2C66',cream='#F1E8D8';
    const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#24357A');bg.addColorStop(.5,'#16245A');bg.addColorStop(1,'#1E2F6C');g.fillStyle=bg;g.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){g.fillStyle=R()<.5?`rgba(255,255,255,${R()*.07})`:`rgba(5,10,40,${R()*.12})`;g.fillRect(R()*w,R()*h,1.5,1.5)}
    // surf: bright foamy streaks across the middle
    g.filter='blur(2px)';for(let b=0;b<3;b++){const y0=h*(.43+b*.075);for(let i=0;i<220;i++){const x=R()*w,y=y0+(R()-.5)*h*.03+Math.sin(x/w*6+b)*h*.01;g.fillStyle=`rgba(235,240,250,${.08+R()*.3})`;g.fillRect(x,y,w*(.02+R()*.08),1.5+R()*2.5)}}g.filter='none';
    // five figures on the shore, washed out like an over-exposed print
    const fig=(x,y,s)=>{g.beginPath();g.ellipse(x,y,s*.16,s*.2,0,0,7);g.fill();g.fillRect(x-s*.06,y+s*.12,s*.12,s*.16);g.beginPath();g.moveTo(x-s*.5,h);g.lineTo(x-s*.44,y+s*.5);g.quadraticCurveTo(x-s*.42,y+s*.27,x-s*.1,y+s*.25);g.lineTo(x+s*.1,y+s*.25);g.quadraticCurveTo(x+s*.42,y+s*.27,x+s*.44,y+s*.5);g.lineTo(x+s*.5,h);g.closePath();g.fill()};
    g.fillStyle=cream;[[.12,.69,100],[.31,.66,104],[.5,.68,100],[.69,.665,104],[.88,.69,100]].forEach(([x,y,s])=>fig(w*x,h*y,s));
    for(let i=0;i<2600;i++){const x=R()*w,y=h*(.62+R()*.38);g.fillStyle=R()<.5?'rgba(28,44,102,.55)':'rgba(241,232,216,.4)';g.fillRect(x,y,1+R()*2,1+R()*2)}
    for(let i=0;i<5;i++){g.fillStyle='rgba(28,44,102,.5)';const x=w*(.21+i*.19)-w*.03,y=h*.86;g.fillRect(x,y,w*.06,h*.004+R()*h*.006)}
    // big type
    g.fillStyle=cream;g.textAlign='left';g.font='900 86px "Arial Black", "DM Sans", sans-serif';let f=86;while(g.measureText('TOMORROW').width>w-36){f-=2;g.font='900 '+f+'px "Arial Black", "DM Sans", sans-serif'}
    g.fillText('TOMORROW',18,f+20);g.fillText('X',18,f*2+18);g.fillText('TOGETHER',18,f*3+16);
    g.font='700 22px "DM Sans"';g.textAlign='right';g.fillText('song of the stars',w-20,f*3+52);g.textAlign='left';g.font='700 13px "DM Sans"';g.fillText('TXT',20,h*.04+4);g.textAlign='right';g.fillText('MOA \u2661',w-20,h*.04+4);
    const star=(x,y,r)=>{g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,rr=k%2?r*.42:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.fill()};
    [[.82,f*2/h-.02,26],[.66,f*2/h+.04,15],[.92,.38,18],[.12,.4,12]].forEach(([x,y,r])=>star(w*x,h*y,r));
    // folds and wear
    g.fillStyle='rgba(255,255,255,.12)';g.fillRect(w/2-1,0,2,h);g.fillRect(0,h*.5-1,w,2);g.fillRect(0,h*.25,w,1);
    for(let i=0;i<4000;i++){g.fillStyle=`rgba(241,232,216,${R()*.08})`;g.fillRect(R()*w,R()*h,1,1)}}));
  hang(pt,.6,.85,-3.75,3.62,WZ+.125,0)}

/* ---------- boxing gloves hanging from a peg (click: one-two) ---------- */
const gloveArr=[];
{const gloves=new THREE.Group();gloves.position.set(-4.97,2.15,-1.75);gloves.rotation.y=Math.PI/2;room.add(gloves);
  const red=new THREE.MeshPhysicalMaterial({color:'#B3262E',roughness:.35,clearcoat:.8,clearcoatRoughness:.3}),white=M('#F2EDE4',{roughness:.6});
  add(gloves,Cyl(.014,.014,.08,8),brass,0,0,.04).rotation.x=Math.PI/2;
  [-1,1].forEach((sx,i)=>{const gl=new THREE.Group();gl.position.set(sx*.085,-.04,.11);gloves.add(gl);gloveArr.push(gl);
    add(gl,Cyl(.004,.004,.3,4),white,-sx*.04,-.13,0,{cast:false}).rotation.z=-sx*.28;
    const hold=new THREE.Group();hold.position.y=-.3-i*.04;hold.rotation.z=sx*.1;gl.add(hold);
    add(hold,Cyl(.066,.072,.12,16),white,0,0,0);const fist=add(hold,Sph(.105,22,16),red,0,-.13,.012);fist.scale.set(.86,1.08,1);
    const th=add(hold,new THREE.CapsuleGeometry(.033,.06,4,10),red,sx*.078,-.08,.045);th.rotation.z=-sx*.45});
  item('gloves',gloves,{title:'Boxing gloves',hint:'one-two!',action:'gloves'})}

/* ---------- a tall snake plant by the desk, and a mushroom lamp on the book stack ---------- */
makePlant('Snake plant',room,new THREE.Vector3(-2.15,0,-2.45),{kind:'snake',pot:'#E9E1D4',potR:.17,flowerCol:'#FFF4DC',hTop:1.0});
const mushMat=new THREE.MeshStandardMaterial({color:'#FFE9D2',emissive:'#FFB36B',emissiveIntensity:1.3,roughness:.8});
const mushLight=new THREE.PointLight('#FFBE7A',.8,2.4,2);
{const mu=new THREE.Group();mu.position.set(1.86,DY+.21,-2.64);room.add(mu);add(mu,Cyl(.026,.036,.12,16),M('#F3E6D2',{roughness:.6}),0,.06,0);
  const cap=add(mu,new THREE.SphereGeometry(.1,28,14,0,Math.PI*2,0,Math.PI/2),mushMat,0,.1,0,{cast:false});cap.scale.y=.75;
  [0,1,2,3,4].forEach(i=>add(mu,Sph(.012,8,6),M('#FFF8EE',{emissive:'#FFD9B0',emissiveIntensity:.5}),Math.cos(i*1.3)*.06,.155-(i%2)*.02,Math.sin(i*1.3)*.06,{cast:false}));
  mushLight.position.set(0,.08,.05);mu.add(mushLight);item('lamp',mu,{title:'Mushroom lamp',hint:'click to switch it on / off',action:'lamp'})}

/* ---------- fairy lights (click: change mode) ---------- */
const fairy=[],fairyHalo=[];let fairyCurve;
{const pts=[];const sag=(t,n)=>.17*Math.abs(Math.sin(t*Math.PI*n));
  for(let i=0;i<=12;i++){const t=i/12;pts.push(new THREE.Vector3(-4.86,4.2-sag(t,1),.6-(.6-WZ-.2)*t))}
  for(let i=1;i<=56;i++){const t=i/56;pts.push(new THREE.Vector3(-4.86+9.72*t,4.2-sag(t,5),WZ+.2))}
  for(let i=1;i<=12;i++){const t=i/12;pts.push(new THREE.Vector3(4.86,4.2-sag(t,1),WZ+.2+(.6-WZ-.2)*t))}
  fairyCurve=new THREE.CatmullRomCurve3(pts);add(room,new THREE.TubeGeometry(fairyCurve,200,.005,4),M('#2A2220'),0,0,0,{cast:false});
  for(let i=0;i<64;i++){const p=fairyCurve.getPoint(i/63);fairy.push(add(room,Sph(.028,12,10),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.2,.7)}),p.x,p.y-.03,p.z,{cast:false}));fairyHalo.push(halo(room,p.x,p.y-.03,p.z+.01,.17,new THREE.Color(.4,.3,.18)))}
  const hit=new THREE.Mesh(new THREE.TubeGeometry(fairyCurve,120,.09,6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));room.add(hit);
  item('fairy',hit,{title:'Fairy lights',hint:'click to change the mood',action:'fairy'})}
const fairyLight=new THREE.PointLight('#FFC98A',.4,7,2);fairyLight.position.set(0,3.8,-2.1);room.add(fairyLight);

/* ---------- sideboard with candles under the shelf + a framed print ---------- */
{const sbW=M('#fff',{map:tex(woodCanvas('#7A4F35',{planks:3,vertical:false,seed:31,grainA:.18,gap:'rgba(0,0,0,0)'}),{repeat:[1,1]}),roughness:.5}),sbD=M('#fff',{map:tex(woodCanvas('#86593C',{planks:12,seed:33,grainA:.12,gap:'rgba(0,0,0,.18)'}),{repeat:[1,1]}),roughness:.55}),X=-3.75,Z=WZ+.34;
  add(room,new RoundedBoxGeometry(1.86,.5,.44,4,.035),sbW,X,.37,Z);add(room,new RoundedBoxGeometry(1.96,.045,.5,4,.018),sbW,X,.6375,Z+.01);
  add(room,new RoundedBoxGeometry(1.8,.03,.4,2,.012),M('#5A3A27',{roughness:.6}),X,.11,Z);
  [-1,1].forEach(sx=>[-1,1].forEach(sz=>{const l=add(room,Cyl(.022,.014,.12,10),M('#5A3A27',{roughness:.5}),X+sx*.84,.055,Z+sz*.16);l.rotation.set(sz*.12,0,-sx*.12);add(room,Cyl(.016,.016,.012,10),brass,X+sx*.847,.006,Z+sz*.167,{cast:false})}));
  // fluted (reeded) doors
  const fl=[];[-.455,.455].forEach(dx=>{add(room,new RoundedBoxGeometry(.88,.44,.02,2,.008),sbD,X+dx,.37,Z+.225);for(let k=0;k<14;k++){const g=new THREE.CylinderGeometry(.026,.026,.42,8,1,true);g.scale(1,1,.45);g.translate(X+dx-.39+k*.06,.37,Z+.235);fl.push(g)}});add(room,mergeGeometries(fl),sbD,0,0,0,{cast:false});
  [-.06,.06].forEach(x=>add(room,new RoundedBoxGeometry(.014,.12,.02,2,.006),brass,X+x,.4,Z+.262))}
const flames=[];
[[-4.3,.2],[-4.1,.13],[-3.2,.17]].forEach(([x,h])=>{add(room,Cyl(.045,.045,h,20),M('#F3E6D2',{roughness:.6}),x,.66+h/2,WZ+.3);
  const f=new THREE.Sprite(new THREE.SpriteMaterial({map:softDot,color:new THREE.Color(4,2.4,1),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));f.position.set(x,.66+h+.04,WZ+.3);f.scale.set(.05,.09,1);room.add(f);flames.push(f)});
const candleLight=new THREE.PointLight('#FFB060',.9,2.6,2);candleLight.position.set(-3.9,1.0,WZ+.55);room.add(candleLight);
/* ---------- a reading nook on the left: the beanbag (see above), a fluted side table, a jute rug ---------- */
let readLight,readShade;
{const st=new THREE.Group();st.position.set(-4.55,0,.05);room.add(st);
  const fg=new THREE.CylinderGeometry(.2,.2,.5,64,1),fp=fg.attributes.position;
  for(let i=0;i<fp.count;i++){const x=fp.getX(i),z=fp.getZ(i),r=Math.hypot(x,z);if(r<.15)continue;const a=Math.atan2(z,x),k=1+.035*Math.abs(Math.sin(a*12));fp.setX(i,x*k);fp.setZ(i,z*k)}
  fg.computeVertexNormals();add(st,fg,M('#9A6A48',{roughness:.55}),0,.25,0);add(st,Cyl(.225,.225,.03,48),M('#8A5C3D',{roughness:.45}),0,.515,0);

  // a little brass reading lamp with a pleated linen shade, and a book under it
  add(st,Cyl(.055,.065,.02,24),brass,.07,.54,-.07);add(st,Cyl(.007,.007,.3,8),brass,.07,.69,-.07);
  {const sg=new THREE.CylinderGeometry(.075,.13,.13,40,1,true),sp=sg.attributes.position;for(let i=0;i<sp.count;i++){const x=sp.getX(i),z=sp.getZ(i),a=Math.atan2(z,x),k=1+.035*Math.abs(Math.sin(a*14));sp.setX(i,x*k);sp.setZ(i,z*k)}sg.computeVertexNormals();
    readShade=new THREE.MeshStandardMaterial({color:'#F4E6CF',emissive:'#FFB46A',emissiveIntensity:.5,roughness:1,side:THREE.DoubleSide});add(st,sg,readShade,.07,.85,-.07,{cast:false})}
  readLight=new THREE.PointLight('#FFB866',1,3.2,2);readLight.position.set(.07,.8,-.07);st.add(readLight);
  add(st,new RoundedBoxGeometry(.17,.028,.12,2,.006),M('#9FB092',{roughness:.8}),.05,.544,.07).rotation.y=.4;add(st,new RoundedBoxGeometry(.16,.006,.11,1,.002),M('#F6EEDF',{roughness:.9}),.05,.561,.07,{cast:false}).rotation.y=.4;

  const vase=new THREE.LatheGeometry([[0,0],[.045,0],[.06,.05],[.05,.11],[.022,.15],[.026,.17]].map(([x,y])=>new THREE.Vector2(x,y)),24);
  add(st,vase,M('#D9CDBB',{roughness:.35}),-.11,.53,.09);
  for(let i=0;i<5;i++){const r=add(st,Cyl(.003,.003,.28,4),M('#7A5236'),-.11,.83,.09,{cast:false});r.rotation.set((Math.random()-.5)*.35,0,(i-2)*.09)}
  ['#C98468','#E8DCC7','#9FB092'].forEach((c,i)=>{const b=add(st,new RoundedBoxGeometry(.2-i*.02,.035,.14,2,.008),M(c,{roughness:.85}),.02,.0175+i*.036,.15);b.rotation.y=i*.25})}
{const jt=tex(cnv(512,512,(g,w,h)=>{g.fillStyle='#C9AE86';g.fillRect(0,0,w,h);for(let r=4;r<256;r+=7){g.strokeStyle=r%14?'rgba(120,90,55,.28)':'rgba(255,240,215,.22)';g.lineWidth=3.2;g.beginPath();g.arc(256,256,r,0,7);g.stroke()}}));
  const j=add(room,new THREE.CircleGeometry(1.1,72),M('#fff',{map:jt,roughness:1}),-3.85,.003,-.8,{cast:false});j.rotation.x=-Math.PI/2}
{const art=tex(ARTS.santorini());hang(art,.6,.76,4.965,2.2,-.7,-Math.PI/2)}

/* ---------- soft sun shafts through the lower panes, and dust drifting slowly in them ---------- */
const shaftU={uK:{value:0},uTime:{value:0},uCol:{value:new THREE.Color('#FFC78A')}};
{const d=new THREE.Vector3(4.7,-7,15.3).normalize(),L=7,pos=[],uv=[],dust=[],seeds=[];
  [0,1,2].forEach(i=>{const x0=WX0+WW*i/3+.08,x1=WX0+WW*(i+1)/3-.08,y0=1.12,y1=3.5,z=WZ+.03,c=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>new THREE.Vector3(x,y,z));
    for(let e=0;e<4;e++){const a=c[e],b=c[(e+1)%4],a2=a.clone().addScaledVector(d,L),b2=b.clone().addScaledVector(d,L);
      [a,b,b2,a,b2,a2].forEach(p=>pos.push(p.x,p.y,p.z));uv.push(0,0,1,0,1,1,0,0,1,1,0,1)}
    for(let k=0;k<70;k++){const p=new THREE.Vector3(rand(x0,x1),rand(y0,y1),z).addScaledVector(d,rand(.4,4.2));if(p.y<.05)continue;dust.push(p.x,p.y,p.z);seeds.push(Math.random())}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const m=new THREE.ShaderMaterial({uniforms:shaftU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uK,uTime;uniform vec3 uCol;varying vec2 vUv;varying vec3 vW;
      void main(){float e=pow(max(sin(vUv.x*3.14159),0.),1.6),f=(1.-vUv.y)*(1.-vUv.y)*smoothstep(0.,.06,vUv.y);
        float s=.72+.28*sin(vW.x*2.3+vW.z*.7+uTime*.12)*sin(vW.y*1.7-uTime*.08);float fl=smoothstep(.0,.9,vW.y);gl_FragColor=vec4(uCol*uK*e*f*s*fl*.3,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  const shafts=new THREE.Mesh(g,m);shafts.frustumCulled=false;shafts.renderOrder=5;room.add(shafts);
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute(dust,3));dg.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));
  const dm=new THREE.ShaderMaterial({uniforms:shaftU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float aSeed;uniform float uTime;varying float vA;
      void main(){vec3 p=position+vec3(sin(uTime*.13+aSeed*40.)*.14,sin(uTime*.09+aSeed*70.)*.1,cos(uTime*.11+aSeed*55.)*.14);
        vec4 mv=viewMatrix*modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.1+aSeed*1.6)*(4./-mv.z)*${(Math.min(devicePixelRatio,2)).toFixed(1)};vA=.5+.5*sin(uTime*.7+aSeed*90.);}`,
    fragmentShader:'uniform float uK;uniform vec3 uCol;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(mix(uCol,vec3(1.,.97,.92),.65)*uK*a*vA*1.1,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const dp=new THREE.Points(dg,dm);dp.frustumCulled=false;dp.renderOrder=6;room.add(dp)}

/* ---------- the window itself (click: weather) ---------- */
const winHit=new THREE.Mesh(new THREE.PlaneGeometry(WW-.1,3.15),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));winHit.position.set(WCX,2.68,WZ-.06);room.add(winHit);
item('window',winHit,{title:'The view',hint:'click to look outside',action:'window'});

/* =====================================================================
   LIGHTS + PARTICLES
   ===================================================================== */
const hemi=new THREE.HemisphereLight('#FFD9B8','#2A1E1A',.6);scene.add(hemi);
const sunL=new THREE.DirectionalLight('#FFB37A',3.4);sunL.position.set(-3.5,7,-15);sunL.target.position.set(1.2,0,.3);scene.add(sunL,sunL.target);
sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);Object.assign(sunL.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:40});sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.02;sunL.shadow.radius=3;

const RAIN=1300,rainGeo=new THREE.BufferGeometry(),rainPos=new Float32Array(RAIN*6),rainSpd=new Float32Array(RAIN);
for(let i=0;i<RAIN;i++){const x=rand(-22,22),y=rand(-4,15),z=rand(-18,-5.5);rainSpd[i]=rand(12,17);rainPos.set([x,y,z,x+.04,y-.32,z],i*6)}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rainMat=new THREE.LineBasicMaterial({color:new THREE.Color(.78,.84,1),transparent:true,opacity:0});scene.add(new THREE.LineSegments(rainGeo,rainMat));
const SNOW=1300,snowGeo=new THREE.BufferGeometry(),snowPos=new Float32Array(SNOW*3),snowSeed=new Float32Array(SNOW);
for(let i=0;i<SNOW;i++){snowPos.set([rand(-22,22),rand(-4,15),rand(-18,-6.5)],i*3);snowSeed[i]=rand(0,100)}
snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
const snowMat=new THREE.PointsMaterial({map:softDot,size:.085,transparent:true,opacity:0,depthWrite:false,color:new THREE.Color(1.3,1.3,1.4)});scene.add(new THREE.Points(snowGeo,snowMat));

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
  const crack=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate);{const d=crack.getChannelData(0);for(let i=0;i<d.length;i++){const r=Math.random();d[i]=r<.0016?(Math.random()*2-1)*(r<.0001?.9:.28):0}for(let i=1;i<d.length;i++)d[i]+=d[i-1]*.35}
  const cg=ac.createGain();cg.gain.value=.08;S.crackG=cg;loop(crack,cg).connect(S.music);
  const hh=ac.createBiquadFilter();hh.type='bandpass';hh.frequency.value=5000;hh.Q.value=.5;S.hissG=ac.createGain();S.hissG.gain.value=0;loop(white,hh,S.hissG).connect(S.music);
  S.next=ac.currentTime+.1;S.step=0;S.timer=setInterval(schedule,60);return ac}
const midi=m=>440*2**((m-69)/12);
function tone(type,f,t,dur,vol,dest,{attack=.01,detune=0}={}){const ac=S.ac,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;o.detune.value=detune;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(dest);o.start(t);o.stop(t+dur+.05);return o}
function noise(t,dur,vol,dest,{type='bandpass',f=1000,q=1,buf}={}){const ac=S.ac,s=ac.createBufferSource();s.buffer=buf||S.white;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl).connect(g).connect(dest);s.start(t);s.stop(t+dur+.05);return{fl,g}}
/* two separate stations, never at once: the radio plays mellow lo-fi beats, the record player warm brushed jazz with surface crackle */
S.mode='radio';
const CHORDS=[[53,57,60,64,67],[52,55,59,62,67],[50,53,57,60,64],[48,52,55,59,62]],BASS=[41,40,38,36],PENTA=[72,74,77,79,81,84];
// ii–V–I–vi in B♭, rootless piano voicings + a walking line
const J_CH=[[51,55,58,62],[51,57,60,62],[50,53,57,60],[53,58,62,65]],J_WALK=[[36,38,39,40],[41,43,44,45],[46,48,50,42],[43,46,50,37]],J_MEL=[70,72,74,77,79,82,84,75];
function epiano(m,t,dur,vol){tone('sine',midi(m),t,dur,vol,S.bus,{attack:.01,detune:rand(-4,4)});tone('triangle',midi(m+12),t,dur*.35,vol*.18,S.bus,{attack:.005})}
function schedule(){const ac=S.ac;if(!S.on){S.next=Math.max(S.next,ac.currentTime+.05);return}
  if(S.mode==='vinyl'){const spb=60/104/2;
    while(S.next<ac.currentTime+.25){const st=S.step%8,bar=(S.step/8|0)%4,t=S.next+(st%2?spb*.34:0);
      if(st%2===0){const b=J_WALK[bar][st/2];tone('triangle',midi(b),t,spb*1.9,.2,S.bus,{attack:.012});tone('sine',midi(b),t,spb*2.1,.16,S.bus,{attack:.01})}  // upright-ish bass
      if([0,2,3,4,6,7].includes(st))noise(t,st===3||st===7?.22:.42,st===3||st===7?.018:.03,S.bus,{type:'bandpass',f:6200,q:.9});                    // ride
      if(st===2||st===6){const{g}=noise(t,.32,.06,S.bus,{type:'bandpass',f:2400,q:.6});g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.06,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.32)} // brushes
      if(st%2===0)tone('sine',62,t,.18,.07,S.bus);                                                                                                       // feathered kick
      if(st===3||(st===6&&Math.random()<.5)||(st===0&&Math.random()<.25))J_CH[bar].forEach((m,k)=>epiano(m,t+k*.012,spb*(st===3?2.6:1.6),.045));     // comping
      if(Math.random()<.3&&st!==3)epiano(J_MEL[Math.random()*J_MEL.length|0],t,spb*rand(1.2,2.6),.06);                                              // a wandering melody
      S.next+=spb;S.step++}
    return}
  const spb=60/74/2;while(S.next<ac.currentTime+.25){const st=S.step%8,bar=(S.step/8|0)%4,t=S.next+(S.step%2?spb*.18:0);
    if(st===0){CHORDS[bar].forEach((m,k)=>tone('triangle',midi(m),t+k*.03,spb*8.4,.05,S.bus,{attack:.35,detune:rand(-8,8)}));tone('sine',midi(BASS[bar]),t,spb*3.5,.22,S.bus,{attack:.02})}
    if(st===4)tone('sine',midi(BASS[bar]+7),t,spb*3,.15,S.bus,{attack:.02});
    if(st===0||st===5||(st===3&&bar%2)){const o=tone('sine',120,t,.32,.6,S.bus);o.frequency.exponentialRampToValueAtTime(42,t+.14)}                          // boom
    if(st===2||st===6){noise(t,.2,.24,S.bus,{f:1700,q:.8});tone('triangle',190,t,.09,.08,S.bus)}                                                        // bap
    noise(t,.05,st%2?.022:.04,S.bus,{type:'highpass',f:7000});
    if(Math.random()<.28)tone('triangle',midi(PENTA[Math.random()*6|0]),t,1.4,.065,S.bus,{detune:rand(-6,6)});
    S.next+=spb;S.step++}}
function setStation(m){const ac=audio(),t=ac.currentTime;S.mode=m;S.step=0;S.next=t+.35;
  S.music.gain.cancelScheduledValues(t);S.music.gain.setTargetAtTime(0,t,.04);if(S.on)S.music.gain.setTargetAtTime(.75,t+.35,.3);           // duck the old station's tail so nothing overlaps
  S.bus.frequency.setTargetAtTime(m==='vinyl'?3000:2400,t,.1);S.crackG.gain.setTargetAtTime(m==='vinyl'?1.1:.08,t,.2);S.hissG.gain.setTargetAtTime(m==='vinyl'?.012:0,t,.2)}
function toggleSound(){audio();S.on=!S.on;const t=S.ac.currentTime;S.music.gain.cancelScheduledValues(t);S.music.gain.setTargetAtTime(S.on?.75:0,t,.4);S.amb.gain.setTargetAtTime(S.on?.9:0,t,.4);
  if(S.on)setStation(S.mode);emit('sound',S.on);toast(S.on?(S.mode==='vinyl'?'🎷 side A: late-night jazz':'♪ lofi 88.1: now playing'):'music off');if(S.on)quest('radio')}
function playStation(m){audio();if(S.on&&S.mode===m)return toggleSound();if(!S.on){S.mode=m;toggleSound();return}
  setStation(m);toast(m==='vinyl'?'🎷 the needle drops: late-night jazz':'♪ lofi 88.1: now playing')}
/* an acoustic strum: Karplus–Strong strings through a little wooden body, picked one after another */
const STRUMS=[[43,47,50,55,59,67],[40,47,52,55,59,64],[48,52,55,60,64,67],[50,57,62,66,69,74]];let strumN=0;
function strum(){const ac=audio(),t=ac.currentTime+.02,sr=ac.sampleRate,notes=STRUMS[strumN++%STRUMS.length],dur=3.2,len=sr*dur|0;
  const body=ac.createBiquadFilter();body.type='peaking';body.frequency.value=110;body.Q.value=1.2;body.gain.value=6;
  const air=ac.createBiquadFilter();air.type='peaking';air.frequency.value=2600;air.Q.value=.9;air.gain.value=3;
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;const out=ac.createGain();out.gain.value=.9;body.connect(air).connect(lp).connect(out).connect(S.sfx);
  notes.forEach((m,k)=>{const f=midi(m),N=Math.max(2,Math.round(sr/f)),buf=ac.createBuffer(1,len,sr),d=buf.getChannelData(0);
    let prev=0;for(let i=0;i<N;i++){const r=Math.random()*2-1;prev=prev*.45+r*.55;d[i]=prev*(.9-k*.04)}                          // a soft pick: slightly filtered noise burst
    const damp=.996+.0025*Math.min(1,f/400);for(let i=N;i<len;i++)d[i]=damp*.5*(d[i-N]+d[i-N+1]);
    const src=ac.createBufferSource();src.buffer=buf;const g=ac.createGain();g.gain.setValueAtTime(.32-k*.02,t);g.gain.setTargetAtTime(0,t+dur-.6,.25);
    src.connect(g).connect(body);src.start(t+k*.022+rand(0,.006))})}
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


/* =====================================================================
   TIME + WEATHER
   ===================================================================== */
function setTime(t){if(t===state.time&&!gsap.isTweening(env))return;state.time=t;emit('time',t);
  const night=t==='night',target=night?23.2:6.6;let h=Math.floor(env.hour/24)*24+target;if(h<=env.hour+.5)h+=24;
  gsap.killTweensOf(env,'tod,hour');gsap.to(env,{tod:night?0:1,hour:h,duration:5,ease:'sine.inOut'});
  toast(night?'🌇 the sun is setting…':'🌄 here comes the sunrise…');quest('time');sfx.tick()}
function setWeather(w){state.weather=w;emit('weather',w);
  const r=w==='rain',sn=w==='snow',e='sine.inOut';['rain','snow','cloudR','cloudS'].forEach(k=>gsap.killTweensOf(env,k));
  gsap.to(env,{rain:r?1:0,duration:r?3:2,delay:r?1.2:0,ease:e});
  gsap.to(env,{snow:sn?1:0,duration:sn?3.2:2,delay:sn?1.2:0,ease:e});
  gsap.to(env,{cloudR:r?1:0,duration:r?3.2:3,delay:r?0:1.2,ease:e});
  gsap.to(env,{cloudS:sn?1:0,duration:sn?3.2:3,delay:sn?0:1.2,ease:e})}
let nextFlash=5;
function lightning(){gsap.timeline().to(env,{flash:.55,duration:.06}).to(env,{flash:0,duration:.15}).to(env,{flash:.35,duration:.06}).to(env,{flash:0,duration:.8});sfx.thunder()}

/* =====================================================================
   ACTIONS
   ===================================================================== */
const weatherCycle=['clear','rain','snow'];
const actions={
  lightstick(){const on=waveStick();sfx.click();toast(on?'💚 TXT fighting!':'lightstick off')},
  albums(){popAlbums();sfx.page();toast('💿 ten albums and counting')},
  teddy(){hugTeddy();sfx.click();toast('🧸 big hug!')},
  flowers(){swayBouquet();sfx.chime();toast('💐 mmm, fresh flowers')},
  lamp(){state.lampOn=!state.lampOn;sfx.click();toast(state.lampOn?'💡 lamp on':'lamp off')},
  lantern(){state.lanternOn=!state.lanternOn;sfx.click();gsap.fromTo(lantern.rotation,{z:.15},{z:0,duration:1.6,ease:'elastic.out(1,.3)'})},
  clock(){setTime(state.time==='night'?'golden':'night')},
  window(){lookOut()},
  guitar(){strum();gsap.fromTo(guitar.rotation,{z:.035},{z:0,duration:1.4,ease:'elastic.out(1,.25)'});const p=guitar.localToWorld(new THREE.Vector3(0,.45,.1));for(let i=0;i<4;i++)setTimeout(()=>floatSprite(noteTexs[i%2],p.clone().add(new THREE.Vector3(rand(-.1,.1),.1,rand(-.05,.05))),{size:.12,life:2,vy:.3}),i*180);toast(['🎸 a little strum','🎸 still learning that riff','🎸 campfire songs, mostly'][Math.random()*3|0])},
  gloves(){sfx.whoosh();gloveArr.forEach((g,i)=>gsap.fromTo(g.rotation,{x:.5},{x:0,duration:1.6,delay:i*.12,ease:'elastic.out(1,.3)'}));toast(['🥊 one-two!','🥊 jab, cross, hook','🥊 boxing keeps my head clear'][Math.random()*3|0])},
  radio(){playStation('radio')},
  vinyl(){if(deck.busy)return;if(!(S.on&&S.mode==='vinyl')&&!deck.on){audio();deckPlay(()=>playStation('vinyl'))}else playStation('vinyl')},
  globe(){globeIn()},
  fairy(){state.fairyMode=(state.fairyMode+1)%3;sfx.click();quest('fairy');toast(['✨ warm glow','🌈 rainbow mode','💫 twinkle chase'][state.fairyMode])},
  cat(){pets++;quest('pet');purrUntil=clock3.elapsedTime+2.8;sfx.purr(2.4);
    headMat.map=headOpen;headMat.needsUpdate=true;gsap.killTweensOf(catHead.position);gsap.killTweensOf(catHead.rotation);
    gsap.to(catHead.position,{y:HEAD_REST.y+.045,duration:.6,ease:'sine.inOut'});gsap.to(catHead.rotation,{x:-.08,z:.05,duration:.6,ease:'sine.inOut'});
    gsap.to(catHead.rotation,{y:.6,duration:.9,delay:.6,yoyo:true,repeat:1,ease:'sine.inOut'});
    ears.forEach((e,i)=>gsap.fromTo(e.rotation,{x:-.18},{x:-.55,duration:.14,yoyo:true,repeat:3,delay:.2+i*.09,ease:'sine.inOut'}));
    gsap.fromTo(catTail.rotation,{y:0},{y:.22,duration:.45,yoyo:true,repeat:5,ease:'sine.inOut'});
    clearTimeout(actions.cat.t);actions.cat.t=setTimeout(()=>{headMat.map=headClosed;headMat.needsUpdate=true;
      gsap.to(catHead.position,{y:HEAD_REST.y,duration:1.4,ease:'sine.inOut'});gsap.to(catHead.rotation,{x:HEAD_REST.rx,z:.18,y:.35,duration:1.4,ease:'sine.inOut'})},3200);
    const hp=catHead.getWorldPosition(new THREE.Vector3());for(let i=0;i<5;i++)setTimeout(()=>floatSprite(heartTex,hp.clone().add(new THREE.Vector3(rand(-.1,.1),.15,rand(-.05,.05))),{size:rand(.08,.14)}),i*140);
    if(pets%5===0){setTimeout(sfx.meow,300);gsap.fromTo(catBody.scale,{y:1.34},{y:1.42,duration:.6,yoyo:true,repeat:1,ease:'sine.inOut'});toast('Mochi loves you now ♥')}
    else toast(['purrrrr…','Mochi leans into the scritches','*slow blink* (that\u2019s cat for I love you)','Mochi stretches a tiny bit',`pets today: ${pets}`][(pets-1)%5])},
  plant(o){const p=o.userData.plant;if(p.busy)return;p.busy=true;quest('water');
    const wp=o.getWorldPosition(new THREE.Vector3()),top=p.hTop*o.scale.y;
    // aim: the spout ends up just over the middle of this pot, and every drop is thrown so it lands inside the rim
    canDir=wp.x<-1.2?-1:1;o.localToWorld(aim.set(0,p.potTop||.15,0));aimR=(p.potR||.1)*.55*o.getWorldScale(_va).x;const H=Math.max(.32,top+.14);
    can.position.set(aim.x-canDir*(TIPX+.03),aim.y+H-TIPY,aim.z);can.rotation.set(0,canDir<0?Math.PI:0,0);can.scale.setScalar(.001);can.visible=true;
    const tl=gsap.timeline({onComplete:()=>{can.visible=false;grow()}});
    tl.to(can.scale,{x:1,y:1,z:1,duration:.35,ease:'back.out(2)'}).to(can.rotation,{z:-.75,duration:.45,ease:'power2.inOut',onComplete:()=>{pouring=true;sfx.water()}})
      .to({},{duration:1.3,onComplete:()=>pouring=false}).to(can.rotation,{z:0,duration:.35}).to(can.scale,{x:.001,y:.001,z:.001,duration:.3,ease:'back.in(2)'});
    function grow(){p.level=Math.min(p.level+1,3);const s=1+p.level*.08;
      gsap.fromTo(p.grow.scale,{x:s*.92,y:s*.85,z:s*.92},{x:s,y:s,z:s,duration:1.4,ease:'elastic.out(1,.35)'});
      const bs=(b,v)=>({x:v*b.userData.k,y:v*1.4*b.userData.k,z:v*b.userData.k});
      if(p.level===1){p.buds.forEach((b,i)=>gsap.to(b.scale,{...bs(b,.6),duration:.7,delay:.3+i*.12,ease:'back.out(2.5)'}));toast(`🌱 ${p.name}: little buds are forming (1/3)`)}
      else if(p.level===2){p.buds.forEach((b,i)=>{gsap.to(b.scale,{...bs(b,1),duration:.8,delay:.2+i*.1,ease:'back.out(2)'});const c=b.userData.to;gsap.to(b.material.color,{r:c.r,g:c.g,b:c.b,duration:1.4})});toast(`🌷 ${p.name}: the buds are blushing (2/3)`)}
      else if(!p.bloomed){p.bloomed=true;p.buds.forEach(b=>gsap.to(b.scale,{x:.001,y:.001,z:.001,duration:.35}));p.flowers.forEach((f,i)=>gsap.to(f.scale,{x:1,y:1,z:1,duration:.8,delay:.3+i*.25,ease:'back.out(3)'}));setTimeout(sfx.chime,300);quest('bloom');toast(`🌸 the ${p.name.toLowerCase()} bloomed!`)}
      else toast(`💧 ${p.name} is thriving`);
      p.busy=false}}};

/* =====================================================================
   INTERACTION + SECTION CAMERA MOVES
   ===================================================================== */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(9,9),_za=new THREE.Vector3(),_zb=new THREE.Vector3();
let hovered=null,down=null,busy=false;
function setHover(o){if(o===hovered)return;hovered=o;outline.selectedObjects=o&&o!==winHit?[o]:[];outline.enabled=outline.selectedObjects.length>0;
  emit('hover',o?{key:o.userData.key,title:o.userData.title,hint:o.userData.hint}:null);canvas.style.cursor=o?'pointer':''}
/* hover = whatever solid surface is nearest the pointer: ordinary objects (the mug, the desk...) block the items behind them,
   so e.g. Mochi only answers when the pointer is really on Mochi. Glows, glass, mist and particles never block. */
const itemOf=o=>{while(o&&!o.userData.key)o=o.parent;return o||null};
const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
let pickables=null;
function pickList(){if(pickables)return pickables;const set=new Set();
  const ghost=m=>{const mt=Array.isArray(m.material)?m.material[0]:m.material;return !mt||mt.blending===THREE.AdditiveBlending||mt.depthWrite===false||(mt.transparent&&mt.opacity<.05)};
  room.traverse(o=>{if(o.isMesh&&(itemOf(o)||!ghost(o)))set.add(o)});items.forEach(it=>it.traverse(o=>{if(o.isMesh)set.add(o)}));return pickables=[...set]}
function pick(){ray.setFromCamera(ptr,camera);let o=null;for(const h of ray.intersectObjects(pickList(),false)){if(!shown(h.object))continue;o=itemOf(h.object);break}setHover(o)}
canvas.addEventListener('pointermove',e=>{ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);if(!down&&!busy&&!openKey)pick()});
canvas.addEventListener('pointerleave',()=>setHover(null));
let lastTouch=0;canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};lastTouch=performance.now()});
canvas.addEventListener('wheel',()=>lastTouch=performance.now(),{passive:true});
canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||busy)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)return;
  if(openKey==='globe'){if(gz.ready)globeClick(e);return}if(openKey){emit('dismiss');return}ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);pick();if(hovered){const u=hovered.userData;u.action?actions[u.action](hovered):emit('select',u.key)}});

const before={pos:new THREE.Vector3(),target:new THREE.Vector3()};
/* smooth wheel zoom (mouse / trackpad): the wheel sets a goal distance, the camera glides to it */
const zoom={goal:null,last:0};
if(fine){const onWheel=e=>{if(busy||!controls.enabled)return;e.preventDefault();const d=camera.position.distanceTo(controls.target),now=performance.now();
    if(zoom.goal==null||now-zoom.last>500)zoom.goal=d;const dy=Math.max(-120,Math.min(120,e.deltaMode===1?e.deltaY*16:e.deltaY));
    zoom.goal=Math.min(controls.maxDistance,Math.max(controls.minDistance,zoom.goal*Math.pow(1.0015,dy)));zoom.last=now;lastTouch=now};
  canvas.addEventListener('wheel',onWheel,{passive:false});cleanups.push(()=>canvas.removeEventListener('wheel',onWheel))}
function applyZoom(dt){if(zoom.goal==null||busy||!controls.enabled)return;const off=_za.subVectors(camera.position,controls.target),d=off.length();
  const nd=L(d,zoom.goal,1-Math.exp(-dt*6));camera.position.copy(controls.target).addScaledVector(off.normalize(),nd);
  if(Math.abs(nd-zoom.goal)<1e-3&&performance.now()-zoom.last>500)zoom.goal=null}

const easeCine=x=>x*x*x*(x*(x*6-15)+10);   // smootherstep: no jolt at the start or the end
const _va=new THREE.Vector3(),_vb=new THREE.Vector3(),fly={tw:null};
/* camera moves travel on a gentle arc (like a camera crane), and the eyes lead the body:
   the view turns toward the destination slightly before the camera arrives */
function flyTo(pos,target,dur,done,arc=1){busy=true;controls.enabled=false;zoom.goal=null;
  gsap.killTweensOf(camera.position);gsap.killTweensOf(controls.target);if(fly.tw)fly.tw.kill();
  const p0=camera.position.clone(),t0=controls.target.clone(),p1=pos.clone(),t1=target.clone(),d=p0.distanceTo(p1);
  dur=RM?.6:dur||Math.min(2.1,Math.max(1.4,1.25+d*.09));
  const mid=p0.clone().lerp(p1,.5),away=_va.subVectors(mid,_vb.copy(t0).lerp(t1,.5)).setY(0);
  if(away.lengthSq()>1e-6)mid.addScaledVector(away.normalize(),Math.min(.8,d*.16)*arc);mid.y+=Math.min(.4,d*.07)*arc;
  const st={k:0};
  fly.tw=gsap.to(st,{k:1,duration:dur,ease:easeCine,onUpdate:()=>{const k=st.k,ik=1-k,tk=arc?1-Math.pow(1-k,1.6):k;
      camera.position.set(ik*ik*p0.x+2*ik*k*mid.x+k*k*p1.x,ik*ik*p0.y+2*ik*k*mid.y+k*k*p1.y,ik*ik*p0.z+2*ik*k*mid.z+k*k*p1.z);
      controls.target.lerpVectors(t0,t1,tk);camera.lookAt(controls.target)},
    onComplete:()=>{busy=false;done&&done()}});
  return dur}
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
  Object.assign(controls,{minDistance:.4,minPolarAngle:.1,maxPolarAngle:2.4,minAzimuthAngle:-Infinity,maxAzimuthAngle:Infinity});
  const dur=flyTo(pos,target);if(isMobile())gsap.to(view,{shift:.33,duration:dur,ease:easeCine,onUpdate:applyView});intro[key]?.();openKey=key};
/* the window: glide up close to the glass and look out over the valley; any click steps back inside */
const lookOut=()=>{if(busy||openKey)return;gsap.to(viewK,{k:1,duration:1.2,delay:.6,ease:'power1.inOut',overwrite:true});setHover(null);before.pos.copy(camera.position);before.target.copy(controls.target);
  const tall=innerWidth<innerHeight;flyTo(new THREE.Vector3(WCX,2.5,tall?-1.4:-1.9),new THREE.Vector3(WCX,1.85,-16),2.2);openKey='view';quest('view');
  setTimeout(()=>{if(openKey==='view')toast('click anywhere to step back inside')},2300)};
/* the travel globe: the camera glides straight up to the globe on its stand. Drag spins it, scroll zooms, nearby pins gather into
   one pin with a count until you zoom in, hovering names a place, clicking picks it. Every pick is mirrored in the scrapbook beside it
   (emit 'globe'), and picks made in the scrapbook turn the globe (globeTo / globePick / globeView). Click away to step back. */
const gz={on:false,ready:false,vy:0,pitch:.3,goal:.6,dist:.6,max:1,min:.19,fit:.6,drag:null,hot:null,sel:null,place:null,hold:0,c:new THREE.Vector3(),off:new THREE.Vector3()};
const nearestYaw=(base,y)=>base+Math.PI*2*Math.round((y-base)/(Math.PI*2));
const emitG=()=>emit('globe',{open:gz.on,sel:gz.sel,place:gz.place});
const COUNTRIES=travels.map(c=>{const ps=PLACES.filter(p=>p.country===c.country),avg=new THREE.Vector3();ps.forEach(p=>avg.add(p.n));avg.normalize();
  const spread=Math.max(...ps.map(p=>p.n.angleTo(avg)),.02);return {name:c.country,avg,places:ps,zoom:GR+Math.max(.095,spread*1.25)}});
/* desktop: the camera sits a little to the right so the neighbouring books fall out of frame; the scrapbook sits on the right */
const camYaw=()=>innerWidth>760?Math.atan(.2):0;
/* the spin (yaw) and pitch that turn local direction n straight toward the camera, inside the tilted axis */
function faceCam(n){const th=camYaw(),dx=Math.sin(th)*Math.cos(TILT),dy=-Math.sin(th)*Math.sin(TILT),dz=Math.cos(th);
  const R=Math.hypot(dy,dz),ph=Math.atan2(dz,dy),ac=Math.acos(Math.max(-1,Math.min(1,n.y/R)));
  let p=ph-ac;const q=ph+ac,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));p=Math.abs(wrap(q))<Math.abs(wrap(p))?wrap(q):wrap(p);
  const tz=-dy*Math.sin(p)+dz*Math.cos(p);return {y:Math.atan2(dx,tz)-Math.atan2(n.x,n.z),p}}
function globeFit(){const hf=2*Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect),vf=camera.fov*Math.PI/180,wide=innerWidth>760;
  const fitH=GR/Math.tan(hf/2)/(wide?.46:.8),fitV=GR/Math.tan(vf/2)/(wide?.62:.48);return Math.max(.5,fitH,fitV)}
function globeOff(d){const wide=innerWidth>760;return gz.off.set(wide?d*.2:0,wide?0:-(d-GR*.85)*.24,0)}
const globeCam=(d,o,v)=>v.set(gz.c.x+o.x,gz.c.y+o.y+.04*d,gz.c.z+d);
/* one eased move for spin, tilt and zoom together; long trips lift off a little first, like a map app */
function globeLook(n,zoom){const f=faceCam(n),to=Math.max(gz.min,Math.min(gz.max,zoom));spin.getWorldQuaternion(_gq);_gv.subVectors(camera.position,gz.c).normalize().applyQuaternion(_gq.invert());
  const far=Math.min(1,_gv.angleTo(n)/1.6),y0=spin.rotation.y,y1=nearestYaw(f.y,y0),p0=gz.pitch,d0=gz.dist,lift=far*Math.max(0,Math.min(gz.fit,Math.max(d0,to)+.12)-Math.max(d0,to));
  gz.tw&&gz.tw.kill();gsap.killTweensOf(spin.rotation,'y');const st={k:0};gz.hold=performance.now()+7000;gz.vy=0;
  gz.tw=gsap.to(st,{k:1,duration:1.05+far*.55,ease:'power2.inOut',onUpdate:()=>{const k=st.k;spin.rotation.y=L(y0,y1,k);gz.pitch=L(p0,f.p,k);gz.dist=gz.goal=L(d0,to,k)+lift*Math.sin(Math.PI*k)},onComplete:()=>{gz.tw=null}})}
function globeSelect(name){const co=COUNTRIES.find(c=>c.name===name);if(!co||!gz.on)return;gz.sel=name;gz.place=null;globeLook(co.avg,Math.min(gz.fit,co.zoom));emitG()}
function globePick(country,name){const p=PLACES.find(q=>q.country===country&&q.name===name);if(!p||!gz.on)return;gz.sel=country;gz.place=name;
  globeLook(p.n,Math.min(gz.dist,COUNTRIES.find(c=>c.name===country).zoom));emitG()}
const VIEWS={all:[28,74,1],asia:[18,100,.85],europe:[49,8,.5],oceania:[-28,142,.75]};
function globeView(region){const v=VIEWS[region]||VIEWS.all;if(!gz.on)return;gz.sel=null;gz.place=null;globeLook(llv(v[0],v[1],1),gz.fit*v[2]);emitG()}
function globeIn(){if(busy||openKey)return;setHover(null);emit('hover',null);before.pos.copy(camera.position);before.target.copy(controls.target);openKey='globe';
  const f0=faceCam(llv(28,74,1));gz.on=true;gz.ready=false;gz.vy=0;gz.pitch=f0.p;gz.sel=null;gz.place=null;gz.hold=performance.now()+8000;gz.tw&&gz.tw.kill();gz.goal=gz.dist=gz.fit=globeFit();gz.max=gz.fit*1.45;
  const dur=1.9;Object.assign(controls,{minDistance:.01,maxDistance:20,minPolarAngle:0,maxPolarAngle:Math.PI,minAzimuthAngle:-Infinity,maxAzimuthAngle:Infinity});gsap.killTweensOf(spin.rotation);sfx.whoosh();loadGlobeHi();
  gsap.to(spin.rotation,{x:f0.p,y:nearestYaw(f0.y,spin.rotation.y),duration:dur,ease:'power2.inOut',onComplete:()=>{gz.ready=true}});
  gsap.to(atmo.material,{opacity:.14,duration:1.2,delay:.6});gsap.to(globeMat,{emissiveIntensity:.26,duration:1.2,delay:.5});
  mapIn(dur);
  ball.getWorldPosition(gz.c);const o=globeOff(gz.dist);flyTo(globeCam(gz.dist,o,new THREE.Vector3()),gz.c.clone().add(o),dur,null,0);emitG()}
function globeOut(){mapOut();gz.tw&&gz.tw.kill();gsap.to(camera,{near:.05,duration:.7,ease:'sine.out',onUpdate:()=>camera.updateProjectionMatrix()});
  gz.on=false;gz.ready=false;gz.drag=null;gz.sel=null;gz.place=null;if(gz.hot){gz.hot=null;emit('hover',null);canvas.style.cursor=''}
  gsap.killTweensOf(spin.rotation);gsap.to(spin.rotation,{x:0,duration:1.6,ease:'power2.inOut'});
  gsap.to(atmo.material,{opacity:0,duration:.6});gsap.to(globeMat,{emissiveIntensity:.12,duration:.8});emitG()}
outro.globe=globeOut;
/* count badges for gathered pins, and a warm glow on the picked place */
let globeHi=false;function loadGlobeHi(){if(globeHi||innerWidth<=760||renderer.capabilities.maxTextureSize<8192)return;globeHi=true;
  gTex.load(globeMap8kUrl,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();renderer.initTexture(t);const old=globeMat.map;globeMat.map=t;globeMat.emissiveMap=t;globeMat.needsUpdate=true;old.dispose()})}
{const idle=window.requestIdleCallback||(f=>setTimeout(f,1500));const h=setTimeout(()=>idle(loadGlobeHi,{timeout:4000}),2500);cleanups.push(()=>clearTimeout(h))}
/* ---------- the travel map, drawn on the globe itself so it never drifts from the paper:
   a soft glowing dot per city, a dotted line from home to every country, and quiet names once you zoom in ---------- */
const _gq=new THREE.Quaternion(),_gn=new THREE.Vector3(),_gd=new THREE.Vector3(),_gv=new THREE.Vector3();
const hit=(r,list)=>list.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);
const mapG=new THREE.Group();mapG.visible=false;spin.add(mapG);
const DOTC={v:['#E0764F','#A5381F'],home:['#FFD36E','#D2860F'],now:['#B0473A','#6E1E16']};
const dotTex={};Object.entries(DOTC).forEach(([k,[hi,lo]])=>{dotTex[k]=tex(cnv(128,128,g=>{
  let gr=g.createRadialGradient(64,68,10,64,68,40);gr.addColorStop(0,'rgba(50,26,8,.35)');gr.addColorStop(1,'rgba(50,26,8,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
  g.beginPath();g.arc(64,64,21,0,7);g.fillStyle='rgba(62,36,18,.85)';g.fill();
  g.beginPath();g.arc(64,64,18.5,0,7);g.fillStyle='#FFF7E6';g.fill();
  gr=g.createRadialGradient(59,58,1,64,64,14);gr.addColorStop(0,hi);gr.addColorStop(1,lo);g.beginPath();g.arc(64,64,14,0,7);g.fillStyle=gr;g.fill()}))});
const ringTex=tex(cnv(128,128,g=>{g.beginPath();g.arc(64,64,54,0,7);g.lineWidth=7;g.strokeStyle='rgba(236,170,72,.95)';g.stroke()}));
const spriteMat=(map,depthTest=true)=>new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest,toneMapped:false,opacity:0,sizeAttenuation:false});
PLACES.forEach(p=>{const d=new THREE.Sprite(spriteMat(dotTex[p.tag]));d.position.copy(p.n).multiplyScalar(GR*1.003);d.renderOrder=5;mapG.add(d);Object.assign(p,{dot:d,big:1,on:false,sx:-999,sy:-999,face:0,lbl:null,lw:0,lOp:0,side:0,rect:null})});
const ring=new THREE.Sprite(spriteMat(ringTex));ring.renderOrder=6;mapG.add(ring);
/* names: drawn once as crisp little map labels (ink with a paper halo) */
const LBL_PX=13,LBL_F=30;
function buildLabels(){if(PLACES[0].lbl)return;PLACES.forEach(p=>{const font='600 '+LBL_F+'px Fraunces, Georgia, serif',m=cnv(8,8).getContext('2d');m.font=font;
  const w=Math.ceil(m.measureText(p.name).width)+18,h=46,c=cnv(w,h,g=>{g.font=font;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=8;g.strokeStyle='rgba(250,242,222,.96)';g.strokeText(p.name,9,h/2+1);g.fillStyle='#3A281B';g.fillText(p.name,9,h/2+1)});
  const sp=new THREE.Sprite(spriteMat(tex(c),false));sp.renderOrder=7;sp.visible=false;mapG.add(sp);sp.position.copy(p.dot.position);p.lbl=sp;p.lw=w*LBL_PX/LBL_F;p.lh=h*LBL_PX/LBL_F})}
/* a dotted line from home (Singapore) to each country, lifted off the paper on a gentle arc */
const homeN=PLACES.find(p=>p.tag==='home').n,arcs=[];
COUNTRIES.forEach(co=>{if(co.places.some(p=>p.tag==='home'))return;const b=co.avg,ang=homeN.angleTo(b),N=72,pts=[];
  for(let i=0;i<=N;i++){const t=i/N,sa=Math.sin(ang),v=_gv.copy(homeN).multiplyScalar(Math.sin((1-t)*ang)/sa).addScaledVector(b,Math.sin(t*ang)/sa).normalize();
    v.multiplyScalar(GR*(1.003+.13*Math.sqrt(ang/Math.PI)*Math.sin(Math.PI*t)));pts.push(v.x,v.y,v.z)}
  const geo=new LineGeometry();geo.setPositions(pts);const mat=new LineMaterial({color:co.places[0].tag==='now'?'#B5553C':'#A8742F',linewidth:1.3,transparent:true,opacity:0,dashed:true,dashSize:.0028,gapSize:.0032,depthWrite:false,toneMapped:false});
  const ln=new Line2(geo,mat);ln.computeLineDistances();ln.renderOrder=4;geo.instanceCount=0;mapG.add(ln);arcs.push({ln,geo,mat,n:N,k:0})});
function mapIn(dur){const go=()=>{buildLabels();mapG.visible=true;gz.show=0;gsap.killTweensOf(gz,'show');gsap.to(gz,{show:1,duration:.9,delay:dur-.35,ease:'sine.out'});
  arcs.forEach((a,i)=>{gsap.killTweensOf(a);a.k=0;a.geo.instanceCount=0;gsap.to(a,{k:1,duration:1.1,delay:dur-.1+i*.09,ease:'power2.inOut'})})};
  document.fonts&&document.fonts.load?document.fonts.load('600 30px Fraunces').then(go,go):go()}
function mapOut(){const mats=[ring.material,...PLACES.flatMap(p=>[p.dot.material,p.lbl&&p.lbl.material].filter(Boolean)),...arcs.map(a=>a.mat)];
  gsap.killTweensOf(gz,'show');gz.show=0;gsap.to(mats,{opacity:0,duration:.35,ease:'sine.in',overwrite:true,onComplete:()=>{if(!gz.on)mapG.visible=false}})}
function gatherPins(dt){spin.getWorldQuaternion(_gq);_gd.subVectors(camera.position,gz.c).normalize();const show=gz.show||0;
  const K=2*Math.tan(camera.fov*Math.PI/360)/innerHeight,zin=1-Math.min(1,Math.max(0,(gz.dist-gz.min)/(gz.fit-gz.min))),e=1-Math.exp(-dt*9),dotPx=30+6*Math.sqrt(zin);
  if(!(gz.ui&&gz.uiT>performance.now())){gz.uiT=performance.now()+400;gz.ui=[...document.querySelectorAll('.book.on, .controls, .tip.on')].map(el=>{const r=el.getBoundingClientRect();return [r.left-6,r.top-6,r.right+6,r.bottom+6]}).filter(r=>r[2]>r[0])}
  const cands=[],cores=[];
  PLACES.forEach(p=>{_gn.copy(p.n).applyQuaternion(_gq);p.face=_gn.dot(_gd);const f=ss(.04,.24,p.face),sel=gz.place===p.name&&gz.sel===p.country,dim=gz.sel&&gz.sel!==p.country;
    p.big=L(p.big,sel?1.55:gz.hotP===p?1.3:gz.sel===p.country?1.12:1,e);p.dot.scale.setScalar(dotPx*p.big*K);p.dot.material.opacity=L(p.dot.material.opacity,f*(dim?.5:1)*show,e);
    p.on=f>.5&&show>.5;if(f>.3){_gv.copy(p.dot.position);spin.localToWorld(_gv).project(camera);p.sx=(_gv.x+1)/2*innerWidth;p.sy=(1-_gv.y)/2*innerHeight;const r=dotPx*p.big*.13+2;cores.push([p.sx-r,p.sy-r,p.sx+r,p.sy+r])}
    if(p.lbl&&p.on&&p.face>.35&&(sel||zin>.5))cands.push(p)});
  /* names only once you are zoomed in (or for the place you picked), never overlapping */
  const taken=cores.concat(gz.ui),pri=p=>(gz.place===p.name&&gz.sel===p.country?1e4:0)+(gz.sel===p.country?1e3:0)+(p.lOp>.5?25:0)+(p.tag!=='v'?60:0)+(p.major?30:0)+p.face;
  PLACES.forEach(p=>{p.rect=null});
  const placed=[...gz.ui];cands.sort((a,b)=>pri(b)-pri(a)).forEach(p=>{const pk=gz.place===p.name&&gz.sel===p.country,w=p.lw,h=p.lh,g=dotPx*p.big*.14+4;
    const gv=g-3,opts=[[p.sx+g,p.sy-h/2],[p.sx-g-w,p.sy-h/2],[p.sx-w/2,p.sy-gv-h],[p.sx-w/2,p.sy+gv]],ctr=[[-g/w,.5],[1+g/w,.5],[.5,-gv/h],[.5,1+gv/h]];
    for(let i=0;i<4;i++){const j=(i+p.side)%4,[x,y]=opts[j],r=[x,y+3,x+w,y+h-3];if(r[0]<8||r[2]>innerWidth-8||r[1]<8||r[3]>innerHeight-8||hit(r,pk?placed:taken))continue;placed.push(r);
      taken.push(r);p.rect=r;if(p.side!==j||!p.lbl.visible){p.side=j;p.lbl.center.set(...ctr[j])}break}});
  PLACES.forEach(p=>{if(!p.lbl)return;p.lOp=L(p.lOp,p.rect?show*(gz.sel&&gz.sel!==p.country?.6:1):0,1-Math.exp(-dt*(p.rect?7:12)));p.lbl.material.opacity=p.lOp;p.lbl.visible=p.lOp>.01;if(p.lbl.visible)p.lbl.scale.set(p.lw*K,p.lh*K,1)});
  /* a soft pulse around the picked place */
  const sp=gz.place&&PLACES.find(p=>p.name===gz.place&&p.country===gz.sel);
  if(sp&&sp.on){const ph=(performance.now()/1800)%1;ring.position.copy(sp.dot.position);ring.scale.setScalar(dotPx*K*(.35+ph*.7));ring.material.opacity=(1-ph)*.85*show}else ring.material.opacity=L(ring.material.opacity,0,e);
  /* the travel lines draw in, and step back when you zoom close */
  arcs.forEach(a=>{a.geo.instanceCount=Math.round(a.k*a.n);a.mat.opacity=L(a.mat.opacity,(.7-.4*zin)*show,e);a.mat.resolution.set(innerWidth,innerHeight)})}
/* what is under the pointer: a city (dot or its name), a country I've been to, bare globe, or nothing */
function globePlace(e){let best=null,bd=13;PLACES.forEach(p=>{if(!p.on)return;const r=p.rect;
    const d=r&&e.clientX>=r[0]&&e.clientX<=r[2]&&e.clientY>=r[1]-3&&e.clientY<=r[3]+3?1:Math.hypot(e.clientX-p.sx,e.clientY-p.sy);if(d<bd){bd=d;best=p}});
  if(best)return {place:best};
  ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ptr,camera);const h=ray.intersectObject(earth,false);if(!h.length)return null;
  const q=spin.worldToLocal(h[0].point.clone()).normalize();let cb=null,cd=.14;COUNTRIES.forEach(c=>{const d=Math.min(c.avg.angleTo(q),...c.places.map(p=>p.n.angleTo(q)));if(d<cd){cd=d;cb=c}});
  return cb?{country:cb.name}:'earth'}
function globeHover(e){const o=globePlace(e);let key=null,info=null;gz.hotP=o&&o.place||null;
  if(o&&o.place){key='p:'+o.place.country+o.place.name;info={key:'place',title:o.place.name,hint:o.place.country}}
  else if(o&&o.country){key='c:'+o.country;info={key:'place',title:o.country,hint:'click to open its page'}}
  if(key!==gz.hot){gz.hot=key;emit('hover',info)}canvas.style.cursor=info?'pointer':(o?'grab':'')}
function globeClick(e){const o=globePlace(e);if(!o){emit('dismiss');return}if(o==='earth')return;
  if(o.place){globePick(o.place.country,o.place.name);return}
  globeSelect(o.country)}
function globeFrame(dt){if(!gz.on||busy)return;
  if(gz.ready){if(!gz.drag&&performance.now()>gz.hold){const drift=!gz.sel&&gz.dist>gz.fit*.85?.05:0;gz.vy=L(gz.vy,drift,1-Math.exp(-dt*(drift?1.2:3)));spin.rotation.y+=gz.vy*dt}spin.rotation.x=L(spin.rotation.x,gz.pitch,1-Math.exp(-dt*12));
    if(!gz.tw)gz.dist=L(gz.dist,gz.goal,1-Math.exp(-dt*7));{const nn=Math.min(.05,Math.max(.006,(gz.dist-GR)*.35));if(Math.abs(camera.near-nn)>1e-4){camera.near=nn;camera.updateProjectionMatrix()}}const o=globeOff(gz.dist);globeCam(gz.dist,o,camera.position);camera.lookAt(_gd.copy(gz.c).add(o));controls.target.copy(_gd)}
  gatherPins(dt)}
canvas.addEventListener('pointermove',e=>{if(openKey!=='globe'||!gz.ready)return;if(down){const now=performance.now();if(!gz.drag)gz.drag={x:e.clientX,y:e.clientY,t:now};
    if(gz.tw){gz.tw.kill();gz.tw=null;gz.goal=gz.dist}const dx=e.clientX-gz.drag.x,dy=e.clientY-gz.drag.y,k=.0085*(gz.dist-GR)+.0004;spin.rotation.y+=dx*k;gz.pitch=Math.max(-1.3,Math.min(1.3,gz.pitch+dy*k));gz.hold=0;
    gz.vy=dx*k/Math.max(.008,(now-gz.drag.t)/1000);gz.drag={x:e.clientX,y:e.clientY,t:now};canvas.style.cursor='grabbing';if(gz.hot){gz.hot=null;emit('hover',null)}}else globeHover(e)});
canvas.addEventListener('pointerup',()=>{if(gz.drag){gz.drag=null;gz.vy=Math.max(-6,Math.min(6,gz.vy));canvas.style.cursor='grab'}});
{const onGW=e=>{if(openKey!=='globe')return;e.preventDefault();const dy=Math.max(-120,Math.min(120,e.deltaMode===1?e.deltaY*16:e.deltaY));if(gz.tw){gz.tw.kill();gz.tw=null;gz.goal=gz.dist}gz.goal=Math.max(gz.min,Math.min(gz.max,GR+(gz.goal-GR)*Math.pow(1.0017,dy)));gz.hold=performance.now()+4000};
  canvas.addEventListener('wheel',onGW,{passive:false});cleanups.push(()=>canvas.removeEventListener('wheel',onGW))}
const unfocus=()=>{if(!openKey)return;const k=openKey;if(k==='view')gsap.to(viewK,{k:0,duration:1.2,ease:'power1.inOut',overwrite:true});openKey=null;outro[k]?.();const dur=flyTo(before.pos,before.target,k==='globe'?1.9:0,()=>{controls.enabled=true;Object.assign(controls,LIMITS)},k==='globe'?0:1);gsap.to(view,{shift:0,duration:dur,ease:easeCine,onUpdate:applyView})};

/* =====================================================================
   APPLY ENVIRONMENT EVERY FRAME
   ===================================================================== */
const C=h=>new THREE.Color(h),tmp=new THREE.Color(),tmp2=new THREE.Color();
const K={rainDay:C('#5E6475'),rainNight:C('#12141C'),snowDay:C('#C9C6D4'),snowNight:C('#2E3247'),
  sunGold:C('#FFB37A'),sunDusk:C('#FF7A5A'),moonBlue:C('#7F8FE0'),hemiDay:C('#FFD9B8'),hemiNight:C('#5563A8'),cool:C('#AFC3FF'),
  cloudNight:C('#6E4E8A'),streakNight:C('#7A5A9A'),streakGold:C('#FFC4A0'),cloudDusk:C('#E59AA8'),cloudGold:C('#FFE1C8'),grey:C('#6B6E7E'),mistDay:C('#E8E6F0'),mistNight:C('#3A3F5A'),duskTint:C('#E0A0B0'),white:C('#FFFFFF')};
function lerp3(a,b,c,t,out){return t<.5?out.copy(a).lerp(b,t*2):out.copy(b).lerp(c,t*2-1)}
const CK={litGold:C('#FFEAD4'),shadeGold:C('#94698E'),rimGold:C('#FFB774'),litDusk:C('#F6AFA8'),shadeDusk:C('#5E4478'),rimDusk:C('#FF8A70'),
  litNight:C('#9A9FD0'),shadeNight:C('#2E3054'),rimNight:C('#B8C4FF'),
  rainLitD:C('#9498A8'),rainShD:C('#4E5262'),rainLitN:C('#343848'),rainShN:C('#15171F'),snowLitD:C('#E4E2EC'),snowShD:C('#A3A2B8'),snowLitN:C('#5A5E7A'),snowShN:C('#2A2D42')};
const _cl=new THREE.Color(),_cs=new THREE.Color(),_co=new THREE.Color(),_co2=new THREE.Color();
function updateClouds(t,dt,tod,cov,sxw,sy,sunA,mx,my,moonA){
  const sR=env.cloudR/(env.cloudR+env.cloudS+1e-4),oc=Math.min(1,cov*1.1);
  lerp3(CK.litNight,CK.litDusk,CK.litGold,tod,_cl);lerp3(CK.shadeNight,CK.shadeDusk,CK.shadeGold,tod,_cs);
  _co.copy(CK.rainLitN).lerp(CK.rainLitD,tod).lerp(_co2.copy(CK.snowLitN).lerp(CK.snowLitD,tod),1-sR);_cl.lerp(_co,oc*.85);
  _co.copy(CK.rainShN).lerp(CK.rainShD,tod).lerp(_co2.copy(CK.snowShN).lerp(CK.snowShD,tod),1-sR);_cs.lerp(_co,oc*.85);
  lerp3(CK.rimNight,CK.rimDusk,CK.rimGold,tod,cloudU.uRim.value).multiplyScalar((tod>.5?sunA:moonA*.6)*(1-oc));
  cloudU.uLit.value.copy(_cl);cloudU.uShade.value.copy(_cs);
  const dayL=ss(.35,.6,tod),lx=L(mx,sxw,dayL),ly=L(my,sy,dayL)-(clouds.position.y-3);
  cloudU.uLight.value.set(lx,L(ly,40,oc*.8));
  cloudU.uCov.value=L(.42,1.08,env.cloudR)+env.cloudS*(.5-env.cloudR*.5);cloudU.uSoft.value=Math.min(1,env.cloudR*.9+env.cloudS*.6);
  cloudU.uOp.value=L(.92,1,oc);cloudU.uTime.value=t;cloudU.uDrift.value+=dt*(.16+env.rain*.5);
  cloud2U.uLit.value.copy(_cl).lerp(K.white,.25*tod);cloud2U.uShade.value.copy(_cs);cloud2U.uCov.value=.4+cov*.3;cloud2U.uOp.value=.6*(1-oc*.7);
  cloud2U.uTime.value=t;cloud2U.uDrift.value+=dt*(.26+env.rain*.6)}
let lastClock='';
function applyEnv(t,dt){
  const tod=env.tod,wet=Math.max(env.rain,env.snow),over=Math.min(1,env.cloudR*.5+env.cloudS*.2),clear=1-Math.max(wet,env.cloudR*.6,env.cloudS*.5);
  const cov=Math.max(env.cloudR,env.cloudS*.85);skyU.uStar.value=1-cov;skyU.uTod.value=tod;skyU.uOver.value=over;skyU.uFlash.value=env.flash;skyU.uTime.value=t;
  tmp.copy(K.rainNight).lerp(K.rainDay,tod);tmp2.copy(K.snowNight).lerp(K.snowDay,tod);skyU.uOverCol.value.copy(tmp).lerp(tmp2,env.cloudS/(env.cloudR+env.cloudS+1e-4));
  // sun sinks / rises, moon rises / sets
  const sk=ss(.4,1,tod),sy=L(-3,5.4,sk),sxw=L(9.2,7,sk);sunCore.position.set(sxw,sy,-47.5);sunHalo.position.set(sxw,sy,-47.7);
  const sunA=ss(-2.5,1,sy)*(1-over*.8)*(1-cov*.75);sunCore.material.opacity=sunA;sunHalo.material.opacity=sunA*.45;
  sunCore.material.color.setRGB(7,L(2.6,5,sk),L(1.2,3,sk));
  const mk=ss(.85,.05,tod),my=L(-3,9.6,mk),mx=L(-11,-8.2,mk);moon.position.set(mx,my,-47.5);const moonA=ss(-.5,6,my)*ss(.7,.2,tod)*(1-over*.85)*(1-cov*.8);moon.material.opacity=moonA*.9;
  skyU.uSun.value.set((sxw+SKY.w/2)/SKY.w,(sy-(SKY.y-SKY.h/2))/SKY.h);skyU.uSunA.value=sunA*(.6+.6*(1-sk));
  skyU.uMoon.value.set((mx+SKY.w/2)/SKY.w,(my-(SKY.y-SKY.h/2))/SKY.h);skyU.uMoonA.value=moonA*.75;
  // painted layers
  const nightK=1-ss(.15,.7,tod);treesNight.opacity=nightK;updateLand(tod,over,nightK);
  tmp.copy(K.duskTint).lerp(K.white,ss(.5,1,tod)).multiplyScalar(.85*(1-over*.45));treesDay.color.copy(tmp);
  treesNight.color.setScalar(1-over*.3);treesSnow.opacity=ss(.05,.55,env.snowAcc)*.95;treesSnow.color.setScalar(L(.3,1,tod)*(1-over*.15));
  updateClouds(t,dt,tod,cov,sxw,sy,sunA,mx,my,moonA);
  ffMat.opacity=nightK*clear;if(ffMat.opacity>.01){ffSeed.forEach((f,i)=>{const k=i*3;ffPos[k]=f.x+Math.sin(t*.3*f.s+f.p)*.5;ffPos[k+1]=f.y+Math.sin(t*.5*f.s+f.p*2)*.22;ffPos[k+2]=f.z;
    const v=Math.pow(.5+.5*Math.sin(t*1.6*f.s+f.p*3),3)*1.3;ffCol[k]=v;ffCol[k+1]=.82*v;ffCol[k+2]=.42*v});ffGeo.attributes.position.needsUpdate=true;ffGeo.attributes.color.needsUpdate=true}
  mistMat.opacity=env.cloudR*.14+env.cloudS*.1;mistMat.color.copy(K.mistNight).lerp(K.mistDay,tod);if(!RM)mistMat.map.offset.x=Math.sin(t*.02)*.03;
  vMist.forEach((m,i)=>{m.opacity=(.18+.09*i)*(1-cov*.2)+env.cloudR*.2+env.cloudS*.14;m.color.copy(K.mistNight).lerp(K.mistDay,tod).lerp(K.duskTint,ss(.3,.7,tod)*(1-ss(.85,1,tod))*.5);if(!RM)m.map.offset.x=(t*(.0022+i*.0012))%1});
  // birds + shooting stars
  birdMat.opacity=clear*ss(.75,1,tod)*.85;
  if(birdMat.opacity>.01){birdData.forEach((b,i)=>{const fl=flocks[b.flock];const x=fl.x+b.ox,y=fl.y+b.oy,wing=Math.sin(t*9+b.ph)*.12,k=i*12,s=.22;
    birdPos.set([x-s,y+wing,-30, x,y,-30, x,y,-30, x+s,y+wing,-30],k)});birdGeo.attributes.position.needsUpdate=true;flocks.forEach(f=>{f.x+=dt*f.s;if(f.x>40)f.x=-40})}
  if(clear>.95&&tod<.2&&t>nextShoot){nextShoot=t+rand(5,10);const x0=rand(-20,10),y0=rand(10,18);shoot.position.set(x0,y0,-45);shoot.rotation.z=-.35;
    gsap.fromTo(shoot.position,{x:x0,y:y0},{x:x0+12,y:y0-4,duration:.9,ease:'power1.in'});gsap.fromTo(shoot.material,{opacity:0},{opacity:1,duration:.15,yoyo:true,repeat:1,repeatDelay:.5})}
  // lightning during storms
  if(env.rain>.8&&t>nextFlash){nextFlash=t+rand(10,20);lightning()}
  // room light
  sunL.intensity=L(1.25,3.1,ss(.05,1,tod))*(1-over*.7)*(1-cov*.35)+env.flash*4;
  lerp3(K.moonBlue,K.sunDusk,K.sunGold,tod,sunL.color);
  hemi.intensity=(.24+.36*tod)*(1+over*.12)+env.flash*2;hemi.color.copy(K.hemiNight).lerp(K.hemiDay,tod).lerp(K.cool,env.cloudR*.3+env.cloudS*.22);
  const n=1-tod;lampLight.intensity=state.lampOn?(2.8+3.6*n)*.7:0;mushLight.intensity=state.lampOn?.5+.7*n:0;mushMat.emissiveIntensity=state.lampOn?1.3:.06;bulbMat.color.setRGB(state.lampOn?2.2:.3,state.lampOn?1.7:.25,state.lampOn?1.1:.2);lampHalo.material.opacity=state.lampOn?.32+.25*n:0;
  flLight.intensity=1.6+2.6*n;fillLight.intensity=(.75*tod+.32*n)*(1+over*.3);readLight.intensity=.25+1.9*n;readShade.emissiveIntensity=.35+.9*n;fairyLight.intensity=.5+2.6*n;shelfLight.intensity=.7+1.1*n;monLight.intensity=.6+.8*n;
  lanternLight.intensity=state.lanternOn?.6+1.8*n:0;lanternMat.emissiveIntensity=state.lanternOn?.8+.8*n:.02;
  renderer.toneMappingExposure=1.02+.04*n;
  // sun shafts + dust: strong in clear golden light, a faint cool moonbeam on clear nights, nothing under cloud
  shaftU.uK.value=(ss(.4,1,tod)*(1-over)*clear+(1-tod)*.3*moonA)*(1-cov*.8);shaftU.uCol.value.copy(sunL.color);shaftU.uTime.value=RM?0:t;
  curtainMat.emissiveIntensity=.04+.2*ss(.3,1,tod)*clear;
  // weather visuals
  rainMat.opacity=env.rain*.09;snowMat.opacity=env.snow*.75;rainGlassMat.opacity=env.rain*.5;frostMat.opacity=env.snow*.3*(1-viewK.k);
  env.snowAcc=Math.min(1,Math.max(0,env.snowAcc+(env.snow>.5?dt*.035:-dt*(.06+env.rain*.12))));const sa=Math.max(.001,env.snowAcc);
  sillSnow.scale.set(1,1,1);sillSnow.scale.x=sa;sillSnow.visible=sa>.01;transomSnow.scale.x=sa;transomSnow.visible=sa>.01;sillSnow.position.y=1.03+.06*sa;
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
const hv=homeView();camera.position.set(hv.pos.x-1.2,hv.pos.y+.55,Math.min(hv.pos.z+.9,WZ+RD-.55));controls.target.copy(hv.target);
controls.maxDistance=14;controls.update();applyEnv(0,0);
/* compile every shader off the main thread (parallel where the GPU allows) before the first frame, so loading never freezes the page */
let started=false;
const startLoop=()=>{if(started||disposed)return;started=true;composer.render();emit('ready');
  gsap.to(camera.position,{...hv.pos,duration:3.6,ease:'power2.inOut',delay:.2,onComplete:()=>controls.maxDistance=LIMITS.maxDistance});renderer.setAnimationLoop(frame)};
// compile against the post-processing target (the one we actually draw into), including things that start hidden
const hiddenAtStart=[];scene.traverse(o=>{if(!o.visible){hiddenAtStart.push(o);o.visible=true}});
// ...plus the post-processing and shadow-depth shaders, which would otherwise compile (slowly, on Windows) during the first frame
const warm=new THREE.Scene(),quad=new THREE.PlaneGeometry(1,1),postMats=new Set();
composer.passes.forEach(p=>Object.values(p).forEach(v=>[].concat(v).forEach(m=>{if(m&&m.isMaterial)postMats.add(m)})));if(outline.fsQuad)postMats.add(outline.fsQuad.material);
postMats.forEach(m=>warm.add(new THREE.Mesh(quad,m)));
{const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),da=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaMap:new THREE.Texture(),alphaTest:.5});
  warm.add(new THREE.Mesh(quad,dm),new THREE.Mesh(quad,da),new THREE.InstancedMesh(quad,dm,1))}
renderer.setRenderTarget(composer.readBuffer);const compiling=Promise.all([renderer.compileAsync(scene,camera),renderer.compileAsync(warm,camera)]).catch(()=>{});renderer.setRenderTarget(null);hiddenAtStart.forEach(o=>o.visible=false);
// also push every texture to the GPU now, behind the loader, so the first look at a far corner doesn't hitch
const uploadTextures=()=>{const seen=new Set();scene.traverse(o=>{if(!o.material)return;[].concat(o.material).forEach(m=>{for(const k in m){const t=m[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);try{renderer.initTexture(t)}catch{/* ignore */}}}})})};
// the audio graph is built here too (it starts paused and resumes on the first click), so the first sound never stalls a camera move
compiling.then(()=>{uploadTextures();if(!S.ac&&window.AudioContext)try{audio()}catch{/* no audio */}startLoop()});

const clock3=new THREE.Clock(),tmpV=new THREE.Vector3();
let notesT=0;
/* adaptive resolution: if frames get slow, render fewer pixels */
/* quality guard. Never renders below the screen's native sharpness (PRMIN). If frames are slow it first
   updates shadows less often and drops the post-processing anti-aliasing, and only then lowers extra resolution. */
const PRMAX=Math.min(devicePixelRatio,2),PRMIN=Math.min(devicePixelRatio,1.25);
const Q={bloom:true,pr:Math.min(devicePixelRatio,1.5),frames:0,t0:performance.now(),warm:performance.now()+5000,slow:0,fast:0,level:0,frame:0};
function setPR(p){Q.pr=p;renderer.setPixelRatio(p);composer.setPixelRatio(p);resize()}setPR(Q.pr);
function watchFPS(){Q.frames++;const now=performance.now();if(now-Q.t0<1500)return;const fps=Q.frames*1000/(now-Q.t0);Q.frames=0;Q.t0=now;
  if(document.hidden||now<Q.warm)return;           // ignore the loading / shader-compile hiccup
  if(fps<40){Q.slow++;Q.fast=0}else if(fps>57){Q.fast++;Q.slow=0}else{Q.slow=Q.fast=0}
  if(Q.slow>=2){Q.slow=0;
    if(Q.level===0){Q.level=1;renderer.shadowMap.autoUpdate=false}                       // shadows every 3rd frame
    else if(Q.bloom){Q.bloom=false}                                                       // then the bloom
    else if(Q.pr>PRMIN)setPR(Math.max(PRMIN,Q.pr-.25))}
  else if(Q.fast>=3){Q.fast=0;if(Q.pr<PRMAX)setPR(Math.min(PRMAX,Q.pr+.25))}}
const sph=new THREE.Spherical(),swayV=new THREE.Vector3();let swayT=0;
/* on narrow screens the room is wider than the view, so the camera drifts gently left↔right until you touch it */
function idleSway(dt){if(!portrait()||openKey||busy||!controls.enabled||performance.now()-lastTouch<4000)return;swayT+=dt;
  swayV.subVectors(camera.position,controls.target);sph.setFromVector3(swayV);sph.theta=L(sph.theta,.5*Math.sin(swayT*.2),.015);
  camera.position.copy(controls.target).add(swayV.setFromSpherical(sph))}
let glassTick=0,catNext=6;
const CAMLO=new THREE.Vector3(-4.7,.35,WZ+.25),CAMHI=new THREE.Vector3(4.7,4.85,WZ+RD-.5);
function frame(){const dt=Math.min(clock3.getDelta(),.05),t=clock3.elapsedTime;idleSway(dt);applyZoom(dt);controls.update();globeFrame(dt);camera.position.clamp(CAMLO,CAMHI);applyEnv(t,dt);watchFPS();
  if(env.rain>.01){for(let i=0;i<RAIN;i++){const k=i*6;let y=rainPos[k+1]-rainSpd[i]*dt,x=rainPos[k]+rainSpd[i]*dt*.15;if(y<-4){y=15;x=rand(-22,22)}rainPos[k]=x;rainPos[k+1]=y;rainPos[k+3]=x+.1;rainPos[k+4]=y-.6}rainGeo.attributes.position.needsUpdate=true;if((glassTick++&1)===0)updateGlass(dt*2)}
  if(env.snow>.01){const gust=Math.sin(t*.4)*.5+.2;for(let i=0;i<SNOW;i++){const k=i*3;snowPos[k+1]-=dt*(.4+(snowSeed[i]%1)*.5);snowPos[k]+=(Math.sin(t*.8+snowSeed[i])*.3+gust)*dt;if(snowPos[k+1]<-4){snowPos[k+1]=15;snowPos[k]=rand(-22,22)}}snowGeo.attributes.position.needsUpdate=true}
  swayCurtains(t);platter.rotation.y-=dt*deck.spin;vDisc.rotation.y-=dt*deck.spin;if(!deck.busy){const want=!!(S.on&&S.mode==='vinyl');if(want!==deck.on)want?deckPlay():deckStop()}
  if(!RM){plants.forEach((p,i)=>{p.grow.rotation.z=Math.sin(t*.7+i*1.7)*.02;p.grow.rotation.x=Math.cos(t*.53+i)*.014});
    if(t>catNext&&t>purrUntil){catNext=t+rand(7,14);if(Math.random()<.55){const e=ears[Math.random()*2|0];gsap.fromTo(e.rotation,{x:-.18},{x:-.48,duration:.11,yoyo:true,repeat:1,ease:'sine.inOut'})}
      else gsap.fromTo(catTail.rotation,{y:0},{y:.14,duration:.7,yoyo:true,repeat:1,ease:'sine.inOut'})}}
  steam.forEach((s,i)=>{const p=(t*.35+i/4)%1;s.position.set(Math.sin(p*5+i)*.03,.24+p*.4,0);s.scale.setScalar(.05+p*.12);s.material.opacity=cocoaLevel>0?.35*Math.sin(p*Math.PI):0});
  fairy.forEach((f,i)=>{let r,g,b;if(state.fairyMode===0){const v=.75+.25*Math.sin(t*2+i*1.3);r=3*v;g=2.2*v;b=1.2*v}
    else if(state.fairyMode===1){tmp.setHSL((i*.07+t*.12)%1,.9,.6);r=tmp.r*3.2;g=tmp.g*3.2;b=tmp.b*3.2}
    else{const v=Math.pow(.5+.5*Math.sin(i*.9-t*7),6)*3+.15;r=3*v;g=2.4*v;b=1.6*v}f.material.color.setRGB(r*.62,g*.62,b*.62);fairyHalo[i].material.color.setRGB(r*.13,g*.13,b*.13)});
  // cat: breathing + purr vibration
  {const br=Math.sin(t*1.5)*.018+(t<purrUntil?Math.sin(t*70)*.006:0);catBody.scale.x=.74+br}
  flames.forEach((f,i)=>{const k=.85+.15*Math.sin(t*11+i*2)*Math.sin(t*7.3+i);f.scale.set(.05*k,.09*k,1)});candleLight.intensity=(.55+.12*Math.sin(t*9)*Math.sin(t*5.7))*(.4+.7*(1-env.tod));
  // radio: speaker pulse + floating notes when music is on
  if(S.on&&S.mode==='radio'){speaker.scale.setScalar(1+Math.max(0,Math.sin(t*Math.PI*2.4))*.06);dial.material.color.setRGB(2,1.5,.8);if(t>notesT){notesT=t+.7;floatSprite(noteTexs[Math.random()*2|0],radio.localToWorld(tmpV.set(-.1,.4,.1)),{size:.12,life:2.2,vy:.25})}}
  else dial.material.color.setRGB(.6,.5,.3);
  // floating hearts / notes
  for(let i=floaters.length-1;i>=0;i--){const f=floaters[i];f.age+=dt;f.s.position.y+=f.vy*dt;f.s.position.x+=f.drift*dt;f.s.material.opacity=Math.sin(Math.min(1,f.age/f.life)*Math.PI);
    if(f.age>f.life){scene.remove(f.s);f.s.material.dispose();floaters.splice(i,1)}}
  // watering-can droplets
  if(pouring){for(let k=0;k<2;k++){const d=drops.find(d=>d.userData.life<=0);if(d){canTip.getWorldPosition(d.position);const a=rand(0,6.3),r=Math.sqrt(Math.random())*aimR,tx=aim.x+Math.cos(a)*r,tz=aim.z+Math.sin(a)*r,vy=rand(-.15,0),h=Math.max(.03,d.position.y-aim.y),tf=(vy+Math.sqrt(vy*vy+19.6*h))/9.8;d.userData.v.set((tx-d.position.x)/tf,vy,(tz-d.position.z)/tf);d.userData.life=tf}}}
  drops.forEach(d=>{if(d.userData.life>0){d.userData.life-=dt;d.userData.v.y-=9.8*dt;d.position.addScaledVector(d.userData.v,dt);if(d.userData.life<=0)d.position.y=-99}});
  if(!renderer.shadowMap.autoUpdate&&(Q.frame++%3===0))renderer.shadowMap.needsUpdate=true;
  bloom.enabled=Q.bloom;composer.render()} // one render path always, so hovering never changes how light looks

if(import.meta.env.DEV){const hook={THREE,renderer,composer,outline,sunL,Q,setPR,scene,camera,env,frame,gsap,controls,actions};window.__room=hook;const iv=setInterval(()=>{if(!disposed)window.__room=hook},500);cleanups.push(()=>clearInterval(iv))} // dev-only test hook
function dispose(){disposed=true;if(import.meta.env.DEV&&window.__room?.renderer===renderer)delete window.__room;renderer.setAnimationLoop(null);cleanups.forEach(f=>f());controls.dispose();
  // free the GPU only once any in-flight shader compile has settled (it polls the materials)
  compiling.then(()=>{composer.dispose();renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{if(x.map)x.map.dispose();x.dispose()})})});
  if(S.timer)clearInterval(S.timer);if(S.ac)S.ac.close()}

return{
  focus:key=>focus(key),
  globeTo:name=>globeSelect(name),
  globePick:(country,name)=>globePick(country,name),
  globeView:region=>globeView(region),
  unfocus:()=>unfocus(),
  setTime:t=>setTime(t),
  setWeather:w=>{setWeather(w);quest('weather')},
  cycleTime:()=>actions.clock(),
  cycleWeather:()=>actions.window(),
  toggleSound:()=>toggleSound(),
  dispose,
};
}
