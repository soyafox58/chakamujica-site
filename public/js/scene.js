import * as T from './vendor/three.module.js'
import {scene as cfg} from './scene-config.js'
import {motion as m} from './motion-config.js'
async function loadBackgroundLogo(){
 const response=await fetch('./assets/chakamujica-logo-white.svg')
 if(!response.ok)throw new Error('ロゴ画像の読み込みに失敗しました')
 const svg=new DOMParser().parseFromString(await response.text(),'image/svg+xml').documentElement
 const width=1536,height=Math.round(width*156.17/375.28)
 svg.setAttribute('width',String(width));svg.setAttribute('height',String(height))
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}))
 try{
   const img=new Image();img.src=url;await img.decode()
   const surface=document.createElement('canvas');surface.width=width;surface.height=height
   surface.getContext('2d').drawImage(img,0,0,width,height)
   return new T.CanvasTexture(surface)
 }finally{URL.revokeObjectURL(url)}
}
export async function start(reduced,expired,unlock,staticStart){
 const get=id=>document.getElementById(id)
 const canvas=document.querySelector('canvas'),stage=get('stage'),intro=get('intro'),poster=get('poster'),button=get('ignite'),cue=get('scroll')
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),world=new T.Scene()
 const camera=new T.PerspectiveCamera(cfg.fov,1,m.nearClip,60),loader=new T.TextureLoader()
 const textures=await Promise.all(['main-black.jpg','main.jpg',matchMedia('(min-width:760px)').matches?'back-pc.JPG':'back.JPG'].map(n=>loader.loadAsync('./assets/chakamujica-'+n)).concat(loadBackgroundLogo())).catch(e=>{renderer.dispose();throw e})
 if(expired()||reduced.matches){renderer.dispose();textures.forEach(t=>t.dispose());return}
 textures.forEach(t=>t.colorSpace=T.SRGBColorSpace)
 const [black,red,bg,logo]=textures
 renderer.initTexture(red) // Upload the second design before the user can ignite the box.
 const box=new T.Group(),drawer=new T.Group(),stick=new T.Group()
 world.add(box);box.add(drawer);drawer.add(stick)
 const material=color=>new T.MeshStandardMaterial({color,roughness:.96})
 const paper=material(0x76513a),edge=material(0x4b2e23),front=material(0xffffff)
 front.map=black
 function part(parent,w,h,d,mat,x=0,y=0,z=0){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 // Open-ended printed sleeve. The two rings share the wall boundaries;
 // the narrow cut edges and the darker lining stay visible around the tray.
 const W=1.29,H=2,D=.60,gauge=.027,clearance=.023
 const whiteBoard=material(0xfffdf8),lining=material(0x574338),cutEdge=material(0xc5a781)
 const shell=new T.BufferGeometry(),vertices=[],texcoords=[]
 const ring=(w,d)=>[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]]
 const outside=ring(W,D),inside=ring(W-2*gauge,D-2*gauge)
 const at=(point,y)=>[point[0],y,point[1]]
 function quad(a,b,c,d,materialIndex){
   const start=vertices.length/3
   vertices.push(...a,...b,...c,...a,...c,...d)
   texcoords.push(0,0,1,0,1,1,0,0,1,1,0,1)
   shell.addGroup(start,6,materialIndex)
 }
 for(let i=0;i<4;i++){
   const j=(i+1)%4,y=H/2
   const a=outside[i],b=outside[j],c=inside[j],d=inside[i]
   quad(at(a,-y),at(b,-y),at(b,y),at(a,y),i===0?0:1)
   quad(at(c,-y),at(d,-y),at(d,y),at(c,y),2)
   quad(at(a,y),at(b,y),at(c,y),at(d,y),3)
   quad(at(d,-y),at(c,-y),at(b,-y),at(a,-y),3)
 }
 shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 shell.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));shell.computeVertexNormals()
 box.add(new T.Mesh(shell,[front,edge,lining,cutEdge]))
 // Bake grit, a worn crosshatch and a narrow paper border into one strip.
 const tile=document.createElement('canvas');tile.width=96;tile.height=384
 const ctx=tile.getContext('2d')
 ctx.fillStyle='#ad8864';ctx.fillRect(0,0,96,384)
 ctx.fillStyle='#62382b';ctx.fillRect(2,3,92,378)
 ctx.save();ctx.beginPath();ctx.rect(2,3,92,378);ctx.clip()
 for(let y=-4;y<388;y+=7)for(let x=-4;x<100;x+=7){
   const u=x+(y%2?3.5:0)
   ctx.fillStyle=Math.random()>.22?'#412323':'#714b36'
   ctx.beginPath();ctx.moveTo(u,y-3);ctx.lineTo(u+3,y);ctx.lineTo(u,y+3);ctx.lineTo(u-3,y);ctx.fill()
 }
 for(let i=0;i<4200;i++){
   ctx.fillStyle=i%3?'rgba(31,12,9,.23)':'rgba(246,206,148,.33)'
   ctx.fillRect(Math.random()*96,Math.random()*384,1,1)
 }
 ctx.restore()
 const grain=new T.CanvasTexture(tile);grain.colorSpace=T.SRGBColorSpace
 grain.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 const striker=material(0xffffff);striker.map=grain
 const strip=new T.Mesh(new T.PlaneGeometry(D*.84,H*.94),striker)
 strip.position.x=-W/2-.002;strip.rotation.y=-Math.PI/2;box.add(strip)
 // A five-panel, open-front tray slides through the sleeve. White end
 // boards and a slight projection make its outline readable even at rest.
 const trayW=W-2*(gauge+clearance),trayD=D-2*(gauge+clearance)
 const trayH=H+.06,wall=.034,drawerRest=-.068
 const baseH=trayH-2*wall
 part(drawer,trayW,baseH,wall,paper,0,0,-(trayD-wall)/2)
 for(const side of [-1,1]){
   part(drawer,wall,baseH,trayD-wall,paper,side*(trayW-wall)/2,0,wall/2)
   part(drawer,trayW,wall,trayD,whiteBoard,0,side*(trayH-wall)/2)
 }
 // Folded return of the lower white end board, visible below the sleeve.
 part(drawer,trayW-2*wall,.096,wall,whiteBoard,0,-trayH/2+wall+.048,(trayD-wall)/2)
 drawer.position.y=drawerRest
 const woodMap=document.createElement('canvas');woodMap.width=32;woodMap.height=128
 const woodCtx=woodMap.getContext('2d');woodCtx.fillStyle='#e3bd88';woodCtx.fillRect(0,0,32,128)
 for(let i=0;i<85;i++){woodCtx.fillStyle='rgba(113,71,35,.12)';woodCtx.fillRect(Math.random()*32,Math.random()*128,1,12+Math.random()*70)}
 const woodTex=new T.CanvasTexture(woodMap);woodTex.colorSpace=T.SRGBColorSpace
 const shaftShape=new T.Shape()
 shaftShape.moveTo(-.019,-.019);shaftShape.lineTo(.019,-.019);shaftShape.lineTo(.019,.019);shaftShape.lineTo(-.019,.019);shaftShape.closePath()
 const shaftGeo=new T.ExtrudeGeometry(shaftShape,{depth:1.35,bevelEnabled:true,bevelSegments:1,bevelThickness:.003,bevelSize:.003})
 shaftGeo.translate(0,0,-.675);shaftGeo.rotateX(-Math.PI/2)
 const shaftUV=shaftGeo.attributes.uv,shaftPts=shaftGeo.attributes.position
 for(let i=0;i<shaftPts.count;i++)shaftUV.setXY(i,(shaftPts.getX(i)+shaftPts.getZ(i))/.085+.5,shaftPts.getY(i)/1.36+.5)
 const wood=material(0xffffff);wood.map=woodTex;stick.add(new T.Mesh(shaftGeo,wood))
 const tipMat=material(0x912b1c);tipMat.emissive.setHex(0xff6e13);tipMat.emissiveIntensity=0
 const tipGeo=new T.SphereGeometry(.057,14,12),tipPts=tipGeo.attributes.position,colors=[]
 for(let i=0;i<tipPts.count;i++){
   const x=tipPts.getX(i),y=tipPts.getY(i),z=tipPts.getZ(i),grain=.88+.12*Math.sin(814*x+490*y+720*z)
   const width=1+.13*y/.057
   tipPts.setXYZ(i,x*width*grain,y*1.49,z*grain);colors.push(grain,grain,grain)
 }
 tipGeo.computeVertexNormals();tipGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));tipMat.vertexColors=true
 const tip=new T.Mesh(tipGeo,tipMat);tip.position.y=-.68;stick.add(tip)
 const sticks=[stick]
 for(let i=1;i<=cfg.sideMatchCount;i++){const copy=stick.clone();drawer.add(copy);sticks.push(copy)}
 const sideTip=tipMat.clone()
 stick.name='Ignition match'
 sticks.forEach((item,i)=>{
   if(!i){item.position.set(0,-.17,.09);return}
   item.name='Scatter match';item.children[1].material=sideTip
   const slot=i-1,col=slot%8
   item.position.set((col-3.5)*.125,-.17+.04*Math.sin(i),slot<8?-.095:.035)
   item.rotation.z=.021*Math.sin(i*2)
 })
 const sleeve=new T.Group();box.add(sleeve)
 for(const child of [...box.children])if(child!==drawer&&child!==sleeve)sleeve.add(child)
 const anchor=new T.Vector3(),ignitionLamp=new T.PointLight(cfg.hotColor,0,cfg.lightRange)
 world.add(ignitionLamp)
 const hotLight=new T.Color(cfg.hotColor)
 const rand=([lo,hi])=>lo+Math.random()*(hi-lo)
 world.add(new T.HemisphereLight(0xffe3c0,0x674235,1.8))
 const key=new T.DirectionalLight(0xffdbac,2.1);key.position.set(-2,4,4);world.add(key)
 const count=cfg.burst,pos=new Float32Array(count*3),seeds=Array.from({length:count},()=>Array.from({length:6},Math.random))
 const rimLamp=new T.PointLight(0xff7936,cfg.rimLight,4);rimLamp.position.set(-.9,.6,-.15);world.add(rimLamp)
 const origin=new T.Vector3()
 const focus=new T.Vector3(),headPoint=new T.Vector3()
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(pos,3))
 const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale:{value:1},power:{value:0}},vertexShader:'uniform float scale; uniform float power; varying float heat; void main(){vec4 p=modelViewMatrix*vec4(position,1.);heat=(.5+.5*sin(position.x*2.+position.y*1.8+position.z));gl_PointSize=clamp((16.+21.*heat)/max(1.,-p.z),2.8,7.)*scale*(1.+power);gl_Position=projectionMatrix*p;}',fragmentShader:'varying float heat;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.29+.47*heat,.06+.27*heat,1.-smoothstep(.12,1.,r));}'})
 const sparks=new T.Points(geom,glow);sparks.frustumCulled=false;world.add(sparks)
 // The strip lies in its own XY plane. Bake its world transform only at release.
 const friction=cfg.redStriker,capacity=friction.capacity
 const grains=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 grains.instanceCount=capacity
 const makeBuffer=n=>new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage)
 const births=makeBuffer(3),jetsOut=makeBuffer(3),grainTraits=makeBuffer(4),optics=makeBuffer(3)
 grains.setAttribute('birth',births);grains.setAttribute('jet',jetsOut)
 grains.setAttribute('grain',grainTraits);grains.setAttribute('optics',optics)
 const frictionMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock:{value:0},gain:{value:0}},
  vertexShader:`attribute vec3 birth,jet;attribute vec4 grain;attribute vec3 optics;
   uniform float clock;varying vec2 v;varying float light,life,halo;
   void main(){
    float t=clock-grain.x;
    if(t<0. || t>=grain.y){gl_Position=vec4(2.,2.,2.,1.);return;}
    life=t/grain.y;light=grain.w;halo=optics.z;v=uv-.5;
    // Brief acceleration into the strike, then drag toward the configured reach.
    float ramp=1.-exp(-t/.012),elapsed=t-.012*ramp;
    float drag=max(.1,length(jet)/optics.y),decay=exp(-drag*elapsed);
    vec3 location=birth+jet*(1.-decay)/drag;
    location.y-=1.7*t*t;
    vec4 p=viewMatrix*vec4(location,1.);
    vec2 velocity=(mat3(viewMatrix)*(jet*ramp*decay-vec3(0.,3.4*t,0.))).xy;
    vec2 axis=normalize(velocity+vec2(.00001));
    float w=grain.z*(1.-.45*life);
    // Right-handed screen basis keeps these front-facing quads visible.
    p.xy+=vec2(axis.y,-axis.x)*position.x*w+axis*(position.y*w-(.5-position.y)*optics.x*length(velocity));
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`uniform float gain;varying vec2 v;varying float light,life,halo;
   void main(){
    float r=4.*dot(v,v);float shape=(exp(-5.*r)+halo*exp(-1.8*r))*max(0.,1.-r);
    vec3 ember=mix(vec3(1.,.91,.58),vec3(1.,.30,.045),life);
    gl_FragColor=vec4(ember,shape*(1.-life)*light*gain);
   }`
 })
 const redSparks=new T.Mesh(grains,frictionMat)
 redSparks.frustumCulled=false;redSparks.visible=false;world.add(redSparks)
 const contact=new T.Vector3(),point=new T.Vector3(),jet=new T.Vector3()
 let nextGrain=0,nextIdle=0,nextShake=0,lastPulse=-Infinity,pulsePower=0
 let lastStroke=0,lastSample=0,peakPending=false
 function driftFlecks(t){
  if(phase!=='scroll')return
  const strength=1-T.MathUtils.smoothstep(progress,...m.boxFade)
  const dt=t-lastSample
  const speed=dt>0?Math.abs(hand.stroke-lastStroke)/dt:0
  lastStroke=hand.stroke;lastSample=t
  const shaking=!!handMotion?.isActive()
  const profile=shaking?friction.shake:friction.idle
  const drive=shaking?(peakPending?1:Math.min(1,speed*profile.response)):1
  redSparks.visible=strength>.001
  if(!redSparks.visible){ignitionLamp.intensity=0;peakPending=false;return}
  const emit=shaking?(peakPending||(drive>.12&&t>=nextShake)):t>=nextIdle
  if(emit){
   const count=Math.max(1,Math.round(rand(profile.count)*drive*strength))
   contact.set(rand([-.14,.14]),rand([-.55,.55]),.009)
   strip.updateWorldMatrix(true,false)
   for(let i=0;i<count;i++){
    point.copy(contact);point.y+=rand([-.065,.065]);point.applyMatrix4(strip.matrixWorld)
    const speed=rand(profile.speed)*(.35+.65*drive)
    jet.set(rand([-.50,.50]),rand([-.70,.86]),rand([.84,1.3])).transformDirection(strip.matrixWorld)
    jet.x-=.35;jet.normalize().multiplyScalar(speed)
    births.setXYZ(nextGrain,point.x,point.y,point.z);jetsOut.setXYZ(nextGrain,jet.x,jet.y,jet.z)
    grainTraits.setXYZW(nextGrain,t+Math.random()*.033,rand(profile.life),rand(profile.size),rand(profile.gain))
    optics.setXYZ(nextGrain,Math.random()<profile.tailChance?rand(profile.tail):0,rand(profile.distance),profile.bloom)
    nextGrain=(nextGrain+1)%capacity
   }
   for(const attr of [births,jetsOut,grainTraits,optics])attr.needsUpdate=true
   lastPulse=t;pulsePower=drive*profile.lamp
   nextIdle=t+rand(friction.idle.interval)
   if(shaking)nextShake=t+rand(profile.interval)
  }
  peakPending=false
  frictionMat.uniforms.clock.value=t;frictionMat.uniforms.gain.value=strength
  ignitionLamp.position.copy(contact);ignitionLamp.position.z+=.15
  strip.localToWorld(ignitionLamp.position)
  ignitionLamp.color.setHex(0xff943f);ignitionLamp.distance=1.35
  ignitionLamp.intensity=pulsePower*Math.exp(-6*(t-lastPulse))*strength
 }
 // Instanced glowing streaks launch from the eight real match heads.
 // A few broad, soft embers build up local bloom as the camera enters the cloud.
 const streak=new T.InstancedBufferGeometry()
 const quadGeo=new T.PlaneGeometry(1,1)
 streak.index=quadGeo.index;streak.attributes.position=quadGeo.attributes.position;streak.attributes.uv=quadGeo.attributes.uv
 const population=cfg.burst,starts=new Float32Array(population*3),jets=new Float32Array(population*3),traits=new Float32Array(population*4),variation=new Float32Array(population*4)
 for(let i=0;i<population;i++){
   const sample=Math.random(),fine=sample<cfg.fineShare,large=sample>=cfg.fineShare+cfg.fastShare
   const dir=new T.Vector3().randomDirection()
   dir.y+=.24;dir.normalize().multiplyScalar(cfg.burstSpeed*(fine?rand([.2,.7]):large?rand([.4,.85]):rand([.9,1.7])))
   dir.toArray(jets,3*i)
   traits.set([Math.random()**2*.19,fine?rand([.3,.85]):rand([.9,1.65]),fine?rand([.008,.023]):large?rand([.05,.10]):rand([.016,.032]),large?1:0],4*i)
   variation.set([rand([.65,2.2]),rand([.2,1]),rand([.35,1.5]),Math.random()],4*i)
 }
 const attr=(name,arr,size)=>streak.setAttribute(name,new T.InstancedBufferAttribute(arr,size))
 attr('birth',starts,3);attr('velocity',jets,3);attr('traits',traits,4);attr('variation',variation,4);streak.instanceCount=population
 function seedPlume(){for(let i=0;i<population;i++){
   starts[3*i]=origin.x+rand([-.04,.04]);starts[3*i+1]=origin.y+rand([-.055,.055]);starts[3*i+2]=origin.z+rand([-.035,.035])
 }streak.attributes.birth.needsUpdate=true}
 const plumeMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{age:{value:0},heat:{value:0},trail:{value:cfg.trail},bloom:{value:cfg.bloom}},
 vertexShader:`attribute vec3 birth,velocity;attribute vec4 traits,variation;uniform float age,trail;varying vec2 v;varying vec3 style;
 void main(){float t=max(0.,age-traits.x),life=clamp(t/traits.y,0.,1.);
 vec3 xyz=birth+velocity*(1.-exp(-variation.x*t))/variation.x;xyz.y-=variation.y*t*t;
 vec4 p=modelViewMatrix*vec4(xyz,1.);vec2 speed=(mat3(viewMatrix)*velocity).xy*exp(-variation.x*t);
 vec2 dir=normalize(speed+vec2(.0001)),crossDir=vec2(-dir.y,dir.x);
 float width=traits.z*(1.+traits.w*t*.9);
 p.xy+=crossDir*position.x*width+dir*position.y*(width+length(speed)*trail*variation.z*(1.-.75*traits.w));
 gl_Position=projectionMatrix*p;v=uv-.5;style=vec3(pow(1.-life,.65+variation.w)*smoothstep(0.,.035,t)*variation.z,traits.w,life*.72+variation.w*.28);}`,
 fragmentShader:`uniform float heat,bloom;varying vec2 v;varying vec3 style;
 void main(){float r=dot(v,v)*4.;float fall=exp(-r*mix(3.,4.5,style.y))*max(0.,1.-r);
 vec3 color=mix(vec3(1.,.62,.15),vec3(1.,.08,.009),min(1.,style.z*.85+heat*.56));
 color+=vec3(.35,.38,.33)*exp(-r*18.)*(1.-heat);
 gl_FragColor=vec4(color,fall*style.x*mix(1.,bloom,style.y));}`})
 const plume=new T.Mesh(streak,plumeMat);plume.frustumCulled=false;plume.renderOrder=4;plume.visible=false;world.add(plume)

 // Layered, additive glare from the hot head. Keep its apparent radius
 // continuous through the peak when the red package takes over the view.
 const flareMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,
 uniforms:{gain:{value:0},aspect:{value:1},core:{value:new T.Vector2()}},
 vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;uniform vec2 core;uniform float gain,aspect;void main(){
 vec2 p=(v-core)*vec2(aspect,1.);float r=length(p);float halo=exp(-r*.98), amber=exp(-r*2.8), hot=exp(-r*r*8.);
 float spread=smoothstep(.15,.96,gain);
 vec3 fire=mix(vec3(1.,.54,.18),vec3(1.,.91,.70),clamp(amber+hot,0.,1.));
 vec3 whiteHeat=mix(vec3(1.,.95,.84),vec3(1.,.987,.945),halo);
 gl_FragColor=vec4(mix(fire,whiteHeat,spread),gain*mix(halo,1.,spread));
 }`})
 const glare=new T.Mesh(new T.PlaneGeometry(2,2),flareMat);glare.frustumCulled=false;glare.renderOrder=9;world.add(glare)
 const overlay=new T.Scene(),ortho=new T.Camera()
 const mask=new T.ShaderMaterial({transparent:true,depthTest:false,uniforms:{logo:{value:logo},logoMix:{value:0},logoWidth:{value:cfg.logoWidthRatio},clock:{value:0},mist:{value:cfg.haze},bg:{value:bg},ratio:{value:1},img:{value:bg.image.width/bg.image.height},heat:{value:0},progress:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform float clock,mist,logoMix,logoWidth;uniform sampler2D bg,logo;uniform float ratio,img,heat,progress;
 void main(){vec2 uv=(v-.5)*vec2(min(1.,ratio/img),min(1.,img/ratio))+.5;
 float grain=fract(sin(dot(floor(gl_FragCoord.xy/1.8),vec2(12.9898,78.233)))*43758.5453);
 vec2 p=(v-vec2(.48,.47))*vec2(ratio,1.);
 float cloud=exp(-dot(p,p)*10.)*(.79+.14*sin(p.x*13.+p.y*7.+clock*.23)+.07*sin(p.y*23.-clock*.14));
 vec3 ink=mix(vec3(1.,.28,.075)*mist*cloud,texture2D(bg,uv).rgb,heat);
 float w=min(logoWidth,2.1/ratio);vec2 pLogo=(v-vec2(.5,.5))*vec2(1./w,1./(ratio*w/2.403))+.5;
 if(all(greaterThanEqual(pLogo,vec2(0.)))&&all(lessThanEqual(pLogo,vec2(1.)))){vec4 stamp=texture2D(logo,pLogo);ink=mix(ink,stamp.rgb,stamp.a*logoMix);}
 gl_FragColor=vec4(ink,1.);
 #include <colorspace_fragment>
 }`})
 overlay.add(new T.Mesh(new T.PlaneGeometry(2,2),mask))
 // Erase grains from the fully rendered frame, including the box.
 const wipe=new T.Scene()
 const cutout=new T.ShaderMaterial({
   uniforms:mask.uniforms,vertexShader:mask.vertexShader,depthTest:false,depthWrite:false,
   transparent:true,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,
   fragmentShader:`uniform float progress;void main(){
     float grain=fract(sin(dot(floor(gl_FragCoord.xy/1.8),vec2(12.9898,78.233)))*43758.5453);
     gl_FragColor=vec4(0.,0.,0.,1.-smoothstep(progress-.012,progress+.012,grain));
   }`
 })
 wipe.add(new T.Mesh(new T.PlaneGeometry(2,2),cutout))
 let baseZ,phase='waiting',progress=0,trigger,timeline,ended=false
 const orbit={x:0,y:0}
 const hand={stroke:0,tilt:0};let handMotion
 const state={recoil:0,flare:0,aim:0,shake:0,heat:0,burst:0,zoom:0,size:1,hover:1}
 renderer.autoClear=false
 function resize(){const w=stage.clientWidth,h=stage.clientHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,cfg.dpr));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 baseZ=Math.max(H/cfg.height,W/camera.aspect/(w<760?.56:.72))/(2*Math.tan(T.MathUtils.degToRad(cfg.fov/2)))
 mask.uniforms.ratio.value=w/h;glow.uniforms.scale.value=renderer.getPixelRatio()}
 resize();window.addEventListener('resize',resize)
 function draw(ms){
 if(ended||document.hidden||intro.getBoundingClientRect().bottom<=0)return
 const t=ms*.001,rad=T.MathUtils.degToRad,wiggle=Math.sin(t*2*Math.PI/m.rotatePeriod)
 const reveal=T.MathUtils.smoothstep(progress,...m.printReveal)
 const boxFade=T.MathUtils.smoothstep(progress,...m.boxFade)
 mask.uniforms.clock.value=t;mask.uniforms.logoMix.value=cfg.logoOpacity*state.heat*(1-boxFade)
 box.rotation.set(rad(cfg.rotation[0]+orbit.x+hand.tilt*.38),rad(cfg.rotation[1]+wiggle*m.rotationAmplitude+orbit.y),rad(cfg.rotation[2]+hand.tilt+Math.sin(t*79)*state.shake))
 box.position.y=(.5-cfg.centerY)*H/cfg.height+Math.sin(t*2*Math.PI/m.floatPeriod)*H*m.floatAmplitude+hand.stroke*.42
 box.scale.setScalar(state.size*state.hover)
 box.position.x=Math.sin(t*1.12)*.044+hand.stroke
 box.visible=boxFade<1&&state.size>.001
 for(const mat of [front,edge,lining,cutEdge,whiteBoard,paper,striker]){
   const fading=boxFade>0&&boxFade<1
   if(mat.transparent!==fading){mat.transparent=fading;mat.needsUpdate=true}
   mat.opacity=1-boxFade
 }
 box.position.y+=boxFade*.09
 sleeve.position.y=H*m.recoilHeight*state.recoil;sleeve.rotation.z=rad(m.recoilAngle*state.recoil)
 if(stick.visible)tip.getWorldPosition(anchor)
 ignitionLamp.position.copy(anchor)
 focus.copy(anchor).multiplyScalar(state.aim)
 if(!stick.visible){
   // Dolly along the box's own sightline so its centre does not descend
   // from the match-head position as the camera pulls back.
   focus.set(box.position.x*state.zoom/baseZ,box.position.y*state.zoom/baseZ,0)
 }
 camera.position.set(focus.x,focus.y,focus.z+baseZ-state.zoom);camera.lookAt(focus)
 camera.updateMatrixWorld()
 if(stick.visible){headPoint.copy(anchor).project(camera);flareMat.uniforms.core.value.set(headPoint.x,headPoint.y)}
 glare.visible=state.flare>.001;flareMat.uniforms.gain.value=state.flare;flareMat.uniforms.aspect.value=camera.aspect
 ignitionLamp.color.setHex(cfg.coolColor).lerp(hotLight,Math.min(1,ignitionLamp.intensity/cfg.ignitionPower))
 ignitionLamp.distance=2+cfg.lightRange*Math.min(1,ignitionLamp.intensity/cfg.ignitionPower)
 mask.uniforms.heat.value=state.heat;mask.uniforms.progress.value=reveal

 geom.setDrawRange(0,cfg.sparks)
 for(let i=0;i<cfg.sparks;i++){
   const [a,b,c,d,e,f]=seeds[i],local=i%4!==0,age=(t/(m.emberRise+5*b)+c)%1
   pos[i*3]=(a-.5)*(local?2.1:Math.max(4,camera.aspect*4.8))+.21*Math.sin(t*.6+d*9)
   pos[i*3+1]=age*(local?2.9:5.2)-(local?1.5:2.6)+.09*Math.sin(t*.8+a*8)
   pos[i*3+2]=(f-.5)*cfg.particleDepth
 }
 geom.attributes.position.needsUpdate=true;sparks.visible=state.heat<.65
 plume.visible=state.burst>0&&state.burst<1.65
 plumeMat.uniforms.age.value=state.burst
 plumeMat.uniforms.heat.value=state.heat;plumeMat.uniforms.bloom.value=cfg.bloom*(1+state.flare*.8)
 rimLamp.intensity=cfg.rimLight*(.92+.08*Math.sin(t*2.2))+tipMat.emissiveIntensity*.75
 driftFlecks(t)
 renderer.clear()
 if(reveal<1){renderer.render(overlay,ortho);renderer.clearDepth();renderer.render(world,camera);if(reveal>0)renderer.render(wipe,ortho)}
 }
 function finish(){if(ended)return;ended=true;phase='done';timeline?.kill();trigger?.kill();renderer.setAnimationLoop(null);button.hidden=true;cue.hidden=true;canvas.hidden=true;intro.style.height='100svh';window.removeEventListener('resize',resize);renderer.dispose();textures.forEach(t=>t.dispose());staticStart()}
 window.addEventListener('intro-skip',finish,{once:true})
 canvas.addEventListener('webglcontextlost',finish,{once:true});reduced.addEventListener('change',e=>{if(e.matches)finish()})
 button.onpointerenter=()=>{if(phase==='waiting')gsap.to(state,{hover:1.03,duration:.2})}
 button.onpointerleave=()=>gsap.to(state,{hover:1,duration:.2})
 let touch=null,dragged=false
 function release(e){
  if(!touch||e.pointerId!==touch.id)return
  touch=null
  gsap.to(orbit,{x:0,y:0,duration:m.returnTime,ease:'power2.inOut',overwrite:true})
 }
 button.onpointerdown=e=>{
  if(!['waiting','scroll'].includes(phase)||!e.isPrimary)return
  gsap.killTweensOf(orbit);dragged=false
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,startX:orbit.x,startY:orbit.y}
  button.setPointerCapture(e.pointerId)
 }
 button.onpointermove=e=>{
  if(!touch||e.pointerId!==touch.id)return
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y
  if(Math.hypot(dx,dy)>6)dragged=true
  if(dragged){orbit.y=T.MathUtils.clamp(touch.startY+dx*.43,-74,60);orbit.x=T.MathUtils.clamp(touch.startX+dy*.36,-48,48)}
 }
 button.onkeydown=e=>{
   if(phase!=='scroll')return
   const delta={ArrowLeft:[0,-18],ArrowRight:[0,18],ArrowUp:[-15,0],ArrowDown:[15,0]}[e.key]
   if(!delta)return
   e.preventDefault();gsap.killTweensOf(orbit)
   orbit.x=T.MathUtils.clamp(orbit.x+delta[0],-48,48);orbit.y=T.MathUtils.clamp(orbit.y+delta[1],-74,60)
   gsap.to(orbit,{x:0,y:0,delay:.35,duration:m.returnTime,ease:'power2.inOut'})
 }
 button.onpointerup=release;button.onpointercancel=release
 button.onclick=e=>{
 if(dragged&&e.detail){dragged=false;return}
 if(phase==='scroll'){
   handMotion?.kill()
   nextShake=0;peakPending=false;lastStroke=hand.stroke;lastSample=performance.now()*.001
   handMotion=gsap.timeline({defaults:{ease:'sine.inOut'}})
     .to(hand,{stroke:-.09,tilt:5,duration:.12})
     .to(hand,{stroke:.32,duration:.13})
     .to(hand,{tilt:-14,duration:.14},'<.035')
     .to(hand,{stroke:-.21,duration:.15})
     .to(hand,{tilt:9,duration:.15},'<.025')
     .to(hand,{stroke:.055,tilt:-2.5,duration:.13})
     .to(hand,{stroke:0,tilt:0,duration:.18})
     .call(()=>{peakPending=true},[],.20)
   return
 }
 if(phase!=='waiting')return
 phase='igniting';button.hidden=true
 timeline=gsap.timeline({onComplete:()=>{
 unlock();phase='scroll';button.classList.add('explore');button.querySelector('span').hidden=true;button.setAttribute('aria-label','赤いマッチ箱を振る。ドラッグまたは矢印キーで回転');button.hidden=false;cue.hidden=false;intro.style.height=m.introHeight+'svh'
 gsap.registerPlugin(ScrollTrigger)
 trigger=ScrollTrigger.create({trigger:intro,start:'top top',end:'bottom bottom',onUpdate:s=>{progress=s.progress;canvas.hidden=progress>=m.printReveal[1];renderer.setAnimationLoop(canvas.hidden?null:draw);cue.hidden=progress>.02;button.hidden=progress>.20}})
 ScrollTrigger.refresh()
 }})
 timeline.to(state,{shake:4,duration:.12},0)
 .to(state,{shake:0,duration:.3},m.rattle)
 .to(drawer.position,{y:-1.87,duration:m.openTime,ease:'power3.out'},m.drawer)
 .to(state,{recoil:1,duration:.08,ease:'power2.out'},m.drawer)
 .to(state,{recoil:0,duration:m.recoilDecay},m.drawer+.08)
 sticks.forEach((item,i)=>{
   const when=m.release+(i?Math.random()*m.launchJitter:0)
   timeline.to(item.position,{z:.62,duration:m.clearTray,ease:'power2.in'},when)
   const launch=when+m.clearTray
   if(!i){
     timeline.to(item.position,{x:0,y:.46,z:1.48,duration:m.flight,ease:'power2.out'},launch)
     timeline.to(item.rotation,{x:-.15,duration:m.flight},launch);return
   }
   const side=item.position.x<0?-1:1,speed=rand(m.launchSpeed),angle=rand(m.launchAngle)
   const vx=side*Math.cos(angle)*speed,vy=Math.sin(angle)*speed+.43,vz=rand(m.launchDepth)
   const gravity=rand(m.gravity),drag=rand(m.drag),axis=new T.Vector3().randomDirection(),spin=rand(m.angularSpeed)
   const startX=item.position.x,startY=item.position.y,startRot=item.rotation.z,clock={t:0}
   const duration=m.peak-launch
   timeline.to(clock,{t:duration,duration,ease:'none',onUpdate:()=>{
     const t=clock.t,travel=-Math.expm1(-drag*t)/drag
     // Negative depth begins only after the whole shaft clears the tray and side wall.
     const depth=vz>=0?vz*travel:.48*travel+vz*Math.max(0,travel-.48)
     item.position.set(startX+vx*travel,startY+vy*travel-.5*gravity*t*t,.62+depth)
     item.rotation.set(axis.x*spin*travel,axis.y*spin*travel,startRot+axis.z*spin*travel)
   }},launch)
 })
 timeline.to(state,{aim:1,duration:m.fire-m.zoom,ease:'sine.inOut'},m.zoom)
 .to(state,{zoom:baseZ*.12,duration:m.fire-m.zoom,ease:'sine.inOut'},m.zoom)
 .call(()=>{tip.getWorldPosition(origin);seedPlume()},[],m.fire)
 .to(ignitionLamp,{intensity:cfg.ignitionPower,duration:.085},m.fire)
 .to(ignitionLamp,{intensity:0,duration:.8},m.fire+.11)
 .to(tipMat,{emissiveIntensity:2.8,duration:.16},m.fire-.07)
 .to(state,{burst:1.65,duration:m.peak+m.settle-m.fire,ease:'none'},m.fire)
 .to(state,{zoom:()=>baseZ-m.closeApproach,duration:m.peak-m.arrivalLead-m.closeDuration-m.fire,ease:'power3.in'},m.fire)
 .to(state,{zoom:()=>baseZ-m.headDistance,duration:m.closeDuration,ease:'power1.out'},m.peak-m.arrivalLead-m.closeDuration)
 // Present the close-up before advancing the scene, even on a dropped frame.
 .addPause(m.peak-m.arrivalLead,()=>{
   draw(performance.now())
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!ended&&phase==='igniting')timeline.resume()}))
 })
 .to(state,{heat:1,duration:m.flashDuration-m.flashRise,ease:'sine.out'},m.peak)
 .call(()=>{
   edge.color.setHex(0xa6351d);front.map=red
   drawer.position.y=drawerRest;sticks.forEach(item=>{item.visible=false})
 },[],m.peak+m.swapDelay)
 .to(state,{flare:1,duration:m.flashRise,ease:'power2.in'},m.peak-m.flashRise)
 .to(state,{flare:0,duration:m.flashDuration-m.flashRise-m.flashPeak,ease:'sine.out'},m.peak+m.flashPeak)
 .set(state,{aim:0,zoom:()=>baseZ*m.redCloseZoom},m.peak+m.swapDelay)
 .to(state,{zoom:-baseZ*.09,duration:m.redPullback,ease:'power2.out'},m.peak+m.flashPeak)
 .to(state,{zoom:0,duration:.36,ease:'sine.inOut'},m.peak+m.flashPeak+m.redPullback)
 .to(tipMat,{emissiveIntensity:0,duration:.45},m.peak)
 }
 if(!globalThis.gsap||!globalThis.ScrollTrigger){finish();return}
 gsap.ticker.lagSmoothing(0)
 button.hidden=false;draw(0);renderer.setAnimationLoop(draw)
}
